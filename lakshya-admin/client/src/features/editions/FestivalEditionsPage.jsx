import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import {
  HiOutlineCollection,
  HiOutlinePlusCircle,
  HiOutlineDuplicate,
  HiOutlineCheckCircle,
  HiOutlineExclamation,
  HiOutlineClock,
  HiOutlineRefresh,
  HiOutlineShieldCheck,
  HiOutlineX,
} from 'react-icons/hi';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useEdition } from '../../context/EditionContext';
import { ErrorState, LoadingState } from '../../components/feedback/States';

const STATUS_BADGE = {
  ACTIVE: 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200',
  READY: 'border-sky-300/40 bg-sky-400/15 text-sky-100',
  DRAFT: 'border-amber-400/40 bg-amber-500/15 text-amber-200',
  CLOSED: 'border-slate-400/35 bg-slate-500/15 text-slate-300',
  ARCHIVED: 'border-slate-500/35 bg-slate-600/15 text-slate-400',
};

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'configuration', label: 'Configuration' },
  { id: 'events', label: 'Events' },
  { id: 'readiness', label: 'Readiness' },
  { id: 'activity', label: 'Activity' },
];

export default function FestivalEditionsPage() {
  const { user } = useAuth();
  const { editions, selectedEditionId, selectEdition, refreshEditions } = useEdition();
  const isSuperadmin = user?.role === 'superadmin';

  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [focusedId, setFocusedId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');
  const [activeTab, setActiveTab] = useState('overview');

  // Create modal
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    name: '',
    slug: '',
    editionLabel: '',
    description: '',
    festivalStartDate: '',
    festivalEndDate: '',
    venueName: 'L. D. College of Engineering',
    venueCity: 'Ahmedabad, Gujarat',
    timezone: 'Asia/Kolkata',
  });
  const [creating, setCreating] = useState(false);

  // Configuration edit
  const [configForm, setConfigForm] = useState(null);
  const [savingConfig, setSavingConfig] = useState(false);

  // Lifecycle modal
  const [lifecycleTarget, setLifecycleTarget] = useState(null);
  const [handoverConfirmed, setHandoverConfirmed] = useState(false);
  const [transitioning, setTransitioning] = useState(false);

  // Clone modal
  const [cloneOpen, setCloneOpen] = useState(false);
  const [cloneForm, setCloneForm] = useState({
    name: '',
    slug: '',
    editionLabel: '',
    festivalStartDate: '',
    festivalEndDate: '',
    categories: ['events', 'fees', 'registration_forms', 'branding'],
  });
  const [clonePreview, setClonePreview] = useState(null);
  const [cloneBusy, setCloneBusy] = useState(false);
  const [cloneIdempotencyKey, setCloneIdempotencyKey] = useState('');

  const filteredEditions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return editions.filter((ed) => {
      if (statusFilter !== 'ALL' && ed.status !== statusFilter) return false;
      if (
        q &&
        !ed.name?.toLowerCase().includes(q) &&
        !ed.slug?.toLowerCase().includes(q) &&
        !ed.editionLabel?.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [editions, statusFilter, search]);

  useEffect(() => {
    if (!focusedId && editions.length > 0) {
      setFocusedId(selectedEditionId || editions[0]._id);
    }
  }, [editions, focusedId, selectedEditionId]);

  const loadDetail = useCallback(async (id) => {
    if (!id) {
      setDetail(null);
      return;
    }
    setDetailLoading(true);
    setDetailError('');
    try {
      const res = await api.get(`/editions/${id}`);
      const d = res.data?.data || null;
      setDetail(d);
      if (d?.edition) {
        setConfigForm({
          name: d.edition.name || '',
          editionLabel: d.edition.editionLabel || '',
          description: d.edition.description || '',
          festivalStartDate: d.edition.festivalStartDate
            ? d.edition.festivalStartDate.slice(0, 10)
            : '',
          festivalEndDate: d.edition.festivalEndDate
            ? d.edition.festivalEndDate.slice(0, 10)
            : '',
          venueName: d.edition.venue?.name || '',
          venueCity: d.edition.venue?.city || '',
          timezone: d.edition.timezone || 'Asia/Kolkata',
        });
      }
    } catch (err) {
      setDetailError(err.response?.data?.message || err.message || 'Failed to load edition detail.');
    } finally {
      setDetailLoading(false);
    }
  }, []);

  useEffect(() => {
    if (focusedId) loadDetail(focusedId);
  }, [focusedId, loadDetail]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await api.post('/editions', {
        name: createForm.name,
        slug: createForm.slug,
        editionLabel: createForm.editionLabel,
        description: createForm.description,
        festivalStartDate: createForm.festivalStartDate || null,
        festivalEndDate: createForm.festivalEndDate || null,
        timezone: createForm.timezone,
        venue: { name: createForm.venueName, city: createForm.venueCity },
      });
      toast.success('Draft edition created.');
      setCreateOpen(false);
      setCreateForm({
        name: '',
        slug: '',
        editionLabel: '',
        description: '',
        festivalStartDate: '',
        festivalEndDate: '',
        venueName: 'L. D. College of Engineering',
        venueCity: 'Ahmedabad, Gujarat',
        timezone: 'Asia/Kolkata',
      });
      await refreshEditions();
      if (res.data?.data?._id) setFocusedId(res.data.data._id);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create edition.');
    } finally {
      setCreating(false);
    }
  };

  const handleSaveConfig = async (e) => {
    e.preventDefault();
    if (!detail?.edition?._id || !configForm) return;
    setSavingConfig(true);
    try {
      await api.patch(`/editions/${detail.edition._id}`, {
        name: configForm.name,
        editionLabel: configForm.editionLabel,
        description: configForm.description,
        festivalStartDate: configForm.festivalStartDate || null,
        festivalEndDate: configForm.festivalEndDate || null,
        timezone: configForm.timezone,
        venue: { name: configForm.venueName, city: configForm.venueCity },
      });
      toast.success('Edition configuration updated.');
      await Promise.all([refreshEditions(), loadDetail(detail.edition._id)]);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save configuration.');
    } finally {
      setSavingConfig(false);
    }
  };

  const handleLifecycleSubmit = async () => {
    if (!detail?.edition?._id || !lifecycleTarget) return;
    setTransitioning(true);
    try {
      await api.post(`/editions/${detail.edition._id}/lifecycle`, {
        targetStatus: lifecycleTarget,
        handoverPolicy: handoverConfirmed ? 'close_existing' : undefined,
      });
      toast.success(`Edition transitioned to ${lifecycleTarget}.`);
      setLifecycleTarget(null);
      setHandoverConfirmed(false);
      await Promise.all([refreshEditions(), loadDetail(detail.edition._id)]);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Lifecycle transition failed.');
    } finally {
      setTransitioning(false);
    }
  };

  const openCloneModal = () => {
    const src = detail?.edition;
    setClonePreview(null);
    setCloneIdempotencyKey(`clone-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
    setCloneForm({
      name: src ? `${src.name} Copy` : '',
      slug: src ? `${src.slug}-copy` : '',
      editionLabel: '',
      festivalStartDate: '',
      festivalEndDate: '',
      categories: ['events', 'fees', 'registration_forms', 'branding'],
    });
    setCloneOpen(true);
  };

  const handleClonePreview = async () => {
    if (!detail?.edition?._id) return;
    setCloneBusy(true);
    try {
      const res = await api.post(`/editions/${detail.edition._id}/clone/preview`, cloneForm);
      setClonePreview(res.data?.data || null);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to generate clone preview.');
    } finally {
      setCloneBusy(false);
    }
  };

  const handleCloneExecute = async () => {
    if (!detail?.edition?._id || !clonePreview) return;
    setCloneBusy(true);
    try {
      const res = await api.post(`/editions/${detail.edition._id}/clone`, {
        ...cloneForm,
        previewHash: clonePreview.previewHash,
        idempotencyKey: cloneIdempotencyKey,
      });
      const created = res.data?.data?.edition;
      toast.success(`Cloned draft edition "${created?.name || cloneForm.name}".`);
      setCloneOpen(false);
      await refreshEditions();
      if (created?._id) setFocusedId(created._id);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Clone failed.');
    } finally {
      setCloneBusy(false);
    }
  };

  const edition = detail?.edition;
  const activeOther = editions.find(
    (e) => e.isActiveOperational && edition && String(e._id) !== String(edition._id)
  );

  return (
    <div className="space-y-5">
      {/* Header Bar */}
      <div className="ti-glass-primary p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <HiOutlineCollection className="w-5 h-5 text-sky-300" />
            <h1 className="text-xl sm:text-2xl font-bold text-white">Festival Editions</h1>
          </div>
          <p className="text-xs sm:text-sm text-sky-100/75 mt-1">
            Manage historical, active operational, and draft festival editions with isolated configuration.
          </p>
        </div>

        {isSuperadmin && (
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-sky-300/40 bg-sky-400/20 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-400/30 transition-colors"
          >
            <HiOutlinePlusCircle className="w-4 h-4" />
            New Draft Edition
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="ti-glass-data p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {['ALL', 'ACTIVE', 'READY', 'DRAFT', 'CLOSED', 'ARCHIVED'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold border transition-colors ${
                statusFilter === st
                  ? 'border-sky-300/50 bg-sky-400/25 text-white'
                  : 'border-sky-300/15 bg-slate-950/40 text-slate-400 hover:text-sky-100'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search editions by name or slug..."
          aria-label="Search editions"
          className="ti-input px-3 py-1.5 text-xs w-full md:w-64"
        />
      </div>

      {/* Master-Detail Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left List */}
        <div className="lg:col-span-4 space-y-2.5">
          {filteredEditions.length === 0 ? (
            <div className="ti-glass-data p-6 text-center text-xs text-slate-400">
              No festival editions match the current filter.
            </div>
          ) : (
            filteredEditions.map((ed) => {
              const isFocused = String(ed._id) === String(focusedId);
              const isContext = String(ed._id) === String(selectedEditionId);
              return (
                <button
                  key={ed._id}
                  type="button"
                  onClick={() => setFocusedId(ed._id)}
                  className={`w-full text-left rounded-2xl border p-4 transition-all ${
                    isFocused
                      ? 'ti-glass-analytics border-sky-300/55'
                      : 'ti-glass-data border-sky-300/15 hover:border-sky-300/35'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-white">{ed.name}</p>
                      <p className="truncate text-[11px] text-slate-400">{ed.slug}</p>
                    </div>
                    <span
                      className={`rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase shrink-0 ${
                        STATUS_BADGE[ed.status] || STATUS_BADGE.DRAFT
                      }`}
                    >
                      {ed.status}
                    </span>
                  </div>
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                    <span>
                      {ed.operationalEventCount ?? 0} live • {ed.stagedEventCount ?? 0} staged
                    </span>
                    <div className="flex items-center gap-1.5">
                      {ed.isActiveOperational && (
                        <span className="text-emerald-300 font-semibold">Active</span>
                      )}
                      {isContext && (
                        <span className="rounded bg-sky-400/20 px-1.5 py-0.5 text-[10px] text-sky-200 font-semibold">
                          Selected
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Right Detail Workspace */}
        <div className="lg:col-span-8">
          {detailLoading ? (
            <LoadingState label="Loading edition workspace..." />
          ) : detailError ? (
            <ErrorState title="Unable to load edition" message={detailError} onRetry={() => loadDetail(focusedId)} />
          ) : !edition ? (
            <div className="ti-glass-data p-8 text-center text-xs text-slate-400">
              Select an edition or create a new draft edition to inspect its configuration, readiness, and activity.
            </div>
          ) : (
            <div className="ti-glass-analytics p-5 sm:p-6 space-y-5">
              {/* Detail Header + Actions */}
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-sky-300/15">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg sm:text-xl font-bold text-white">{edition.name}</h2>
                    <span
                      className={`rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase ${
                        STATUS_BADGE[edition.status] || STATUS_BADGE.DRAFT
                      }`}
                    >
                      {edition.status}
                    </span>
                    {edition.isActiveOperational && (
                      <span className="rounded-md border border-emerald-400/40 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-200">
                        Active Operational
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    Slug: <code>{edition.slug}</code> • Timezone: {edition.timezone} • Config v
                    {edition.configVersion || 1}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      selectEdition(edition._id);
                      toast.success(`Switched context to ${edition.name}`);
                    }}
                    className="rounded-xl border border-sky-300/30 bg-sky-400/10 px-3 py-1.5 text-xs font-semibold text-sky-100 hover:bg-sky-400/20"
                  >
                    Switch Context Here
                  </button>

                  {isSuperadmin && (
                    <button
                      type="button"
                      onClick={openCloneModal}
                      className="inline-flex items-center gap-1 rounded-xl border border-sky-300/30 bg-slate-900/70 px-3 py-1.5 text-xs font-semibold text-sky-100 hover:bg-slate-800"
                    >
                      <HiOutlineDuplicate className="w-3.5 h-3.5" />
                      Clone
                    </button>
                  )}
                </div>
              </div>

              {/* Tabs */}
              <div className="flex flex-wrap items-center gap-1.5 border-b border-sky-300/15 pb-3">
                {TABS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                      activeTab === tab.id
                        ? 'bg-sky-400/25 text-white border border-sky-300/40'
                        : 'text-slate-400 hover:text-sky-100'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Tab Content */}
              {activeTab === 'overview' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div className="rounded-xl border border-sky-300/15 bg-slate-950/40 p-3.5">
                      <span className="text-slate-400 block">Festival Window</span>
                      <span className="font-semibold text-white mt-1 block">
                        {edition.festivalStartDate
                          ? `${edition.festivalStartDate.slice(0, 10)} → ${
                              edition.festivalEndDate?.slice(0, 10) || 'TBD'
                            }`
                          : 'Not scheduled'}
                      </span>
                    </div>
                    <div className="rounded-xl border border-sky-300/15 bg-slate-950/40 p-3.5">
                      <span className="text-slate-400 block">Venue</span>
                      <span className="font-semibold text-white mt-1 block">
                        {edition.venue?.name || 'Not set'}
                      </span>
                    </div>
                    <div className="rounded-xl border border-sky-300/15 bg-slate-950/40 p-3.5">
                      <span className="text-slate-400 block">Public Sync Status</span>
                      <span className="font-semibold text-amber-300 mt-1 block">
                        {detail.publicSyncSupported ? 'Synced' : 'Admin-Only (Public Read-Only)'}
                      </span>
                    </div>
                  </div>

                  {/* Permission-aware Lifecycle Actions */}
                  {isSuperadmin && (
                    <div className="rounded-2xl border border-sky-300/20 bg-slate-950/45 p-4 space-y-3">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-sky-200">
                        Lifecycle Transitions
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {edition.status === 'DRAFT' && (
                          <button
                            type="button"
                            onClick={() => setLifecycleTarget('READY')}
                            className="rounded-xl border border-sky-300/40 bg-sky-400/20 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-400/30"
                          >
                            Mark Ready
                          </button>
                        )}
                        {edition.status === 'READY' && (
                          <>
                            <button
                              type="button"
                              onClick={() => setLifecycleTarget('DRAFT')}
                              className="rounded-xl border border-amber-400/35 bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/25"
                            >
                              Return to Draft
                            </button>
                            <button
                              type="button"
                              onClick={() => setLifecycleTarget('ACTIVE')}
                              className="rounded-xl border border-emerald-400/40 bg-emerald-500/20 px-3 py-1.5 text-xs font-semibold text-emerald-100 hover:bg-emerald-500/30"
                            >
                              Activate Edition
                            </button>
                          </>
                        )}
                        {edition.status === 'ACTIVE' && (
                          <button
                            type="button"
                            onClick={() => setLifecycleTarget('CLOSED')}
                            className="rounded-xl border border-rose-400/35 bg-rose-500/15 px-3 py-1.5 text-xs font-semibold text-rose-200 hover:bg-rose-500/25"
                          >
                            Close Edition
                          </button>
                        )}
                        {edition.status === 'CLOSED' && (
                          <button
                            type="button"
                            onClick={() => setLifecycleTarget('ARCHIVED')}
                            className="rounded-xl border border-slate-400/35 bg-slate-500/20 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-500/30"
                          >
                            Archive Edition
                          </button>
                        )}
                        {edition.status === 'ARCHIVED' && (
                          <span className="text-xs text-slate-400">
                            Archived editions are immutable and protected for historical reporting.
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'configuration' && configForm && (
                <form onSubmit={handleSaveConfig} className="space-y-4 text-xs">
                  {edition.status === 'ARCHIVED' && (
                    <div className="rounded-xl border border-amber-400/35 bg-amber-500/10 p-3 text-amber-200">
                      This edition is ARCHIVED. Configuration edits are disabled.
                    </div>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="space-y-1 block">
                      <span className="text-slate-300 font-semibold">Edition Name</span>
                      <input
                        type="text"
                        value={configForm.name}
                        onChange={(e) => setConfigForm({ ...configForm, name: e.target.value })}
                        disabled={!isSuperadmin || edition.status === 'ARCHIVED'}
                        className="ti-input w-full px-3 py-2"
                        required
                      />
                    </label>
                    <label className="space-y-1 block">
                      <span className="text-slate-300 font-semibold">Edition Label</span>
                      <input
                        type="text"
                        value={configForm.editionLabel}
                        onChange={(e) =>
                          setConfigForm({ ...configForm, editionLabel: e.target.value })
                        }
                        disabled={!isSuperadmin || edition.status === 'ARCHIVED'}
                        className="ti-input w-full px-3 py-2"
                      />
                    </label>
                    <label className="space-y-1 block">
                      <span className="text-slate-300 font-semibold">Festival Start Date</span>
                      <input
                        type="date"
                        value={configForm.festivalStartDate}
                        onChange={(e) =>
                          setConfigForm({ ...configForm, festivalStartDate: e.target.value })
                        }
                        disabled={!isSuperadmin || edition.status === 'ARCHIVED'}
                        className="ti-input w-full px-3 py-2"
                      />
                    </label>
                    <label className="space-y-1 block">
                      <span className="text-slate-300 font-semibold">Festival End Date</span>
                      <input
                        type="date"
                        value={configForm.festivalEndDate}
                        onChange={(e) =>
                          setConfigForm({ ...configForm, festivalEndDate: e.target.value })
                        }
                        disabled={!isSuperadmin || edition.status === 'ARCHIVED'}
                        className="ti-input w-full px-3 py-2"
                      />
                    </label>
                    <label className="space-y-1 block">
                      <span className="text-slate-300 font-semibold">Venue Name</span>
                      <input
                        type="text"
                        value={configForm.venueName}
                        onChange={(e) =>
                          setConfigForm({ ...configForm, venueName: e.target.value })
                        }
                        disabled={!isSuperadmin || edition.status === 'ARCHIVED'}
                        className="ti-input w-full px-3 py-2"
                      />
                    </label>
                    <label className="space-y-1 block">
                      <span className="text-slate-300 font-semibold">Timezone</span>
                      <input
                        type="text"
                        value={configForm.timezone}
                        onChange={(e) =>
                          setConfigForm({ ...configForm, timezone: e.target.value })
                        }
                        disabled={!isSuperadmin || edition.status === 'ARCHIVED'}
                        className="ti-input w-full px-3 py-2"
                      />
                    </label>
                  </div>
                  {isSuperadmin && edition.status !== 'ARCHIVED' && (
                    <button
                      type="submit"
                      disabled={savingConfig}
                      className="rounded-xl border border-sky-300/40 bg-sky-400/20 px-4 py-2 font-semibold text-white hover:bg-sky-400/30 disabled:opacity-50"
                    >
                      {savingConfig ? 'Saving...' : 'Save Configuration'}
                    </button>
                  )}
                </form>
              )}

              {activeTab === 'events' && (
                <div className="space-y-4 text-xs">
                  <div>
                    <h4 className="font-bold text-white mb-2">
                      Operational Events ({detail.operationalEvents?.length || 0})
                    </h4>
                    {(detail.operationalEvents || []).length === 0 ? (
                      <p className="text-slate-400">No operational events attributed to this edition.</p>
                    ) : (
                      <div className="space-y-2">
                        {detail.operationalEvents.map((ev) => (
                          <div
                            key={ev._id}
                            className="rounded-xl border border-sky-300/15 bg-slate-950/40 p-3 flex items-center justify-between"
                          >
                            <div>
                              <span className="font-semibold text-white">{ev.title}</span>
                              <span className="text-slate-400 ml-2">({ev.eventType})</span>
                            </div>
                            <span className="text-sky-200">Cap: {ev.capacity}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div>
                    <h4 className="font-bold text-white mb-2">
                      Isolated Staged Events ({detail.stagedEvents?.length || 0})
                    </h4>
                    {(detail.stagedEvents || []).length === 0 ? (
                      <p className="text-slate-400">No staged events in this edition.</p>
                    ) : (
                      <div className="space-y-2">
                        {detail.stagedEvents.map((ev) => (
                          <div
                            key={ev._id || ev.slug}
                            className="rounded-xl border border-amber-300/20 bg-amber-500/5 p-3 flex items-center justify-between"
                          >
                            <div>
                              <span className="font-semibold text-white">{ev.title}</span>
                              <span className="text-slate-400 ml-2">({ev.slug})</span>
                            </div>
                            <span className="text-amber-200">
                              {ev.isPaid ? `INR ${ev.registrationFee}` : 'Free'}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {activeTab === 'readiness' && (
                <div className="space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-300">
                      Blockers: <strong className="text-rose-300">{detail.readiness?.blockersCount ?? 0}</strong> • Warnings:{' '}
                      <strong className="text-amber-300">{detail.readiness?.warningsCount ?? 0}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => loadDetail(edition._id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-sky-300/25 px-2.5 py-1 text-sky-200 hover:bg-sky-400/15"
                    >
                      <HiOutlineRefresh className="w-3.5 h-3.5" /> Re-evaluate
                    </button>
                  </div>

                  <div className="space-y-2">
                    {(detail.readiness?.checks || []).map((chk) => (
                      <div
                        key={chk.id}
                        className="rounded-xl border border-sky-300/15 bg-slate-950/40 p-3 flex items-start justify-between gap-3"
                      >
                        <div className="flex items-start gap-2.5">
                          {chk.status === 'passed' ? (
                            <HiOutlineCheckCircle className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
                          ) : chk.status === 'failed' ? (
                            <HiOutlineExclamation className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                          ) : (
                            <HiOutlineClock className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                          )}
                          <div>
                            <div className="font-semibold text-white">
                              {chk.category} <span className="text-[10px] text-slate-400">({chk.id})</span>
                            </div>
                            <div className="text-slate-300 mt-0.5">{chk.message}</div>
                          </div>
                        </div>
                        <span className="rounded px-2 py-0.5 text-[10px] font-bold uppercase bg-white/10 text-sky-100 shrink-0">
                          {chk.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'activity' && (
                <div className="space-y-2 text-xs">
                  {(detail.activity || []).length === 0 ? (
                    <p className="text-slate-400">No edition audit activity recorded yet.</p>
                  ) : (
                    detail.activity.map((log) => (
                      <div
                        key={log._id}
                        className="rounded-xl border border-sky-300/15 bg-slate-950/40 p-3 flex items-start justify-between gap-3"
                      >
                        <div>
                          <div className="flex items-center gap-1.5 font-semibold text-white">
                            <HiOutlineShieldCheck className="w-4 h-4 text-sky-300" />
                            <span>{log.action}</span>
                          </div>
                          <p className="text-slate-300 mt-0.5">{log.details}</p>
                          <p className="text-[10px] text-slate-400 mt-1">
                            Actor: {log.adminId?.name || 'System'} ({log.adminId?.role || '—'})
                          </p>
                        </div>
                        <span className="text-[10px] text-slate-400 shrink-0">
                          {new Date(log.createdAt).toLocaleString('en-IN')}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Create Draft Edition Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="ti-glass-dialog w-full max-w-lg p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Create Draft Festival Edition</h3>
              <button type="button" onClick={() => setCreateOpen(false)} className="text-slate-400 hover:text-white">
                <HiOutlineX className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1 block">
                  <span className="text-slate-300 font-semibold">Edition Name *</span>
                  <input
                    type="text"
                    required
                    value={createForm.name}
                    onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                    placeholder="Lakshya 2027"
                    className="ti-input w-full px-3 py-2"
                  />
                </label>
                <label className="space-y-1 block">
                  <span className="text-slate-300 font-semibold">Unique Slug *</span>
                  <input
                    type="text"
                    required
                    value={createForm.slug}
                    onChange={(e) => setCreateForm({ ...createForm, slug: e.target.value })}
                    placeholder="lakshya-2027"
                    className="ti-input w-full px-3 py-2"
                  />
                </label>
                <label className="space-y-1 block">
                  <span className="text-slate-300 font-semibold">Start Date</span>
                  <input
                    type="date"
                    value={createForm.festivalStartDate}
                    onChange={(e) =>
                      setCreateForm({ ...createForm, festivalStartDate: e.target.value })
                    }
                    className="ti-input w-full px-3 py-2"
                  />
                </label>
                <label className="space-y-1 block">
                  <span className="text-slate-300 font-semibold">End Date</span>
                  <input
                    type="date"
                    value={createForm.festivalEndDate}
                    onChange={(e) =>
                      setCreateForm({ ...createForm, festivalEndDate: e.target.value })
                    }
                    className="ti-input w-full px-3 py-2"
                  />
                </label>
              </div>
              <p className="text-[11px] text-amber-200/80">
                New editions are always created in <strong>DRAFT</strong> state and never activated automatically.
              </p>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="rounded-xl border border-slate-500/40 px-3 py-2 text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="rounded-xl border border-sky-300/40 bg-sky-400/20 px-4 py-2 font-semibold text-white"
                >
                  {creating ? 'Creating...' : 'Create Draft'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Lifecycle Confirmation Modal */}
      {lifecycleTarget && edition && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="ti-glass-dialog w-full max-w-md p-5 space-y-4 text-xs">
            <h3 className="text-base font-bold text-white">Confirm Lifecycle Transition</h3>
            <p className="text-slate-300">
              Transition <strong>{edition.name}</strong> from <strong>{edition.status}</strong> to{' '}
              <strong>{lifecycleTarget}</strong>.
            </p>
            {lifecycleTarget === 'ACTIVE' && (
              <div className="rounded-xl border border-amber-400/35 bg-amber-500/10 p-3 space-y-2 text-amber-100">
                <p>
                  Public website synchronization is currently <strong>read-only / not connected</strong>. Activating sets the administrative operational edition only.
                </p>
                {activeOther && (
                  <label className="flex items-start gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={handoverConfirmed}
                      onChange={(e) => setHandoverConfirmed(e.target.checked)}
                      className="mt-0.5"
                    />
                    <span>
                      Close currently active edition <strong>{activeOther.name}</strong> as part of this handover.
                    </span>
                  </label>
                )}
              </div>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setLifecycleTarget(null);
                  setHandoverConfirmed(false);
                }}
                className="rounded-xl border border-slate-500/40 px-3 py-2 text-slate-300"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={transitioning || (lifecycleTarget === 'ACTIVE' && Boolean(activeOther) && !handoverConfirmed)}
                onClick={handleLifecycleSubmit}
                className="rounded-xl border border-sky-300/40 bg-sky-400/25 px-4 py-2 font-semibold text-white disabled:opacity-45"
              >
                {transitioning ? 'Processing...' : `Confirm ${lifecycleTarget}`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Selective Cloning Modal */}
      {cloneOpen && edition && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="ti-glass-dialog w-full max-w-xl p-5 sm:p-6 space-y-4 text-xs max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">
                Selective Clone from {edition.name}
              </h3>
              <button type="button" onClick={() => setCloneOpen(false)} className="text-slate-400 hover:text-white">
                <HiOutlineX className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1 block">
                <span className="text-slate-300 font-semibold">Target Edition Name *</span>
                <input
                  type="text"
                  value={cloneForm.name}
                  onChange={(e) => {
                    setCloneForm({ ...cloneForm, name: e.target.value });
                    setClonePreview(null);
                  }}
                  className="ti-input w-full px-3 py-2"
                />
              </label>
              <label className="space-y-1 block">
                <span className="text-slate-300 font-semibold">Target Slug *</span>
                <input
                  type="text"
                  value={cloneForm.slug}
                  onChange={(e) => {
                    setCloneForm({ ...cloneForm, slug: e.target.value });
                    setClonePreview(null);
                  }}
                  className="ti-input w-full px-3 py-2"
                />
              </label>
            </div>

            <div>
              <span className="text-slate-300 font-semibold block mb-1.5">
                Configuration Allowlist (Operational records are never cloned)
              </span>
              <div className="flex flex-wrap gap-3">
                {[
                  { id: 'events', label: 'Event Definitions' },
                  { id: 'fees', label: 'Fee Configs (Review)' },
                  { id: 'registration_forms', label: 'Extra Registration Fields' },
                  { id: 'branding', label: 'Branding References' },
                ].map((cat) => (
                  <label key={cat.id} className="inline-flex items-center gap-1.5 cursor-pointer text-slate-200">
                    <input
                      type="checkbox"
                      checked={cloneForm.categories.includes(cat.id)}
                      onChange={(e) => {
                        const next = e.target.checked
                          ? [...cloneForm.categories, cat.id]
                          : cloneForm.categories.filter((c) => c !== cat.id);
                        setCloneForm({ ...cloneForm, categories: next });
                        setClonePreview(null);
                      }}
                    />
                    {cat.label}
                  </label>
                ))}
              </div>
            </div>

            {clonePreview && (
              <div className="rounded-xl border border-sky-300/30 bg-slate-950/60 p-3.5 space-y-2">
                <div className="font-bold text-sky-200">
                  Server Preview (Hash: {clonePreview.previewHash})
                </div>
                <p className="text-slate-300">
                  Staged Events to Create: <strong>{clonePreview.proposedStagedEvents?.length || 0}</strong>
                </p>
                {clonePreview.identifierConflicts?.length > 0 && (
                  <p className="text-rose-300 font-semibold">
                    Conflict: {clonePreview.identifierConflicts.join(', ')}
                  </p>
                )}
                {clonePreview.warnings?.map((w, i) => (
                  <p key={i} className="text-amber-200/90">• {w}</p>
                ))}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={handleClonePreview}
                disabled={cloneBusy}
                className="rounded-xl border border-sky-300/35 bg-sky-400/15 px-3 py-2 font-semibold text-sky-100"
              >
                {cloneBusy ? 'Evaluating...' : 'Generate Preview'}
              </button>
              <button
                type="button"
                disabled={cloneBusy || !clonePreview || !clonePreview.canExecute}
                onClick={handleCloneExecute}
                className="rounded-xl border border-emerald-400/40 bg-emerald-500/20 px-4 py-2 font-semibold text-emerald-100 disabled:opacity-45"
              >
                Execute Clone
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

