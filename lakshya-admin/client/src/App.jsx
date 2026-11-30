import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import PrivateRoute from './components/PrivateRoute';
import RoleRoute from './components/RoleRoute';
import RoleLayout from './components/RoleLayout';
import Login from './pages/Login';
import { LoadingState } from './components/feedback/States';

const RoleDashboard = lazy(() => import('./pages/RoleDashboard'));
const FestivalEditions = lazy(() => import('./features/editions/FestivalEditionsPage'));
const AnalyticsOverview = lazy(() => import('@admin/pages/AnalyticsOverview'));
const Events = lazy(() => import('@admin/pages/Events'));
const EventForm = lazy(() => import('@admin/pages/EventForm'));
const Coordinators = lazy(() => import('@admin/pages/Coordinators'));
const CoordinatorForm = lazy(() => import('@admin/pages/CoordinatorForm'));
const Users = lazy(() => import('@admin/pages/Users'));
const Registrations = lazy(() => import('@admin/pages/Registrations'));
const Payments = lazy(() => import('@admin/pages/Payments'));
const AuditLogs = lazy(() => import('@admin/pages/AuditLogs'));
const Export = lazy(() => import('@admin/pages/Export'));
const BulkEmail = lazy(() => import('@admin/pages/BulkEmail'));
const BulkEmailJobs = lazy(() => import('@admin/pages/BulkEmailJobs'));
const BulkEmailJobDetail = lazy(() => import('@admin/pages/BulkEmailJobDetail'));
const Referrals = lazy(() => import('@admin/pages/Referrals'));
const OrdersList = lazy(() => import('@admin/pages/OrdersList'));
const OrderDetail = lazy(() => import('@admin/pages/OrderDetail'));
const RegistrationDetail = lazy(() => import('@admin/pages/RegistrationDetail'));
const TicketsList = lazy(() => import('@admin/pages/TicketsList'));
const UserDetail = lazy(() => import('@admin/pages/UserDetail'));
const TeamsList = lazy(() => import('@admin/pages/TeamsList'));
const AlumniManagementPage = lazy(() => import('@admin/pages/AlumniManagementPage'));
const InterestRegistrationsPage = lazy(() => import('@admin/pages/InterestRegistrationsPage'));
const HackathonImport = lazy(() => import('@admin/pages/HackathonImport'));
const EventInsights = lazy(() => import('@admin/pages/EventInsights'));
const Certificates = lazy(() => import('@admin/pages/Certificates'));
const CertificateValidator = lazy(() => import('@admin/pages/CertificateValidator'));

// Coordinator pages
const Participants = lazy(() => import('@coordinator/pages/Participants'));
const Teams = lazy(() => import('@coordinator/pages/Teams'));
const Attendance = lazy(() => import('@coordinator/pages/Attendance'));
const QRScanner = lazy(() => import('@coordinator/pages/QRScanner'));

export default function App() {
  return (
    <>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            borderRadius: '14px',
            background: 'rgba(11, 24, 38, 0.94)',
            color: '#f2f8fc',
            border: '1px solid rgba(131, 216, 255, 0.28)',
            backdropFilter: 'blur(16px)',
            fontSize: '12px',
            fontWeight: '600',
            padding: '12px 18px',
            boxShadow: '0 14px 30px rgba(0, 0, 0, 0.5)',
          },
        }}
      />
      <Suspense fallback={<LoadingState fullScreen label="Loading Lakshya Control..." />}>
        <Routes>
          {/* Public */}
          <Route path="/login" element={<Login />} />
          <Route path="/verify-certificate" element={<CertificateValidator />} />

          {/* Protected – RoleLayout renders Titanium & Ice ApplicationShell */}
          <Route
            path="/"
            element={
              <PrivateRoute>
                <RoleLayout />
              </PrivateRoute>
            }
          >
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<RoleDashboard />} />
            <Route path="festival-editions" element={<RoleRoute role="admin"><FestivalEditions /></RoleRoute>} />
            <Route path="analytics-overview" element={<RoleRoute role="admin"><AnalyticsOverview /></RoleRoute>} />
            <Route path="event-insights" element={<RoleRoute role="admin"><EventInsights /></RoleRoute>} />

            {/* Admin-only routes */}
            <Route path="events" element={<RoleRoute role="admin"><Events /></RoleRoute>} />
            <Route path="events/new" element={<RoleRoute role="admin" requireSuperadmin><EventForm /></RoleRoute>} />
            <Route path="events/:id/edit" element={<RoleRoute role="admin" requireSuperadmin><EventForm /></RoleRoute>} />
            <Route path="coordinators" element={<RoleRoute role="admin"><Coordinators /></RoleRoute>} />
            <Route path="coordinators/new" element={<RoleRoute role="admin" requireSuperadmin><CoordinatorForm /></RoleRoute>} />
            <Route path="users" element={<RoleRoute role="admin"><Users /></RoleRoute>} />
            <Route path="registrations" element={<RoleRoute role="admin"><Registrations /></RoleRoute>} />
            <Route path="payments" element={<RoleRoute role="admin"><Payments /></RoleRoute>} />
            <Route path="audit-logs" element={<RoleRoute role="admin" requireSuperadmin><AuditLogs /></RoleRoute>} />
            <Route path="export" element={<RoleRoute role="admin"><Export /></RoleRoute>} />
            <Route path="bulk-email" element={<RoleRoute role="admin" requireSuperadmin><BulkEmail /></RoleRoute>} />
            <Route path="bulk-email/jobs" element={<RoleRoute role="admin" requireSuperadmin><BulkEmailJobs /></RoleRoute>} />
            <Route path="bulk-email/jobs/:jobId" element={<RoleRoute role="admin" requireSuperadmin><BulkEmailJobDetail /></RoleRoute>} />
            <Route path="referrals" element={<RoleRoute role="admin"><Referrals /></RoleRoute>} />
            <Route path="orders" element={<RoleRoute role="admin"><OrdersList /></RoleRoute>} />
            <Route path="orders/:id" element={<RoleRoute role="admin"><OrderDetail /></RoleRoute>} />
            <Route path="registrations/:id" element={<RoleRoute role="admin"><RegistrationDetail /></RoleRoute>} />
            <Route path="tickets-list" element={<RoleRoute role="admin"><TicketsList /></RoleRoute>} />
            <Route path="users/:id" element={<RoleRoute role="admin"><UserDetail /></RoleRoute>} />
            <Route path="teams" element={<RoleRoute role="admin"><TeamsList /></RoleRoute>} />
            <Route path="alumni" element={<RoleRoute role="admin"><AlumniManagementPage /></RoleRoute>} />
            <Route path="interest-registrations" element={<RoleRoute role="admin"><InterestRegistrationsPage /></RoleRoute>} />
            <Route path="hackathon" element={<RoleRoute role="admin" requireSuperadmin><HackathonImport /></RoleRoute>} />
            <Route path="certificates" element={<RoleRoute role="admin" requireSuperadmin><Certificates /></RoleRoute>} />
            <Route path="certificates/validator" element={<RoleRoute role="admin" requireSuperadmin><CertificateValidator /></RoleRoute>} />

            {/* Coordinator-only routes */}
            <Route path="events/:id/participants" element={<RoleRoute role="coordinator"><Participants /></RoleRoute>} />
            <Route path="events/:id/teams" element={<RoleRoute role="coordinator"><Teams /></RoleRoute>} />
            <Route path="events/:id/attendance" element={<RoleRoute role="coordinator"><Attendance /></RoleRoute>} />
            <Route path="events/:id/scan" element={<RoleRoute role="coordinator"><QRScanner /></RoleRoute>} />
          </Route>

          {/* Catch-all */}
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </Suspense>
    </>
  );
}
