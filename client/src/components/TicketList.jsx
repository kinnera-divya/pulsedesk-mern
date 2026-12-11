import {
  STATUS_OPTIONS,
  formatLabel,
  formatTimestamp,
} from '../constants/ticketOptions';

export function TicketList({
  tickets,
  pagination,
  loading,
  selectedTicketId,
  onSelectTicket,
  onQuickStatusChange,
  onPageChange,
  onCreateClick,
}) {
  if (loading && tickets.length === 0) {
    return (
      <div className="panel state-box" role="status">
        <div className="spinner" aria-hidden="true" />
        <p>Loading tickets from MongoDB...</p>
      </div>
    );
  }

  if (!loading && tickets.length === 0) {
    return (
      <div className="panel state-box">
        <h3>No matching tickets found</h3>
        <p>Try clearing filters or log a new incident or support ticket.</p>
        <button type="button" className="btn btn--primary" onClick={onCreateClick}>
          Create Ticket
        </button>
      </div>
    );
  }

  return (
    <div className="ticket-list-wrapper">
      <div className="ticket-list" role="list">
        {tickets.map((ticket) => {
          const isSelected = ticket._id === selectedTicketId;
          return (
            <article
              key={ticket._id}
              role="listitem"
              className={`ticket-card ${isSelected ? 'ticket-card--selected' : ''}`}
            >
              <div className="ticket-card__header">
                <div className="ticket-card__badges">
                  <span className={`badge badge--severity-${ticket.severity}`}>
                    {formatLabel(ticket.severity)}
                  </span>
                  <span className="badge badge--category">
                    {formatLabel(ticket.category)}
                  </span>
                  <span className={`badge badge--status-${ticket.status}`}>
                    {formatLabel(ticket.status)}
                  </span>
                </div>

                <div className="ticket-card__quick-status">
                  <label htmlFor={`status-${ticket._id}`} className="sr-only">
                    Change status for {ticket.title}
                  </label>
                  <select
                    id={`status-${ticket._id}`}
                    className="select select--compact"
                    value={ticket.status}
                    onChange={(e) => onQuickStatusChange(ticket._id, e.target.value)}
                  >
                    {STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <button
                type="button"
                className="ticket-card__body-btn"
                onClick={() => onSelectTicket(ticket)}
              >
                <h3 className="ticket-card__title">{ticket.title}</h3>
                <p className="ticket-card__description">{ticket.description}</p>
              </button>

              <div className="ticket-card__footer">
                <div className="ticket-card__meta">
                  <span>Assignee: <strong>{ticket.assignee || 'Unassigned'}</strong></span>
                  <span>Reporter: {ticket.reporterName}</span>
                  <span>Notes: {ticket.notes?.length || 0}</span>
                  <span>Updated {formatTimestamp(ticket.updatedAt || ticket.createdAt)}</span>
                </div>

                {ticket.tags?.length > 0 && (
                  <div className="tag-list">
                    {ticket.tags.map((tag) => (
                      <span key={tag} className="tag">
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {pagination && pagination.totalPages > 1 && (
        <nav className="pagination" aria-label="Ticket list pagination">
          <button
            type="button"
            className="btn btn--ghost"
            disabled={pagination.page <= 1}
            onClick={() => onPageChange(pagination.page - 1)}
          >
            Previous
          </button>
          <span className="pagination__info">
            Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
          </span>
          <button
            type="button"
            className="btn btn--ghost"
            disabled={pagination.page >= pagination.totalPages}
            onClick={() => onPageChange(pagination.page + 1)}
          >
            Next
          </button>
        </nav>
      )}
    </div>
  );
}
