import React, { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Share2, Sparkles, X } from 'lucide-react';
import { fetchAnimeInfo } from '../../lib/api';
import { SITE_NAME, proxyImage, isDecember } from '../../lib/constants';

const STORY_DURATION = 6000;

function readWatchHistory() {
  try {
    return Object.values(JSON.parse(localStorage.getItem('enma-watchhistory') || '{}')).filter(
      (item) => item && item.id && item.title
    );
  } catch {
    return [];
  }
}

function summarizeYear(entries, year = new Date().getFullYear()) {
  const start = new Date(year, 0, 1).getTime();
  const byDay = {};
  const addDay = (ts, sec) => {
    const key = new Date(ts).toDateString();
    byDay[key] = (byDay[key] || 0) + sec;
  };

  const titles = [];
  let episodes = 0;

  for (const entry of entries) {
    let sec = 0;
    const epVals = Object.values(entry.episodes || {});
    for (const ep of epVals.length ? epVals : [entry]) {
      const ts = ep.last_watched || 0;
      if (ts < start) continue;
      const cur = ep.currentTime || 0;
      sec += cur;
      episodes++;
      addDay(ts, cur);
    }
    if (sec > 0) titles.push({ ...entry, seconds: sec });
  }

  titles.sort((a, b) => b.seconds - a.seconds);
  const totalSec = titles.reduce((sum, item) => sum + item.seconds, 0);
  const [bingeDay, bingeSec] = Object.entries(byDay).sort((a, b) => b[1] - a[1])[0] || [null, 0];

  return { year, titles, episodes, totalSec, bingeDay, bingeSec };
}

async function computeTopGenre(titles) {
  const counts = {};
  await Promise.all(
    titles.slice(0, 10).map(async (item) => {
      try {
        const res = await fetchAnimeInfo(item.id);
        const genres = res?.data?.animeInfo?.Genres || [];
        genres.forEach((g) => {
          counts[g] = (counts[g] || 0) + item.seconds;
        });
      } catch {
        // ignore
      }
    })
  );
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const [name, val] = Object.entries(counts).sort((a, b) => b[1] - a[1])[0] || [];
  return name ? { name, share: Math.round((val / total) * 100) } : null;
}

const fmtVal = (sec) => (sec >= 3600 ? `${Math.round(sec / 3600)}` : `${Math.round(sec / 60)}`);
const fmtUnit = (sec) =>
  sec >= 3600
    ? Math.round(sec / 3600) === 1
      ? 'hour'
      : 'hours'
    : Math.round(sec / 60) === 1
      ? 'minute'
      : 'minutes';

function buildSlides(summary, topGenre) {
  const first = summary.titles[0];
  const slides = [
    {
      bg: 'bg-gradient-to-br from-[#1e90ff] to-zinc-950',
      body: (
        <>
          <p className="text-sm uppercase tracking-[0.3em] text-white/70">{SITE_NAME} Wrapped</p>
          <h2 className="text-5xl font-black leading-tight">
            Your {summary.year},
            <br />
            on screen.
          </h2>
          <p className="text-white/80">Let's look back at your anime year.</p>
        </>
      ),
    },
    {
      bg: 'bg-gradient-to-br from-fuchsia-600 to-indigo-950',
      body: (
        <>
          <p className="text-xl">You watched</p>
          <p className="text-7xl font-black leading-none sm:text-8xl">{fmtVal(summary.totalSec)}</p>
          <p className="text-2xl font-bold">{fmtUnit(summary.totalSec)}</p>
          <p className="text-white/80">
            across {summary.titles.length} anime
            {summary.episodes ? ` and ${summary.episodes} episodes` : ''}.
          </p>
        </>
      ),
    },
  ];

  if (topGenre) {
    slides.push({
      bg: 'bg-gradient-to-br from-emerald-500 to-teal-950',
      body: (
        <>
          <p className="text-xl">Your top genre was</p>
          <p className="text-6xl font-black leading-none">{topGenre.name}</p>
          <p className="text-white/80">{topGenre.share}% of your top titles by watch time.</p>
        </>
      ),
    });
  }

  slides.push({
    bg: 'bg-gradient-to-br from-orange-500 to-rose-950',
    image: first.poster ? proxyImage(first.poster) : null,
    body: (
      <>
        <p className="text-xl">Your #1 of the year</p>
        <p className="text-5xl font-black leading-tight">{first.title}</p>
        <p className="text-white/80">
          {fmtVal(first.seconds)} {fmtUnit(first.seconds)} with this one.
        </p>
      </>
    ),
  });

  if (summary.bingeDay && summary.bingeSec >= 3600) {
    slides.push({
      bg: 'bg-gradient-to-br from-violet-600 to-slate-950',
      body: (
        <>
          <p className="text-xl">Biggest binge day</p>
          <p className="text-4xl font-black">
            {new Date(summary.bingeDay).toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}
          </p>
          <p className="text-white/80">{(summary.bingeSec / 3600).toFixed(1)} hours in one sitting (more or less).</p>
        </>
      ),
    });
  }

  slides.push({
    bg: 'bg-gradient-to-br from-[#1e90ff] via-indigo-800 to-zinc-950',
    body: (
      <>
        <p className="text-center text-xl font-bold">Your top 5</p>
        <ol className="flex flex-col gap-3">
          {summary.titles.slice(0, 5).map((t, i) => (
            <li key={t.id} className="flex items-center gap-3">
              <span className="w-6 text-2xl font-black">{i + 1}</span>
              {t.poster && (
                <img src={proxyImage(t.poster)} alt="" className="h-16 w-11 rounded object-cover" />
              )}
              <span className="line-clamp-2 font-semibold">{t.title}</span>
            </li>
          ))}
        </ol>
      </>
    ),
  });

  return slides;
}

export function EnmaWrapped() {
  const [summary, setSummary] = useState(null);
  const [topGenre, setTopGenre] = useState(null);
  const [open, setOpen] = useState(false);
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (!isDecember()) return;
    const sum = summarizeYear(readWatchHistory());
    if (sum.titles.length < 3) return;
    setSummary(sum);
    computeTopGenre(sum.titles).then(setTopGenre);
  }, []);

  const slides = summary ? buildSlides(summary, topGenre) : [];
  const lastIdx = slides.length - 1;

  const next = useCallback(() => setIdx((i) => (i < lastIdx ? i + 1 : i)), [lastIdx]);
  const prev = useCallback(() => setIdx((i) => Math.max(0, i - 1)), []);

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
      if (e.key === 'ArrowRight') next();
      if (e.key === 'ArrowLeft') prev();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [open, next, prev]);

  if (!summary) return null;

  const share = async () => {
    const topTitle = summary.titles[0]?.title;
    const msg = `My ${summary.year} on ${SITE_NAME}: ${fmtVal(summary.totalSec)} ${fmtUnit(
      summary.totalSec
    )} watched${topGenre ? `, mostly ${topGenre.name}` : ''}${topTitle ? `, and my #1 was ${topTitle}` : ''}.`;
    try {
      if (navigator.share) {
        await navigator.share({ title: `${SITE_NAME} Wrapped`, text: msg, url: location.origin });
      } else {
        await navigator.clipboard.writeText(`${msg} ${location.origin}`);
      }
    } catch {
      // ignore
    }
  };

  const stopProp = {
    onPointerDown: (e) => e.stopPropagation(),
    onPointerUp: (e) => e.stopPropagation(),
  };

  return (
    <>
      <div className="page mt-10">
        <button
          onClick={() => {
            setIdx(0);
            setOpen(true);
          }}
          className="group flex w-full items-center justify-between rounded-xl bg-gradient-to-r from-[#1e90ff] via-indigo-700 to-zinc-900 px-5 py-4 text-left text-white"
        >
          <span className="flex items-center gap-3">
            <Sparkles className="h-6 w-6" />
            <span>
              <span className="block text-lg font-bold">
                Your {summary.year} on {SITE_NAME}
              </span>
              <span className="block text-sm text-white/80">
                {fmtVal(summary.totalSec)} {fmtUnit(summary.totalSec)}, {summary.titles.length} anime. Tap to replay
                your year.
              </span>
            </span>
          </span>
          <span className="rounded-full bg-white/20 px-4 py-2 text-sm font-semibold transition group-hover:bg-white group-hover:text-[#1e90ff]">
            Play
          </span>
        </button>
      </div>

      {open &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${SITE_NAME} Wrapped`}
            className="fixed inset-0 z-[2500] flex items-center justify-center bg-black/90 backdrop-blur"
          >
            <style>{`
              @keyframes wrapped-fill { from { transform: scaleX(0) } to { transform: scaleX(1) } }
              @keyframes wrapped-in { from { opacity: 0; transform: translateY(20px) } to { opacity: 1; transform: none } }
            `}</style>
            <div
              className={`relative h-[100dvh] w-full overflow-hidden text-white sm:h-[90vh] sm:max-w-[440px] sm:rounded-3xl ${slides[idx].bg}`}
              onPointerDown={() => setPaused(true)}
              onPointerUp={(e) => {
                setPaused(false);
                const r = e.currentTarget.getBoundingClientRect();
                if (e.clientX - r.left < r.width / 3) prev();
                else next();
              }}
              onPointerLeave={() => setPaused(false)}
            >
              {slides[idx].image && (
                <img
                  src={slides[idx].image}
                  alt=""
                  aria-hidden="true"
                  className="absolute inset-0 h-full w-full object-cover opacity-40"
                />
              )}
              <div className="absolute inset-x-3 top-3 z-20 flex gap-1">
                {slides.map((_, i) => (
                  <div key={i} className="h-1 flex-1 overflow-hidden rounded-full bg-white/30">
                    <div
                      key={i === idx ? `run-${idx}` : i}
                      className="h-full origin-left bg-white"
                      style={
                        i < idx
                          ? { transform: 'scaleX(1)' }
                          : i === idx
                            ? {
                                animation: `wrapped-fill ${STORY_DURATION}ms linear forwards`,
                                animationPlayState: paused ? 'paused' : 'running',
                              }
                            : { transform: 'scaleX(0)' }
                      }
                      onAnimationEnd={i === idx ? next : undefined}
                    />
                  </div>
                ))}
              </div>
              <button
                {...stopProp}
                onClick={() => setOpen(false)}
                aria-label="Close"
                className="absolute right-3 top-6 z-30 p-1"
              >
                <X className="h-7 w-7" />
              </button>
              <div
                key={idx}
                className="relative z-10 flex h-full flex-col justify-center gap-4 px-8 [animation:wrapped-in_.5s_ease]"
              >
                {slides[idx].body}
                {idx === lastIdx && (
                  <button
                    {...stopProp}
                    onClick={share}
                    className="mt-4 flex items-center justify-center gap-2 self-center rounded-full bg-white px-6 py-3 font-semibold text-black"
                  >
                    <Share2 className="h-5 w-5" /> Share
                  </button>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
