const {
  normalizeTags,
  validateCreateTicket,
  validateUpdateTicket,
  validateAddNote,
  parseListQuery,
} = require('../src/validators/ticketValidator');

describe('ticketValidator', () => {
  describe('normalizeTags', () => {
    it('normalizes comma-separated strings into unique lowercase tags', () => {
      expect(normalizeTags(' Auth, payments, auth , API ')).toEqual(['auth', 'payments', 'api']);
    });

    it('returns empty array for null or undefined', () => {
      expect(normalizeTags(undefined)).toEqual([]);
      expect(normalizeTags(null)).toEqual([]);
    });

    it('returns null for unsupported types', () => {
      expect(normalizeTags(12345)).toBeNull();
    });
  });

  describe('validateCreateTicket', () => {
    it('sanitizes and accepts a valid ticket payload', () => {
      const { errors, data } = validateCreateTicket({
        title: '  API gateway returns 504  ',
        description: 'Requests to /v1/orders time out after 30 seconds in staging.',
        category: 'INCIDENT',
        severity: 'CRITICAL',
        reporterName: '  Aarav Mehta ',
        reporterEmail: 'AARAV@Example.COM ',
        assignee: '',
        tags: 'gateway, timeout, gateway',
      });

      expect(errors).toEqual([]);
      expect(data).toEqual({
        title: 'API gateway returns 504',
        description: 'Requests to /v1/orders time out after 30 seconds in staging.',
        category: 'incident',
        severity: 'critical',
        status: 'open',
        reporterName: 'Aarav Mehta',
        reporterEmail: 'aarav@example.com',
        assignee: 'Unassigned',
        tags: ['gateway', 'timeout'],
      });
    });

    it('reports field-level errors for invalid fields', () => {
      const { errors } = validateCreateTicket({
        title: 'Bad',
        description: 'Too short',
        category: 'unknown',
        severity: 'urgent',
        reporterName: 'A',
        reporterEmail: 'not-an-email',
        tags: 'a,b,c,d,e,f,g',
      });

      const fields = errors.map((e) => e.field);
      expect(fields).toEqual(
        expect.arrayContaining([
          'title',
          'description',
          'category',
          'severity',
          'reporterName',
          'reporterEmail',
          'tags',
        ])
      );
    });
  });

  describe('validateUpdateTicket', () => {
    it('rejects empty update payloads', () => {
      const { errors } = validateUpdateTicket({});
      expect(errors).toHaveLength(1);
      expect(errors[0].field).toBe('body');
    });

    it('validates partial updates cleanly', () => {
      const { errors, data } = validateUpdateTicket({
        status: 'investigating',
        assignee: ' Priya Nair ',
      });

      expect(errors).toEqual([]);
      expect(data).toEqual({
        status: 'investigating',
        assignee: 'Priya Nair',
      });
    });

    it('rejects invalid status', () => {
      const { errors } = validateUpdateTicket({ status: 'archived' });
      expect(errors).toHaveLength(1);
      expect(errors[0].field).toBe('status');
      expect(errors[0].message).toBe(
        'Status must be one of: open, investigating, resolved, closed.'
      );
    });
  });

  describe('validateAddNote', () => {
    it('accepts valid author and message', () => {
      const { errors, data } = validateAddNote({
        author: ' Devon ',
        message: ' Rolled back release v2.4.1 ',
      });
      expect(errors).toEqual([]);
      expect(data).toEqual({
        author: 'Devon',
        message: 'Rolled back release v2.4.1',
      });
    });

    it('rejects short author or message', () => {
      const { errors } = validateAddNote({ author: 'D', message: 'ok' });
      expect(errors).toHaveLength(2);
    });
  });

  describe('parseListQuery', () => {
    it('applies defaults and clamps oversized limits', () => {
      expect(parseListQuery({ page: '-2', limit: '500', status: 'INVALID', sort: 'unknown' })).toEqual({
        page: 1,
        limit: 50,
        status: null,
        severity: null,
        category: null,
        search: '',
        sort: 'newest',
      });
    });
  });
});
