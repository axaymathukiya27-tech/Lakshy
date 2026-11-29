/**
 * PricingDisplay – shows event pricing info based on pricingConfig
 * Renders: "₹100 per person", "₹300 per team", slabs table, early bird badge, or "Free"
 */
import { Clock, Tag, Zap } from 'lucide-react';

function formatAmount(amount) {
  return `₹${Number(amount).toLocaleString('en-IN')}`;
}

export default function PricingDisplay({ event, compact = false }) {
  const pc = event?.pricingConfig;
  if (!pc || pc.mode === 'free') {
    return (
      <span className="text-green-400 font-mono text-sm tracking-wide flex items-center gap-1.5">
        <Zap size={12} /> Free
      </span>
    );
  }

  const earlyBird = pc.earlyBird;
  const isEarlyBirdActive = earlyBird?.enabled && (!earlyBird.deadline || new Date(earlyBird.deadline) > new Date());

  if (compact) {
    // Compact mode: single-line for cart items / cards
    return (
      <div className="flex items-center gap-2 flex-wrap">
        <PricingLabel pc={pc} earlyBirdActive={isEarlyBirdActive} />
        {isEarlyBirdActive && <EarlyBirdBadge deadline={earlyBird.deadline} compact />}
      </div>
    );
  }

  // Full mode: for event detail page
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3 flex-wrap">
        <PricingLabel pc={pc} earlyBirdActive={isEarlyBirdActive} />
        {isEarlyBirdActive && <EarlyBirdBadge deadline={earlyBird.deadline} />}
      </div>

      {pc.mode === 'slab' && Array.isArray(pc.slabs) && pc.slabs.length > 0 && (
        <div className="bg-black/30 border border-amber-900/20 rounded-lg p-3 mt-2">
          <p className="text-[10px] uppercase tracking-widest text-amber-300/50 mb-2 font-mono">Size-Based Pricing</p>
          <div className="space-y-1.5">
            {pc.slabs.map((slab, i) => (
              <div key={i} className="flex items-center justify-between text-sm">
                <span className="text-amber-100/70">
                  {slab.label || `${slab.minMembers}${slab.maxMembers && slab.maxMembers !== slab.minMembers ? `–${slab.maxMembers}` : ''} member${slab.maxMembers !== 1 ? 's' : ''}`}
                </span>
                <span className="text-amber-300 font-mono font-medium">{formatAmount(slab.amount)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {pc.mode === 'hybrid' && pc.hybridOptions && (
        <div className="bg-black/30 border border-amber-900/20 rounded-lg p-3 mt-2">
          <p className="text-[10px] uppercase tracking-widest text-amber-300/50 mb-2 font-mono">Registration Options</p>
          <div className="space-y-1.5">
            {pc.hybridOptions.allowIndividual && (
              <div className="flex items-center justify-between text-sm">
                <span className="text-amber-100/70">Individual</span>
                <span className="text-amber-300 font-mono font-medium">{formatAmount(pc.hybridOptions.individualAmount)}</span>
              </div>
            )}
            {pc.hybridOptions.allowTeam && (
              <div className="flex items-center justify-between text-sm">
                <span className="text-amber-100/70">Team</span>
                <span className="text-amber-300 font-mono font-medium">{formatAmount(pc.hybridOptions.teamAmount)}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {isEarlyBirdActive && earlyBird && (
        <div className="bg-green-950/30 border border-green-800/30 rounded-lg p-3 mt-2">
          <p className="text-green-300 text-xs flex items-center gap-2">
            <Clock size={12} />
            {earlyBird.deadline
              ? `Early bird pricing active until ${new Date(earlyBird.deadline).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}`
              : 'Early bird pricing active'}
          </p>
          {earlyBird.perTeamAmount != null && (
            <p className="text-green-200 text-sm mt-1 font-mono">{formatAmount(earlyBird.perTeamAmount)} per team <span className="text-green-100/50 line-through ml-2">{formatAmount(pc.perTeamAmount)}</span></p>
          )}
          {earlyBird.perPersonAmount != null && (
            <p className="text-green-200 text-sm mt-1 font-mono">{formatAmount(earlyBird.perPersonAmount)} per person <span className="text-green-100/50 line-through ml-2">{formatAmount(pc.perPersonAmount)}</span></p>
          )}
        </div>
      )}
    </div>
  );
}

function PricingLabel({ pc, earlyBirdActive }) {
  const eb = pc.earlyBird;
  switch (pc.mode) {
    case 'per_person': {
      const amt = earlyBirdActive && eb?.perPersonAmount != null ? eb.perPersonAmount : pc.perPersonAmount;
      return (
        <span className="text-amber-300 font-mono text-sm flex items-center gap-1.5">
          <Tag size={12} /> {formatAmount(amt)} per person
          {earlyBirdActive && eb?.perPersonAmount != null && (
            <span className="text-amber-100/30 line-through text-xs ml-1">{formatAmount(pc.perPersonAmount)}</span>
          )}
        </span>
      );
    }
    case 'per_team': {
      const amt = earlyBirdActive && eb?.perTeamAmount != null ? eb.perTeamAmount : pc.perTeamAmount;
      return (
        <span className="text-amber-300 font-mono text-sm flex items-center gap-1.5">
          <Tag size={12} /> {formatAmount(amt)} per team
          {earlyBirdActive && eb?.perTeamAmount != null && (
            <span className="text-amber-100/30 line-through text-xs ml-1">{formatAmount(pc.perTeamAmount)}</span>
          )}
        </span>
      );
    }
    case 'slab':
      return (
        <span className="text-amber-300 font-mono text-sm flex items-center gap-1.5">
          <Tag size={12} /> Slab pricing
        </span>
      );
    case 'hybrid':
      return (
        <span className="text-amber-300 font-mono text-sm flex items-center gap-1.5">
          <Tag size={12} /> Flexible pricing
        </span>
      );
    default:
      return (
        <span className="text-green-400 font-mono text-sm flex items-center gap-1.5">
          <Zap size={12} /> Free
        </span>
      );
  }
}

function EarlyBirdBadge({ deadline, compact = false }) {
  if (compact) {
    return (
      <span className="text-[10px] bg-green-900/40 text-green-300 border border-green-700/40 px-2 py-0.5 rounded font-mono uppercase tracking-wider">
        Early Bird
      </span>
    );
  }

  if (!deadline) {
    return (
      <span className="text-xs bg-green-900/40 text-green-300 border border-green-700/40 px-2.5 py-1 rounded font-mono flex items-center gap-1.5">
        <Clock size={11} />
        Early Bird Price Active
      </span>
    );
  }

  const deadlineDate = new Date(deadline);
  const now = new Date();
  const daysLeft = Math.ceil((deadlineDate - now) / (1000 * 60 * 60 * 24));

  return (
    <span className="text-xs bg-green-900/40 text-green-300 border border-green-700/40 px-2.5 py-1 rounded font-mono flex items-center gap-1.5">
      <Clock size={11} />
      Early Bird {daysLeft > 0 ? `• ${daysLeft} day${daysLeft !== 1 ? 's' : ''} left` : '• Ending soon'}
    </span>
  );
}
