import React, { useState, useEffect, useRef, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { ArrowRight, Shuffle } from 'lucide-react';
import { fetchCategory } from '../../lib/api';
import { proxyImage } from '../../lib/constants';

const XMAS_MODE_KEY = 'xmas-mode';
const XMAS_EVENT = 'xmas-mode';
const SHAKE_EVENT = 'xmas-shake';
const SNOW_KEY = 'xmas-snow-amount';
const SNOW_MIN = 0.25;
const SNOW_MAX = 3;
const SNOW_DEFAULT = 0.5;

function getXmasMode() {
  try {
    const val = localStorage.getItem(XMAS_MODE_KEY);
    if (val === 'full' || val === 'calm' || val === 'off') return val;
  } catch {
    // ignore
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'calm' : 'full';
}

function getSnowAmount() {
  try {
    const val = parseFloat(localStorage.getItem(SNOW_KEY) ?? '');
    if (val >= SNOW_MIN && val <= SNOW_MAX) return val;
  } catch {
    // ignore
  }
  return SNOW_DEFAULT;
}

function subscribeXmas(cb) {
  window.addEventListener(XMAS_EVENT, cb);
  window.addEventListener('storage', cb);
  return () => {
    window.removeEventListener(XMAS_EVENT, cb);
    window.removeEventListener('storage', cb);
  };
}

function useXmasMode() {
  return [
    useSyncExternalStore(subscribeXmas, getXmasMode, () => 'off'),
    (mode) => {
      try {
        localStorage.setItem(XMAS_MODE_KEY, mode);
      } catch {
        // ignore
      }
      window.dispatchEvent(new Event(XMAS_EVENT));
    },
  ];
}

function useSnowAmount() {
  return [
    useSyncExternalStore(subscribeXmas, getSnowAmount, () => SNOW_DEFAULT),
    (amount) => {
      try {
        localStorage.setItem(SNOW_KEY, String(amount));
      } catch {
        // ignore
      }
      window.dispatchEvent(new Event(XMAS_EVENT));
    },
  ];
}

function getChristmasCountdown() {
  const now = new Date();
  const xmas = new Date(now.getFullYear(), 11, 25);
  const days = Math.ceil((xmas.getTime() - now.getTime()) / 86400000);
  if (days < 0) return 'Happy holidays';
  if (days === 0) return 'Merry Christmas!';
  if (days === 1) return '1 day to Christmas';
  return `${days} days to Christmas`;
}

const BULB_COLORS = ['#ef4444', '#facc15', '#22c55e', '#3b82f6', '#f8fafc'];
const STRAND_W = 150;
const SAG = 14;
const BULBS_PER_STRAND = 3;

function StringLightsSvg({ w }) {
  const count = Math.ceil(w / STRAND_W);
  const topY = 4;
  const path = Array.from({ length: count }, (_, i) => {
    const x = i * STRAND_W;
    return `M${x} ${topY} Q${x + STRAND_W / 2} ${topY + SAG * 2} ${x + STRAND_W} ${topY}`;
  }).join(' ');

  const bulbs = [];
  for (let i = 0; i < count; i++) {
    for (let j = 0; j < BULBS_PER_STRAND; j++) {
      const t = (j + 0.5) / BULBS_PER_STRAND;
      const idx = i * BULBS_PER_STRAND + j;
      bulbs.push({
        x: i * STRAND_W + t * STRAND_W,
        y: topY + SAG * 4 * t * (1 - t),
        c: BULB_COLORS[idx % BULB_COLORS.length],
        i: idx,
      });
    }
  }

  return (
    <svg width={w} height={44} shapeRendering="crispEdges">
      <defs>
        {BULB_COLORS.map((c) => (
          <radialGradient key={c} id={`xg-${c.slice(1)}`}>
            <stop offset="0%" stopColor={c} stopOpacity="0.55" />
            <stop offset="100%" stopColor={c} stopOpacity="0" />
          </radialGradient>
        ))}
      </defs>
      <path d={path} stroke="#1f3b2a" strokeWidth="1.5" fill="none" shapeRendering="auto" />
      {bulbs.map(({ x, y, c, i }) => {
        const rx = Math.round(x);
        const ry = Math.round(y);
        return (
          <g
            key={i}
            className="xmas-bulb"
            style={{
              animationDelay: `${((i * 0.37) % 2.4).toFixed(2)}s`,
              animationDuration: `${2 + (i % 3) * 0.6}s`,
            }}
          >
            <circle cx={rx} cy={ry + 12} r="13" fill={`url(#xg-${c.slice(1)})`} />
            <rect x={rx - 2} y={ry} width="4" height="3" fill="#14532d" />
            <rect x={rx - 3} y={ry + 3} width="6" height="8" fill={c} />
            <rect x={rx - 2} y={ry + 11} width="4" height="2" fill={c} />
            <rect x={rx - 2} y={ry + 4} width="1" height="3" fill="#fff" opacity="0.7" />
          </g>
        );
      })}
    </svg>
  );
}

function StringLights() {
  const ref = useRef(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const ro = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={ref} className="pointer-events-none absolute inset-x-0 top-0 z-10 h-11" aria-hidden="true">
      {width > 0 && <StringLightsSvg w={width} />}
    </div>
  );
}

function SnowCanvas({ continuous, vanish, amount }) {
  const canvasRef = useRef(null);
  const flakesRef = useRef([]);
  const rafRef = useRef(0);
  const contRef = useRef(continuous);
  const vanishRef = useRef(vanish);
  const amountRef = useRef(amount);
  const kickRef = useRef(() => {});

  contRef.current = continuous;
  vanishRef.current = vanish;
  amountRef.current = amount;

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    let w = 0;
    let h = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const makeFlake = (burst, yPos) => {
      const vy = burst ? 1.5 + Math.random() * 2.5 : 0.4 + Math.random() * 0.8;
      return {
        x: Math.random() * w,
        y: yPos ?? -10,
        r: burst ? 1.5 + Math.random() * 2.5 : 1 + Math.random() * 2,
        vy,
        vy0: vy,
        drift: 0.3 + Math.random() * 0.8,
        phase: Math.random() * Math.PI * 2,
        burst,
      };
    };

    let wind = 0;
    let lastX = null;
    const onMove = (e) => {
      if (lastX !== null) {
        wind = Math.max(-4, Math.min(4, wind + (e.clientX - lastX) * 0.04));
      }
      lastX = e.clientX;
    };
    window.addEventListener('mousemove', onMove, { passive: true });

    const draw = () => {
      const flakes = flakesRef.current;
      wind *= 0.96;
      const target = contRef.current ? Math.round((w / 14) * amountRef.current) : 0;
      let ambientCount = flakes.reduce((acc, f) => acc + (f.burst ? 0 : 1), 0);

      if (ambientCount < target && Math.random() < 0.3 * amountRef.current) {
        flakes.push(makeFlake(false));
      }

      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(255,255,255,0.85)';

      for (let i = flakes.length - 1; i >= 0; i--) {
        const f = flakes[i];
        f.phase += 0.01;
        f.vy = vanishRef.current ? Math.min(f.vy * 1.08, 30) : f.vy + (f.vy0 - f.vy) * 0.1;
        f.y += f.vy;
        f.x += Math.sin(f.phase) * f.drift + wind * f.r * 0.5;
        if (f.x < -10) f.x = w + 10;
        else if (f.x > w + 10) f.x = -10;

        if (f.y > h + 10) {
          if (!f.burst && contRef.current && ambientCount <= target) {
            f.y = -10;
            f.x = Math.random() * w;
          } else {
            if (!f.burst) ambientCount--;
            flakes.splice(i, 1);
            continue;
          }
        }
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }

      rafRef.current = flakes.length || contRef.current ? requestAnimationFrame(draw) : 0;
    };

    const kick = () => {
      if (!rafRef.current) rafRef.current = requestAnimationFrame(draw);
    };
    kickRef.current = kick;

    const onShake = () => {
      for (let i = 0; i < 260; i++) {
        flakesRef.current.push(makeFlake(true, -Math.random() * h * 0.6));
      }
      kick();
    };

    window.addEventListener(SHAKE_EVENT, onShake);
    kick();

    return () => {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
      window.removeEventListener('resize', resize);
      window.removeEventListener(SHAKE_EVENT, onShake);
      window.removeEventListener('mousemove', onMove);
    };
  }, []);

  useEffect(() => {
    if (continuous) kickRef.current();
  }, [continuous]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-[45] h-full w-full"
      aria-hidden="true"
    />
  );
}

function PixelTreeIcon() {
  return (
    <svg viewBox="0 0 11 15" className="h-10 w-auto shrink-0" shapeRendering="crispEdges" aria-hidden="true">
      <rect x="5" y="0" width="1" height="1" fill="#facc15" />
      <rect x="4" y="1" width="3" height="1" fill="#facc15" />
      <rect x="5" y="2" width="1" height="2" fill="#16a34a" />
      <rect x="4" y="4" width="3" height="2" fill="#16a34a" />
      <rect x="3" y="6" width="5" height="2" fill="#15803d" />
      <rect x="2" y="8" width="7" height="2" fill="#16a34a" />
      <rect x="1" y="10" width="9" height="2" fill="#15803d" />
      <rect x="4" y="5" width="1" height="1" fill="#ef4444" />
      <rect x="6" y="7" width="1" height="1" fill="#3b82f6" />
      <rect x="3" y="9" width="1" height="1" fill="#facc15" />
      <rect x="7" y="10" width="1" height="1" fill="#ef4444" />
      <rect x="4" y="12" width="3" height="3" fill="#78350f" />
    </svg>
  );
}

const XMAS_MODES = [
  { id: 'full', title: 'Full', sub: 'Snow and lights' },
  { id: 'calm', title: 'Calm', sub: 'No snowfall' },
  { id: 'off', title: 'Off', sub: 'Plain' },
];

function XmasOrnament({ siteTitle }) {
  const [mode, setMode] = useXmasMode();
  const [amount, setAmount] = useSnowAmount();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [pastBanner, setPastBanner] = useState(false);
  const wrapRef = useRef(null);
  const sentinelRef = useRef(null);

  useEffect(() => {
    const io = new IntersectionObserver(([entry]) => {
      setPastBanner(!entry.isIntersecting && entry.boundingClientRect.top < 0);
    });
    io.observe(sentinelRef.current);
    return () => io.disconnect();
  }, []);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) return;
    const onDown = (e) => {
      if (!wrapRef.current?.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <>
      {mode !== 'off' && <StringLights />}
      {mounted &&
        createPortal(
          <SnowCanvas continuous={mode === 'full' && !pastBanner} vanish={pastBanner} amount={amount} />,
          document.body
        )}
      <div ref={sentinelRef} className="pointer-events-none absolute bottom-0 h-px w-px" aria-hidden="true" />
      <div ref={wrapRef} className="absolute right-3 top-1 z-20 md:right-5">
        <button
          type="button"
          aria-label="Christmas settings"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
          className="relative flex h-9 w-9 md:h-10 md:w-10 items-center justify-center"
        >
          <span className="xmas-swing relative flex flex-col items-center">
            <span className="absolute bottom-full left-1/2 h-16 w-px -translate-x-1/2 bg-white/40" />
            <svg
              viewBox="0 0 12 14"
              className="h-6 w-auto md:h-7 drop-shadow-[0_0_6px_rgba(251,146,60,0.6)]"
              shapeRendering="crispEdges"
              aria-hidden="true"
            >
              <rect x="4" y="0" width="4" height="2" fill="#a1a1aa" />
              <rect x="3" y="2" width="6" height="1" fill="#f97316" />
              <rect x="1" y="3" width="10" height="2" fill="#f97316" />
              <rect x="0" y="5" width="12" height="2" fill="#fb923c" />
              <rect x="0" y="7" width="12" height="1" fill="#facc15" />
              <rect x="0" y="8" width="12" height="2" fill="#f97316" />
              <rect x="1" y="10" width="10" height="2" fill="#ea580c" />
              <rect x="3" y="12" width="6" height="1" fill="#c2410c" />
              <rect x="2" y="4" width="2" height="2" fill="#fff" opacity="0.6" />
            </svg>
          </span>
        </button>

        {open && (
          <div className="absolute right-0 top-full z-[100] mt-3 w-[min(320px,calc(100vw-1rem))] rounded-2xl border border-white/10 bg-zinc-900/95 p-4 shadow-2xl backdrop-blur-md xmas-pop">
            <div className="flex items-center gap-3">
              <PixelTreeIcon />
              <div>
                <p className="font-semibold text-white">Christmas on {siteTitle}</p>
                <p className="text-sm text-white/60">{getChristmasCountdown()}</p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2">
              {XMAS_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={mode === m.id}
                  onClick={() => setMode(m.id)}
                  className={`rounded-xl border px-2 py-2.5 text-center transition-colors ${
                    mode === m.id
                      ? 'border-white bg-white text-black'
                      : 'border-white/10 bg-white/5 text-white hover:bg-white/10'
                  }`}
                >
                  <span className="block text-sm font-semibold">{m.title}</span>
                  <span
                    className={`block text-xs leading-tight ${
                      mode === m.id ? 'text-black/60' : 'text-white/50'
                    }`}
                  >
                    {m.sub}
                  </span>
                </button>
              ))}
            </div>

            <label className={`mt-4 block transition-opacity ${mode === 'full' ? '' : 'opacity-40'}`}>
              <span className="flex items-center justify-between text-xs text-white/60">
                <span>Snow amount</span>
                <span>{amount < 0.75 ? 'Light' : amount <= 1.5 ? 'Normal' : 'Blizzard'}</span>
              </span>
              <input
                type="range"
                min={SNOW_MIN}
                max={SNOW_MAX}
                step={0.25}
                value={amount}
                disabled={mode !== 'full'}
                onChange={(e) => setAmount(parseFloat(e.target.value))}
                className="mt-2 w-full accent-white disabled:cursor-not-allowed"
              />
            </label>

            <button
              type="button"
              onClick={() => window.dispatchEvent(new Event(SHAKE_EVENT))}
              className="mt-2 w-full rounded-xl border border-white/10 bg-white/5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/10"
            >
              Shake the snow globe
            </button>
          </div>
        )}

        <style>{`
          @keyframes xmas-bulb { 0%,100% { opacity: 1 } 50% { opacity: .55 } }
          .xmas-bulb { animation: xmas-bulb 2.4s ease-in-out infinite }
          @keyframes xmas-swing { 0%,100% { transform: rotate(-6deg) } 50% { transform: rotate(6deg) } }
          .xmas-swing { animation: xmas-swing 3.2s ease-in-out infinite; transform-origin: 50% -64px }
          @keyframes xmas-pop { from { opacity: 0; transform: translateY(-8px) } }
          .xmas-pop { animation: xmas-pop .2s ease-out }
          @media (prefers-reduced-motion: reduce) { .xmas-bulb, .xmas-swing, .xmas-pop { animation: none } }
        `}</style>
      </div>
    </>
  );
}

const FAN_POSITIONS = [
  { r: -8, y: 14 },
  { r: -4, y: 4 },
  { r: 0, y: 0 },
  { r: 4, y: 4 },
  { r: 8, y: 14 },
];

function DriftingSnowflake({ className, delay, size }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`absolute xmas-drift ${className}`}
      style={{ animationDelay: delay, width: size }}
      fill="none"
      stroke="#e0f2fe"
      strokeWidth="1.2"
      aria-hidden="true"
    >
      <path d="M12 2v20M2 12h20M4.5 4.5l15 15M19.5 4.5l-15 15" />
      <path d="M12 5l-2 2M12 5l2 2M12 19l-2-2M12 19l2-2M5 12l2-2M5 12l2 2M19 12l-2-2M19 12l-2 2" />
    </svg>
  );
}

function HolidayPill() {
  const target = new Date(new Date().getFullYear(), 11, 25);
  const days = Math.ceil((target.getTime() - Date.now()) / 86400000);
  if (days < 0) return null;
  const label = days === 0 ? 'Merry Christmas!' : days === 1 ? '1 day to Christmas' : `${days} days to Christmas`;

  return (
    <span className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-red-400/40 bg-red-900/40 px-3 py-1 text-xs font-semibold text-red-100 backdrop-blur-sm">
      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" aria-hidden="true">
        <path d="M12 2 L6 10 L10 10 L4 20 L20 20 L14 10 L18 10 Z" fill="#14532d" />
        <circle cx="9" cy="14" r="1" fill="#ef4444" />
        <circle cx="15" cy="16" r="1" fill="#facc15" />
      </svg>
      {label}
    </span>
  );
}

export function ChristmasBanner() {
  const [picks, setPicks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [shuffling, setShuffling] = useState(false);

  const loadPicks = async (page) => {
    setLoading(true);
    try {
      const res = await fetchCategory('genre/slice-of-life', page);
      const valid = (res?.data || []).filter((item) => item.poster);
      if (valid.length) setPicks(valid.sort(() => Math.random() - 0.5).slice(0, 5));
    } finally {
      setLoading(false);
    }
  };

  const shuffle = async () => {
    if (shuffling || loading) return;
    setShuffling(true);
    const req = loadPicks(1 + Math.floor(Math.random() * 3));
    await new Promise((r) => setTimeout(r, 900));
    await req;
    setShuffling(false);
  };

  useEffect(() => {
    loadPicks(1);
  }, []);

  return (
    <section className="relative overflow-hidden rounded-[24px] border border-red-900/40 bg-gradient-to-br from-[#0a1a12] via-[#102a1c] to-[#1e3a2a]">
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Mountains+of+Christmas:wght@700&display=swap"
      />
      <style>{`
        @keyframes xmas-drift { 0% { transform: translateY(-20px) rotate(0) } 100% { transform: translateY(260px) rotate(180deg) } }
        .xmas-drift { animation: xmas-drift 9s linear infinite; opacity: .85 }
        .xmas-poster { transform: rotate(var(--r)) translateY(var(--y)) }
        .xmas-poster:hover { transform: translateY(-10px) rotate(0) }
        @keyframes xmas-shuffle {
          0%   { transform: rotate(var(--r)) translate(0, var(--y)) }
          20%  { transform: rotate(0) translate(var(--sx), -40px); z-index: 20 }
          45%  { transform: rotate(calc(var(--r) * -3)) translate(var(--sx), -20px) }
          70%  { transform: rotate(var(--r)) translate(calc(var(--sx) * -0.3), var(--y)) }
          100% { transform: rotate(var(--r)) translate(0, var(--y)) }
        }
        .xmas-shuffling { animation: xmas-shuffle .9s cubic-bezier(.22,1,.36,1) both }
        @media (prefers-reduced-motion: reduce) { .xmas-drift, .xmas-shuffling { animation: none } }
      `}</style>
      <XmasOrnament siteTitle="Enma" />
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="absolute top-6 right-[10%] h-24 w-24 rounded-full bg-gradient-to-br from-slate-100 via-slate-200 to-slate-400 opacity-90 shadow-[0_0_80px_30px_rgba(226,232,240,0.25)]" />
        <svg viewBox="0 0 600 200" preserveAspectRatio="none" className="absolute bottom-0 right-0 h-2/3 w-full md:w-3/5" fill="#0a1a12">
          <path d="M0 200V160 Q 80 110 160 150 Q 240 100 320 140 Q 400 95 500 135 Q 560 110 600 150 V200 Z" />
        </svg>
        {[
          { x: 60, s: 1 },
          { x: 150, s: 0.8 },
          { x: 420, s: 0.9 },
          { x: 500, s: 1.1 },
        ].map((t, i) => (
          <svg
            key={i}
            viewBox="0 0 40 60"
            className="absolute bottom-6"
            style={{ right: `${t.x}px`, width: `${48 * t.s}px` }}
          >
            <path d="M20 2 L6 28 L14 28 L2 50 L38 50 L26 28 L34 28 Z" fill="#14532d" />
            <rect x="17" y="50" width="6" height="8" fill="#422006" />
            <circle cx="12" cy="36" r="1.5" fill="#ef4444" />
            <circle cx="28" cy="40" r="1.5" fill="#facc15" />
            <circle cx="20" cy="24" r="1.5" fill="#60a5fa" />
          </svg>
        ))}
        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-slate-100/15 to-transparent" />
        <DriftingSnowflake className="left-[10%] top-0" delay="0s" size={14} />
        <DriftingSnowflake className="left-[25%] top-0" delay="1.2s" size={10} />
        <DriftingSnowflake className="left-[45%] top-0" delay="2.4s" size={16} />
        <DriftingSnowflake className="left-[65%] top-0" delay="0.6s" size={11} />
        <DriftingSnowflake className="left-[80%] top-0" delay="3s" size={13} />
        <DriftingSnowflake className="left-[55%] top-0" delay="4.2s" size={9} />
      </div>

      <div className="relative grid gap-6 p-5 pt-10 sm:p-6 sm:pt-12 md:grid-cols-[1fr_auto] md:items-center md:gap-10 md:p-12">
        <div className="max-w-md">
          <HolidayPill />
          <h2
            className="mt-3 text-4xl leading-tight text-red-100 md:text-5xl drop-shadow-[0_2px_0_rgba(127,29,29,0.6)]"
            style={{ fontFamily: "'Mountains of Christmas', cursive" }}
          >
            Cozy up for the holidays.
          </h2>
          <p className="mt-3 text-sm text-emerald-50/80">
            Warm, wholesome anime to curl up with this season.
          </p>
          <div className="mt-6 flex items-stretch gap-2">
            <a
              href="https://decomytree.link/send-message?tree=5KKSDEFZ&l=en"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-red-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-red-500 sm:flex-none"
            >
              <ArrowRight className="h-4 w-4" /> Send us a wish
            </a>
            <button
              onClick={shuffle}
              disabled={shuffling || loading}
              aria-label="Shuffle picks"
              title="Shuffle picks"
              className="inline-flex items-center justify-center rounded-lg border border-white/10 bg-white/5 px-3 text-white transition hover:bg-white/10 disabled:opacity-50"
            >
              <Shuffle className="h-4 w-4" />
            </button>
          </div>

          {picks.length >= 3 && (
            <Link
              to="/genre/slice-of-life"
              className="group mt-5 flex w-full items-center gap-3 rounded-xl border border-white/10 bg-white/[0.04] p-2 pr-4 text-left transition hover:border-red-400/40 hover:bg-white/[0.08] sm:w-auto"
              aria-label="Open cozy anime collection"
            >
              <div className="relative flex h-14 w-20 shrink-0 items-center">
                {picks.slice(0, 3).map((item, i) => (
                  <img
                    key={item.id}
                    src={proxyImage(item.poster)}
                    alt=""
                    className="absolute h-14 w-10 rounded-md object-cover ring-1 ring-black/40 shadow-lg transition-transform duration-300 group-hover:[transform:rotate(var(--rh))_translateX(var(--xh))]"
                    style={{
                      left: `${i * 14}px`,
                      zIndex: 3 - i,
                      transform: `rotate(${(i - 1) * 6}deg)`,
                      '--rh': `${(i - 1) * 10}deg`,
                      '--xh': `${(i - 1) * 4}px`,
                    }}
                    draggable={false}
                  />
                ))}
              </div>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-white">Cozy anime collection</div>
                <div className="text-xs text-emerald-50/70">Slice of life · tap to browse</div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-emerald-200/60 transition group-hover:translate-x-0.5 group-hover:text-red-200" />
            </Link>
          )}
        </div>

        <div className="flex items-end justify-center pb-2 md:justify-end">
          {picks.map((item, i) => {
            const sx = [-120, -60, 90, -70, 120][i] ?? 0;
            return (
              <Link
                key={item.id}
                to={`/${item.id}`}
                className={`xmas-poster relative -mx-3 w-24 shrink-0 overflow-hidden rounded-lg shadow-xl shadow-black/70 ring-1 ring-white/10 transition duration-300 hover:z-10 sm:w-28 md:w-28 lg:w-32 ${
                  i === 0 ? 'hidden sm:block' : ''
                } ${shuffling ? 'xmas-shuffling' : ''}`}
                style={{
                  '--r': `${FAN_POSITIONS[i].r}deg`,
                  '--y': `${FAN_POSITIONS[i].y}px`,
                  '--sx': `${sx}px`,
                  animationDelay: shuffling ? `${i * 60}ms` : undefined,
                }}
                aria-label={item.title}
              >
                <img
                  loading="lazy"
                  decoding="async"
                  src={proxyImage(item.poster)}
                  alt=""
                  className="aspect-[2/3] w-full object-cover"
                  draggable={false}
                />
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}

const HW_POSITIONS = [
  { r: -10, y: 18 },
  { r: -5, y: 4 },
  { r: 0, y: 0 },
  { r: 5, y: 4 },
  { r: 10, y: 18 },
];

function BatIcon({ className, delay }) {
  return (
    <svg viewBox="0 0 64 24" className={`absolute hw-bat ${className}`} style={{ animationDelay: delay }} fill="#0b0613" aria-hidden="true">
      <path d="M32 8c-2-3-4-3-4-3s1 3-1 5c-5-6-14-8-27-5 6 2 9 5 9 9 4-3 8-3 11 0 2-3 6-4 9-2 1 3 2 5 3 6 1-1 2-3 3-6 3-2 7-1 9 2 3-3 7-3 11 0 0-4 3-7 9-9-13-3-22-1-27 5-2-2-1-5-1-5s-2 0-4 3z" />
    </svg>
  );
}

function FlyingBat() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (sessionStorage.getItem('hw-bat') || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const timer = setTimeout(() => {
      sessionStorage.setItem('hw-bat', '1');
      setShow(true);
    }, 2500);
    return () => clearTimeout(timer);
  }, []);

  if (!show) return null;

  return createPortal(
    <div
      className="hw-fly"
      onAnimationEnd={(e) => e.target === e.currentTarget && setShow(false)}
      aria-hidden="true"
    >
      <svg viewBox="0 0 64 24" className="hw-flap" fill="#1a0f24">
        <path d="M32 8c-2-3-4-3-4-3s1 3-1 5c-5-6-14-8-27-5 6 2 9 5 9 9 4-3 8-3 11 0 2-3 6-4 9-2 1 3 2 5 3 6 1-1 2-3 3-6 3-2 7-1 9 2 3-3 7-3 11 0 0-4 3-7 9-9-13-3-22-1-27 5-2-2-1-5-1-5s-2 0-4 3z" />
      </svg>
    </div>,
    document.body
  );
}

export function HalloweenBanner() {
  const [picks, setPicks] = useState([]);
  const [loading, setLoading] = useState(false);

  const loadPicks = async (page) => {
    setLoading(true);
    try {
      const res = await fetchCategory('genre/horror', page);
      const valid = (res?.data || []).filter((item) => item.poster);
      if (valid.length) setPicks(valid.sort(() => Math.random() - 0.5).slice(0, 5));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPicks(1);
  }, []);

  return (
    <section className="relative overflow-hidden rounded-[24px] border border-purple-900/40 bg-gradient-to-br from-[#0c0814] via-[#160d24] to-[#2b1442]">
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=UnifrakturMaguntia&display=swap" />
      <style>{`
        @keyframes hw-bat { 0%,100% { transform: translate(0,0) } 50% { transform: translate(-14px,-10px) } }
        .hw-bat { animation: hw-bat 5s ease-in-out infinite }
        @keyframes hw-spider { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-14px) } }
        .hw-spider { animation: hw-spider 4s ease-in-out infinite }
        .hw-poster { transform: rotate(var(--r)) translateY(var(--y)) }
        .hw-poster:hover { transform: translateY(-14px) }
        @media (prefers-reduced-motion: reduce) { .hw-bat, .hw-spider { animation: none } }
        .hw-fly { position: fixed; left: 0; top: 0; z-index: 9999; width: 72px; pointer-events: none; filter: drop-shadow(0 0 6px rgba(196,181,253,.7)); animation: hw-fly 7s ease-in-out forwards }
        @keyframes hw-fly {
          0% { transform: translate(-100px, 40vh) rotate(6deg) }
          25% { transform: translate(25vw, 18vh) rotate(-8deg) }
          50% { transform: translate(50vw, 38vh) rotate(6deg) }
          75% { transform: translate(75vw, 14vh) rotate(-6deg) }
          100% { transform: translate(calc(100vw + 100px), 26vh) rotate(4deg) }
        }
        .hw-flap { animation: hw-flap .16s ease-in-out infinite alternate }
        @keyframes hw-flap { to { transform: scaleY(.35) } }
      `}</style>
      <FlyingBat />
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="absolute -top-10 right-[8%] h-40 w-40 rounded-full bg-gradient-to-br from-amber-200 via-orange-300 to-orange-500 opacity-90 shadow-[0_0_120px_40px_rgba(251,146,60,0.35)]" />
        <svg viewBox="0 0 600 200" preserveAspectRatio="none" className="absolute bottom-0 right-0 h-2/3 w-full md:w-3/5" fill="#0a0612">
          <path d="M0 200V150l40-20 30 10 40-30 40 15 30-25 20 10V80l8-20 8 20v30l12-5V60l10-30 10 30v45l15-10 15 10V70l6-14 6 14v40l25 12 30-20 25 10V90l7-16 7 16v30l20 5 30-25 40 20 30-10 40 25 40-15V200z" />
          <g fill="#f59e0b" opacity="0.8">
            <rect x="244" y="80" width="4" height="7" />
            <rect x="282" y="95" width="4" height="7" />
            <rect x="368" y="100" width="4" height="7" />
          </g>
        </svg>
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-purple-950/70 to-transparent" />
        <BatIcon className="top-6 right-[30%] w-14" delay="0s" />
        <BatIcon className="top-16 right-[18%] w-9" delay="1.2s" />
        <BatIcon className="top-4 right-[4%] w-11" delay="2.4s" />
        <svg viewBox="0 0 80 64" className="absolute bottom-3 right-6 w-16 md:w-20 drop-shadow-[0_0_24px_rgba(249,115,22,0.6)]">
          <path d="M40 6c2 0 4 2 3 8" stroke="#3f6212" strokeWidth="4" fill="none" />
          <ellipse cx="40" cy="38" rx="36" ry="24" fill="#ea580c" />
          <path d="M40 14v48M22 18c-6 12-6 28 0 40M58 18c6 12 6 28 0 40" stroke="#9a3412" strokeWidth="2" fill="none" />
          <path d="M22 32l8-6 4 8zM58 32l-8-6-4 8zM24 44q16 12 32 0l-5 4-4-3-4 4-4-4-4 4-4-4-4 3z" fill="#fde047" />
        </svg>
      </div>

      <div className="relative flex flex-col gap-8 p-6 md:flex-row md:items-center md:p-12">
        <div className="max-w-sm">
          <h2
            className="text-4xl leading-tight text-purple-200 md:text-5xl"
            style={{ fontFamily: "'UnifrakturMaguntia', serif" }}
          >
            A little fright for tonight.
          </h2>
          <p className="mt-3 text-sm text-zinc-300">
            Find your next horror, mystery, or supernatural anime.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to="/genre/horror"
              className="inline-flex items-center gap-2 rounded-lg bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-500"
            >
              <ArrowRight className="h-4 w-4" /> Explore horror
            </Link>
            <button
              onClick={() => loadPicks(1 + Math.floor(Math.random() * 3))}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10 disabled:opacity-50"
            >
              <Shuffle className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Shuffle picks
            </button>
          </div>
        </div>
        <div className="flex flex-1 justify-center md:justify-end md:pr-24">
          {picks.map((item, i) => (
            <Link
              key={item.id}
              to={`/${item.id}`}
              className={`hw-poster -mx-3 w-24 shrink-0 overflow-hidden rounded-lg shadow-2xl shadow-black/70 ring-1 ring-white/10 transition duration-300 hover:z-10 sm:w-32 lg:w-40 ${
                i === 0 || i === 4 ? 'hidden sm:block' : ''
              }`}
              style={{ '--r': `${HW_POSITIONS[i].r}deg`, '--y': `${HW_POSITIONS[i].y}px` }}
              aria-label={item.title}
            >
              <img
                loading="lazy"
                decoding="async"
                src={proxyImage(item.poster)}
                alt=""
                className="aspect-[2/3] w-full object-cover"
                draggable={false}
              />
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
