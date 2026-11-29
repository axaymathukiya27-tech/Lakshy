import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  HiOutlineChevronDown,
  HiOutlineCheck,
  HiOutlineCollection,
  HiOutlineSearch,
} from 'react-icons/hi';
import { useEdition } from '../../context/EditionContext';
import { useAuth } from '../../context/AuthContext';

const STATUS_DOT = {
  ACTIVE: 'bg-emerald-400',
  READY: 'bg-sky-300',
  DRAFT: 'bg-amber-300',
  CLOSED: 'bg-slate-400',
  ARCHIVED: 'bg-slate-500',
};

export default function EditionSwitcher() {
  const { user } = useAuth();
  const { editions, selectedEdition, selectedEditionId, selectEdition, loading } = useEdition();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const ref = useRef(null);

  useEffect(() => {
    const onDocClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return editions;
    return editions.filter(
      (ed) =>
        ed.name?.toLowerCase().includes(q) ||
        ed.slug?.toLowerCase().includes(q) ||
        ed.status?.toLowerCase().includes(q)
    );
  }, [editions, query]);

  const canManageEditions = user?.role === 'admin' || user?.role === 'superadmin';

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Select festival edition"
        className="inline-flex items-center gap-2 rounded-xl border border-sky-300/25 bg-slate-950/50 px-2.5 py-1.5 text-xs font-semibold text-sky-100 hover:border-sky-300/45 transition-colors max-w-[190px] sm:max-w-[230px]"
      >
        <HiOutlineCollection className="w-3.5 h-3.5 text-sky-300 shrink-0" />
        <span className="truncate">
          {loading
            ? 'Loading editions...'
            : selectedEdition
            ? selectedEdition.name
            : editions.length === 0
            ? 'Legacy Single-Edition'
            : 'All / Legacy'}
        </span>
        {selectedEdition && (
          <span
            className={`h-1.5 w-1.5 rounded-full shrink-0 ${
              STATUS_DOT[selectedEdition.status] || 'bg-slate-400'
            }`}
            title={`Status: ${selectedEdition.status}`}
          />
        )}
        <HiOutlineChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
      </button>

      {open && (
        <div
          className="ti-glass-menu absolute right-0 mt-2 w-72 p-2.5 z-50 shadow-2xl space-y-2"
          role="listbox"
          aria-label="Accessible festival editions"
        >
          <div className="flex items-center justify-between px-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-sky-200/80">
              Edition Context
            </span>
            {canManageEditions && (
              <Link
                to="/festival-editions"
                onClick={() => setOpen(false)}
                className="text-[11px] font-semibold text-sky-300 hover:text-sky-200"
              >
                Manage Editions
              </Link>
            )}
          </div>

          {editions.length > 4 && (
            <div className="relative">
              <HiOutlineSearch className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter editions..."
                className="ti-input w-full pl-8 pr-2.5 py-1.5 text-xs"
              />
            </div>
          )}

          <div className="max-h-60 overflow-y-auto space-y-1">
            {editions.length === 0 ? (
              <div className="px-2.5 py-3 text-[11px] text-slate-400 text-center">
                No festival editions configured yet. Operating in legacy single-edition compatibility mode.
              </div>
            ) : (
              filtered.map((ed) => {
                const isSelected = String(ed._id) === String(selectedEditionId);
                return (
                  <button
                    key={ed._id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      selectEdition(ed._id);
                      setOpen(false);
                    }}
                    className={`w-full text-left rounded-xl px-2.5 py-2 flex items-center justify-between gap-2 transition-colors ${
                      isSelected
                        ? 'bg-sky-400/20 border border-sky-300/40 text-white'
                        : 'hover:bg-white/5 text-slate-200 border border-transparent'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                            STATUS_DOT[ed.status] || 'bg-slate-400'
                          }`}
                        />
                        <span className="truncate text-xs font-semibold">{ed.name}</span>
                      </div>
                      <div className="flex items-center gap-1.5 mt-0.5 text-[10px] text-slate-400">
                        <span className="uppercase font-bold">{ed.status}</span>
                        {ed.isActiveOperational && (
                          <span className="rounded bg-emerald-400/15 px-1.5 py-0.2 text-emerald-300 font-semibold">
                            Active Operational
                          </span>
                        )}
                      </div>
                    </div>
                    {isSelected && <HiOutlineCheck className="w-4 h-4 text-sky-300 shrink-0" />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

