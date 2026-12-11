import { useEffect, useState } from 'react';
import {
  STATUS_OPTIONS,
  formatLabel,
  formatTimestamp,
} from '../constants/ticketOptions';

export function TicketDetailDrawer({
  ticket,
  onClose,
  onEdit,
  onUpdateField,
  onAddNote,
  onDelete,
}) {
  const [noteAuthor, setNoteAuthor] = useState('');
  const [noteMessage, setNoteMessage] = useState('');
  const [noteError, setNoteError] = useState('');
  const [submittingNote, setSubmittingNote] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    setConfirmingDelete(false);
    setNoteError('');
    setNoteMessage('');
  }, [ticket?._id]);

  if (!ticket) return null;

  const handleNoteSubmit = async (e) => {
    e.preventDefault();
    if (noteAuthor.trim().length < 2) {
      setNoteError('Author name must be at least 2 characters.');
      return;
    }
    if (noteMessage.trim().length < 3) {
      setNoteError('Note message must be at least 3 characters.');
      return;
    }

    setSubmittingNote(true);
    setNoteError('');
    try {
      await onAddNote(ticket._id, {
        author: noteAuthor.trim(),
        message: noteMessage.trim(),
      });
      setNoteMessage('');
    } catch (error) {
      setNoteError(error.message || 'Failed to add note.');
    } finally {
      setSubmittingNote(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await onDelete(ticket._id);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <aside className="panel detail-drawer" aria-label="Selected ticket details">
      <div className="detail-drawer__header">
        <div className="ticket-card__badges">
          <span className={`badge badge--severity-${ticket.severity}`}>
            {formatLabel(ticket.severity)}
          </span>
          <span className="badge badge--category">{formatLabel(ticket.category)}</span>
        </div>
        <div className="detail-drawer__actions">
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => onEdit(ticket)}>
            Edit
          </button>
          <button
            type="button"
            className="btn btn--ghost btn--icon"
            onClick={onClose}
            aria-label="Close ticket details"
          >
            ✕
          </button>
        </div>
      </div>

      <h2 className="detail-drawer__title">{ticket.title}</h2>
      <p className="detail-drawer__description">{ticket.description}</p>

      <div className="detail-meta-grid">
        <div>
          <span className="detail-meta-grid__label">Status</span>
          <select
            aria-label="Ticket status"
            className="select select--compact"
            value={ticket.status}
            onChange={(e) => onUpdateField(ticket._id, { status: e.target.value })}
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <span className="detail-meta-grid__label">Assignee</span>
          <strong>{ticket.assignee || 'Unassigned'}</strong>
        </div>

        <div>
          <span className="detail-meta-grid__label">Reporter</span>
          <span>
            {ticket.reporterName} ({ticket.reporterEmail})
          </span>
        </div>

        <div>
          <span className="detail-meta-grid__label">Created</span>
          <span>{formatTimestamp(ticket.createdAt)}</span>
        </div>

        {ticket.resolvedAt && (
          <div>
            <span className="detail-meta-grid__label">Resolved</span>
            <span>{formatTimestamp(ticket.resolvedAt)}</span>
          </div>
        )}
      </div>

      {ticket.tags?.length > 0 && (
        <div className="tag-list detail-drawer__tags">
          {ticket.tags.map((tag) => (
            <span key={tag} className="tag">
              #{tag}
            </span>
          ))}
        </div>
      )}

      <hr className="divider" />

      <section aria-label="Investigation notes">
        <h3 className="section-subtitle">Investigation Notes ({ticket.notes?.length || 0})</h3>

        {ticket.notes?.length > 0 ? (
          <ul className="notes-list">
            {ticket.notes.map((note, idx) => (
              <li key={note._id || `${note.author}-${idx}`} className="note-item">
                <div className="note-item__header">
                  <strong>{note.author}</strong>
                  <span>{formatTimestamp(note.createdAt)}</span>
                </div>
                <p>{note.message}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted-text">No investigation notes logged yet.</p>
        )}

        <form className="note-form" onSubmit={handleNoteSubmit}>
          {noteError && (
            <div className="alert alert--error" role="alert">
              {noteError}
            </div>
          )}
          <input
            type="text"
            className="input"
            placeholder="Your name"
            value={noteAuthor}
            onChange={(e) => setNoteAuthor(e.target.value)}
            aria-label="Note author"
          />
          <textarea
            className="textarea"
            rows={2}
            placeholder="Add triage update or root-cause note..."
            value={noteMessage}
            onChange={(e) => setNoteMessage(e.target.value)}
            aria-label="Note message"
          />
          <button type="submit" className="btn btn--secondary" disabled={submittingNote}>
            {submittingNote ? 'Posting...' : 'Add Note'}
          </button>
        </form>
      </section>

      <hr className="divider" />

      <div className="danger-zone">
        {!confirmingDelete ? (
          <button
            type="button"
            className="btn btn--danger-outline"
            onClick={() => setConfirmingDelete(true)}
          >
            Delete Ticket
          </button>
        ) : (
          <div className="confirm-delete">
            <span>Permanently delete this ticket?</span>
            <div className="confirm-delete__buttons">
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={() => setConfirmingDelete(false)}
                disabled={deleting}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn--danger btn--sm"
                onClick={handleDelete}
                disabled={deleting}
              >
                {deleting ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
