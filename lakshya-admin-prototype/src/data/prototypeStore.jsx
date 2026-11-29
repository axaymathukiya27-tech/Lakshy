import { createContext, useContext, useState, useEffect } from 'react';

const StoreContext = createContext(null);

const INITIAL_CMS = {
  festivalName: 'Lakshya 2026',
  tagline: 'Where Legacy Inspires Innovation',
  dates: '18 & 19 April 2026',
  venue: 'L.D. College of Engineering, Ahmedabad',
  sections: [
    { id: 'hero', label: 'Hero & Countdown', visible: true, heading: 'LAKSHYA 2.0', cta: 'Explore Events' },
    { id: 'about', label: 'The Legacy (About)', visible: true, heading: '78 Years of Excellence', cta: 'Our Story' },
    { id: 'events', label: 'Events Arena', visible: true, heading: 'Flagship & Technical Events', cta: 'Register Now' },
    { id: 'sponsors', label: 'Sponsors & Partners', visible: true, heading: 'Strategic Collaboration', cta: 'Partner With Us' },
    { id: 'faqs', label: 'FAQs & Contact', visible: true, heading: 'Knowledge Base', cta: 'Contact Team' },
  ],
};

const INITIAL_EVENTS = [
  { id: 'ev-1', title: '24 Hours Hackathon', category: 'Software', mode: 'team', fee: 400, capacity: 60, registered: 54, open: true, status: 'published' },
  { id: 'ev-2', title: 'RoboRush', category: 'Robotics', mode: 'team', fee: 300, capacity: 40, registered: 28, open: true, status: 'published' },
  { id: 'ev-3', title: 'Drone Grand Prix', category: 'Aero', mode: 'team', fee: 400, capacity: 30, registered: 19, open: true, status: 'published' },
  { id: 'ev-4', title: 'TechTrace', category: 'Quiz', mode: 'solo', fee: 0, capacity: 150, registered: 112, open: true, status: 'published' },
];

const INITIAL_PARTICIPANTS = [
  { id: 'REG-101', name: 'Aarav Patel', email: 'aarav@ldce.ac.in', event: '24 Hours Hackathon', type: 'Team', amount: 400, status: 'confirmed' },
  { id: 'REG-102', name: 'Diya Shah', email: 'diya@nirmauni.ac.in', event: 'RoboRush', type: 'Team', amount: 300, status: 'confirmed' },
  { id: 'REG-103', name: 'Krish Mehta', email: 'krish@gtu.edu.in', event: 'TechTrace', type: 'Solo', amount: 0, status: 'confirmed' },
  { id: 'REG-104', name: 'Riya Joshi', email: 'riya@ldce.ac.in', event: 'Drone Grand Prix', type: 'Team', amount: 400, status: 'pending' },
];

const INITIAL_MEDIA = [
  { id: 'med-1', name: 'lakshya-hero-banner.webp', folder: 'Brand', visibility: 'public', size: '420 KB', usedIn: 'Hero Section' },
  { id: 'med-2', name: 'hackathon-rulebook-2026.pdf', folder: 'Rulebooks', visibility: 'public', size: '1.2 MB', usedIn: '24 Hours Hackathon' },
  { id: 'med-3', name: 'hackathon-import-batch-1.xlsx', folder: 'Imports', visibility: 'private', size: '84 KB', usedIn: 'Operations Centre' },
];

export function StoreProvider({ children }) {
  const [edition, setEdition] = useState('2026');
  const [role, setRole] = useState('superadmin');
  const [draftCms, setDraftCms] = useState(INITIAL_CMS);
  const [publishedCms, setPublishedCms] = useState(INITIAL_CMS);
  const [versions, setVersions] = useState([
    { version: 'v1.0', publishedAt: '2026-11-20 10:00', author: 'Superadmin', note: 'Initial Lakshya 2026 publish', snapshot: INITIAL_CMS },
  ]);
  const [events, setEvents] = useState(INITIAL_EVENTS);
  const [participants, setParticipants] = useState(INITIAL_PARTICIPANTS);
  const [media] = useState(INITIAL_MEDIA);
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    try {
      localStorage.removeItem('lc_theme');
    } catch {
      // Ignore storage access errors in restricted contexts
    }
    document.documentElement.setAttribute('data-theme', 'dark');
  }, []);

  const notify = (message, tone = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, message, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200);
  };

  const publishCms = (note = 'Published from Website Studio') => {
    const nextVer = `v1.${versions.length}`;
    setPublishedCms(draftCms);
    setVersions((v) => [{ version: nextVer, publishedAt: 'Just now', author: role, note, snapshot: draftCms }, ...v]);
    notify(`Published ${nextVer} to synthetic public contract`, 'success');
  };

  const restoreVersion = (ver) => {
    setDraftCms(ver.snapshot);
    notify(`Restored ${ver.version} into Draft`, 'info');
  };

  const cancelRegistration = (regId) => {
    setParticipants((prev) => prev.map((p) => (p.id === regId ? { ...p, status: 'cancelled' } : p)));
    notify(`Registration ${regId} cancelled (synthetic)`, 'warning');
  };

  return (
    <StoreContext.Provider value={{
      edition, setEdition, role, setRole,
      draftCms, setDraftCms, publishedCms, publishCms, versions, restoreVersion,
      events, setEvents, participants, cancelRegistration, media, toasts, notify,
    }}>
      {children}
    </StoreContext.Provider>
  );
}

export const useStore = () => useContext(StoreContext);

