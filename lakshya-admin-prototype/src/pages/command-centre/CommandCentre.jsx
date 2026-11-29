import { Calendar, MapPin, Users, Layers, Ticket, Trophy, Globe, Activity, Plus, ExternalLink, Zap } from 'lucide-react';
import { useStore } from '../../data/prototypeStore';
import RegistrationAreaChart from '../../components/charts/RegistrationAreaChart';

export default function CommandCentre({ onNavigate }) {
  const { edition, events, participants, draftCms, publishedCms, versions } = useStore();
  const isDirty = JSON.stringify(draftCms) !== JSON.stringify(publishedCms);

  const totalRegistrations = events.reduce((s, e) => s + e.registered, 0);
  const teamRegistrations = events
    .filter((e) => e.mode === 'team')
    .reduce((s, e) => s + e.registered, 0);

  const paidEvents = events.filter((e) => e.fee > 0);
  const totalEventRevenue = paidEvents.reduce((s, e) => s + e.registered * e.fee, 0);
  const segmentColors = ['#a8ecff', '#3eb6ee', '#6c95b0'];
  const revenueBreakdown = paidEvents.map((e, idx) => {
    const amount = e.registered * e.fee;
    const pct = totalEventRevenue > 0 ? Math.round((amount / totalEventRevenue) * 100) : 0;
    return { id: e.id, title: e.title, amount, pct, color: segmentColors[idx % segmentColors.length] };
  });

  const latestVersion = versions[0]?.version || 'v1.0';

  return (
    <div className="cc-root">
      <section className="heading">
        <div>
          <div className="eyebrow">LAKSHYA CONTROL · EDITION <span>{edition}</span></div>
          <h1>Command Centre</h1>
          <p className="muted">Festival operations &nbsp;·&nbsp; Registrations &nbsp;·&nbsp; Events &nbsp;·&nbsp; Website</p>
        </div>
        <div className="actions">
          <button type="button" className="control" onClick={() => onNavigate('events')}><Plus size={15} />Create</button>
          <button type="button" className="control" onClick={() => onNavigate('operations')}>Run operation</button>
          <button type="button" className="control primary" onClick={() => onNavigate('events')}>Festival tools</button>
        </div>
      </section>

      <section className="upper">
        <article className="hero glass">
          <div className="hero-art" aria-hidden="true">
            <img src="/assets/ldce1.jpg" alt="" className="hero-photo" />
            <img src="/assets/mandala.svg" alt="" className="hero-mandala" />
            <div className="hero-scrim" />
          </div>
          <div className="hero-top">
            <span className="tag">✧ FESTIVAL OVERVIEW</span>
            <span className="status"><span className="dot" />{edition === '2027' ? 'Draft edition' : 'Demo edition'}</span>
          </div>
          <div>
            <h2>{publishedCms.festivalName}</h2>
            <p className="subtitle">{publishedCms.tagline}</p>
            <div className="hero-meta">
              <span><Calendar size={15} />{publishedCms.dates}</span>
              <span><MapPin size={15} />{publishedCms.venue}</span>
            </div>
          </div>
          <div className="metric-strip">
            <div className="metric">
              <Users size={19} color="#8ad8fc" />
              <div><strong>{totalRegistrations}</strong><small>Total registrations</small></div>
            </div>
            <div className="metric">
              <Calendar size={19} color="#8ad8fc" />
              <div><strong>{events.length}</strong><small>Active events</small></div>
            </div>
            <div className="metric">
              <Layers size={19} color="#8ad8fc" />
              <div><strong>{teamRegistrations}</strong><small>Team entries</small></div>
            </div>
            <div className="metric">
              <Ticket size={19} color="#8ad8fc" />
              <div><strong>{participants.length}</strong><small>Recent orders</small></div>
            </div>
          </div>
        </article>

        <div className="right">
          <RegistrationAreaChart />
          <article className="glass glass-analytics panel">
            <div className="panel-head">
              <h2 className="panel-title"><Layers size={16} style={{ color: '#9be4ff' }} />Revenue overview</h2>
            </div>
            <div className="value-row">
              <span className="value">₹{totalEventRevenue.toLocaleString('en-IN')}</span>
              <span className="gain">Derived from {paidEvents.length} paid events</span>
            </div>
            <div className="bar" aria-label="Event fee revenue composition">
              {revenueBreakdown.map((seg) => (
                <div
                  key={seg.id}
                  className="bar-seg"
                  style={{ width: `${seg.pct}%`, background: seg.color }}
                  title={`${seg.title}: ₹${seg.amount.toLocaleString('en-IN')} (${seg.pct}%)`}
                />
              ))}
            </div>
            <div className="legend">
              {revenueBreakdown.map((seg) => (
                <span key={seg.id}>
                  <b style={{ background: seg.color }} />
                  {seg.title.split(' ').slice(0, 2).join(' ')} {seg.pct}%
                </span>
              ))}
            </div>
          </article>
        </div>
      </section>

      <section className="lower">
        <article className="glass glass-data panel">
          <div className="panel-head">
            <h2 className="panel-title"><Trophy size={16} style={{ color: '#9be4ff' }} />Event performance</h2>
            <button type="button" className="textbtn" onClick={() => onNavigate('events')}>View all ↗</button>
          </div>
          {events.map((e, i) => (
            <div key={e.id} className="rank-row">
              <span className="rank">{i + 1}</span>
              <div className="grow"><strong>{e.title}</strong></div>
              <span className="muted">{e.registered} reg</span>
            </div>
          ))}
        </article>

        <article className="glass glass-data panel">
          <div className="panel-head">
            <h2 className="panel-title"><Globe size={16} style={{ color: '#9be4ff' }} />Website status</h2>
            <span className="status"><span className="dot" />{isDirty ? 'Draft' : 'Published'}</span>
          </div>
          <div className="website">
            <div className="mini-site">
              <img src="/assets/ldce1.jpg" alt="" className="mini-site-bg" />
              <div className="mini-site-scrim" />
              <div className="mini-site-chrome">
                <span className="mini-dots"><i /><i /><i /></span>
                <span>lakshya.ldce.ac.in</span>
              </div>
              <div className="mini-site-body">
                <small>PARALLEL REALISM PREVIEW</small>
                <strong>{publishedCms.festivalName}</strong>
                <span>{publishedCms.sections.filter((s) => s.visible).length} live sections</span>
                <button type="button" className="control" onClick={() => onNavigate('studio')}>Open Studio</button>
              </div>
            </div>
            <div>
              <div className="web-stat"><ExternalLink size={16} color="#7adaff" /><div><strong>{latestVersion}</strong><small>Published revision</small></div></div>
              <div className="web-stat"><Layers size={16} color="#7adaff" /><div><strong>{isDirty ? 1 : 0}</strong><small>Draft changes</small></div></div>
              <div className="web-stat"><Zap size={16} color="#7adaff" /><div><strong>Ready</strong><small>Local simulation</small></div></div>
            </div>
          </div>
        </article>

        <article className="glass glass-data panel">
          <div className="panel-head">
            <h2 className="panel-title"><Activity size={16} style={{ color: '#9be4ff' }} />Recent registrations</h2>
            <button type="button" className="textbtn" onClick={() => onNavigate('participants')}>View all ↗</button>
          </div>
          {participants.map((p) => (
            <div key={p.id} className="activity">
              <span className="avatar">{p.name.split(' ').map((n) => n[0]).join('')}</span>
              <div className="grow"><strong>{p.name}</strong><small>{p.event}</small></div>
              <span className={`status ${p.status === 'pending' ? 'pending' : ''}`}>{p.status}</span>
            </div>
          ))}
        </article>
      </section>

      <footer className="foot">
        <span>LAKSHYA CONTROL PROTOTYPE · Synthetic shared state · Titanium &amp; Ice</span>
        <span>Permanent Dark Theme</span>
      </footer>
    </div>
  );
}
