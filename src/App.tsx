import { useCallback, useEffect, useRef, useState } from 'react';
import ActiveTheoryStage from '@/components/ActiveTheoryStage';
import ShowcaseCarousel from '@/components/ShowcaseCarousel';
import TerminalHud from '@/components/TerminalHud';
import DetailDrawer, { type DrawerState } from '@/components/DetailDrawer';
import ContactOverlay from '@/components/ContactOverlay';
import { SHOWCASE_ITEMS, type ShowcaseFilter, type ShowcaseItem } from '@/data/showcase';
import { AMBIENT_TRACKS, OpticalAmbientSynth } from '@/lib/ambientAudio';

const LOADER_TOTAL = 21;

export default function App() {
  const [lang, setLang] = useState<'zh' | 'en'>('zh');
  const [contactOpen, setContactOpen] = useState(false);
  const [activeFilter, setActiveFilter] = useState<ShowcaseFilter>('all');
  const [drawer, setDrawer] = useState<DrawerState | null>(null);

  // Loader state (Active Theory signature pure-black cyan 01/21 -> 21/21 counter)
  const [loaderStep, setLoaderStep] = useState(1);
  const [loaderDone, setLoaderDone] = useState(false);
  const stageReadyRef = useRef(false);

  // Smooth lerped scroll state synced to both WebGL and DOM layers
  const scrollTargetRef = useRef(0);
  const scrollProgressRef = useRef(0);
  const scrollVelocityRef = useRef(0);
  const [scrollP, setScrollP] = useState(0);
  const [scrollVel, setScrollVel] = useState(0);

  // Cursor volumetric diagonal cyan streak position
  const streakRef = useRef<HTMLDivElement | null>(null);

  // Optional subtle ambient audio synth (muted by default)
  const synthRef = useRef<OpticalAmbientSynth | null>(null);
  const [audioOn, setAudioOn] = useState(false);
  const [trackTitle, setTrackTitle] = useState(AMBIENT_TRACKS[0].title);

  useEffect(() => {
    const synth = new OpticalAmbientSynth();
    synthRef.current = synth;
    return () => {
      synth.dispose();
      synthRef.current = null;
    };
  }, []);

  // Fast, crisp 01/21 -> 21/21 opening counter
  useEffect(() => {
    let step = 1;
    const timer = window.setInterval(() => {
      step = Math.min(LOADER_TOTAL, step + (stageReadyRef.current ? 3 : 2));
      setLoaderStep(step);
      if (step >= LOADER_TOTAL) {
        window.clearInterval(timer);
        window.setTimeout(() => setLoaderDone(true), 220);
      }
    }, 36);
    return () => window.clearInterval(timer);
  }, []);

  const handleStageReady = useCallback(() => {
    stageReadyRef.current = true;
  }, []);

  // Smooth inertial virtual scroll tracker
  useEffect(() => {
    const updateScrollTarget = () => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      scrollTargetRef.current = Math.max(0, Math.min(1, window.scrollY / maxScroll));
    };
    window.addEventListener('scroll', updateScrollTarget, { passive: true });
    window.addEventListener('resize', updateScrollTarget, { passive: true });
    updateScrollTarget();

    let rafId = 0;
    let alive = true;
    let lastTime = performance.now();
    let lastReportedP = -1;
    let lastReportedVel = 0;
    const loop = (now: number) => {
      if (!alive) return;
      rafId = requestAnimationFrame(loop);
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;
      const prev = scrollProgressRef.current;
      // Frame-rate independent smooth inertial damping (identical feel from 15fps to 144Hz)
      const alpha = 1 - Math.exp(-7.2 * dt);
      const next = prev + (scrollTargetRef.current - prev) * alpha;
      const vel = (next - prev) / Math.max(0.008, dt) * 0.016;
      scrollProgressRef.current = next;
      scrollVelocityRef.current = vel;
      if (Math.abs(next - lastReportedP) > 0.00025 || Math.abs(vel - lastReportedVel) > 0.00025) {
        lastReportedP = next;
        lastReportedVel = vel;
        setScrollP(next);
        setScrollVel(vel);
      } else if (lastReportedVel !== 0) {
        lastReportedVel = 0;
        setScrollVel(0);
      }
    };
    rafId = requestAnimationFrame(loop);

    return () => {
      alive = false;
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', updateScrollTarget);
      window.removeEventListener('resize', updateScrollTarget);
    };
  }, []);

  // Volumetric cyan/ice cursor streak tracking (zero React re-renders)
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!streakRef.current) return;
      const xPct = (e.clientX / Math.max(1, window.innerWidth)) * 100;
      const yPct = (e.clientY / Math.max(1, window.innerHeight)) * 100;
      streakRef.current.style.setProperty('--mx', `${xPct.toFixed(1)}%`);
      streakRef.current.style.setProperty('--my', `${yPct.toFixed(1)}%`);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, []);

  // Escape closes drawers / contact overlay cleanly
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (drawer) setDrawer(null);
        else if (contactOpen) setContactOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawer, contactOpen]);

  const scrollToProgress = (targetP: number) => {
    setContactOpen(false);
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    window.scrollTo({ top: targetP * maxScroll, behavior: 'smooth' });
  };

  const handleFilterChange = (filter: ShowcaseFilter) => {
    setActiveFilter(filter);
    // Smoothly bring showcase carousel into view at its start if scrolled away
    if (scrollP < 0.37 || scrollP > 0.74) {
      scrollToProgress(0.41);
    } else {
      scrollToProgress(0.41);
    }
  };

  const handleSelectShowcaseItem = (item: ShowcaseItem) => {
    setDrawer({ kind: item.drawerKind });
  };

  const handleToggleAudio = () => {
    if (!synthRef.current) return;
    const playing = synthRef.current.toggle();
    setAudioOn(playing);
  };

  const handleStepTrack = (delta: number) => {
    if (!synthRef.current) return;
    const next = synthRef.current.stepTrack(delta);
    setTrackTitle(next.title);
    if (!audioOn) {
      synthRef.current.start();
      setAudioOn(true);
    }
  };

  // Per-act visibility envelopes
  const act1Op = Math.max(0, 1 - scrollP / 0.11) * (contactOpen ? 0 : 1);
  const act2In = Math.max(0, Math.min(1, (scrollP - 0.11) / 0.11));
  const act2Out = Math.max(0, Math.min(1, (0.37 - scrollP) / 0.08));
  const act2Op = act2In * act2Out * (contactOpen ? 0.14 : 1);
  const act3HudVisible = scrollP >= 0.34 && scrollP <= 0.76 && !contactOpen && !drawer;
  const act4In = Math.max(0, Math.min(1, (scrollP - 0.76) / 0.12)) * (contactOpen ? 0 : 1);

  return (
    <div className="relative min-h-screen w-full bg-[#020508] text-white">
      {/* 1. Full-Bleed Continuous 5-Act WebGL Stage */}
      <ActiveTheoryStage
        scrollProgressRef={scrollProgressRef}
        scrollVelocityRef={scrollVelocityRef}
        contactOpen={contactOpen}
        onReady={handleStageReady}
      />

      {/* 2. Atmospheric Teal Corner Glow + Volumetric Cursor Light Streak + Subtle Film Grain */}
      <div
        className="pointer-events-none fixed inset-0 z-[1]"
        style={{
          background:
            'radial-gradient(ellipse 46% 38% at 8% 8%, rgba(16, 56, 62, 0.36), transparent 70%), radial-gradient(ellipse 42% 40% at 6% 94%, rgba(18, 62, 68, 0.32), transparent 68%)',
        }}
        aria-hidden="true"
      />
      <div
        ref={streakRef}
        className="pointer-events-none fixed inset-0 z-[2] transition-opacity duration-500"
        style={{
          background:
            'radial-gradient(ellipse 36% 24% at var(--mx, 50%) var(--my, 50%), rgba(0, 255, 255, 0.13), rgba(108, 123, 255, 0.04) 45%, transparent 72%)',
          mixBlendMode: 'screen',
        }}
        aria-hidden="true"
      />
      <div className="at-film-grain pointer-events-none fixed inset-0 z-[3]" aria-hidden="true" />

      {/* 3. Persistent Top-Right Active Theory Capsule Pill + Track / Lang Sub-Bar */}
      <header className="fixed top-6 right-5 z-40 flex flex-col items-end gap-2.5 sm:top-8 sm:right-9">
        <nav
          className="at-nav-pill inline-flex h-11 items-center gap-4 rounded-full px-5 font-hud text-[11px] uppercase sm:px-6"
          aria-label="Primary navigation"
        >
          <button
            type="button"
            data-active={scrollP >= 0.35 && scrollP <= 0.77 && !contactOpen}
            onClick={() => scrollToProgress(0.42)}
            className="at-nav-item cursor-pointer"
          >
            {lang === 'zh' ? '成果' : 'WORK'}
          </button>

          {/* Hairline divider morphs into glowing optical sine wave when Contact is open */}
          <span className="flex w-10 items-center justify-center" aria-hidden="true">
            {contactOpen ? (
              <svg viewBox="0 0 40 12" className="h-3 w-10 text-cyan-200">
                <path
                  d="M 1 6 Q 10 1, 20 6 T 39 6"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  className="drop-shadow-[0_0_6px_rgba(0,255,255,0.85)]"
                />
              </svg>
            ) : (
              <span className="h-px w-8 bg-white/45" />
            )}
          </span>

          <button
            type="button"
            data-active={contactOpen}
            onClick={() => {
              setDrawer(null);
              setContactOpen((v) => !v);
            }}
            className="at-nav-item cursor-pointer"
          >
            {contactOpen ? 'CLOSE-X' : lang === 'zh' ? '联系' : 'CONTACT'}
          </button>
        </nav>

        {/* Compact Active Theory sub-bar: Ambient Synth Player + ZH/EN Toggle */}
        <div className="flex items-center gap-2 font-hud text-[10px] tracking-[0.14em] text-slate-300/85 uppercase">
          <div className="inline-flex items-center rounded-md border border-white/15 bg-black/45 backdrop-blur-md">
            <button
              type="button"
              onClick={() => handleStepTrack(-1)}
              className="cursor-pointer px-2 py-1 text-slate-400 transition hover:text-white"
              aria-label="Previous ambient track"
            >
              {'<<'}
            </button>
            <button
              type="button"
              onClick={handleToggleAudio}
              className="cursor-pointer border-x border-white/10 px-2.5 py-1 transition hover:text-cyan-200"
              title={lang === 'zh' ? '点击开启/关闭极简光学环境音' : 'Toggle ambient optical synth'}
            >
              <span className={audioOn ? 'text-cyan-300' : 'text-slate-400'}>
                {trackTitle} · {audioOn ? 'ON' : 'OFF'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => handleStepTrack(1)}
              className="cursor-pointer px-2 py-1 text-slate-400 transition hover:text-white"
              aria-label="Next ambient track"
            >
              {'>>'}
            </button>
          </div>

          <button
            type="button"
            onClick={() => setLang((l) => (l === 'zh' ? 'en' : 'zh'))}
            className="cursor-pointer rounded-md border border-white/15 bg-black/45 px-2.5 py-1 text-slate-300 backdrop-blur-md transition hover:border-cyan-300/50 hover:text-white"
          >
            {lang === 'zh' ? 'EN' : '中'}
          </button>
        </div>
      </header>

      {/* 4. Minimal Floating Far-Right White Scrollbar Thumb */}
      <div
        className="pointer-events-none fixed top-6 right-1.5 bottom-6 z-40 w-1.5"
        aria-hidden="true"
      >
        <div
          className="absolute h-12 w-full rounded-full bg-white/85 shadow-[0_0_12px_rgba(255,255,255,0.65)]"
          style={{
            top: `${(scrollP * 100).toFixed(2)}%`,
            transform: `translateY(-${(scrollP * 100).toFixed(2)}%)`,
          }}
        />
      </div>

      {/* 5. ACT I Overlay — Subtle bottom identity & scroll cue around floating 3D emblem */}
      <div
        className="pointer-events-none fixed inset-x-0 bottom-8 z-10 flex flex-col items-center justify-center px-6 text-center transition-opacity duration-300"
        style={{ opacity: act1Op }}
      >
        <p className="font-hud text-[11px] tracking-[0.26em] text-cyan-200/80 uppercase">
          {lang === 'zh'
            ? '微纳光学结构检测团队 · 光热辐射计量 TEAM'
            : 'MICRO-NANO OPTICAL INSPECTION · PHOTOTHERMAL & RADIATIVE METROLOGY'}
        </p>
        <div className="mt-3 flex items-center gap-2 font-hud text-[10px] tracking-[0.22em] text-slate-400 uppercase">
          <span className="h-px w-6 bg-white/25" />
          <span>{lang === 'zh' ? '向下滚动进入光学视界' : 'SCROLL TO EXPLORE'}</span>
          <span className="h-px w-6 bg-white/25" />
        </div>
      </div>

      {/* 6. ACT II Overlay — Giant Kinetic Techno-Mono Manifesto Sliced by Rotating 3D Emblem */}
      <section
        className="pointer-events-none fixed inset-0 z-10 flex items-center px-6 sm:px-14 lg:px-20"
        style={{
          opacity: act2Op,
          filter: contactOpen ? 'blur(8px)' : 'none',
          transition: 'filter 420ms ease',
        }}
        aria-hidden={act2Op < 0.05}
      >
        <div className="mx-auto grid w-full max-w-[1340px] grid-cols-1 items-end gap-10 lg:grid-cols-12">
          <div
            className="lg:col-span-7"
            style={{
              transform: `translate3d(0, ${((0.23 - scrollP) * 140).toFixed(1)}px, 0)`,
            }}
          >
            <h1
              className="font-tech text-5xl font-medium leading-[1.02] tracking-[0.06em] text-white uppercase sm:text-7xl lg:text-[5.25rem]"
              style={{
                textShadow:
                  '0 0 38px rgba(255,255,255,0.42), 0 0 72px rgba(0,255,255,0.22)',
              }}
            >
              {lang === 'zh' ? (
                <>
                  <span className="block">微纳光学</span>
                  <span className="block">结构检测</span>
                  <span className="block text-cyan-100">光热计量</span>
                </>
              ) : (
                <>
                  <span className="block">OPTICAL</span>
                  <span className="block">THERMAL</span>
                  <span className="block text-cyan-100">METROLOGY</span>
                </>
              )}
            </h1>
          </div>

          <div
            className="space-y-4 font-hud text-xs leading-relaxed tracking-[0.14em] text-white/95 uppercase lg:col-span-5 lg:pb-4 lg:pl-12"
            style={{
              transform: `translate3d(0, ${((0.23 - scrollP) * 90).toFixed(1)}px, 0)`,
              textShadow: '0 2px 16px rgba(0,0,0,0.9)',
            }}
          >
            <p className="text-cyan-300/90">
              {lang === 'zh'
                ? '中国计量大学 · 计量测试与仪器学院 · 杭州下沙'
                : 'CHINA JILIANG UNIVERSITY · HANGZHOU'}
            </p>
            <p>
              {lang === 'zh'
                ? '由牛志田老师带队（光热辐射计量 TEAM）。我们融合光场成像、红外辐射传输与物理引导 AI，给三维火焰拍“实时 CT”，给星载黑体校准红外标尺。'
                : 'LED BY DR. ZHITIAN NIU. WE BLEND PLENOPTIC IMAGING, INFRARED RADIATIVE PHYSICS & AI FOR ONLINE 3D FLAME TOMOGRAPHY AND SPACEBORNE BLACKBODY CALIBRATION.'}
            </p>
            <p className="text-slate-400">
              {lang === 'zh'
                ? '12 篇期刊论文 · 2 项发明专利 · 自研「奇迹小组」AI 工作台 · 天晴就骑车去南北湖露营吹风。'
                : '12 JOURNAL PAPERS · 2 PATENTS · IN-HOUSE MULTI-AGENT AI STUDIO · SUNNY WEEKENDS CYCLING AT NANBEI LAKE.'}
            </p>
          </div>
        </div>
      </section>

      {/* 7. ACT III Overlay — 3D Orbital Refractive Glass Showcase Cards + Bottom-Left Terminal HUD */}
      <ShowcaseCarousel
        items={SHOWCASE_ITEMS}
        activeFilter={activeFilter}
        scrollP={scrollP}
        scrollVel={scrollVel}
        lang={lang}
        contactOpen={contactOpen}
        onSelectItem={handleSelectShowcaseItem}
      />

      <TerminalHud
        visible={act3HudVisible}
        activeFilter={activeFilter}
        lang={lang}
        onFilterChange={handleFilterChange}
        onJumpToItem={handleSelectShowcaseItem}
        onOpenPublicationsWithQuery={(q) => setDrawer({ kind: 'publications', initialQuery: q })}
      />

      {/* 8. ACT IV Overlay — Minimal Containment Chamber Caption Over Rippling Water */}
      <div
        className="pointer-events-none fixed inset-x-0 bottom-8 z-10 flex flex-col items-center px-6 text-center transition-opacity duration-500"
        style={{ opacity: act4In }}
      >
        <p className="font-hud text-[11px] tracking-[0.24em] text-cyan-200/85 uppercase">
          {lang === 'zh'
            ? '✦ 粒子光学约束舱 · 移动光标轻触核心 ✦'
            : '✦ OPTICAL PARTICLE CHAMBER · MOVE CURSOR TO DISTURB CORE ✦'}
        </p>
        <div className="pointer-events-auto mt-3.5 flex flex-wrap items-center justify-center gap-3 font-hud text-[11px] tracking-[0.16em] uppercase">
          <button
            type="button"
            onClick={() => setContactOpen(true)}
            className="cursor-pointer rounded-full border border-cyan-300/45 bg-black/55 px-4 py-1.5 text-cyan-100 backdrop-blur-md transition hover:border-cyan-200 hover:bg-cyan-400/15"
          >
            {lang === 'zh' ? '联系团队 · CONTACT' : 'OPEN CONTACT'}
          </button>
          <button
            type="button"
            onClick={() => setDrawer({ kind: 'publications' })}
            className="cursor-pointer rounded-full border border-white/20 bg-black/45 px-4 py-1.5 text-slate-200 backdrop-blur-md transition hover:border-white/45 hover:text-white"
          >
            {lang === 'zh' ? '12 篇论文档案' : '12 PAPERS ARCHIVE'}
          </button>
          <button
            type="button"
            onClick={() => scrollToProgress(0)}
            className="cursor-pointer rounded-full border border-white/15 bg-black/35 px-4 py-1.5 text-slate-400 backdrop-blur-md transition hover:border-white/40 hover:text-white"
          >
            {lang === 'zh' ? '返回顶部 ↑' : 'BACK TO TOP ↑'}
          </button>
        </div>
      </div>

      {/* 9. ACT V Full-Screen Liquid-Shatter Contact Overlay */}
      <ContactOverlay open={contactOpen} lang={lang} onClose={() => setContactOpen(false)} />

      {/* 10. Frosted Obsidian Detail Drawer (Publications / Photo Lightbox / Research / AI) */}
      <DetailDrawer drawer={drawer} lang={lang} onClose={() => setDrawer(null)} />

      {/* 11. Virtual Scroll Track (~720vh) driving all 4 scroll acts seamlessly */}
      <main className="relative z-0 w-full" aria-hidden="true">
        <div className="h-[115vh]" /> {/* Act I: Hero Refractive 3D Emblem */}
        <div className="h-[155vh]" /> {/* Act II: Edge-On Rotation & Manifesto */}
        <div className="h-[310vh]" /> {/* Act III: 3D Orbital Glass Carousel + Helix */}
        <div className="h-[140vh]" /> {/* Act IV: Containment Chamber + Water */}
      </main>

      {/* 12. Initial Pure-Black Active Theory Cyan Progress Loader (01/21 -> 21/21) */}
      <div
        className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black transition-opacity duration-500"
        style={{
          opacity: loaderDone ? 0 : 1,
          pointerEvents: loaderDone ? 'none' : 'auto',
        }}
        aria-hidden={loaderDone}
      >
        <div className="font-hud text-sm tracking-[0.28em] text-cyan-300 shadow-cyan-400/50">
          {String(loaderStep).padStart(2, '0')}/{LOADER_TOTAL}
        </div>
        <div className="mt-3 h-px w-32 overflow-hidden bg-white/15">
          <div
            className="h-full bg-cyan-300 shadow-[0_0_12px_#00ffff] transition-all duration-100"
            style={{ width: `${(loaderStep / LOADER_TOTAL) * 100}%` }}
          />
        </div>
      </div>
    </div>
  );
}
