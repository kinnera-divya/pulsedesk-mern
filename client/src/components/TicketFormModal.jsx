import { useEffect, useState } from 'react';
import {
  CATEGORY_OPTIONS,
  SEVERITY_OPTIONS,
  STATUS_OPTIONS,
} from '../constants/ticketOptions';

const INITIAL_FORM = {
  title: '',
  description: '',
  category: 'bug',
  severity: 'medium',
  status: 'open',
  reporterName: '',
  reporterEmail: '',
  assignee: '',
  tags: '',
};

function validateClientForm(form) {
  const errors = {};
  if (form.title.trim().length < 4 || form.title.trim().length > 140) {
    errors.title = 'Title must be between 4 and 140 characters.';
  }
  if (form.description.trim().length < 10 || form.description.trim().length > 2500) {
    errors.description = 'Description must be between 10 and 2500 characters.';
  }
  if (form.reporterName.trim().length < 2 || form.reporterName.trim().length > 80) {
    errors.reporterName = 'Reporter name must be between 2 and 80 characters.';
  }
  if (!/^\S+@\S+\.\S+$/.test(form.reporterEmail.trim())) {
    errors.reporterEmail = 'Enter a valid email address.';
  }
  const tagList = form.tags
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);
  if (tagList.length > 6) {
    errors.tags = 'At most 6 tags are allowed.';
  }
  return errors;
}

export function TicketFormModal({ isOpen, initialTicket, onClose, onSubmit }) {
  const isEditing = Boolean(initialTicket);
  const [form, setForm] = useState(INITIAL_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (initialTicket) {
      setForm({
        title: initialTicket.title || '',
        description: initialTicket.description || '',
        category: initialTicket.category || 'bug',
        severity: initialTicket.severity || 'medium',
        status: initialTicket.status || 'open',
        reporterName: initialTicket.reporterName || '',
        reporterEmail: initialTicket.reporterEmail || '',
        assignee: initialTicket.assignee === 'Unassigned' ? '' : initialTicket.assignee || '',
        tags: Array.isArray(initialTicket.tags) ? initialTicket.tags.join(', ') : '',
      });
    } else {
      setForm(INITIAL_FORM);
    }
    setFieldErrors({});
    setSubmitError('');
  }, [isOpen, initialTicket]);

  if (!isOpen) return null;

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const clientErrors = validateClientForm(form);
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      return;
    }

    setSubmitting(true);
    setSubmitError('');

    try {
      await onSubmit({
        title: form.title.trim(),
        description: form.description.trim(),
        category: form.category,
        severity: form.severity,
        status: form.status,
        reporterName: form.reporterName.trim(),
        reporterEmail: form.reporterEmail.trim(),
        assignee: form.assignee.trim() || 'Unassigned',
        tags: form.tags
          .split(',')
          .map((tag) => tag.trim().toLowerCase())
          .filter(Boolean),
      });
    } catch (error) {
      if (Array.isArray(error.details)) {
        const mapped = {};
        for (const item of error.details) {
          if (item.field) mapped[item.field] = item.message;
        }
        setFieldErrors(mapped);
      }
      setSubmitError(error.message || 'Unable to save ticket.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="ticket-modal-title">
      <div className="modal">
        <div className="modal__header">
          <h2 id="ticket-modal-title">{isEditing ? 'Edit Ticket' : 'Create New Ticket'}</h2>
          <button
            type="button"
            className="btn btn--ghost btn--icon"
            onClick={onClose}
            aria-label="Close modal"
          >
            ✕
          </button>
        </div>

        <form className="form" onSubmit={handleSubmit} noValidate>
          {submitError && (
            <div className="alert alert--error" role="alert">
              {submitError}
            </div>
          )}

          <div className="form__field">
            <label htmlFor="ticket-title">Title *</label>
            <input
              id="ticket-title"
              className="input"
              value={form.title}
              onChange={(e) => handleChange('title', e.target.value)}
              placeholder="e.g., Payment webhook returns 502 during checkout"
            />
            {fieldErrors.title && <span className="field-error">{fieldErrors.title}</span>}
          </div>

          <div className="form__field">
            <label htmlFor="ticket-description">Description *</label>
            <textarea
              id="ticket-description"
              className="textarea"
              rows={4}
              value={form.description}
              onChange={(e) => handleChange('description', e.target.value)}
              placeholder="Steps to reproduce, impact, and observed logs..."
            />
            {fieldErrors.description && (
              <span className="field-error">{fieldErrors.description}</span>
            )}
          </div>

          <div className="form__row">
            <div className="form__field">
              <label htmlFor="ticket-category">Category</label>
              <select
                id="ticket-category"
                className="select"
                value={form.category}
                onChange={(e) => handleChange('category', e.target.value)}
              >
                {CATEGORY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="form__field">
              <label htmlFor="ticket-severity">Severity</label>
              <select
                id="ticket-severity"
                className="select"
                value={form.severity}
                onChange={(e) => handleChange('severity', e.target.value)}
              >
                {SEVERITY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="form__field">
              <label htmlFor="ticket-status">Status</label>
              <select
                id="ticket-status"
                className="select"
                value={form.status}
                onChange={(e) => handleChange('status', e.target.value)}
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form__row">
            <div className="form__field">
              <label htmlFor="ticket-reporter-name">Reporter Name *</label>
              <input
                id="ticket-reporter-name"
                className="input"
                value={form.reporterName}
                onChange={(e) => handleChange('reporterName', e.target.value)}
                placeholder="Aarav Mehta"
              />
              {fieldErrors.reporterName && (
                <span className="field-error">{fieldErrors.reporterName}</span>
              )}
            </div>

            <div className="form__field">
              <label htmlFor="ticket-reporter-email">Reporter Email *</label>
              <input
                id="ticket-reporter-email"
                type="email"
                className="input"
                value={form.reporterEmail}
                onChange={(e) => handleChange('reporterEmail', e.target.value)}
                placeholder="aarav@company.com"
              />
              {fieldErrors.reporterEmail && (
                <span className="field-error">{fieldErrors.reporterEmail}</span>
              )}
            </div>
          </div>

          <div className="form__row">
            <div className="form__field">
              <label htmlFor="ticket-assignee">Assignee</label>
              <input
                id="ticket-assignee"
                className="input"
                value={form.assignee}
                onChange={(e) => handleChange('assignee', e.target.value)}
                placeholder="Leave blank for Unassigned"
              />
            </div>

            <div className="form__field">
              <label htmlFor="ticket-tags">Tags (comma-separated, max 6)</label>
              <input
                id="ticket-tags"
                className="input"
                value={form.tags}
                onChange={(e) => handleChange('tags', e.target.value)}
                placeholder="payments, api, prod"
              />
              {fieldErrors.tags && <span className="field-error">{fieldErrors.tags}</span>}
            </div>
          </div>

          <div className="modal__footer">
            <button type="button" className="btn btn--ghost" onClick={onClose} disabled={submitting}>
              Cancel
            </button>
            <button type="submit" className="btn btn--primary" disabled={submitting}>
              {submitting ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Ticket'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
