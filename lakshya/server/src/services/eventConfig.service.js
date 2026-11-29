import fs from 'fs';

const EVENTS_PATH = new URL('../config/events.json', import.meta.url);

let _cache = null;

function loadOnce() {
  if (_cache) return _cache;
  const raw = fs.readFileSync(EVENTS_PATH, 'utf-8');
  const parsed = JSON.parse(raw);

  const events = Array.isArray(parsed) ? parsed : parsed?.events;
  if (!Array.isArray(events)) {
    throw new Error('Invalid events config: expected array');
  }

  const byId = new Map();
  const bySlug = new Map();

  for (const ev of events) {
    const normalized = {
      ...ev,
      _id: ev?._id?.toString?.() ?? String(ev?._id ?? ''),
      slug: (ev?.slug ?? '').toString(),
      extraFields: Array.isArray(ev?.extraFields) ? ev.extraFields : [],
    };

    if (!normalized._id) throw new Error(`Invalid events config: event missing _id (slug=${normalized.slug})`);
    if (!normalized.slug) throw new Error(`Invalid events config: event missing slug (_id=${normalized._id})`);

    byId.set(normalized._id, normalized);
    bySlug.set(normalized.slug, normalized);
  }

  _cache = { events: events.map(e => ({ ...e, _id: String(e._id), extraFields: Array.isArray(e.extraFields) ? e.extraFields : [] })), byId, bySlug };
  return _cache;
}

function toIdString(id) {
  if (!id) return '';
  if (typeof id === 'string') return id;
  if (typeof id === 'object' && typeof id.toString === 'function') return id.toString();
  return String(id);
}

function pickEventFields(event, select) {
  if (!event) return null;
  if (!select) return { ...event };
  const out = {};
  for (const key of select.split(' ')) {
    if (!key) continue;
    if (event[key] !== undefined) out[key] = event[key];
  }
  // always keep _id + slug for compatibility when "populating"
  out._id = event._id;
  out.slug = event.slug;
  return out;
}

export function getAllEvents() {
  const { events } = loadOnce();
  // mimic: sort({ isFlagship: -1, createdAt: 1 })
  return [...events].sort((a, b) => {
    const af = a.isFlagship ? 1 : 0;
    const bf = b.isFlagship ? 1 : 0;
    if (af !== bf) return bf - af;
    return events.indexOf(a) - events.indexOf(b);
  });
}

export function getActiveEvents() {
  return getAllEvents().filter((e) => e.isRegistrationOpen !== false);
}

export function getEventBySlug(slug) {
  if (!slug) return null;
  const { bySlug } = loadOnce();
  return bySlug.get(String(slug)) || null;
}

export function getEventById(id) {
  const { byId } = loadOnce();
  const key = toIdString(id);
  if (!key) return null;
  return byId.get(key) || null;
}

export function getEventExtraFields(eventIdOrSlug) {
  const ev = getEventById(eventIdOrSlug) || getEventBySlug(eventIdOrSlug);
  return ev?.extraFields || [];
}

export function validateEventExtraFields(eventIdOrSlug, submittedData = {}) {
  const fields = getEventExtraFields(eventIdOrSlug);
  if (!fields || fields.length === 0) return [];

  const errors = [];
  for (const field of fields) {
    const val = submittedData[field.name ?? field.key];
    if (field.required && (val === undefined || val === null || val === '')) {
      errors.push(`${field.label || field.name} is required`);
      continue;
    }
    if (val !== undefined && val !== null && val !== '') {
      if (field.type === 'select' && Array.isArray(field.options) && field.options.length > 0) {
        if (!field.options.includes(val)) {
          errors.push(`${field.label || field.name}: invalid option "${val}"`);
        }
      }
      if (field.type === 'email' && !/^\S+@\S+\.\S+$/.test(val)) {
        errors.push(`${field.label || field.name}: invalid email`);
      }
      if (field.type === 'url' && !/^https?:\/\/.+/.test(val)) {
        errors.push(`${field.label || field.name}: invalid URL`);
      }
      if (field.type === 'number' && isNaN(Number(val))) {
        errors.push(`${field.label || field.name}: must be a number`);
      }
    }
  }
  return errors;
}

/**
 * Replaces Mongoose populate('eventId', '...') by attaching
 * a projected event object from JSON config.
 */
export function populateEventRef(doc, { refKey = 'eventId', select } = {}) {
  if (!doc) return doc;
  const id = doc[refKey];
  const ev = getEventById(id);
  if (!ev) return doc;
  return { ...doc, [refKey]: pickEventFields(ev, select) };
}

export function populateEventRefMany(docs, opts) {
  if (!Array.isArray(docs)) return docs;
  return docs.map((d) => populateEventRef(d, opts));
}

// ─── NEW: Normalized pricing/participation config ─────────────────────────────

/**
 * Return a normalized pricingConfig from an event.
 * Supports events with explicit pricingConfig and legacy events with only registrationFee.
 *
 * @param {Object} event
 * @returns {Object} pricingConfig
 */
export function getNormalizedPricingConfig(event) {
  if (!event) return { mode: 'free', currency: 'INR' };

  // If event already has a well-formed pricingConfig, use it directly
  if (event.pricingConfig && event.pricingConfig.mode) {
    return { currency: 'INR', ...event.pricingConfig };
  }

  // Backward-compatibility shim: derive from legacy fields
  const fee = Number(event.registrationFee) || 0;
  const isPaid = event.isPaid === true || fee > 0;

  if (!isPaid) {
    return { mode: 'free', currency: 'INR' };
  }

  // Legacy paid events stored a flat fee — could be per_person or per_team.
  // We default to per_person for individual events, per_team for team events.
  const eventType = event.eventType || 'solo';
  if (eventType === 'team') {
    return { mode: 'per_team', currency: 'INR', perTeamAmount: fee };
  }
  return { mode: 'per_person', currency: 'INR', perPersonAmount: fee };
}

/**
 * Return a normalized participationConfig from an event.
 * Supports events with explicit participationConfig and legacy events.
 *
 * @param {Object} event
 * @returns {{ mode: 'individual'|'team'|'both', minMembers: number, maxMembers: number, exactMembers: number|null }}
 */
export function getNormalizedParticipationConfig(event) {
  if (!event) return { mode: 'individual', minMembers: 1, maxMembers: 1, exactMembers: null };

  // Explicit config present
  if (event.participationConfig && event.participationConfig.mode) {
    const pc = event.participationConfig;
    return {
      mode: pc.mode,
      minMembers: Number(pc.minMembers) || 1,
      maxMembers: Number(pc.maxMembers) || (pc.exactMembers ? Number(pc.exactMembers) : 99),
      exactMembers: pc.exactMembers != null ? Number(pc.exactMembers) : null,
    };
  }

  // Legacy shim: derive from eventType + teamSizeMin/Max
  const legacyType = event.eventType || 'solo';
  if (legacyType === 'solo') {
    return { mode: 'individual', minMembers: 1, maxMembers: 1, exactMembers: null };
  }

  const min = Number(event.teamSizeMin) || 2;
  const max = Number(event.teamSizeMax) || 4;
  const exact = min === max ? min : null;

  return {
    mode: 'team',
    minMembers: min,
    maxMembers: max,
    exactMembers: exact,
  };
}

/**
 * Return a display-friendly representation of the event for API responses.
 * Includes normalized pricingConfig + participationConfig.
 */
export function getEnrichedEvent(event) {
  if (!event) return null;
  return {
    ...event,
    pricingConfig: getNormalizedPricingConfig(event),
    participationConfig: getNormalizedParticipationConfig(event),
  };
}
