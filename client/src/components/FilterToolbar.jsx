import {
  CATEGORY_OPTIONS,
  SEVERITY_OPTIONS,
  SORT_OPTIONS,
  STATUS_OPTIONS,
} from '../constants/ticketOptions';

export function FilterToolbar({
  filters,
  onFilterChange,
  onResetFilters,
  onCreateClick,
}) {
  const hasActiveFilters = Boolean(
    filters.search ||
      filters.status ||
      filters.severity ||
      filters.category ||
      filters.sort !== 'newest'
  );

  return (
    <section className="toolbar" aria-label="Search and filter tickets">
      <div className="toolbar__row">
        <div className="toolbar__search">
          <label htmlFor="ticket-search" className="sr-only">
            Search tickets
          </label>
          <input
            id="ticket-search"
            type="search"
            className="input"
            placeholder="Search title, description, assignee, or tag..."
            value={filters.search}
            onChange={(e) => onFilterChange('search', e.target.value)}
          />
        </div>

        <div className="toolbar__selects">
          <select
            aria-label="Filter by status"
            className="select"
            value={filters.status}
            onChange={(e) => onFilterChange('status', e.target.value)}
          >
            <option value="">All statuses</option>
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by severity"
            className="select"
            value={filters.severity}
            onChange={(e) => onFilterChange('severity', e.target.value)}
          >
            <option value="">All severities</option>
            {SEVERITY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by category"
            className="select"
            value={filters.category}
            onChange={(e) => onFilterChange('category', e.target.value)}
          >
            <option value="">All categories</option>
            {CATEGORY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Sort tickets"
            className="select"
            value={filters.sort}
            onChange={(e) => onFilterChange('sort', e.target.value)}
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="toolbar__actions">
          {hasActiveFilters && (
            <button
              type="button"
              className="btn btn--ghost"
              onClick={onResetFilters}
            >
              Reset
            </button>
          )}
          <button
            type="button"
            className="btn btn--primary"
            onClick={onCreateClick}
          >
            + New Ticket
          </button>
        </div>
      </div>
    </section>
  );
}
