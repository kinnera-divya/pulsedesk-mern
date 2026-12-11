const mongoose = require('mongoose');
const { Ticket } = require('../models/Ticket');
const AppError = require('../utils/AppError');
const {
  validateCreateTicket,
  validateUpdateTicket,
  validateAddNote,
  parseListQuery,
} = require('../validators/ticketValidator');

const SORT_MAP = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  severity_desc: { severityWeight: -1, createdAt: -1 },
  severity_asc: { severityWeight: 1, createdAt: -1 },
};

/**
 * Escapes special regex characters so user search strings cannot cause invalid regex errors.
 * @param {string} value
 * @returns {string}
 */
function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Ensures the provided route ID is a valid MongoDB ObjectId.
 * @param {string} id
 */
function assertValidObjectId(id) {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError('Invalid ticket ID format.', 400, 'INVALID_ID');
  }
}

/**
 * GET /api/tickets
 * Lists tickets with filtering, search, sorting, and pagination.
 */
async function listTickets(req, res) {
  const { page, limit, status, severity, category, search, sort } = parseListQuery(req.query);

  const filter = {};
  if (status) filter.status = status;
  if (severity) filter.severity = severity;
  if (category) filter.category = category;

  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    filter.$or = [
      { title: pattern },
      { description: pattern },
      { assignee: pattern },
      { reporterName: pattern },
      { tags: pattern },
    ];
  }

  const skip = (page - 1) * limit;
  const sortOrder = SORT_MAP[sort] || SORT_MAP.newest;

  const [items, total] = await Promise.all([
    Ticket.find(filter).sort(sortOrder).skip(skip).limit(limit).lean(),
    Ticket.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: {
      items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    },
  });
}

/**
 * GET /api/tickets/stats
 * Aggregates ticket metrics by status, severity, and average resolution time.
 */
async function getTicketStats(_req, res) {
  const [aggregated] = await Ticket.aggregate([
    {
      $facet: {
        totals: [{ $count: 'total' }],
        byStatus: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
        bySeverity: [{ $group: { _id: '$severity', count: { $sum: 1 } } }],
        openUrgent: [
          {
            $match: {
              status: { $in: ['open', 'investigating'] },
              severity: { $in: ['high', 'critical'] },
            },
          },
          { $count: 'count' },
        ],
        resolutionStats: [
          {
            $match: {
              status: { $in: ['resolved', 'closed'] },
              resolvedAt: { $ne: null },
            },
          },
          {
            $project: {
              durationHours: {
                $divide: [{ $subtract: ['$resolvedAt', '$createdAt'] }, 1000 * 60 * 60],
              },
            },
          },
          {
            $group: {
              _id: null,
              avgHours: { $avg: '$durationHours' },
            },
          },
        ],
      },
    },
  ]);

  const toCountMap = (entries, keys) => {
    const map = Object.fromEntries(keys.map((key) => [key, 0]));
    for (const entry of entries || []) {
      if (entry._id && Object.prototype.hasOwnProperty.call(map, entry._id)) {
        map[entry._id] = entry.count;
      }
    }
    return map;
  };

  const total = aggregated?.totals?.[0]?.total || 0;
  const openUrgentCount = aggregated?.openUrgent?.[0]?.count || 0;
  const rawAvgHours = aggregated?.resolutionStats?.[0]?.avgHours;
  const avgResolutionHours =
    typeof rawAvgHours === 'number' ? Number(rawAvgHours.toFixed(1)) : null;

  res.status(200).json({
    success: true,
    data: {
      total,
      openUrgentCount,
      avgResolutionHours,
      byStatus: toCountMap(aggregated?.byStatus, ['open', 'investigating', 'resolved', 'closed']),
      bySeverity: toCountMap(aggregated?.bySeverity, ['low', 'medium', 'high', 'critical']),
    },
  });
}

/**
 * GET /api/tickets/:id
 * Retrieves a single ticket by ID.
 */
async function getTicketById(req, res) {
  assertValidObjectId(req.params.id);

  const ticket = await Ticket.findById(req.params.id).lean();
  if (!ticket) {
    throw new AppError('Ticket not found.', 404, 'TICKET_NOT_FOUND');
  }

  res.status(200).json({
    success: true,
    data: ticket,
  });
}

/**
 * POST /api/tickets
 * Creates a new ticket after validating input fields.
 */
async function createTicket(req, res) {
  const { errors, data } = validateCreateTicket(req.body);
  if (errors.length > 0) {
    throw new AppError('Ticket validation failed.', 400, 'VALIDATION_ERROR', errors);
  }

  const created = await Ticket.create(data);

  res.status(201).json({
    success: true,
    data: created,
  });
}

/**
 * PATCH /api/tickets/:id
 * Updates an existing ticket and recalculates derived fields via Mongoose save hooks.
 */
async function updateTicket(req, res) {
  assertValidObjectId(req.params.id);

  const { errors, data } = validateUpdateTicket(req.body);
  if (errors.length > 0) {
    throw new AppError('Ticket update validation failed.', 400, 'VALIDATION_ERROR', errors);
  }

  const ticket = await Ticket.findById(req.params.id);
  if (!ticket) {
    throw new AppError('Ticket not found.', 404, 'TICKET_NOT_FOUND');
  }

  Object.assign(ticket, data);
  const updated = await ticket.save();

  res.status(200).json({
    success: true,
    data: updated,
  });
}

/**
 * POST /api/tickets/:id/notes
 * Appends an investigation or resolution note to a ticket.
 */
async function addTicketNote(req, res) {
  assertValidObjectId(req.params.id);

  const { errors, data } = validateAddNote(req.body);
  if (errors.length > 0) {
    throw new AppError('Note validation failed.', 400, 'VALIDATION_ERROR', errors);
  }

  const ticket = await Ticket.findById(req.params.id);
  if (!ticket) {
    throw new AppError('Ticket not found.', 404, 'TICKET_NOT_FOUND');
  }

  ticket.notes.push(data);
  const updated = await ticket.save();

  res.status(201).json({
    success: true,
    data: updated,
  });
}

/**
 * DELETE /api/tickets/:id
 * Deletes a ticket by ID.
 */
async function deleteTicket(req, res) {
  assertValidObjectId(req.params.id);

  const deleted = await Ticket.findByIdAndDelete(req.params.id);
  if (!deleted) {
    throw new AppError('Ticket not found.', 404, 'TICKET_NOT_FOUND');
  }

  res.status(200).json({
    success: true,
    data: { id: req.params.id },
  });
}

module.exports = {
  listTickets,
  getTicketStats,
  getTicketById,
  createTicket,
  updateTicket,
  addTicketNote,
  deleteTicket,
};
