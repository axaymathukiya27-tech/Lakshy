import { useState, useEffect, useCallback } from 'react';
import api from '../../src/services/api';
import toast from 'react-hot-toast';
import {
  HiOutlineSearch,
  HiOutlineDownload,
  HiOutlineRefresh,
  HiOutlineX,
  HiOutlineChevronRight,
  HiOutlineChevronLeft,
} from 'react-icons/hi';

const ACADEMIC_YEARS = ['1st Year', '2nd Year', '3rd Year', '4th Year', 'Postgraduate', 'Other'];

const fmtDT = (d) =>
  d
    ? new Date(d).toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '—';

export default function InterestRegistrationsPage() {
  const [registrations, setRegistrations] = useState([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [page, setPage] = useState(1);

  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [institutionInput, setInstitutionInput] = useState('');
  const [institution, setInstitution] = useState('');
  const [academicYear, setAcademicYear] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [order, setOrder] = useState('desc');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState(false);
  const [detail, setDetail] = useState(null);

  const buildParams = useCallback(
    (overridePage) => {
      const params = {
        page: overridePage ?? page,
        limit: 20,
        sortBy,
        order,
      };
      if (search) params.search = search;
      if (institution) params.institution = institution;
      if (academicYear) params.academicYear = academicYear;
      if (fromDate) params.fromDate = fromDate;
      if (toDate) params.toDate = toDate;
      return params;
    },
    [page, sortBy, order, search, institution, academicYear, fromDate, toDate]
  );

  const fetchList = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/admin/interest', { params: buildParams() });
      const payload = res.data?.data || {};
      setRegistrations(payload.registrations || []);
      setTotal(payload.total || 0);
      setPages(payload.pages || 1);
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to load interest registrations.';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [buildParams]);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  const handleApplyFilters = (e) => {
    e.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
    setInstitution(institutionInput.trim());
  };

  const handleClearFilters = () => {
    setSearchInput('');
    setSearch('');
    setInstitutionInput('');
    setInstitution('');
    setAcademicYear('');
    setFromDate('');
    setToDate('');
    setSortBy('createdAt');
    setOrder('desc');
    setPage(1);
  };

  const handleExportCsv = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      const params = buildParams(1);
      delete params.page;
      delete params.limit;
      const res = await api.get('/admin/interest/export', {
        params,
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'text/csv;charset=utf-8;' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `interest-registrations-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      toast.success('CSV export downloaded');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to export CSV');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-100 tracking-tight">Interest Registrations</h1>
          <p className="text-xs text-slate-400 mt-1">
            Lakshya 3.0 pre-launch interest records · Total:{' '}
            <span className="font-semibold text-sky-300">{total}</span>
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={fetchList}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-white/5 hover:bg-white/10 text-slate-200 border border-sky-300/15 disabled:opacity-50"
          >
            <HiOutlineRefresh className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={exporting || total === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-sky-500/20 hover:bg-sky-500/30 text-sky-200 border border-sky-400/30 disabled:opacity-50"
          >
            <HiOutlineDownload className="w-4 h-4" />
            {exporting ? 'Exporting...' : 'Export CSV'}
          </button>
        </div>
      </div>

      <form
        onSubmit={handleApplyFilters}
        className="p-4 rounded-xl bg-white/[0.03] border border-sky-300/15 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3"
      >
        <div className="lg:col-span-2 relative">
          <HiOutlineSearch className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search name, email, phone, institution..."
            className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-950/60 border border-slate-700/70 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
          />
        </div>
        <input
          type="text"
          value={institutionInput}
          onChange={(e) => setInstitutionInput(e.target.value)}
          placeholder="Filter institution..."
          className="px-3 py-2 rounded-lg bg-slate-950/60 border border-slate-700/70 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
        />
        <select
          value={academicYear}
          onChange={(e) => { setAcademicYear(e.target.value); setPage(1); }}
          className="px-3 py-2 rounded-lg bg-slate-950/60 border border-slate-700/70 text-xs text-slate-100 focus:outline-none focus:border-sky-400"
        >
          <option value="">All Years</option>
          {ACADEMIC_YEARS.map((y) => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>
        <input
          type="date"
          aria-label="From date"
          value={fromDate}
          onChange={(e) => { setFromDate(e.target.value); setPage(1); }}
          className="px-3 py-2 rounded-lg bg-slate-950/60 border border-slate-700/70 text-xs text-slate-100 focus:outline-none focus:border-sky-400"
        />
        <input
          type="date"
          aria-label="To date"
          value={toDate}
          onChange={(e) => { setToDate(e.target.value); setPage(1); }}
          className="px-3 py-2 rounded-lg bg-slate-950/60 border border-slate-700/70 text-xs text-slate-100 focus:outline-none focus:border-sky-400"
        />
        <div className="lg:col-span-6 flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-2 text-xs text-slate-300">
            <span>Sort:</span>
            <select
              value={`${sortBy}:${order}`}
              onChange={(e) => {
                const [sb, ord] = e.target.value.split(':');
                setSortBy(sb);
                setOrder(ord);
                setPage(1);
              }}
              className="px-2.5 py-1.5 rounded-lg bg-slate-950/60 border border-slate-700/70 text-xs text-slate-100"
            >
              <option value="createdAt:desc">Newest first</option>
              <option value="createdAt:asc">Oldest first</option>
              <option value="fullName:asc">Name (A–Z)</option>
              <option value="institution:asc">Institution (A–Z)</option>
              <option value="academicYear:asc">Academic Year</option>
            </select>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleClearFilters}
              className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-white bg-white/5 border border-slate-700/60"
            >
              Clear
            </button>
            <button
              type="submit"
              className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-sky-500/25 text-sky-200 border border-sky-400/30 hover:bg-sky-500/35"
            >
              Apply Filters
            </button>
          </div>
        </div>
      </form>

      {error ? (
        <div className="p-6 rounded-xl bg-red-500/10 border border-red-400/30 text-center space-y-3">
          <p className="text-sm text-red-200">{error}</p>
          <button
            type="button"
            onClick={fetchList}
            className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-red-500/20 text-red-100 border border-red-400/30"
          >
            Retry
          </button>
        </div>
      ) : loading ? (
        <div className="p-12 rounded-xl bg-white/[0.02] border border-sky-300/10 text-center text-xs text-slate-400">
          Loading interest registrations...
        </div>
      ) : registrations.length === 0 ? (
        <div className="p-12 rounded-xl bg-white/[0.02] border border-sky-300/10 text-center text-xs text-slate-400">
          No interest registrations match the current filters.
        </div>
      ) : (
        <div className="rounded-xl bg-white/[0.02] border border-sky-300/15 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-sky-300/15 text-[10px] uppercase tracking-wider text-slate-400 bg-white/[0.02]">
                  <th className="py-3 px-4">Full Name</th>
                  <th className="py-3 px-4">Email</th>
                  <th className="py-3 px-4">Phone</th>
                  <th className="py-3 px-4">Institution</th>
                  <th className="py-3 px-4">Year / Branch</th>
                  <th className="py-3 px-4">Source</th>
                  <th className="py-3 px-4">Registered</th>
                  <th className="py-3 px-4 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sky-300/10">
                {registrations.map((r) => (
                  <tr
                    key={r._id}
                    onClick={() => setDetail(r)}
                    className="hover:bg-white/[0.04] cursor-pointer transition-colors"
                  >
                    <td className="py-3 px-4 font-semibold text-slate-100">{r.fullName}</td>
                    <td className="py-3 px-4 text-slate-300">{r.email}</td>
                    <td className="py-3 px-4 font-mono text-slate-300">{r.phone}</td>
                    <td className="py-3 px-4 text-slate-200">{r.institution}</td>
                    <td className="py-3 px-4 text-slate-300">
                      {[r.academicYear, r.branch].filter(Boolean).join(' · ') || '—'}
                    </td>
                    <td className="py-3 px-4 uppercase font-mono text-[10px] text-sky-300">
                      {r.source?.reality || 'above'}
                    </td>
                    <td className="py-3 px-4 text-slate-400">{fmtDT(r.createdAt)}</td>
                    <td className="py-3 px-4 text-right">
                      <HiOutlineChevronRight className="w-4 h-4 inline text-slate-400" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between px-4 py-3 border-t border-sky-300/15 text-xs text-slate-400">
            <span>
              Page <strong className="text-slate-200">{page}</strong> of{' '}
              <strong className="text-slate-200">{pages}</strong> ({total} total)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white/5 border border-slate-700/60 disabled:opacity-40"
              >
                <HiOutlineChevronLeft className="w-3.5 h-3.5" /> Prev
              </button>
              <button
                type="button"
                disabled={page >= pages}
                onClick={() => setPage((p) => Math.min(pages, p + 1))}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white/5 border border-slate-700/60 disabled:opacity-40"
              >
                Next <HiOutlineChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {detail && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={() => setDetail(null)}
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-slate-950 border border-sky-300/25 p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-sky-400">
                  Interest Registration Detail
                </p>
                <h2 className="text-lg font-bold text-slate-100 mt-1">{detail.fullName}</h2>
              </div>
              <button
                type="button"
                onClick={() => setDetail(null)}
                aria-label="Close detail"
                className="p-1.5 rounded-lg bg-white/5 text-slate-400 hover:text-white"
              >
                <HiOutlineX className="w-4 h-4" />
              </button>
            </div>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs pt-2 border-t border-sky-300/15">
              <div>
                <dt className="text-slate-400 uppercase text-[10px]">Email</dt>
                <dd className="text-slate-100 font-medium mt-0.5 break-all">{detail.email}</dd>
              </div>
              <div>
                <dt className="text-slate-400 uppercase text-[10px]">Phone</dt>
                <dd className="text-slate-100 font-mono mt-0.5">{detail.phone}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-slate-400 uppercase text-[10px]">Institution</dt>
                <dd className="text-slate-100 font-medium mt-0.5">{detail.institution}</dd>
              </div>
              <div>
                <dt className="text-slate-400 uppercase text-[10px]">Branch</dt>
                <dd className="text-slate-200 mt-0.5">{detail.branch || '—'}</dd>
              </div>
              <div>
                <dt className="text-slate-400 uppercase text-[10px]">Academic Year</dt>
                <dd className="text-slate-200 mt-0.5">{detail.academicYear || '—'}</dd>
              </div>
              <div>
                <dt className="text-slate-400 uppercase text-[10px]">Consent</dt>
                <dd className="text-emerald-300 mt-0.5">
                  {detail.consent ? `Yes (${fmtDT(detail.consentAt)})` : 'No'}
                </dd>
              </div>
              <div>
                <dt className="text-slate-400 uppercase text-[10px]">Reality Source</dt>
                <dd className="text-sky-300 uppercase font-mono mt-0.5">{detail.source?.reality || 'above'}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-slate-400 uppercase text-[10px]">Created At</dt>
                <dd className="text-slate-300 mt-0.5">{fmtDT(detail.createdAt)}</dd>
              </div>
            </dl>
          </div>
        </div>
      )}
    </div>
  );
}
