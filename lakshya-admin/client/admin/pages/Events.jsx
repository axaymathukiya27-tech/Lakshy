import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../../src/services/api';
import toast from 'react-hot-toast';
import {
  HiOutlinePlus,
  HiOutlinePencil,
  HiOutlineTrash,
  HiOutlineSearch,
  HiOutlineChevronDown,
  HiOutlineChevronUp,
  HiOutlineUserGroup,
  HiOutlineCalendar,
  HiOutlineLocationMarker,
  HiOutlineClock,
  HiOutlineTicket,
  HiOutlineInformationCircle,
  HiOutlineUsers,
} from 'react-icons/hi';
import ConfirmWithPassword from '../components/ConfirmWithPassword';
import { useAuth } from '../context/AuthContext';
import { PageHeader } from '../../src/components/layout/PageHeader';
import { ContentContainer } from '../../src/components/layout/GlassPanel';
import { TableToolbar } from '../../src/components/data/DataTable';
import { SearchInput, Select } from '../../src/components/ui/FormControls';
import { LoadingState, EmptyState } from '../../src/components/feedback/States';
import StatusBadge from '../../src/components/ui/StatusBadge';
import Pagination from '../../src/components/Pagination';
import useDebouncedValue from '../../src/hooks/useDebouncedValue';

const fmtDT = (d) =>
  d ? new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';

export default function Events() {
  const { user } = useAuth();
  const isSuperadmin = user?.role === 'superadmin';
  const [events, setEvents] = useState([]);
  const [totalPages, setTotalPages] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 300);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(null);

  const [confirmModal, setConfirmModal] = useState({
    open: false,
    title: '',
    message: '',
    confirmLabel: '',
    variant: 'danger',
    action: null,
  });

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: 10, search: debouncedSearch };
      if (categoryFilter) params.category = categoryFilter;
      if (typeFilter) params.eventType = typeFilter;
      const { data } = await api.get('/events', { params });
      setEvents(data.events || []);
      setTotalPages(data.pages || 0);
    } catch {
      toast.error('Failed to sync event list');
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, categoryFilter, typeFilter]);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  const categories = [...new Set(events.map((e) => e.category).filter(Boolean))];

  const handleDelete = (id, title) => {
    setConfirmModal({
      open: true,
      title: 'Delete Event',
      message: `Warning: You are about to permanently delete "${title}". This action cannot be undone.`,
      confirmLabel: 'DELETE EVENT',
      variant: 'danger',
      action: async (password) => {
        await api.delete(`/events/${id}`, { data: { adminPassword: password } });
        toast.success('Event deleted');
        fetchEvents();
      },
    });
  };

  const handleToggle = (id, title, isOpen) => {
    const action = isOpen ? 'CLOSE' : 'OPEN';
    setConfirmModal({
      open: true,
      title: `${action} Registration`,
      message: `You are about to ${action.toLowerCase()} registrations for "${title}".`,
      confirmLabel: `${action} REGISTRATION`,
      variant: 'warning',
      action: async (password) => {
        await api.patch(`/events/${id}/toggle-registration`, { isOpen: !isOpen, adminPassword: password });
        toast.success('Registration status updated');
        fetchEvents();
      },
    });
  };

  const toggleExpand = (id) => setExpanded(expanded === id ? null : id);

  return (
    <ContentContainer>
      <PageHeader
        eyebrow="Festival Manager · Registry"
        title="Event Portfolio"
        subtitle="Configure, monitor, and audit festival event specifications."
        actions={
          isSuperadmin && (
            <Link to="/events/new" className="btn-primary">
              <HiOutlinePlus className="w-4 h-4" />
              Create Event
            </Link>
          )
        }
      />

      <TableToolbar>
        <SearchInput
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Search event registry..."
          className="flex-1 min-w-[220px]"
        />
        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
          <Select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            className="sm:w-44"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </Select>
          <Select
            aria-label="Filter by event type"
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setPage(1);
            }}
            className="sm:w-36"
          >
            <option value="">All Types</option>
            <option value="solo">Solo</option>
            <option value="team">Team</option>
          </Select>
        </div>
      </TableToolbar>

      {loading ? (
        <LoadingState label="Synchronizing Event Portfolio..." />
      ) : events.length === 0 ? (
        <EmptyState
          icon={HiOutlineInformationCircle}
          title="No events found"
          description={search || categoryFilter || typeFilter ? 'Try adjusting your search or filter criteria.' : 'No events have been created yet.'}
        />
      ) : (
        <div className="ti-glass-data overflow-hidden">
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-sky-300/15 bg-slate-950/60/45 text-[11px] font-bold uppercase tracking-wider text-sky-200/85">
                  <th className="py-3 px-4 w-10" />
                  <th className="py-3 px-4">Event Specification</th>
                  <th className="py-3 px-4 hidden sm:table-cell">Participation &amp; Fee</th>
                  <th className="py-3 px-4">Capacity</th>
                  <th className="py-3 px-4">Registration</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sky-300/10">
                {events.map((e) => (
                  <React.Fragment key={e._id}>
                    <tr
                      className={`group hover:bg-sky-400/[0.06] transition-colors cursor-pointer ${
                        expanded === e._id ? 'bg-sky-400/[0.08]' : ''
                      }`}
                      onClick={() => toggleExpand(e._id)}
                    >
                      <td className="py-3.5 px-4 text-center">
                        <span className={`inline-flex p-1 rounded ${expanded === e._id ? 'text-sky-300' : 'text-slate-400'}`}>
                          {expanded === e._id ? <HiOutlineChevronUp className="w-4 h-4" /> : <HiOutlineChevronDown className="w-4 h-4" />}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="text-sm font-semibold text-white group-hover:text-sky-200 transition-colors">{e.title}</p>
                        <p className="text-xs text-slate-300 mt-0.5">{e.category || 'General'}</p>
                      </td>
                      <td className="py-3.5 px-4 hidden sm:table-cell">
                        <div className="flex items-center gap-2.5">
                          <StatusBadge status={e.eventType === 'team' ? 'info' : 'active'} label={e.eventType} />
                          <span className="text-xs font-semibold text-sky-100 tabular-nums">
                            {e.isPaid ? `₹${Number(e.registrationFee || 0).toLocaleString('en-IN')}` : 'Free'}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="text-sm font-semibold text-white tabular-nums">{e.capacity}</span>
                        <span className="text-xs text-slate-400 ml-1">limit</span>
                      </td>
                      <td className="py-3.5 px-4">
                        {isSuperadmin ? (
                          <button
                            type="button"
                            onClick={(ev) => {
                              ev.stopPropagation();
                              handleToggle(e._id, e.title, e.isRegistrationOpen);
                            }}
                            className="focus:outline-none"
                            title="Toggle registration status"
                          >
                            <StatusBadge status={e.isRegistrationOpen ? 'confirmed' : 'cancelled'} label={e.isRegistrationOpen ? 'Open' : 'Paused'} />
                          </button>
                        ) : (
                          <StatusBadge status={e.isRegistrationOpen ? 'confirmed' : 'cancelled'} label={e.isRegistrationOpen ? 'Open' : 'Paused'} />
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right" onClick={(ev) => ev.stopPropagation()}>
                        {isSuperadmin && (
                          <div className="inline-flex items-center justify-end gap-2">
                            <Link
                              to={`/events/${e._id}/edit`}
                              aria-label={`Edit ${e.title}`}
                              className="w-8 h-8 flex items-center justify-center rounded-lg border border-sky-300/25 bg-sky-950/45/75 text-sky-200 hover:text-white hover:border-sky-300/55 transition-colors"
                            >
                              <HiOutlinePencil className="w-4 h-4" />
                            </Link>
                            <button
                              type="button"
                              aria-label={`Delete ${e.title}`}
                              onClick={() => handleDelete(e._id, e.title)}
                              className="w-8 h-8 flex items-center justify-center rounded-lg border border-rose-400/30 bg-rose-500/15 text-rose-300 hover:bg-rose-500 hover:text-white transition-colors"
                            >
                              <HiOutlineTrash className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                    {expanded === e._id && (
                      <tr className="bg-slate-950/60/45">
                        <td colSpan="6" className="px-6 py-5 border-t border-sky-300/15">
                          <div className="grid grid-cols-1 lg:grid-cols-4 gap-5 border-l-2 border-sky-400/40 pl-5">
                            <div>
                              <h4 className="text-xs font-bold text-sky-200 uppercase tracking-wider mb-2 flex items-center gap-2">
                                <HiOutlineInformationCircle className="w-4 h-4 text-sky-300" /> Operational Context
                              </h4>
                              <p className="text-xs text-slate-300 leading-relaxed">{e.description || 'No description provided.'}</p>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 lg:col-span-2">
                              <DetailNode label="Access Slug" value={e.slug} icon={HiOutlineTicket} />
                              <DetailNode label="Campus Venue" value={e.venue || 'Global Campus'} icon={HiOutlineLocationMarker} />
                              <DetailNode label="Event Date" value={fmtDT(e.eventDate)} icon={HiOutlineCalendar} />
                              <DetailNode label="Deadline" value={fmtDT(e.registrationDeadline)} icon={HiOutlineClock} />
                              <DetailNode label="Participation" value={e.eventType === 'team' ? `${e.teamSizeMin} - ${e.teamSizeMax} Members` : 'Solo'} icon={HiOutlineUserGroup} />
                              <DetailNode label="Coordinators" value={e.coordinators?.length > 0 ? `${e.coordinators.length} Assigned` : 'Unassigned'} icon={HiOutlineUsers} />
                            </div>

                            <div className="flex flex-col justify-between gap-4 border-t lg:border-t-0 lg:border-l border-sky-300/15 pt-4 lg:pt-0 lg:pl-5">
                              <div className="space-y-1 text-xs text-slate-300">
                                <p className="font-semibold text-sky-200">Audit Timestamps</p>
                                <p>Created: {fmtDT(e.createdAt)}</p>
                                <p>Updated: {fmtDT(e.updatedAt)}</p>
                              </div>
                              <Link to={`/registrations?eventId=${e._id}`} className="btn-primary w-full justify-center">
                                <HiOutlineSearch className="w-4 h-4" /> Review Registrations
                              </Link>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />

      <ConfirmWithPassword
        open={confirmModal.open}
        onClose={() => setConfirmModal((prev) => ({ ...prev, open: false }))}
        onConfirm={confirmModal.action}
        title={confirmModal.title}
        message={confirmModal.message}
        confirmLabel={confirmModal.confirmLabel}
        variant={confirmModal.variant}
      />
    </ContentContainer>
  );
}

function DetailNode({ label, value, icon: Icon }) {
  return (
    <div className="p-3 rounded-xl bg-sky-950/35 border border-sky-300/15">
      <div className="flex items-center gap-2 text-xs text-sky-200/80 mb-1">
        <Icon className="w-3.5 h-3.5 text-sky-300" />
        <span className="font-medium">{label}</span>
      </div>
      <p className="text-xs text-white font-semibold pl-5 truncate">{value}</p>
    </div>
  );
}
