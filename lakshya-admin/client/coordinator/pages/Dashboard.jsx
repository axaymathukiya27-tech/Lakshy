import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import toast from 'react-hot-toast';
import {
  HiOutlineUsers,
  HiOutlineQrcode,
  HiOutlineDocumentDownload,
  HiOutlineUserGroup,
  HiOutlineClipboardCheck,
} from 'react-icons/hi';
import { PageHeader } from '../../src/components/layout/PageHeader';
import { ContentContainer } from '../../src/components/layout/GlassPanel';
import { LoadingState, EmptyState } from '../../src/components/feedback/States';
import StatusBadge from '../../src/components/ui/StatusBadge';

export default function Dashboard() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAssigned = async () => {
      try {
        const { data } = await api.get('/users/me/profile');
        const user = data.data;
        setEvents(user.assignedEvents || []);
      } catch {
        toast.error('Failed to load events');
      } finally {
        setLoading(false);
      }
    };
    fetchAssigned();
  }, []);

  if (loading) return <LoadingState label="Loading assigned events..." fullScreen />;

  return (
    <ContentContainer>
      <PageHeader
        eyebrow="Operations Centre · Coordinator"
        title="My Assigned Events"
        subtitle="Manage event participants, team check-ins, and QR ticket verification."
      />

      {events.length === 0 ? (
        <EmptyState
          icon={HiOutlineDocumentDownload}
          title="No events assigned yet"
          description="You have not been assigned any events to coordinate. Contact your superadmin to assign events to your account."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {events.map((ev) => (
            <div key={ev._id} className="ti-glass-primary p-5 flex flex-col justify-between gap-5">
              <div>
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div className="min-w-0">
                    <h3 className="font-bold text-lg text-white leading-snug line-clamp-2">{ev.title}</h3>
                    <p className="text-xs text-sky-200/80 mt-0.5 capitalize">
                      {ev.category || 'General'} · {ev.eventType}
                    </p>
                  </div>
                  <StatusBadge
                    status={ev.isRegistrationOpen ? 'confirmed' : 'cancelled'}
                    label={ev.isRegistrationOpen ? 'Open' : 'Closed'}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <Link to={`/events/${ev._id}/participants`} className="btn-secondary justify-center">
                  <HiOutlineUsers className="w-4 h-4" /> Participants
                </Link>
                <Link to={`/events/${ev._id}/attendance`} className="btn-secondary justify-center">
                  <HiOutlineClipboardCheck className="w-4 h-4" /> Attendance
                </Link>
                {ev.eventType === 'team' && (
                  <Link to={`/events/${ev._id}/teams`} className="btn-secondary justify-center col-span-2">
                    <HiOutlineUserGroup className="w-4 h-4" /> Team Attendance
                  </Link>
                )}
                <Link to={`/events/${ev._id}/scan`} className="btn-primary justify-center col-span-2">
                  <HiOutlineQrcode className="w-4 h-4" /> Scan QR Tickets
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </ContentContainer>
  );
}
