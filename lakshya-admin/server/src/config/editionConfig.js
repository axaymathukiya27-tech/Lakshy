module.exports = {
  isEditionIsolationEnabled: () => process.env.EDITION_ISOLATION_ENABLED === 'true',
  publicSyncSupported: false,
  allowedTransitions: {
    DRAFT: ['READY'],
    READY: ['DRAFT', 'ACTIVE'],
    ACTIVE: ['CLOSED'],
    CLOSED: ['ARCHIVED'],
    ARCHIVED: [],
  },
  protectedMutationStatuses: new Set(['ARCHIVED']),
  lifecycleReadOnlyStatuses: new Set(['CLOSED', 'ARCHIVED']),
};

