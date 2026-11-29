import { useState, useEffect, useMemo, useRef } from 'react';
import { NavLink, Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  HiOutlineSearch,
  HiOutlineLogout,
  HiOutlineMenuAlt2,
  HiOutlineX,
  HiOutlineChevronDown,
  HiOutlineArrowLeft,
} from 'react-icons/hi';
import { useAuth } from '../../context/AuthContext';
import { useEdition } from '../../context/EditionContext';
import SpatialEnvironment from '../spatial/SpatialEnvironment';
import CommandPalette from '../navigation/CommandPalette';
import EditionSwitcher from '../navigation/EditionSwitcher';
import { ErrorBoundary } from '../feedback/States';
import { getAuthorizedRoutes, resolveRouteMeta } from '../../navigation/routeRegistry';

export default function ApplicationShell() {
  const { user, selectedRole, logout } = useAuth();
  const { selectedEdition, selectedEditionId, isHistoricalReadOnly } = useEdition();
  const location = useLocation();
  const navigate = useNavigate();

  const [dockExpanded, setDockExpanded] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const accountRef = useRef(null);

  const authorizedRoutes = useMemo(
    () => getAuthorizedRoutes({ userRole: user?.role, selectedRole }),
    [user?.role, selectedRole]
  );

  const dockRoutes = useMemo(
    () => authorizedRoutes.filter((r) => r.showInDock),
    [authorizedRoutes]
  );

  const currentMeta = useMemo(
    () => resolveRouteMeta(location.pathname, authorizedRoutes),
    [location.pathname, authorizedRoutes]
  );

  const workspaceSiblings = useMemo(() => {
    if (!currentMeta?.workspace) return [];
    return dockRoutes.filter((r) => r.workspace === currentMeta.workspace);
  }, [dockRoutes, currentMeta?.workspace]);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const onOutside = (e) => {
      if (accountRef.current && !accountRef.current.contains(e.target)) {
        setAccountOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  useEffect(() => {
    setMobileNavOpen(false);
    setAccountOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const initials = (user?.name || 'LK')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0].toUpperCase())
    .join('');

  const envVariant =
    selectedRole === 'coordinator' && location.pathname === '/dashboard'
      ? 'management'
      : currentMeta?.envVariant || 'management';

  return (
    <>
      <SpatialEnvironment variant={envVariant} />
      <div className="ti-shell">
        {/* Top Integrated Command Strip */}
        <header className="ti-top ti-glass-top">
          <Link to="/dashboard" className="ti-brand" aria-label="Lakshya Control Home">
            <img src="/assets/lakshyalogo.ico" alt="Lakshya" className="ti-brand-logo" />
            <div className="ti-brand-copy">
              <strong>LAKSHYA</strong>
              <span>CONTROL</span>
            </div>
          </Link>

          <span className="ti-top-sep hidden md:block" aria-hidden="true" />

          <div className="hidden lg:flex flex-col min-w-0">
            <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-sky-300/90">
              {currentMeta.workspaceLabel || 'Workspace'}
            </span>
            <span className="text-xs font-semibold text-white truncate max-w-[160px]">
              {currentMeta.title}
            </span>
          </div>

          <button
            type="button"
            className="ti-search-trigger"
            onClick={() => setCmdOpen(true)}
            aria-label="Open command search (Ctrl+K)"
          >
            <HiOutlineSearch className="w-4 h-4 text-sky-300 shrink-0" />
            <span className="ti-search-trigger-text">Jump to workspace, route, or action...</span>
            <kbd className="ti-kbd">Ctrl+K</kbd>
          </button>

          <span className="ti-top-sep hidden sm:block" aria-hidden="true" />

          <div className="ti-top-actions">
            <EditionSwitcher />
            <button
              type="button"
              className="md:hidden inline-flex h-9 w-9 items-center justify-center rounded-lg border border-sky-300/25 bg-slate-900/80 text-sky-100"
              onClick={() => setMobileNavOpen((v) => !v)}
              aria-label={mobileNavOpen ? 'Close navigation menu' : 'Open navigation menu'}
            >
              {mobileNavOpen ? <HiOutlineX className="w-5 h-5" /> : <HiOutlineMenuAlt2 className="w-5 h-5" />}
            </button>

            <div className="relative" ref={accountRef}>
              <button
                type="button"
                onClick={() => setAccountOpen((v) => !v)}
                aria-expanded={accountOpen}
                aria-label="Account menu"
                className="flex items-center gap-2.5 h-9 pl-1.5 pr-2.5 rounded-full border border-sky-300/30 bg-slate-900/80 hover:border-sky-300/55 transition-colors"
              >
                <span className="h-6 w-6 rounded-full bg-gradient-to-br from-sky-400/80 to-sky-700 flex items-center justify-center text-[11px] font-bold text-white">
                  {initials}
                </span>
                <span className="hidden sm:flex flex-col items-start leading-none">
                  <span className="text-xs font-semibold text-white max-w-[110px] truncate">{user?.name || 'Operator'}</span>
                  <span className="text-[10px] uppercase tracking-wider text-sky-300">{selectedRole || user?.role}</span>
                </span>
                <HiOutlineChevronDown className="w-3.5 h-3.5 text-sky-200/80" />
              </button>

              {accountOpen && (
                <div className="ti-glass-menu absolute right-0 mt-2 w-60 p-3 z-50 space-y-2">
                  <div className="pb-2 border-b border-sky-300/15">
                    <p className="text-xs font-bold text-white truncate">{user?.name}</p>
                    <p className="text-[11px] text-slate-400 truncate">{user?.email}</p>
                    <span className="inline-block mt-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-sky-400/15 text-sky-200 border border-sky-300/25">
                      {user?.role} ({selectedRole})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-rose-300 hover:bg-rose-500/15 hover:text-rose-200 transition-colors"
                  >
                    <HiOutlineLogout className="w-4 h-4" />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Mobile Slide-down Navigation Drawer */}
        {mobileNavOpen && (
          <div className="md:hidden ti-glass-drawer p-3 mb-2 space-y-1">
            {dockRoutes.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                      isActive ? 'bg-sky-400/20 text-white border border-sky-300/40' : 'text-sky-100/80 hover:bg-white/5'
                    }`
                  }
                >
                  <Icon className="w-4 h-4 text-sky-300 shrink-0" />
                  <span>{item.title}</span>
                </NavLink>
              );
            })}
          </div>
        )}

        {/* Desktop Floating Glass Dock (+ Mobile Bottom Rail) */}
        <nav
          className={`ti-dock ti-glass-dock custom-scrollbar ${dockExpanded ? 'expanded' : ''}`}
          aria-label="Primary workspace navigation"
        >
          <button
            type="button"
            onClick={() => setDockExpanded((v) => !v)}
            className="ti-dock-item ti-dock-toggle"
            aria-label={dockExpanded ? 'Collapse navigation' : 'Expand navigation'}
            title={dockExpanded ? 'Collapse navigation' : 'Expand navigation'}
          >
            {dockExpanded ? <HiOutlineX className="w-4 h-4 shrink-0" /> : <HiOutlineMenuAlt2 className="w-4 h-4 shrink-0" />}
            {dockExpanded && <span className="ti-dock-label">Collapse Dock</span>}
          </button>

          <div className="ti-dock-sep" aria-hidden="true" />

          {dockRoutes.map((item, idx) => {
            const Icon = item.icon;
            const prevWorkspace = idx > 0 ? dockRoutes[idx - 1].workspace : item.workspace;
            return (
              <div key={item.path}>
                {idx > 0 && item.workspace !== prevWorkspace && (
                  <div className="ti-dock-sep" aria-hidden="true" />
                )}
                <NavLink
                  to={item.path}
                  aria-label={item.title}
                  title={item.title}
                  className={({ isActive }) => `ti-dock-item ${isActive ? 'active' : ''}`}
                >
                  <Icon className="w-[18px] h-[18px] shrink-0" />
                  {dockExpanded && <span className="ti-dock-label">{item.title}</span>}
                </NavLink>
              </div>
            );
          })}
        </nav>

        {/* Main Workspace Surface */}
        <main className="ti-main">
          {(currentMeta.parentPath || workspaceSiblings.length > 1) && (
            <div className="ti-glass-data px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                {currentMeta.parentPath && (
                  <Link
                    to={currentMeta.parentPath}
                    className="inline-flex items-center gap-1 text-sky-300 hover:text-white font-semibold"
                  >
                    <HiOutlineArrowLeft className="w-3.5 h-3.5" />
                    Back
                  </Link>
                )}
                {currentMeta.parentPath && <span className="text-slate-600">/</span>}
                <span className="font-semibold text-sky-200">{currentMeta.workspaceLabel}</span>
                <span className="text-slate-600">/</span>
                <span className="text-white font-semibold">{currentMeta.title}</span>
              </div>

              {workspaceSiblings.length > 1 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {workspaceSiblings.map((sib) => (
                    <NavLink
                      key={sib.path}
                      to={sib.path}
                      className={({ isActive }) =>
                        `px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                          isActive
                            ? 'bg-sky-400/20 text-white border border-sky-300/35'
                            : 'text-slate-300 hover:text-white hover:bg-white/5'
                        }`
                      }
                    >
                      {sib.title}
                    </NavLink>
                  ))}
                </div>
              )}
            </div>
          )}

          <ErrorBoundary>
            {isHistoricalReadOnly && selectedEdition && (
              <div className="mb-4 rounded-2xl border border-amber-400/35 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-100 flex flex-wrap items-center justify-between gap-2">
                <span>
                  Viewing <strong>{selectedEdition.name}</strong> ({selectedEdition.status} historical edition). Configuration mutations and new registrations are restricted.
                </span>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">
                  Historical Context
                </span>
              </div>
            )}
            <Outlet
              key={
                location.pathname.startsWith('/festival-editions')
                  ? 'festival-editions'
                  : selectedEditionId || 'legacy'
              }
            />
          </ErrorBoundary>
        </main>
      </div>

      <CommandPalette
        open={cmdOpen}
        onClose={() => setCmdOpen(false)}
        routes={authorizedRoutes}
        currentPath={location.pathname}
      />
    </>
  );
}

