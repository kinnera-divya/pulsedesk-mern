const request = require('supertest');
const mongoose = require('mongoose');

jest.mock('../src/models/Ticket', () => {
  const actual = jest.requireActual('../src/models/Ticket');
  return {
    ...actual,
    Ticket: {
      find: jest.fn(),
      countDocuments: jest.fn(),
      aggregate: jest.fn(),
      findById: jest.fn(),
      create: jest.fn(),
      findByIdAndDelete: jest.fn(),
    },
  };
});

const { Ticket } = require('../src/models/Ticket');
const createApp = require('../src/app');

const app = createApp();
const VALID_ID = new mongoose.Types.ObjectId().toString();

describe('PulseDesk API routes', () => {
  describe('GET /api/health', () => {
    it('returns service status', async () => {
      const res = await request(app).get('/api/health');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.service).toBe('pulsedesk-api');
    });
  });

  describe('GET /api/tickets', () => {
    it('returns paginated ticket list', async () => {
      const sampleItems = [
        { _id: VALID_ID, title: 'DB timeout', severity: 'high', status: 'open' },
      ];

      const chain = {
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        lean: jest.fn().mockResolvedValue(sampleItems),
      };
      Ticket.find.mockReturnValue(chain);
      Ticket.countDocuments.mockResolvedValue(1);

      const res = await request(app).get('/api/tickets?status=open&page=1&limit=10');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.items).toHaveLength(1);
      expect(res.body.data.pagination).toEqual({
        page: 1,
        limit: 10,
        total: 1,
        totalPages: 1,
      });
      expect(Ticket.find).toHaveBeenCalledWith({ status: 'open' });
    });
  });

  describe('GET /api/tickets/stats', () => {
    it('returns aggregated ticket metrics', async () => {
      Ticket.aggregate.mockResolvedValue([
        {
          totals: [{ total: 4 }],
          byStatus: [
            { _id: 'open', count: 2 },
            { _id: 'resolved', count: 2 },
          ],
          bySeverity: [
            { _id: 'critical', count: 1 },
            { _id: 'medium', count: 3 },
          ],
          openUrgent: [{ count: 1 }],
          resolutionStats: [{ avgHours: 3.456 }],
        },
      ]);

      const res = await request(app).get('/api/tickets/stats');

      expect(res.status).toBe(200);
      expect(res.body.data).toEqual({
        total: 4,
        openUrgentCount: 1,
        avgResolutionHours: 3.5,
        byStatus: { open: 2, investigating: 0, resolved: 2, closed: 0 },
        bySeverity: { low: 0, medium: 3, high: 0, critical: 1 },
      });
    });
  });

  describe('GET /api/tickets/:id', () => {
    it('returns 400 for invalid ObjectId', async () => {
      const res = await request(app).get('/api/tickets/not-a-valid-id');
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('INVALID_ID');
    });

    it('returns 404 when ticket is missing', async () => {
      Ticket.findById.mockReturnValue({ lean: jest.fn().mockResolvedValue(null) });

      const res = await request(app).get(`/api/tickets/${VALID_ID}`);
      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('TICKET_NOT_FOUND');
    });

    it('returns 200 with ticket document when found', async () => {
      const doc = { _id: VALID_ID, title: 'Latency spike in checkout' };
      Ticket.findById.mockReturnValue({ lean: jest.fn().mockResolvedValue(doc) });

      const res = await request(app).get(`/api/tickets/${VALID_ID}`);
      expect(res.status).toBe(200);
      expect(res.body.data).toEqual(doc);
    });
  });

  describe('POST /api/tickets', () => {
    it('returns 400 with field details on invalid input', async () => {
      const res = await request(app).post('/api/tickets').send({
        title: 'Hi',
        description: 'short',
        reporterName: 'X',
        reporterEmail: 'bad',
      });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
      expect(Array.isArray(res.body.error.details)).toBe(true);
    });

    it('returns 201 and created ticket for valid payload', async () => {
      const created = {
        _id: VALID_ID,
        title: 'Webhook retry failure',
        description: 'Retry worker drops dead-letter jobs after 3 attempts.',
        category: 'incident',
        severity: 'high',
        status: 'open',
        reporterName: 'Aarav Mehta',
        reporterEmail: 'aarav@example.com',
        assignee: 'Unassigned',
        tags: ['webhooks'],
      };
      Ticket.create.mockResolvedValue(created);

      const res = await request(app).post('/api/tickets').send({
        title: 'Webhook retry failure',
        description: 'Retry worker drops dead-letter jobs after 3 attempts.',
        category: 'incident',
        severity: 'high',
        reporterName: 'Aarav Mehta',
        reporterEmail: 'aarav@example.com',
        tags: 'webhooks',
      });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data._id).toBe(VALID_ID);
    });
  });

  describe('PATCH /api/tickets/:id', () => {
    it('updates ticket and saves changes', async () => {
      const mockTicket = {
        _id: VALID_ID,
        status: 'open',
        assignee: 'Unassigned',
        save: jest.fn().mockResolvedValue({
          _id: VALID_ID,
          status: 'resolved',
          assignee: 'Priya Nair',
        }),
      };
      Ticket.findById.mockResolvedValue(mockTicket);

      const res = await request(app)
        .patch(`/api/tickets/${VALID_ID}`)
        .send({ status: 'resolved', assignee: 'Priya Nair' });

      expect(res.status).toBe(200);
      expect(mockTicket.save).toHaveBeenCalledTimes(1);
      expect(res.body.data.status).toBe('resolved');
    });
  });

  describe('POST /api/tickets/:id/notes', () => {
    it('appends a note to an existing ticket', async () => {
      const notes = [];
      const mockTicket = {
        _id: VALID_ID,
        notes,
        save: jest.fn().mockImplementation(async () => ({
          _id: VALID_ID,
          notes,
        })),
      };
      Ticket.findById.mockResolvedValue(mockTicket);

      const res = await request(app)
        .post(`/api/tickets/${VALID_ID}/notes`)
        .send({ author: 'Priya Nair', message: 'Restarted queue consumers.' });

      expect(res.status).toBe(201);
      expect(notes).toHaveLength(1);
      expect(notes[0]).toEqual({
        author: 'Priya Nair',
        message: 'Restarted queue consumers.',
      });
    });
  });

  describe('DELETE /api/tickets/:id', () => {
    it('deletes an existing ticket', async () => {
      Ticket.findByIdAndDelete.mockResolvedValue({ _id: VALID_ID });

      const res = await request(app).delete(`/api/tickets/${VALID_ID}`);
      expect(res.status).toBe(200);
      expect(res.body.data).toEqual({ id: VALID_ID });
    });
  });

  describe('Error handling', () => {
    it('returns 404 for unknown routes', async () => {
      const res = await request(app).get('/api/unknown-endpoint');
      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('ROUTE_NOT_FOUND');
    });

    it('returns 400 for malformed JSON body', async () => {
      const res = await request(app)
        .post('/api/tickets')
        .set('Content-Type', 'application/json')
        .send('{invalidJson');

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('INVALID_JSON');
    });
  });
});
