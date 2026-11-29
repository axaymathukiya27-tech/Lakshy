import { useState, useEffect, useCallback } from 'react';
import api from '../../src/services/api';
import toast from 'react-hot-toast';
import { HiOutlineShieldCheck, HiOutlineRefresh } from 'react-icons/hi';
import { PageHeader } from '../../src/components/layout/PageHeader';
import { ContentContainer } from '../../src/components/layout/GlassPanel';
import { DataTable, TableToolbar } from '../../src/components/data/DataTable';
import { SearchInput, Select, SegmentedControl } from '../../src/components/ui/FormControls';
import { SecondaryButton } from '../../src/components/ui/Buttons';
import StatusBadge from '../../src/components/ui/StatusBadge';
import Pagination from '../../src/components/Pagination';
import useDebouncedValue from '../../src/hooks/useDebouncedValue';

export default function AuditLogs() {
  const [source, setSource] = useState('admin');
  const [logs, setLogs] = useState([]);
  const [totalPages, setTotalPages] = useState(0);
  const [totalRecords, setTotalRecords] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 300);
  const [actionFilter, setActionFilter] = useState('');
  const [actionOptions, setActionOptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    setActionFilter('');
    api
      .get('/audit-logs/actions', { params: { source } })
      .then(({ data }) => setActionOptions(data.data || []))
      .catch(() => setActionOptions([]));
  }, [source]);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = { page, limit: 20, source };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (actionFilter) params.action = actionFilter;
      const { data } = await api.get('/audit-logs', { params });
      setLogs(data.data || []);
      setTotalPages(data.pages || 0);
      setTotalRecords(data.total || 0);
    } catch (err) {
      const msg = err.userMessage || 'Failed to load audit logs';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, actionFilter, source]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const formatDate = (d) => {
    if (!d) return { date: '—', time: '' };
    const date = new Date(d);
    if (Number.isNaN(date.getTime())) return { date: 'Invalid', time: '' };
    return {
      date: date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
      time: date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    };
  };

  const adminColumns = [
    {
      key: 'action',
      label: 'Action',
      render: (log) => (
        <div>
          <span className="font-mono text-xs font-bold text-sky-200">{log.action}</span>
          <p className="text-[11px] text-slate-400 mt-0.5">{log.entityType || log.targetModel || 'System'}</p>
        </div>
      ),
    },
    {
      key: 'actor',
      label: 'Actor',
      render: (log) => (
        <div>
          <span className="text-xs font-semibold text-white">{log.adminId?.name || 'System'}</span>
          <p className="text-[11px] text-slate-400">{log.adminId?.email || '—'}</p>
        </div>
      ),
    },
    {
      key: 'details',
      label: 'Context / Target',
      render: (log) => (
        <div className="max-w-md">
          <p className="text-xs text-sky-100/90 truncate">{log.details || '—'}</p>
          {log.targetId && (
            <p className="text-[11px] font-mono text-slate-400 mt-0.5">Target: {String(log.targetId)}</p>
          )}
        </div>
      ),
    },
    {
      key: 'ipAddress',
      label: 'Source IP',
      render: (log) => <span className="font-mono text-xs text-slate-300">{log.ipAddress || '—'}</span>,
    },
    {
      key: 'createdAt',
      label: 'Timestamp',
      className: 'text-right',
      cellClassName: 'text-right whitespace-nowrap',
      render: (log) => {
        const { date, time } = formatDate(log.createdAt);
        return (
          <div>
            <span className="text-xs font-semibold text-white tabular-nums">{date}</span>
            <p className="text-[11px] text-slate-400 tabular-nums">{time}</p>
          </div>
        );
      },
    },
  ];

  const paymentColumns = [
    {
      key: 'log_id',
      label: 'Log ID',
      render: (log) => <span className="font-mono text-xs font-bold text-sky-200">{log.log_id || log._id?.slice(-8)}</span>,
    },
    {
      key: 'order_id',
      label: 'Order ID',
      render: (log) => <span className="font-mono text-xs text-slate-300">{log.order_id || '—'}</span>,
    },
    {
      key: 'payment_id',
      label: 'Payment ID',
      render: (log) => <span className="font-mono text-xs text-slate-300">{log.payment_id || '—'}</span>,
    },
    {
      key: 'status',
      label: 'Status',
      render: (log) => <StatusBadge status={log.status || 'info'} />,
    },
    {
      key: 'createdAt',
      label: 'Timestamp',
      className: 'text-right',
      cellClassName: 'text-right whitespace-nowrap',
      render: (log) => {
        const { date, time } = formatDate(log.createdAt);
        return (
          <div>
            <span className="text-xs font-semibold text-white tabular-nums">{date}</span>
            <p className="text-[11px] text-slate-400 tabular-nums">{time}</p>
          </div>
        );
      },
    },
  ];

  return (
    <ContentContainer>
      <PageHeader
        eyebrow="Administration · Security"
        title="System Audit Logs"
        subtitle="Verified administrative mutations (AuditLog) and Razorpay webhook history (PaymentAuditLog)."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status="active" label={`${totalRecords} records`} />
            <SecondaryButton onClick={fetchLogs}>
              <HiOutlineRefresh className="w-4 h-4" />
              Refresh
            </SecondaryButton>
          </div>
        }
      />

      <TableToolbar>
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[260px]">
          <SegmentedControl
            ariaLabel="Audit log source"
            value={source}
            onChange={(val) => {
              setSource(val);
              setPage(1);
            }}
            options={[
              { value: 'admin', label: 'Admin Activity' },
              { value: 'payments', label: 'Payment Webhooks' },
            ]}
          />
          <SearchInput
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder={source === 'admin' ? 'Search action, entity, details...' : 'Search log, order, payment ID...'}
            className="flex-1 min-w-[220px]"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <HiOutlineShieldCheck className="w-4 h-4 text-sky-300 shrink-0" />
          <Select
            aria-label="Filter by operation"
            value={actionFilter}
            onChange={(e) => {
              setActionFilter(e.target.value);
              setPage(1);
            }}
            className="sm:w-52"
          >
            <option value="">All Operations</option>
            {actionOptions.map((op) => (
              <option key={op} value={op}>{op}</option>
            ))}
          </Select>
        </div>
      </TableToolbar>

      <DataTable
        columns={source === 'admin' ? adminColumns : paymentColumns}
        rows={logs}
        loading={loading}
        error={error}
        onRetry={fetchLogs}
        emptyTitle="No audit records found"
        emptyDescription={
          debouncedSearch || actionFilter
            ? 'Try clearing your search query or operation filter.'
            : 'No entries have been recorded in this audit stream yet.'
        }
      />

      <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
    </ContentContainer>
  );
}
