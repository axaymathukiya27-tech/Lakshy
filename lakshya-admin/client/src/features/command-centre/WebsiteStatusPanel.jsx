import { HiOutlineGlobeAlt, HiOutlineExternalLink } from 'react-icons/hi';

export default function WebsiteStatusPanel({ website }) {
  const isOpen = website?.registrationAvailability === 'open';

  return (
    <section
      className="ti-glass-data p-5 flex flex-col justify-between gap-4"
      aria-label="Website Status"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <HiOutlineGlobeAlt className="w-4 h-4 text-sky-300" />
          <h3 className="text-base font-bold text-white">Website Status</h3>
        </div>
        <span className="rounded-full border border-slate-400/30 bg-slate-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-slate-300">
          {website?.healthStatus || 'Not monitored'}
        </span>
      </div>

      <div className="relative overflow-hidden rounded-2xl border border-sky-300/20 bg-slate-950/50">
        <img
          src={website?.previewImage || '/assets/ldce1.jpg'}
          alt="Public Festival Portal Preview"
          className="h-32 w-full object-cover opacity-75"
        />
        <div
          className="absolute inset-0 flex flex-col justify-end p-3"
          style={{
            background:
              'linear-gradient(180deg, rgba(6, 14, 24, 0.1) 0%, rgba(6, 14, 24, 0.92) 95%)',
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-white truncate">
              {website?.publicWebsiteUrl || 'https://lakshya.ldce.ac.in'}
            </span>
            <span
              className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase shrink-0 ${
                isOpen
                  ? 'bg-emerald-400/20 text-emerald-200 border border-emerald-400/35'
                  : 'bg-slate-400/20 text-slate-300 border border-slate-400/30'
              }`}
            >
              {isOpen ? 'Open' : 'Closed'}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5 text-xs">
        <div className="rounded-xl border border-sky-300/15 bg-slate-950/40 p-2.5">
          <span className="text-[11px] text-slate-400 block">Open Events</span>
          <span className="text-sm font-bold text-white tabular-nums">
            {website?.openEventsCount ?? 0} / {website?.totalEventsCount ?? 0}
          </span>
        </div>
        <div className="rounded-xl border border-sky-300/15 bg-slate-950/40 p-2.5">
          <span className="text-[11px] text-slate-400 block">Telemetry</span>
          <span className="text-xs font-semibold text-slate-300">
            {website?.healthStatus || 'Not monitored'}
          </span>
        </div>
      </div>

      {website?.publicWebsiteUrl && (
        <a
          href={website.publicWebsiteUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-sky-300/30 bg-sky-400/10 px-3 py-2 text-xs font-semibold text-sky-100 hover:bg-sky-400/20 transition-colors"
        >
          Open Public Portal <HiOutlineExternalLink className="w-3.5 h-3.5" />
        </a>
      )}
    </section>
  );
}

