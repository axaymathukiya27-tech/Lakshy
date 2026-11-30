import { useEffect, useRef, useState } from 'react';
import { initLakshya3Scene } from './Lakshya3Scene.js';
import { interestRegister } from '../api.js';
import InterestModal from './InterestModal.jsx';
import { validateInterestForm } from './interestValidation.js';
import './lakshya3.css';

const INITIAL_FORM = {
  fullName: '',
  email: '',
  phone: '',
  institution: '',
  branch: '',
  academicYear: '',
  consent: false,
};

const PHASE_LABEL = {
  loading: 'Loading environment',
  preparing: 'Preparing materials',
};

/**
 * Lakshya 3.0 landing — Above and Below realities (Checkpoint V1 interface).
 *
 * Editorial composition: a monumental wordmark anchored lower-left with the institution
 * kicker and the Coming Soon line, a text-led Register Interest action, and a vertical
 * waterline navigator on the right whose marker follows the camera's real height above or
 * below the surface. Below keeps the same identity in an outlined, aquatic treatment.
 * Loading progress reports real phases (asset counts, then material preparation).
 */
export default function Lakshya3Landing() {
  const containerRef = useRef(null);
  const [phase, setPhase] = useState({ phase: 'loading', loaded: 0, total: 0 });
  const [ready, setReady] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(INITIAL_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(null);
  const triggerRef = useRef(null);
  const [reality, setReality] = useState('above'); // side of the water the camera is on
  const [depth, setDepth] = useState(2.7);
  const [sw, setSw] = useState({ state: 'ABOVE_READY', target: 'above', preparing: null });
  const [ent, setEnt] = useState({ phase: 'pre', progress: 0, loaded: 0, total: 0 });
  const ctrlRef = useRef(null);
  const below = reality === 'below';

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;
    const ctrl = initLakshya3Scene(el, {
      onPhase: setPhase,
      onReady: () => setReady(true),
      onReality: setReality,
      onSwitch: setSw,
      onDepth: (y) => setDepth(Math.round(y * 10) / 10),
      onEntrance: (e) => setEnt((prev) => ({ ...prev, ...e })),
      onContextLost: () => setErrorMsg('Graphics context interrupted. Please reload the page.'),
      onError: (err) => setErrorMsg(err?.message || 'Unable to initialize 3D scene.'),
    });
    ctrlRef.current = ctrl;
    return () => {
      ctrlRef.current = null;
      ctrl.dispose();
    };
  }, []);

  const entering = ent.phase === 'visible' || ent.phase === 'running' || ent.phase === 'holding' || ent.phase === 'skipping';
  const tunnelUp = ent.phase !== 'pre';
  const canSkip = entering && !ready;
  useEffect(() => {
    if (!canSkip) return undefined;
    const onKey = (e) => e.key === 'Escape' && ctrlRef.current?.skip();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [canSkip]);

  const handleFormChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setFieldErrors((prev) => (prev[field] ? { ...prev, [field]: '' } : prev));
    if (submitError) setSubmitError('');
  };

  const handleCloseModal = () => {
    setModalOpen(false);
    setTimeout(() => triggerRef.current?.focus(), 0);
  };

  const handleSubmitInterest = async (e) => {
    e.preventDefault();
    if (submitting) return;
    const clientErrs = validateInterestForm(form);
    if (Object.keys(clientErrs).length > 0) {
      setFieldErrors(clientErrs);
      return;
    }
    setSubmitting(true);
    setSubmitError('');
    setFieldErrors({});
    try {
      const res = await interestRegister({
        ...form,
        reality,
      });
      setSubmitted(res.data || { fullName: form.fullName, email: form.email });
    } catch (err) {
      if (Array.isArray(err.errors) && err.errors.length > 0) {
        const mapped = {};
        for (const item of err.errors) {
          if (item.field) mapped[item.field] = item.message;
        }
        setFieldErrors(mapped);
      }
      setSubmitError(err.message || 'Unable to submit registration. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetInterest = () => {
    setSubmitted(null);
    setForm(INITIAL_FORM);
    setFieldErrors({});
    setSubmitError('');
  };

  const pct = phase.total ? Math.round((phase.loaded / phase.total) * 100) : 0;

  // The navigator reflects the real scene state: the settled reality is "pressed"; a requested
  // one shows progress (preparing with real asset counts, then descending / surfacing).
  const settled = sw.state === 'BELOW_READY' ? 'below' : sw.state === 'ABOVE_READY' || sw.state === 'ENTRANCE' || sw.state === 'RECOVERY' || sw.state === 'BELOW_PREPARING' ? 'above' : null;
  const busy = sw.state === 'BELOW_PREPARING' || sw.state.startsWith('TRANSITION');
  const prep = sw.preparing;
  const status =
    sw.state === 'BELOW_PREPARING'
      ? prep?.phase === 'loading' && prep.total ? `Preparing Below · ${prep.loaded}/${prep.total}` : 'Preparing Below'
      : sw.state === 'TRANSITION_TO_BELOW' ? 'Descending'
      : sw.state === 'TRANSITION_TO_ABOVE' ? 'Surfacing'
      : sw.state === 'RECOVERY' ? 'Below unavailable — try again'
      : '';
  const request = (r) => ctrlRef.current?.request(r);
  // Marker position on the navigator track: +3 m at the top, -5 m at the bottom, waterline at 37.5%.
  const markerPct = Math.min(100, Math.max(0, ((3 - depth) / 8) * 100));
  const depthLabel = `${depth >= 0 ? '+' : '−'}${Math.abs(depth).toFixed(1)} m`;

  return (
    <main
      data-l3-ready={ready ? '1' : '0'}
      data-l3-reality={reality}
      data-l3-state={sw.state}
      className={`l3 relative w-screen h-[100dvh] overflow-hidden bg-[#0b1418] select-none ${below ? 'l3-below' : 'l3-above'} ${ready ? 'l3-in' : ''}`}
    >
      <div ref={containerRef} className="absolute inset-0 w-full h-full" />

      {/* Cinematic grading scrims: anchor the type, never a box. */}
      <div aria-hidden="true" className="l3-scrim pointer-events-none absolute inset-0" />

      {/* Institution line, top-left. */}
      <div className="l3-kicker pointer-events-none absolute z-10 flex items-center gap-4">
        <span className="l3-rule" />
        <p>L. D. College of Engineering · Ahmedabad</p>
      </div>

      {/* Wordmark block, lower-left (top on portrait phones). */}
      <section className="l3-title pointer-events-none absolute z-10" aria-label="Lakshya 3.0">
        <h1 className="l3-wordmark" aria-label="Lakshya 3.0">
          <span className="l3-word" aria-hidden="true">
            {'LAKSHYA'.split('').map((ch, i) => (
              <span key={i} style={{ '--i': i }}>{ch}</span>
            ))}
          </span>
          <span className="l3-version" aria-hidden="true">3.0</span>
        </h1>
        <div className="l3-sub">
          <p className="l3-soon">Coming Soon</p>
          <span className="l3-rule l3-rule-long" />
        </div>
      </section>

      {/* Register Interest: text-led action with a circled arrow, not a pill. */}
      <button ref={triggerRef} type="button" onClick={() => setModalOpen(true)} className="l3-cta absolute z-10">
        <span className="l3-cta-label">Register Interest</span>
        <span className="l3-cta-orb" aria-hidden="true">
          <svg viewBox="0 0 24 24"><path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="1.4" /></svg>
        </span>
      </button>

      {/* Waterline navigator: vertical track, live altitude marker, Above / Below. */}
      <nav aria-label="Dimension switcher" aria-busy={busy || undefined} aria-disabled={sw.state === 'ENTRANCE' || undefined} className="l3-nav absolute z-10">
        <button type="button" aria-pressed={settled === 'above'} onClick={() => request('above')} className={`l3-nav-btn ${settled === 'above' ? 'is-on' : ''} ${sw.target === 'above' && busy ? 'is-pending' : ''}`}>
          Above
        </button>
        <div className="l3-track" aria-hidden="true">
          <span className="l3-track-air" />
          <span className="l3-track-water" />
          <svg className="l3-wave" viewBox="0 0 60 10" preserveAspectRatio="none"><path d="M0 5 C7.5 1 15 1 22.5 5 S37.5 9 45 5 S56 1 60 3" fill="none" stroke="currentColor" strokeWidth="1.1" /></svg>
          <span className="l3-marker" style={{ top: `${markerPct}%` }}>
            <i />
            <b>{depthLabel}</b>
          </span>
        </div>
        <button type="button" aria-pressed={settled === 'below'} onClick={() => request('below')} className={`l3-nav-btn ${settled === 'below' ? 'is-on' : ''} ${sw.target === 'below' && busy ? 'is-pending' : ''}`}>
          Below
        </button>
        <p aria-live="polite" className={`l3-status ${status ? 'is-shown' : ''}`}>{status}</p>
      </nav>

      {canSkip && (
        <button type="button" onClick={() => ctrlRef.current?.skip()} className="l3-skip absolute z-20" aria-label="Skip intro">
          <span>Skip intro</span>
          <i aria-hidden="true"><b style={{ transform: `scaleX(${Math.min(1, ent.progress || 0)})` }} /></i>
        </button>
      )}
      {ent.phase === 'holding' && !ready && (
        <p role="status" aria-live="polite" className="l3-hold absolute z-10">
          {ent.total ? `Preparing environment · ${ent.loaded}/${ent.total}` : 'Preparing environment'}
        </p>
      )}

      <InterestModal
        open={modalOpen}
        onClose={handleCloseModal}
        form={form}
        onChange={handleFormChange}
        fieldErrors={fieldErrors}
        submitError={submitError}
        submitting={submitting}
        submitted={submitted}
        onSubmit={handleSubmitInterest}
        onReset={handleResetInterest}
      />

      {!ready && !errorMsg && (
        <div className={`l3-loading fixed inset-0 z-20 flex flex-col items-center justify-center bg-[#0b1418] text-stone-200 px-6 ${tunnelUp ? 'is-out' : ''}`}>
          <p className="l3-loading-mark">LAKSHYA <span>3.0</span></p>
          <div className="relative w-56 h-px bg-stone-800 overflow-hidden mt-6">
            {phase.phase === 'loading' ? (
              <div className="h-full bg-[#e9d8bd] transition-[width] duration-300" style={{ width: `${pct}%` }} />
            ) : (
              <div className="absolute inset-y-0 w-1/3 bg-[#e9d8bd] animate-[l3sweep_1.2s_ease-in-out_infinite]" />
            )}
          </div>
          <p className="mt-3 font-mono text-[10px] tracking-[0.25em] uppercase text-stone-400" aria-live="polite">
            {PHASE_LABEL[phase.phase] || PHASE_LABEL.loading}
            {phase.phase === 'loading' && phase.total ? ` · ${phase.loaded}/${phase.total}` : ''}
          </p>
        </div>
      )}

      {errorMsg && (
        <div className="fixed inset-0 z-30 flex flex-col items-center justify-center bg-[#0b1418] text-stone-200 px-6 text-center">
          <h1 className="l3-loading-mark mb-2">LAKSHYA <span>3.0</span></h1>
          <p className="text-sm text-stone-400 max-w-md">{errorMsg}</p>
        </div>
      )}
    </main>
  );
}
