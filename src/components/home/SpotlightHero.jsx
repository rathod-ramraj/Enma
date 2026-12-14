import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Captions, Info, Mic, Play, Star } from 'lucide-react';
import { useTitle } from '../../context/LanguageContext';
import { useAmbient } from '../../context/AmbientContext';
import { proxyImage, getWatchUrl } from '../../lib/constants';

const SLIDE_MS = 8000;

export function SpotlightHero({ items }) {
  const getTitle = useTitle();
  const slides = useMemo(() => (items || []).slice(0, 7), [items]);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [engaged, setEngaged] = useState(false);
  const touchXRef = useRef(null);

  useEffect(() => {
    if (engaged) return;
    const events = ['pointermove', 'pointerdown', 'keydown', 'scroll', 'wheel', 'touchstart'];
    const onEngage = () => setEngaged(true);
    events.forEach((ev) => window.addEventListener(ev, onEngage, { once: true, passive: true }));
    return () => events.forEach((ev) => window.removeEventListener(ev, onEngage));
  }, [engaged]);

  const count = slides.length;
  const step = useCallback(
    (delta) => setIndex((prev) => (prev + delta + count) % count),
    [count]
  );

  useEffect(() => {
    if (count < 2 || paused || !engaged) return;
    const timer = setTimeout(() => step(1), SLIDE_MS);
    return () => clearTimeout(timer);
  }, [index, count, paused, engaged, step]);

  const current = slides[index];
  const shouldRenderArt = (i) => i === index || i === (index + 1) % count || i === (index - 1 + count) % count;

  useAmbient(current ? proxyImage(current.poster) : null);

  if (!current) return null;

  const tv = current.tvInfo || {};
  const sub = tv.episodeInfo?.sub ?? tv.sub;
  const dub = tv.episodeInfo?.dub ?? tv.dub;

  const textBlocks = [
    <div key="eb" className="t-cap mb-4 flex items-center gap-2 max-[760px]:justify-center">
      <span className="text-accent-grad">Spotlight #{index + 1}</span>
      <span className="c-3">·</span>
      <span className="c-2">{tv.showType || 'Series'}</span>
    </div>,
    <h1
      key="t"
      className="t-hero clamp-2 pb-1"
      style={{ textWrap: 'balance' }}
    >
      {getTitle(current)}
    </h1>,
    <div key="m" className="flex flex-wrap items-center gap-1.5 mt-5 max-[760px]:justify-center">
      {tv.rating && (
        <span className="chip">
          <Star size={11} fill="#ffd60a" color="#ffd60a" />
          {tv.rating}
        </span>
      )}
      {tv.quality && <span className="chip chip-outline">{tv.quality}</span>}
      {sub && (
        <span className="chip">
          <Captions size={12} />
          {sub}
        </span>
      )}
      {dub && (
        <span className="chip">
          <Mic size={11} />
          {dub}
        </span>
      )}
      {tv.duration && <span className="t-sub c-2 ml-1">{tv.duration}</span>}
      {tv.releaseDate && <span className="t-sub c-2 ml-1">· {tv.releaseDate}</span>}
    </div>,
    current.description ? (
      <p key="d" className="t-body c-2 clamp-3 mt-4 max-w-[600px] max-[760px]:hidden">
        {current.description}
      </p>
    ) : null,
    <div key="a" className="flex gap-3 mt-7 max-[760px]:justify-center">
      <Link
        to={getWatchUrl(current.id)}
        className="btn btn-primary"
        style={{ '--h': '52px', padding: '0 30px' }}
      >
        <Play size={18} fill="currentColor" /> Play
      </Link>
      <Link to={`/${current.id}`} className="btn btn-glass" style={{ '--h': '52px' }}>
        <Info size={18} /> Details
      </Link>
    </div>,
  ].filter(Boolean);

  return (
    <section
      className={`hero ${paused ? 'is-paused' : ''} ${engaged ? '' : 'is-idle'}`}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={(e) => {
        touchXRef.current = e.touches[0].clientX;
      }}
      onTouchEnd={(e) => {
        const dx = e.changedTouches[0].clientX - (touchXRef.current ?? 0);
        if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
      }}
    >
      <div className="hero-art" aria-hidden="true">
        {slides.map(
          (item, i) =>
            shouldRenderArt(i) && (
              <picture key={item.id}>
                <source media="(max-width: 760px)" srcSet={proxyImage(item.cover || item.poster)} />
                <img
                  src={proxyImage(item.poster)}
                  alt=""
                  className={i === index ? 'is-on' : ''}
                  decoding="async"
                  fetchpriority={i === index ? 'high' : 'low'}
                />
              </picture>
            )
        )}
      </div>
      <div className="hero-scrim" />
      <div className="hero-body">
        <AnimatePresence mode="wait">
          <motion.div
            key={current.id}
            initial="in"
            animate="on"
            exit="out"
            variants={{
              on: { transition: { staggerChildren: 0.07 } },
              out: { transition: { staggerChildren: 0.03, staggerDirection: -1 } },
            }}
          >
            {textBlocks.map((block) => (
              <motion.div
                key={block.key}
                variants={{
                  in: { opacity: 0, y: 24, filter: 'blur(10px)' },
                  on: {
                    opacity: 1,
                    y: 0,
                    filter: 'blur(0px)',
                    transition: { type: 'spring', stiffness: 260, damping: 28 },
                  },
                  out: { opacity: 0, y: -10, filter: 'blur(8px)', transition: { duration: 0.22 } },
                }}
              >
                {block}
              </motion.div>
            ))}
          </motion.div>
        </AnimatePresence>
      </div>
      {count > 1 && (
        <div className="hero-pager" role="tablist" aria-label="Spotlight">
          {slides.map((item, i) => (
            <button
              key={item.id}
              role="tab"
              aria-selected={i === index}
              aria-label={`Show ${item.title}`}
              onClick={() => setIndex(i)}
              className={`pager-pill ${i === index ? 'is-on' : ''}`}
              style={{ '--dur': `${SLIDE_MS}ms` }}
            />
          ))}
        </div>
      )}
    </section>
  );
}
