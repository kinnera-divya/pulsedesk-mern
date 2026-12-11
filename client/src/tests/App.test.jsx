import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import App from '../App';

const SAMPLE_STATS = {
  total: 2,
  openUrgentCount: 1,
  avgResolutionHours: 2.5,
  byStatus: { open: 1, investigating: 0, resolved: 1, closed: 0 },
  bySeverity: { low: 0, medium: 1, high: 0, critical: 1 },
};

const SAMPLE_TICKETS = [
  {
    _id: '507f1f77bcf86cd799439011',
    title: 'Checkout webhook 502 error',
    description: 'Stripe 3DS redirects intermittently return 502 under spike load.',
    category: 'incident',
    severity: 'critical',
    status: 'open',
    reporterName: 'Aarav Mehta',
    reporterEmail: 'aarav@example.com',
    assignee: 'Priya Nair',
    tags: ['payments'],
    notes: [],
    createdAt: '2026-12-10T10:00:00.000Z',
    updatedAt: '2026-12-10T10:00:00.000Z',
  },
];

function mockFetchSequence(handlers) {
  global.fetch = vi.fn(async (url, options = {}) => {
    for (const handler of handlers) {
      if (handler.match(url, options)) {
        return {
          ok: handler.ok ?? true,
          status: handler.status ?? 200,
          json: async () => handler.body,
        };
      }
    }
    return {
      ok: false,
      status: 404,
      json: async () => ({ success: false, error: { message: 'Not mocked' } }),
    };
  });
}

describe('PulseDesk App', () => {
  it('renders dashboard stats and fetched tickets', async () => {
    mockFetchSequence([
      {
        match: (url) => url.includes('/tickets/stats'),
        body: { success: true, data: SAMPLE_STATS },
      },
      {
        match: (url) => url.includes('/tickets'),
        body: {
          success: true,
          data: {
            items: SAMPLE_TICKETS,
            pagination: { page: 1, limit: 8, total: 1, totalPages: 1 },
          },
        },
      },
    ]);

    render(<App />);

    expect(await screen.findByText('Checkout webhook 502 error')).toBeInTheDocument();
    expect(screen.getByText('Total Tickets')).toBeInTheDocument();
    expect(screen.getByText('Urgent Open')).toBeInTheDocument();
  });

  it('validates required fields in the Create Ticket modal', async () => {
    const user = userEvent.setup();
    mockFetchSequence([
      {
        match: (url) => url.includes('/tickets/stats'),
        body: { success: true, data: SAMPLE_STATS },
      },
      {
        match: (url) => url.includes('/tickets'),
        body: {
          success: true,
          data: {
            items: [],
            pagination: { page: 1, limit: 8, total: 0, totalPages: 1 },
          },
        },
      },
    ]);

    render(<App />);

    const newTicketBtn = await screen.findByRole('button', { name: '+ New Ticket' });
    await user.click(newTicketBtn);

    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Create Ticket' }));

    expect(
      await within(dialog).findByText('Title must be between 4 and 140 characters.')
    ).toBeInTheDocument();
    expect(within(dialog).getByText('Enter a valid email address.')).toBeInTheDocument();
  });

  it('opens ticket detail drawer and posts a note', async () => {
    const user = userEvent.setup();
    let ticketsStore = [{ ...SAMPLE_TICKETS[0], notes: [] }];

    global.fetch = vi.fn(async (url, options = {}) => {
      if (url.includes('/notes') && options.method === 'POST') {
        const body = JSON.parse(options.body);
        const updated = {
          ...ticketsStore[0],
          notes: [
            {
              _id: 'note1',
              author: body.author,
              message: body.message,
              createdAt: '2026-12-10T11:00:00.000Z',
            },
          ],
        };
        ticketsStore = [updated];
        return {
          ok: true,
          status: 201,
          json: async () => ({ success: true, data: updated }),
        };
      }

      if (url.includes('/tickets/stats')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({ success: true, data: SAMPLE_STATS }),
        };
      }

      if (url.includes('/tickets')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            success: true,
            data: {
              items: ticketsStore,
              pagination: { page: 1, limit: 8, total: ticketsStore.length, totalPages: 1 },
            },
          }),
        };
      }

      return {
        ok: false,
        status: 404,
        json: async () => ({ success: false, error: { message: 'Not mocked' } }),
      };
    });

    render(<App />);

    const ticketBtn = await screen.findByRole('button', {
      name: /Checkout webhook 502 error/i,
    });
    await user.click(ticketBtn);

    await user.type(screen.getByLabelText('Note author'), 'Priya Nair');
    await user.type(screen.getByLabelText('Note message'), 'Increased ingress timeout to 15s.');
    await user.click(screen.getByRole('button', { name: 'Add Note' }));

    await waitFor(() => {
      expect(screen.getByText('Increased ingress timeout to 15s.')).toBeInTheDocument();
    });
  });
});
