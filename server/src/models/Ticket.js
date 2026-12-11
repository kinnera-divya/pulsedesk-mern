const mongoose = require('mongoose');

const TICKET_CATEGORIES = ['incident', 'bug', 'support', 'feature'];
const TICKET_SEVERITIES = ['low', 'medium', 'high', 'critical'];
const TICKET_STATUSES = ['open', 'investigating', 'resolved', 'closed'];

const SEVERITY_WEIGHT = {
  low: 1,
  medium: 2,
  high: 3,
  critical: 4,
};

const noteSchema = new mongoose.Schema(
  {
    author: {
      type: String,
      required: [true, 'Note author is required'],
      trim: true,
      minlength: [2, 'Author name must be at least 2 characters'],
      maxlength: [80, 'Author name cannot exceed 80 characters'],
    },
    message: {
      type: String,
      required: [true, 'Note message is required'],
      trim: true,
      minlength: [3, 'Note message must be at least 3 characters'],
      maxlength: [1000, 'Note message cannot exceed 1000 characters'],
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

const ticketSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      minlength: [4, 'Title must be at least 4 characters'],
      maxlength: [140, 'Title cannot exceed 140 characters'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters'],
      maxlength: [2500, 'Description cannot exceed 2500 characters'],
    },
    category: {
      type: String,
      enum: {
        values: TICKET_CATEGORIES,
        message: 'Category must be one of: incident, bug, support, feature',
      },
      default: 'bug',
    },
    severity: {
      type: String,
      enum: {
        values: TICKET_SEVERITIES,
        message: 'Severity must be one of: low, medium, high, critical',
      },
      default: 'medium',
    },
    severityWeight: {
      type: Number,
      default: 2,
      min: 1,
      max: 4,
    },
    status: {
      type: String,
      enum: {
        values: TICKET_STATUSES,
        message: 'Status must be one of: open, investigating, resolved, closed',
      },
      default: 'open',
    },
    reporterName: {
      type: String,
      required: [true, 'Reporter name is required'],
      trim: true,
      minlength: [2, 'Reporter name must be at least 2 characters'],
      maxlength: [80, 'Reporter name cannot exceed 80 characters'],
    },
    reporterEmail: {
      type: String,
      required: [true, 'Reporter email is required'],
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    assignee: {
      type: String,
      trim: true,
      maxlength: [80, 'Assignee name cannot exceed 80 characters'],
      default: 'Unassigned',
    },
    tags: {
      type: [
        {
          type: String,
          trim: true,
          lowercase: true,
          maxlength: [30, 'Each tag cannot exceed 30 characters'],
        },
      ],
      validate: {
        validator: (arr) => arr.length <= 6,
        message: 'A ticket can have at most 6 tags',
      },
      default: [],
    },
    notes: {
      type: [noteSchema],
      default: [],
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

ticketSchema.index({ status: 1, severity: 1, createdAt: -1 });
ticketSchema.index({ title: 'text', description: 'text', assignee: 'text' });

/**
 * Synchronizes derived fields (`severityWeight` and `resolvedAt`) before saving.
 */
ticketSchema.pre('save', function syncDerivedFields(next) {
  this.severityWeight = SEVERITY_WEIGHT[this.severity] || 2;

  if ((this.status === 'resolved' || this.status === 'closed') && !this.resolvedAt) {
    this.resolvedAt = new Date();
  } else if (this.status === 'open' || this.status === 'investigating') {
    this.resolvedAt = null;
  }

  if (!this.assignee) {
    this.assignee = 'Unassigned';
  }

  next();
});

const Ticket = mongoose.model('Ticket', ticketSchema);

module.exports = {
  Ticket,
  TICKET_CATEGORIES,
  TICKET_SEVERITIES,
  TICKET_STATUSES,
  SEVERITY_WEIGHT,
};
