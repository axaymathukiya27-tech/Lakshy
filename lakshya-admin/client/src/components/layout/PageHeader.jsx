import { Link } from 'react-router-dom';
import { HiOutlineChevronRight } from 'react-icons/hi';

export function Breadcrumbs({ items = [] }) {
  if (!items.length) return null;
  return (
    <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-slate-400 mb-1.5">
      {items.map((item, idx) => {
        const isLast = idx === items.length - 1;
        return (
          <span key={`${item.label}-${idx}`} className="inline-flex items-center gap-1.5">
            {idx > 0 && <HiOutlineChevronRight className="w-3.5 h-3.5 text-slate-500" />}
            {item.to && !isLast ? (
              <Link to={item.to} className="hover:text-sky-300 transition-colors">
                {item.label}
              </Link>
            ) : (
              <span className={isLast ? 'text-sky-200 font-medium' : ''}>{item.label}</span>
            )}
          </span>
        );
      })}
    </nav>
  );
}

export function PageHeader({ eyebrow, title, subtitle, breadcrumbs, actions }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4 pb-1">
      <div className="min-w-0">
        {breadcrumbs && <Breadcrumbs items={breadcrumbs} />}
        {eyebrow && (
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-sky-300 mb-1">{eyebrow}</p>
        )}
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">{title}</h1>
        {subtitle && <p className="text-sm text-slate-400 mt-1">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

export function WorkspaceHeader(props) {
  return <PageHeader {...props} />;
}

