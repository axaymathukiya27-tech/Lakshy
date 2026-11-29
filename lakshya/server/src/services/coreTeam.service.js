import fs from 'fs';

const CORE_TEAM_PATH = new URL('../config/coreTeam.json', import.meta.url);

let _cache = null;

function loadOnce() {
  if (_cache) return _cache;
  const raw = fs.readFileSync(CORE_TEAM_PATH, 'utf-8');
  const parsed = JSON.parse(raw);
  if (!Array.isArray(parsed)) throw new Error('Invalid coreTeam config: expected array');
  _cache = parsed;
  return _cache;
}

function persist(members) {
  fs.writeFileSync(CORE_TEAM_PATH, JSON.stringify(members, null, 2) + '\n', 'utf-8');
  _cache = members;
}

export function getCoreTeam() {
  return [...loadOnce()].sort((a, b) => (a.order || 999) - (b.order || 999));
}

export function getCoreTeamByTeam(team) {
  if (!team) return getCoreTeam();
  const t = String(team).toLowerCase();
  return getCoreTeam().filter((m) => String(m.team || '').toLowerCase() === t);
}

export function replaceCoreTeam(members) {
  if (!Array.isArray(members)) throw new Error('members must be an array');
  persist(members);
  return getCoreTeam();
}

export function updateCoreMember(id, patch) {
  const members = loadOnce();
  const key = String(id || '');
  const idx = members.findIndex((m) => String(m?._id ?? '') === key);
  if (idx === -1) return null;
  const updated = { ...members[idx], ...patch, _id: members[idx]._id };
  const next = [...members];
  next[idx] = updated;
  persist(next);
  return updated;
}

export function deleteCoreMember(id) {
  const members = loadOnce();
  const key = String(id || '');
  const idx = members.findIndex((m) => String(m?._id ?? '') === key);
  if (idx === -1) return null;
  const next = members.filter((m) => String(m?._id ?? '') !== key);
  persist(next);
  return true;
}

