import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, Plus, RefreshCw } from 'lucide-react';
import KpiSummary from './components/KpiSummary.jsx';
import UrgentBanner from './components/UrgentBanner.jsx';
import ApplicationForm from './components/ApplicationForm.jsx';
import ApplicationBoard from './components/ApplicationBoard.jsx';
import {
  createApplication,
  deleteApplication,
  fetchApplications,
  fetchApplicationStats,
  getErrorMessage,
  updateApplication,
} from './services/api.js';

export default function App() {
  const [applications, setApplications] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingApplication, setEditingApplication] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput);
    }, 220);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadData = useCallback(
    async ({ silent = false } = {}) => {
      if (!silent) setLoading(true);
      setError('');

      try {
        const [appsData, statsData] = await Promise.all([
          fetchApplications({
            status: statusFilter,
            type: typeFilter,
            search: debouncedSearch,
          }),
          fetchApplicationStats(),
        ]);
        setApplications(appsData);
        setStats(statsData);
      } catch (err) {
        setError(getErrorMessage(err, 'Unable to load applications from server.'));
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [statusFilter, typeFilter, debouncedSearch]
  );

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleOpenCreate = () => {
    setEditingApplication(null);
    setFormError('');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (application) => {
    setEditingApplication(application);
    setFormError('');
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingApplication(null);
    setFormError('');
  };

  const handleSaveApplication = async (payload) => {
    setSubmitting(true);
    setFormError('');

    try {
      if (editingApplication?._id) {
        await updateApplication(editingApplication._id, payload);
      } else {
        await createApplication(payload);
      }
      handleCloseModal();
      await loadData({ silent: true });
    } catch (err) {
      setFormError(getErrorMessage(err, 'Failed to save application.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleInlineStatusChange = async (id, nextStatus) => {
    setError('');
    try {
      await updateApplication(id, { status: nextStatus });
      await loadData({ silent: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to update application stage.'));
    }
  };

  const handleDeleteApplication = async (id) => {
    setError('');
    try {
      await deleteApplication(id);
      await loadData({ silent: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to delete application.'));
    }
  };

  const handleClearFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setTypeFilter('All');
    setStatusFilter('All');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Bar */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 py-4 sm:px-6 lg:px-8">
          <a
            href="/"
            className="text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            TrackWise
          </a>

          <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex">
            <a
              href="#overview"
              className="transition-colors hover:text-slate-900 whitespace-nowrap shrink-0"
            >
              Overview
            </a>
            <a
              href="#pipeline"
              className="transition-colors hover:text-slate-900 whitespace-nowrap shrink-0"
            >
              Pipeline
            </a>
            <button
              type="button"
              onClick={() => setStatusFilter('Interview')}
              className="transition-colors hover:text-slate-900 whitespace-nowrap shrink-0"
            >
              Interviews
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('Offer')}
              className="transition-colors hover:text-slate-900 whitespace-nowrap shrink-0"
            >
              Offers
            </button>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={handleOpenCreate}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Application
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <div id="overview" className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900 text-balance">
              Job &amp; Internship Application CRM
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Monitor stage conversions, prioritize 48-hour deadlines, and keep prep notes organized.
            </p>
          </div>
        </div>

        {/* Error Banner */}
        {error && (
          <div
            role="alert"
            className="flex flex-col items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 sm:flex-row sm:items-center"
          >
            <div className="flex items-center gap-2.5">
              <AlertCircle className="h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => loadData()}
              className="inline-flex items-center gap-1.5 rounded-md border border-red-300 bg-white px-3 py-1.5 text-xs font-medium text-red-700 transition-colors hover:bg-red-50 whitespace-nowrap shrink-0"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Retry
            </button>
          </div>
        )}

        {/* KPI Cards */}
        <KpiSummary stats={stats} loading={loading} />

        {/* 48h Urgent Deadlines Alert Banner */}
        <UrgentBanner
          urgentApplications={stats?.urgentApplications}
          onSelectApplication={handleOpenEdit}
        />

        {/* Filterable Pipeline Table / Cards */}
        <div id="pipeline">
          <ApplicationBoard
            applications={applications}
            stats={stats}
            loading={loading}
            searchQuery={searchInput}
            onSearchChange={setSearchInput}
            typeFilter={typeFilter}
            onTypeFilterChange={setTypeFilter}
            statusFilter={statusFilter}
            onStatusFilterChange={setStatusFilter}
            onStatusChange={handleInlineStatusChange}
            onEdit={handleOpenEdit}
            onDelete={handleDeleteApplication}
            onAddNew={handleOpenCreate}
            onClearFilters={handleClearFilters}
          />
        </div>
      </main>

      {/* Add / Edit Modal */}
      <ApplicationForm
        isOpen={isModalOpen}
        initialData={editingApplication}
        onClose={handleCloseModal}
        onSubmit={handleSaveApplication}
        submitting={submitting}
        serverError={formError}
      />
    </div>
  );
}
