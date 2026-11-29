module.exports = {
  capacity: {
    nearPct: 80,
    criticalPct: 95,
    overPct: 100,
  },
  deadlines: {
    closingSoonHours: 24,
    upcomingEventHours: 48,
  },
  cache: {
    ttlMs: 30 * 1000,
    maxEntries: 100,
  },
  timezone: 'Asia/Kolkata',
  timezoneOffsetMinutes: 330,
  maxCustomRangeDays: 366,
  recentRegistrationsLimit: 5,
};

