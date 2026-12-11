const config = require('../config/env');
const { connectDatabase, disconnectDatabase } = require('../config/db');
const { Ticket } = require('../models/Ticket');

const SAMPLE_TICKETS = [
  {
    title: 'Checkout webhook intermittently returns HTTP 502',
    description:
      'Customers completing Stripe 3DS redirects occasionally receive a 502 Bad Gateway from the payment callback endpoint during traffic spikes.',
    category: 'incident',
    severity: 'critical',
    status: 'investigating',
    reporterName: 'Aarav Mehta',
    reporterEmail: 'aarav.mehta@example.com',
    assignee: 'Priya Nair',
    tags: ['payments', 'gateway', 'prod'],
    notes: [
      {
        author: 'Priya Nair',
        message: 'Confirmed upstream timeout at 5s in ingress logs; testing connection pool bump.',
      },
    ],
  },
  {
    title: 'CSV export omits UTF-8 BOM for non-ASCII customer names',
    description:
      'Opening exported weekly triage reports in Excel garbles accented characters because the downloaded CSV stream lacks a UTF-8 BOM header.',
    category: 'bug',
    severity: 'medium',
    status: 'open',
    reporterName: 'Elena Vance',
    reporterEmail: 'elena.vance@example.com',
    assignee: 'Unassigned',
    tags: ['exports', 'csv'],
    notes: [],
  },
  {
    title: 'SSO SAML metadata certificate rotation support',
    description:
      'Enterprise workspace admins need a way to upload a secondary SAML certificate before expiring their primary IdP signing key.',
    category: 'feature',
    severity: 'high',
    status: 'open',
    reporterName: 'Marcus Chen',
    reporterEmail: 'marcus.chen@example.com',
    assignee: 'Rohan Kapoor',
    tags: ['auth', 'sso', 'enterprise'],
    notes: [],
  },
  {
    title: 'Password reset emails delayed by 12 minutes on EU relay',
    description:
      'Support received four tickets from Berlin-based users reporting delayed reset links. Queue depth on the EU SMTP worker spiked.',
    category: 'incident',
    severity: 'high',
    status: 'resolved',
    reporterName: 'Sofia Lindqvist',
    reporterEmail: 'sofia.l@example.com',
    assignee: 'Devon Brooks',
    tags: ['email', 'eu-west'],
    notes: [
      {
        author: 'Devon Brooks',
        message: 'Scaled SMTP worker replicas from 2 to 5 and flushed stalled retry queue.',
      },
    ],
  },
  {
    title: 'Clarify rate-limit headers in developer API docs',
    description:
      'A partner team asked for explicit examples of X-RateLimit-Remaining and Retry-After headers when receiving HTTP 429 responses.',
    category: 'support',
    severity: 'low',
    status: 'closed',
    reporterName: 'Nadia Patel',
    reporterEmail: 'nadia.patel@example.com',
    assignee: 'Elena Vance',
    tags: ['docs', 'api'],
    notes: [
      {
        author: 'Elena Vance',
        message: 'Updated API reference examples and shared link with partner engineering.',
      },
    ],
  },
];

async function seedDatabase() {
  try {
    await connectDatabase(config.mongoUri);
    await Ticket.deleteMany({});
    const inserted = await Ticket.create(SAMPLE_TICKETS);
    console.log(`[Seed] Inserted ${inserted.length} sample tickets into MongoDB.`);
  } catch (error) {
    console.error('[Seed Error]', error.message);
    process.exitCode = 1;
  } finally {
    await disconnectDatabase();
  }
}

seedDatabase();
