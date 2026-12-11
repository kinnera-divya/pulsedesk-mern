import { useCallback, useEffect, useState } from 'react';
import {
  addTicketNote,
  createTicket,
  deleteTicket,
  fetchTicketStats,
  fetchTickets,
  updateTicket,
} from './api/ticketsApi';
import { FilterToolbar } from './components/FilterToolbar';
import { StatsBar } from './components/StatsBar';
import { TicketDetailDrawer } from './components/TicketDetailDrawer';
import { TicketFormModal } from './components/TicketFormModal';
import { TicketList } from './components/TicketList';
import { Toast } from './components/Toast';

const DEFAULT_FILTERS = {
  search: '',
  status: '',
  severity: '',
  category: '',
  sort: 'newest',
  page: 1,
  limit: 8,
};

export default function App() {
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [tickets, setTickets] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [modalState, setModalState] = useState({ isOpen: false, ticket: null });
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(filters.search);
    }, 250);
    return () => clearTimeout(timer);
  }, [filters.search]);

  const loadDashboardData = useCallback(
    async (signal) => {
      setLoading(true);
      setError('');
      try {
        const [listData, statsData] = await Promise.all([
          fetchTickets(
            {
              page: filters.page,
              limit: filters.limit,
              status: filters.status,
              severity: filters.severity,
              category: filters.category,
              sort: filters.sort,
              search: debouncedSearch,
            },
            signal
          ),
          fetchTicketStats(signal),
        ]);

        setTickets(listData.items);
        setPagination(listData.pagination);
        setStats(statsData);
        setSelectedTicket((prev) => {
          if (!prev) return null;
          return listData.items.find((item) => item._id === prev._id) || prev;
        });
      } catch (err) {
        if (err.name === 'AbortError') return;
        setError(err.message || 'Failed to load tickets from the backend API.');
      } finally {
        setLoading(false);
      }
    },
    [
      filters.page,
      filters.limit,
      filters.status,
      filters.severity,
      filters.category,
      filters.sort,
      debouncedSearch,
    ]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadDashboardData(controller.signal);
    return () => controller.abort();
  }, [loadDashboardData]);

  const handleFilterChange = (field, value) => {
    setFilters((prev) => ({
      ...prev,
      [field]: value,
      page: 1,
    }));
  };

  const handleResetFilters = () => {
    setFilters(DEFAULT_FILTERS);
  };

  const handleSaveTicket = async (payload) => {
    if (modalState.ticket) {
      const updated = await updateTicket(modalState.ticket._id, payload);
      setSelectedTicket(updated);
      showToast('Ticket updated successfully.');
    } else {
      const created = await createTicket(payload);
      setSelectedTicket(created);
      showToast('Ticket created successfully.');
    }
    setModalState({ isOpen: false, ticket: null });
    await loadDashboardData();
  };

  const handleQuickStatusChange = async (ticketId, nextStatus) => {
    try {
      const updated = await updateTicket(ticketId, { status: nextStatus });
      if (selectedTicket?._id === ticketId) {
        setSelectedTicket(updated);
      }
      showToast(`Status updated to ${nextStatus}.`);
      await loadDashboardData();
    } catch (err) {
      showToast(err.message || 'Could not update status.', 'error');
    }
  };

  const handleUpdateField = async (ticketId, patch) => {
    try {
      const updated = await updateTicket(ticketId, patch);
      setSelectedTicket(updated);
      showToast('Ticket updated.');
      await loadDashboardData();
    } catch (err) {
      showToast(err.message || 'Update failed.', 'error');
    }
  };

  const handleAddNote = async (ticketId, notePayload) => {
    const updated = await addTicketNote(ticketId, notePayload);
    setSelectedTicket(updated);
    showToast('Investigation note added.');
    await loadDashboardData();
  };

  const handleDeleteTicket = async (ticketId) => {
    try {
      await deleteTicket(ticketId);
      setSelectedTicket(null);
      showToast('Ticket deleted.');
      await loadDashboardData();
    } catch (err) {
      showToast(err.message || 'Could not delete ticket.', 'error');
    }
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar__inner">
          <div>
            <h1 className="topbar__title">PulseDesk</h1>
            <p className="topbar__subtitle">
              Engineering Incident &amp; Support Ticket Triage Workspace
            </p>
          </div>
          <button
            type="button"
            className="btn btn--ghost"
            onClick={() => loadDashboardData()}
            disabled={loading}
          >
            Refresh
          </button>
        </div>
      </header>

      <main className="main-container">
        <StatsBar stats={stats} loading={loading} />

        <FilterToolbar
          filters={filters}
          onFilterChange={handleFilterChange}
          onResetFilters={handleResetFilters}
          onCreateClick={() => setModalState({ isOpen: true, ticket: null })}
        />

        {error && (
          <div className="alert alert--error" role="alert">
            <span>{error}</span>
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={() => loadDashboardData()}
            >
              Retry
            </button>
          </div>
        )}

        <div className={`workspace-grid ${selectedTicket ? 'workspace-grid--with-detail' : ''}`}>
          <TicketList
            tickets={tickets}
            pagination={pagination}
            loading={loading}
            selectedTicketId={selectedTicket?._id}
            onSelectTicket={setSelectedTicket}
            onQuickStatusChange={handleQuickStatusChange}
            onPageChange={(page) => setFilters((prev) => ({ ...prev, page }))}
            onCreateClick={() => setModalState({ isOpen: true, ticket: null })}
          />

          <TicketDetailDrawer
            ticket={selectedTicket}
            onClose={() => setSelectedTicket(null)}
            onEdit={(ticket) => setModalState({ isOpen: true, ticket })}
            onUpdateField={handleUpdateField}
            onAddNote={handleAddNote}
            onDelete={handleDeleteTicket}
          />
        </div>
      </main>

      <TicketFormModal
        isOpen={modalState.isOpen}
        initialTicket={modalState.ticket}
        onClose={() => setModalState({ isOpen: false, ticket: null })}
        onSubmit={handleSaveTicket}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
