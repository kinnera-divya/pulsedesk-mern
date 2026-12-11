const {
  TICKET_CATEGORIES,
  TICKET_SEVERITIES,
  TICKET_STATUSES,
} = require('../models/Ticket');

const EMAIL_REGEX = /^\S+@\S+\.\S+$/;
const ALLOWED_SORT_VALUES = ['newest', 'oldest', 'severity_desc', 'severity_asc'];

/**
 * Normalizes a comma-separated string or array into a deduplicated array of lowercase tags.
 * @param {string|string[]|undefined} rawTags
 * @returns {string[]}
 */
function normalizeTags(rawTags) {
  if (rawTags === undefined || rawTags === null) {
    return [];
  }

  const list = Array.isArray(rawTags)
    ? rawTags
    : typeof rawTags === 'string'
      ? rawTags.split(',')
      : null;

  if (!list) {
    return null;
  }

  const cleaned = list
    .map((tag) => (typeof tag === 'string' ? tag.trim().toLowerCase() : ''))
    .filter(Boolean);

  return [...new Set(cleaned)];
}

/**
 * Validates and sanitizes payload for creating a new ticket.
 * @param {Record<string, unknown>} payload
 * @returns {{ errors: Array<{field: string, message: string}>, data: Record<string, unknown> }}
 */
function validateCreateTicket(payload) {
  const errors = [];
  const body = payload && typeof payload === 'object' ? payload : {};

  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const description = typeof body.description === 'string' ? body.description.trim() : '';
  const category = typeof body.category === 'string' ? body.category.trim().toLowerCase() : 'bug';
  const severity = typeof body.severity === 'string' ? body.severity.trim().toLowerCase() : 'medium';
  const status = typeof body.status === 'string' ? body.status.trim().toLowerCase() : 'open';
  const reporterName = typeof body.reporterName === 'string' ? body.reporterName.trim() : '';
  const reporterEmail =
    typeof body.reporterEmail === 'string' ? body.reporterEmail.trim().toLowerCase() : '';
  const assignee =
    typeof body.assignee === 'string' && body.assignee.trim()
      ? body.assignee.trim()
      : 'Unassigned';
  const tags = normalizeTags(body.tags);

  if (title.length < 4 || title.length > 140) {
    errors.push({ field: 'title', message: 'Title must be between 4 and 140 characters.' });
  }

  if (description.length < 10 || description.length > 2500) {
    errors.push({
      field: 'description',
      message: 'Description must be between 10 and 2500 characters.',
    });
  }

  if (!TICKET_CATEGORIES.includes(category)) {
    errors.push({
      field: 'category',
      message: `Category must be one of: ${TICKET_CATEGORIES.join(', ')}.`,
    });
  }

  if (!TICKET_SEVERITIES.includes(severity)) {
    errors.push({
      field: 'severity',
      message: `Severity must be one of: ${TICKET_SEVERITIES.join(', ')}.`,
    });
  }

  if (!TICKET_STATUSES.includes(status)) {
    errors.push({
      field: 'status',
      message: `Status must be one of: ${TICKET_STATUSES.join(', ')}.`,
    });
  }

  if (reporterName.length < 2 || reporterName.length > 80) {
    errors.push({
      field: 'reporterName',
      message: 'Reporter name must be between 2 and 80 characters.',
    });
  }

  if (!EMAIL_REGEX.test(reporterEmail)) {
    errors.push({ field: 'reporterEmail', message: 'Please provide a valid reporter email.' });
  }

  if (assignee.length > 80) {
    errors.push({ field: 'assignee', message: 'Assignee name cannot exceed 80 characters.' });
  }

  if (tags === null) {
    errors.push({ field: 'tags', message: 'Tags must be an array or comma-separated string.' });
  } else if (tags.length > 6) {
    errors.push({ field: 'tags', message: 'A ticket can have at most 6 tags.' });
  } else if (tags.some((tag) => tag.length > 30)) {
    errors.push({ field: 'tags', message: 'Each tag cannot exceed 30 characters.' });
  }

  return {
    errors,
    data: {
      title,
      description,
      category,
      severity,
      status,
      reporterName,
      reporterEmail,
      assignee,
      tags: tags || [],
    },
  };
}

/**
 * Validates and sanitizes payload for partial ticket updates.
 * @param {Record<string, unknown>} payload
 * @returns {{ errors: Array<{field: string, message: string}>, data: Record<string, unknown> }}
 */
function validateUpdateTicket(payload) {
  const errors = [];
  const data = {};
  const body = payload && typeof payload === 'object' ? payload : {};

  if (body.title !== undefined) {
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    if (title.length < 4 || title.length > 140) {
      errors.push({ field: 'title', message: 'Title must be between 4 and 140 characters.' });
    } else {
      data.title = title;
    }
  }

  if (body.description !== undefined) {
    const description = typeof body.description === 'string' ? body.description.trim() : '';
    if (description.length < 10 || description.length > 2500) {
      errors.push({
        field: 'description',
        message: 'Description must be between 10 and 2500 characters.',
      });
    } else {
      data.description = description;
    }
  }

  if (body.category !== undefined) {
    const category = typeof body.category === 'string' ? body.category.trim().toLowerCase() : '';
    if (!TICKET_CATEGORIES.includes(category)) {
      errors.push({
        field: 'category',
        message: `Category must be one of: ${TICKET_CATEGORIES.join(', ')}.`,
      });
    } else {
      data.category = category;
    }
  }

  if (body.severity !== undefined) {
    const severity = typeof body.severity === 'string' ? body.severity.trim().toLowerCase() : '';
    if (!TICKET_SEVERITIES.includes(severity)) {
      errors.push({
        field: 'severity',
        message: `Severity must be one of: ${TICKET_SEVERITIES.join(', ')}.`,
      });
    } else {
      data.severity = severity;
    }
  }

  if (body.status !== undefined) {
    const status = typeof body.status === 'string' ? body.status.trim().toLowerCase() : '';
    if (!TICKET_STATUSES.includes(status)) {
      errors.push({
        field: 'status',
        message: `Status must be one of: ${TICKET_STATUSES.join(', ')}.`,
      });
    } else {
      data.status = status;
    }
  }

  if (body.reporterName !== undefined) {
    const reporterName = typeof body.reporterName === 'string' ? body.reporterName.trim() : '';
    if (reporterName.length < 2 || reporterName.length > 80) {
      errors.push({
        field: 'reporterName',
        message: 'Reporter name must be between 2 and 80 characters.',
      });
    } else {
      data.reporterName = reporterName;
    }
  }

  if (body.reporterEmail !== undefined) {
    const reporterEmail =
      typeof body.reporterEmail === 'string' ? body.reporterEmail.trim().toLowerCase() : '';
    if (!EMAIL_REGEX.test(reporterEmail)) {
      errors.push({ field: 'reporterEmail', message: 'Please provide a valid reporter email.' });
    } else {
      data.reporterEmail = reporterEmail;
    }
  }

  if (body.assignee !== undefined) {
    const assignee =
      typeof body.assignee === 'string' && body.assignee.trim()
        ? body.assignee.trim()
        : 'Unassigned';
    if (assignee.length > 80) {
      errors.push({ field: 'assignee', message: 'Assignee name cannot exceed 80 characters.' });
    } else {
      data.assignee = assignee;
    }
  }

  if (body.tags !== undefined) {
    const tags = normalizeTags(body.tags);
    if (tags === null) {
      errors.push({ field: 'tags', message: 'Tags must be an array or comma-separated string.' });
    } else if (tags.length > 6) {
      errors.push({ field: 'tags', message: 'A ticket can have at most 6 tags.' });
    } else if (tags.some((tag) => tag.length > 30)) {
      errors.push({ field: 'tags', message: 'Each tag cannot exceed 30 characters.' });
    } else {
      data.tags = tags;
    }
  }

  if (Object.keys(data).length === 0 && errors.length === 0) {
    errors.push({
      field: 'body',
      message: 'Provide at least one valid ticket field to update.',
    });
  }

  return { errors, data };
}

/**
 * Validates and sanitizes payload for adding a note to a ticket.
 * @param {Record<string, unknown>} payload
 * @returns {{ errors: Array<{field: string, message: string}>, data: { author: string, message: string } }}
 */
function validateAddNote(payload) {
  const errors = [];
  const body = payload && typeof payload === 'object' ? payload : {};

  const author = typeof body.author === 'string' ? body.author.trim() : '';
  const message = typeof body.message === 'string' ? body.message.trim() : '';

  if (author.length < 2 || author.length > 80) {
    errors.push({ field: 'author', message: 'Author name must be between 2 and 80 characters.' });
  }

  if (message.length < 3 || message.length > 1000) {
    errors.push({
      field: 'message',
      message: 'Note message must be between 3 and 1000 characters.',
    });
  }

  return {
    errors,
    data: { author, message },
  };
}

/**
 * Parses and validates query parameters for listing tickets.
 * @param {Record<string, unknown>} query
 * @returns {{
 *   page: number,
 *   limit: number,
 *   status: string | null,
 *   severity: string | null,
 *   category: string | null,
 *   search: string,
 *   sort: string
 * }}
 */
function parseListQuery(query = {}) {
  const rawPage = Number.parseInt(query.page, 10);
  const rawLimit = Number.parseInt(query.limit, 10);

  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;
  const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 50) : 12;

  const status =
    typeof query.status === 'string' && TICKET_STATUSES.includes(query.status.trim().toLowerCase())
      ? query.status.trim().toLowerCase()
      : null;

  const severity =
    typeof query.severity === 'string' &&
    TICKET_SEVERITIES.includes(query.severity.trim().toLowerCase())
      ? query.severity.trim().toLowerCase()
      : null;

  const category =
    typeof query.category === 'string' &&
    TICKET_CATEGORIES.includes(query.category.trim().toLowerCase())
      ? query.category.trim().toLowerCase()
      : null;

  const search = typeof query.search === 'string' ? query.search.trim().slice(0, 100) : '';
  const sort =
    typeof query.sort === 'string' && ALLOWED_SORT_VALUES.includes(query.sort.trim())
      ? query.sort.trim()
      : 'newest';

  return { page, limit, status, severity, category, search, sort };
}

module.exports = {
  normalizeTags,
  validateCreateTicket,
  validateUpdateTicket,
  validateAddNote,
  parseListQuery,
};
