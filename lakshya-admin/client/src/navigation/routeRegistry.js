import {
  HiOutlineChartBar,
  HiOutlineTrendingUp,
  HiOutlineCalendar,
  HiOutlineUsers,
  HiOutlineUserGroup,
  HiOutlineTicket,
  HiOutlineClipboardCheck,
  HiOutlineCreditCard,
  HiOutlineReceiptTax,
  HiOutlineTag,
  HiOutlineMail,
  HiOutlineInboxIn,
  HiOutlineSparkles,
  HiOutlineShieldCheck,
  HiOutlineDocumentDownload,
  HiOutlineLightningBolt,
  HiOutlinePlusCircle,
} from 'react-icons/hi';

/**
 * Authoritative route & workspace registry for navigation, breadcrumbs, and Ctrl+K command palette.
 * Only exposes routes that actually exist in App.jsx and enforces role visibility.
 */
export const WORKSPACE_GROUPS = [
  { id: 'command', label: 'Command Centre' },
  { id: 'festival', label: 'Festival Manager' },
  { id: 'participants', label: 'Participant Centre' },
  { id: 'finance', label: 'Finance Centre' },
  { id: 'operations', label: 'Operations Centre' },
  { id: 'comms', label: 'Communications' },
  { id: 'analytics', label: 'Analytics' },
  { id: 'administration', label: 'Administration' },
];

export const ROUTE_REGISTRY = [
  // Command Centre
  {
    path: '/dashboard',
    title: 'Command Centre',
    workspace: 'command',
    workspaceLabel: 'Command Centre',
    envVariant: 'command',
    icon: HiOutlineChartBar,
    roles: ['admin', 'superadmin', 'coordinator'],
    showInDock: true,
    keywords: ['dashboard', 'overview', 'home', 'stats', 'kpi'],
  },
  {
    path: '/analytics-overview',
    title: 'Analytics Overview',
    workspace: 'analytics',
    workspaceLabel: 'Analytics',
    envVariant: 'management',
    icon: HiOutlineChartBar,
    roles: ['admin', 'superadmin'],
    showInDock: true,
    keywords: ['analytics', 'legacy', 'overview', 'revenue', 'charts'],
  },
  {
    path: '/event-insights',
    title: 'Event Insights',
    workspace: 'analytics',
    workspaceLabel: 'Analytics',
    icon: HiOutlineTrendingUp,
    roles: ['admin', 'superadmin'],
    showInDock: true,
    keywords: ['insights', 'units', 'participants', 'charts'],
  },

  // Festival Manager
  {
    path: '/festival-editions',
    title: 'Festival Editions',
    workspace: 'festival',
    workspaceLabel: 'Festival Manager',
    envVariant: 'management',
    icon: HiOutlineSparkles,
    roles: ['admin', 'superadmin'],
    showInDock: true,
    keywords: ['editions', 'festival', 'clone', 'lifecycle', 'draft', 'active'],
  },
  {
    path: '/events',
    title: 'Events',
    workspace: 'festival',
    workspaceLabel: 'Festival Manager',
    icon: HiOutlineCalendar,
    roles: ['admin', 'superadmin'],
    showInDock: true,
    keywords: ['events', 'schedule', 'capacity', 'manage'],
  },
  {
    path: '/events/new',
    title: 'Create Event',
    workspace: 'festival',
    workspaceLabel: 'Festival Manager',
    envVariant: 'editor',
    parentPath: '/events',
    icon: HiOutlinePlusCircle,
    roles: ['superadmin'],
    showInDock: false,
    keywords: ['new event', 'add event', 'create'],
  },

  // Participant Centre
  {
    path: '/users',
    title: 'Users',
    workspace: 'participants',
    workspaceLabel: 'Participant Centre',
    icon: HiOutlineUsers,
    roles: ['admin', 'superadmin'],
    showInDock: true,
    keywords: ['users', 'accounts', 'block', 'students'],
  },
  {
    path: '/registrations',
    title: 'Registrations',
    workspace: 'participants',
    workspaceLabel: 'Participant Centre',
    icon: HiOutlineTicket,
    roles: ['admin', 'superadmin'],
    showInDock: true,
    keywords: ['registrations', 'entries', 'enrollments'],
  },
  {
    path: '/teams',
    title: 'Teams',
    workspace: 'participants',
    workspaceLabel: 'Participant Centre',
    icon: HiOutlineUserGroup,
    roles: ['admin', 'superadmin'],
    showInDock: true,
    keywords: ['teams', 'rosters', 'leaders'],
  },
  {
    path: '/tickets-list',
    title: 'Tickets',
    workspace: 'participants',
    workspaceLabel: 'Participant Centre',
    icon: HiOutlineClipboardCheck,
    roles: ['admin', 'superadmin'],
    showInDock: true,
    keywords: ['tickets', 'qr', 'passes'],
  },
  {
    path: '/alumni',
    title: 'Alumni',
    workspace: 'participants',
    workspaceLabel: 'Participant Centre',
    icon: HiOutlineSparkles,
    roles: ['admin', 'superadmin'],
    showInDock: true,
    keywords: ['alumni', 'submissions', 'priority'],
  },
  {
    path: '/interest-registrations',
    title: 'Interest Leads',
    workspace: 'participants',
    workspaceLabel: 'Participant Centre',
    icon: HiOutlineInboxIn,
    roles: ['admin', 'superadmin'],
    showInDock: true,
    keywords: ['interest', 'lakshya 3.0', 'leads', 'pre-register'],
  },

  // Finance Centre
  {
    path: '/payments',
    title: 'Payments',
    workspace: 'finance',
    workspaceLabel: 'Finance Centre',
    icon: HiOutlineCreditCard,
    roles: ['admin', 'superadmin'],
    showInDock: true,
    keywords: ['payments', 'transactions', 'verify'],
  },
  {
    path: '/orders',
    title: 'Orders',
    workspace: 'finance',
    workspaceLabel: 'Finance Centre',
    icon: HiOutlineReceiptTax,
    roles: ['admin', 'superadmin'],
    showInDock: true,
    keywords: ['orders', 'razorpay', 'fulfill'],
  },
  {
    path: '/referrals',
    title: 'Referrals',
    workspace: 'finance',
    workspaceLabel: 'Finance Centre',
    icon: HiOutlineTag,
    roles: ['admin', 'superadmin'],
    showInDock: true,
    keywords: ['referrals', 'ambassador', 'codes', 'leaderboard'],
  },

  // Operations Centre
  {
    path: '/coordinators',
    title: 'Coordinators',
    workspace: 'operations',
    workspaceLabel: 'Operations Centre',
    icon: HiOutlineUserGroup,
    roles: ['admin', 'superadmin'],
    showInDock: true,
    keywords: ['coordinators', 'staff', 'assign'],
  },
  {
    path: '/coordinators/new',
    title: 'Add Coordinator',
    workspace: 'operations',
    workspaceLabel: 'Operations Centre',
    parentPath: '/coordinators',
    icon: HiOutlinePlusCircle,
    roles: ['superadmin'],
    showInDock: false,
    keywords: ['new coordinator', 'create coordinator'],
  },
  {
    path: '/hackathon',
    title: 'Hackathon Import',
    workspace: 'operations',
    workspaceLabel: 'Operations Centre',
    icon: HiOutlineLightningBolt,
    roles: ['superadmin'],
    showInDock: true,
    keywords: ['hackathon', 'import', 'csv', 'xlsx', 'teams'],
  },
  {
    path: '/certificates',
    title: 'Certificates',
    workspace: 'operations',
    workspaceLabel: 'Operations Centre',
    icon: HiOutlineSparkles,
    roles: ['superadmin'],
    showInDock: true,
    keywords: ['certificates', 'pdf', 'generate', 'send'],
  },
  {
    path: '/certificates/validator',
    title: 'Cert Validator',
    workspace: 'operations',
    workspaceLabel: 'Operations Centre',
    icon: HiOutlineShieldCheck,
    roles: ['superadmin'],
    showInDock: true,
    keywords: ['verify', 'certificate', 'hash', 'validator'],
  },

  // Communications
  {
    path: '/bulk-email',
    title: 'Bulk Email',
    workspace: 'comms',
    workspaceLabel: 'Communications',
    icon: HiOutlineMail,
    roles: ['superadmin'],
    showInDock: true,
    keywords: ['email', 'mail', 'campaign', 'send'],
  },
  {
    path: '/bulk-email/jobs',
    title: 'Email Jobs',
    workspace: 'comms',
    workspaceLabel: 'Communications',
    icon: HiOutlineInboxIn,
    roles: ['superadmin'],
    showInDock: true,
    keywords: ['email jobs', 'logs', 'delivery'],
  },

  // Analytics
  {
    path: '/export',
    title: 'Export Data',
    workspace: 'analytics',
    workspaceLabel: 'Analytics',
    icon: HiOutlineDocumentDownload,
    roles: ['admin', 'superadmin'],
    showInDock: true,
    keywords: ['export', 'csv', 'excel', 'download'],
  },

  // Administration
  {
    path: '/audit-logs',
    title: 'Audit Logs',
    workspace: 'administration',
    workspaceLabel: 'Administration',
    icon: HiOutlineShieldCheck,
    roles: ['superadmin'],
    showInDock: true,
    keywords: ['audit', 'security', 'logs', 'history'],
  },
];

export function getAuthorizedRoutes({ userRole, selectedRole }) {
  const effectiveRole = selectedRole === 'coordinator' ? 'coordinator' : userRole;
  return ROUTE_REGISTRY.filter((item) => item.roles.includes(effectiveRole));
}

export function resolveRouteMeta(pathname, routes = ROUTE_REGISTRY) {
  const exact = routes.find((r) => r.path === pathname);
  if (exact) return exact;
  if (pathname.startsWith('/events/') && pathname.endsWith('/edit')) {
    return { title: 'Edit Event', workspaceLabel: 'Festival Manager', parentPath: '/events', envVariant: 'editor' };
  }
  if (pathname === '/coordinators/new' || pathname === '/bulk-email' || pathname === '/certificates') {
    const matched = routes.find((r) => r.path === pathname);
    if (matched) return { ...matched, envVariant: 'editor' };
  }
  if (pathname.startsWith('/events/') && pathname.includes('/participants')) {
    return { title: 'Participants', workspaceLabel: 'Operations Centre', parentPath: '/dashboard' };
  }
  if (pathname.startsWith('/events/') && pathname.includes('/teams')) {
    return { title: 'Team Attendance', workspaceLabel: 'Operations Centre', parentPath: '/dashboard' };
  }
  if (pathname.startsWith('/events/') && pathname.includes('/attendance')) {
    return { title: 'Attendance', workspaceLabel: 'Operations Centre', parentPath: '/dashboard' };
  }
  if (pathname.startsWith('/events/') && pathname.includes('/scan')) {
    return { title: 'QR Scanner', workspaceLabel: 'Operations Centre', parentPath: '/dashboard' };
  }
  if (pathname.startsWith('/users/')) {
    return { title: 'User Detail', workspaceLabel: 'Participant Centre', parentPath: '/users' };
  }
  if (pathname.startsWith('/registrations/')) {
    return { title: 'Registration Detail', workspaceLabel: 'Participant Centre', parentPath: '/registrations' };
  }
  if (pathname.startsWith('/orders/')) {
    return { title: 'Order Detail', workspaceLabel: 'Finance Centre', parentPath: '/orders' };
  }
  if (pathname.startsWith('/bulk-email/jobs/')) {
    return { title: 'Email Job Detail', workspaceLabel: 'Communications', parentPath: '/bulk-email/jobs' };
  }
  return { title: 'Lakshya Control', workspaceLabel: 'Workspace' };
}

