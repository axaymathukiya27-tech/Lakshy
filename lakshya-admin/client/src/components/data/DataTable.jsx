import { EmptyState, ErrorState } from '../feedback/States';

export function TableToolbar({ children, className = '' }) {
  return (
    <div className={`ti-glass-data p-4 flex flex-wrap items-center justify-between gap-3 ${className}`}>
      {children}
    </div>
  );
}

export function TableRowActions({ children }) {
  return <div className="inline-flex items-center justify-end gap-1.5">{children}</div>;
}

export function TableSkeleton({ rows = 5, cols = 5 }) {
  return (
    <div className="ti-glass-data p-4 space-y-2.5">
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="grid gap-3 animate-pulse" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
          {Array.from({ length: cols }).map((__, c) => (
            <div key={c} className="h-4 rounded bg-sky-300/10" />
          ))}
        </div>
      ))}
    </div>
  );
}

export function TableErrorState({ message, onRetry }) {
  return <ErrorState title="Failed to load table records" message={message} onRetry={onRetry} />;
}

export function DataTable({
  columns = [],
  rows = [],
  rowKey = (r, idx) => r._id || r.id || idx,
  loading = false,
  error = null,
  onRetry,
  emptyTitle = 'No matching records',
  emptyDescription,
  onRowClick,
}) {
  if (loading) return <TableSkeleton rows={6} cols={Math.max(columns.length, 4)} />;
  if (error) return <TableErrorState message={error} onRetry={onRetry} />;
  if (!rows.length) return <EmptyState title={emptyTitle} description={emptyDescription} />;

  return (
    <div className="ti-glass-data overflow-hidden">
      <div className="overflow-x-auto custom-scrollbar">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-sky-300/15 bg-slate-950/45 text-[11px] font-bold uppercase tracking-wider text-sky-200/80">
              {columns.map((col) => (
                <th key={col.key} className={`py-3 px-4 whitespace-nowrap ${col.className || ''}`}>
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-sky-300/10">
            {rows.map((row, idx) => (
              <tr
                key={rowKey(row, idx)}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={`hover:bg-sky-400/[0.05] transition-colors ${onRowClick ? 'cursor-pointer' : ''}`}
              >
                {columns.map((col) => (
                  <td key={col.key} className={`py-3 px-4 align-middle ${col.cellClassName || ''}`}>
                    {col.render ? col.render(row) : row[col.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

