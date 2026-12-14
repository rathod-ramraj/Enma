import React, { useState, useMemo, useRef, useCallback, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Captions, Info, Mic, Play, Shuffle } from 'lucide-react';
import { fetchRandomId, fetchAnimeInfo } from '../lib/api';
import { useHomeInfo } from '../context/HomeInfoContext';
import { useTitle } from '../context/LanguageContext';
import { useAmbient } from '../context/AmbientContext';
import { proxyImage, getWatchUrl } from '../lib/constants';
import { SEOPage } from '../lib/seo';

const MIN_SPIN_MS = 1800;

export default function ShufflePage() {
  const { homeInfo } = useHomeInfo();
  const getTitle = useTitle();

  const pool = useMemo(() => {
    const merged = [
      ...(homeInfo?.trending || []),
      ...(homeInfo?.most_popular || []),
      ...(homeInfo?.top_airing || []),
    ];
    return merged
      .filter((item, idx) => merged.findIndex((other) => other.id === item.id) === idx)
      .map((item) => item.poster);
  }, [homeInfo]);

  const [tick, setTick] = useState(0);
  const [picked, setPicked] = useState(null);
  const [failed, setFailed] = useState(false);
  const [spinning, setSpinning] = useState(true);
  const timerRef = useRef(0);

  const spin = useCallback(async () => {
    setSpinning(true);
    setPicked(null);
    setFailed(false);
    const started = Date.now();
    let delay = 70;
    let slowing = false;

    const advance = () => {
      setTick((t) => t + 1);
      if (slowing) delay *= 1.28;
      if (delay < 420) {
        timerRef.current = setTimeout(advance, delay);
      }
    };
    advance();

    try {
      const id = await fetchRandomId();
      const info = await fetchAnimeInfo(id, false);
      await new Promise((r) => setTimeout(r, Math.max(0, MIN_SPIN_MS - (Date.now() - started))));
      slowing = true;
      await new Promise((r) => setTimeout(r, 900));
      setPicked(info?.data || null);
      if (!info?.data) setFailed(true);
    } catch {
      setFailed(true);
    } finally {
      clearTimeout(timerRef.current);
      setSpinning(false);
    }
  }, []);

  useEffect(() => {
    spin();
    return () => clearTimeout(timerRef.current);
  }, [spin]);

  const poster = picked ? proxyImage(picked.poster) : pool.length ? proxyImage(pool[tick % pool.length]) : null;
  useAmbient(picked ? proxyImage(picked.poster) : null);

  const tv = picked?.animeInfo?.tvInfo || {};

  return (
    <main className="page min-h-[100svh] flex flex-col items-center justify-center text-center pt-20 pb-32">
      <SEOPage title="Random Anime Picker" path="random" noindex />
      <div className="t-cap c-accent">Shuffle</div>
      <h1 className="t-large mt-1">
        {spinning
          ? 'Picking something…'
          : failed
            ? 'The dice rolled off the table'
            : 'Tonight you’re watching'}
      </h1>

      <div className="shuffle-stage mt-7">
        <AnimatePresence mode="popLayout" initial={false}>
          {poster && (
            <motion.div
              key={picked ? `r-${picked.id}` : tick}
              className={`shuffle-card ${picked ? 'is-result' : ''}`}
              initial={
                picked
                  ? { rotateY: -90, scale: 0.8, opacity: 0 }
                  : { y: -60, opacity: 0, scale: 0.92 }
              }
              animate={{ rotateY: 0, y: 0, scale: 1, opacity: 1 }}
              exit={{ y: 60, opacity: 0, scale: 0.92 }}
              transition={picked ? { type: 'spring', stiffness: 160, damping: 14 } : { duration: 0.09 }}
            >
              <img src={poster} alt={picked?.title || ''} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {picked && (
          <motion.div
            className="max-w-[640px] mt-6"
            initial={{ opacity: 0, y: 20, filter: 'blur(8px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            transition={{ delay: 0.25, type: 'spring', stiffness: 200, damping: 24 }}
          >
            <h2 className="t-title1">{getTitle(picked)}</h2>
            <div className="flex flex-wrap justify-center items-center gap-1.5 mt-3">
              {tv.showType && <span className="chip">{tv.showType}</span>}
              {tv.quality && <span className="chip chip-outline">{tv.quality}</span>}
              {tv.sub && (
                <span className="chip">
                  <Captions size={12} />
                  {tv.sub}
                </span>
              )}
              {tv.dub && (
                <span className="chip">
                  <Mic size={11} />
                  {tv.dub}
                </span>
              )}
            </div>
            {picked.animeInfo?.Overview && (
              <p className="t-sub c-2 clamp-2 mt-3">{picked.animeInfo.Overview}</p>
            )}
            <div className="flex flex-wrap justify-center gap-3 mt-5">
              <Link
                to={getWatchUrl(picked.id)}
                className="btn btn-primary"
                style={{ '--h': '52px', padding: '0 30px' }}
              >
                <Play size={18} fill="currentColor" />
                Play
              </Link>
              <Link to={`/${picked.id}`} className="btn btn-glass" style={{ '--h': '52px' }}>
                <Info size={18} />
                Details
              </Link>
              <button onClick={spin} className="btn btn-accent" style={{ '--h': '52px' }}>
                <Shuffle size={18} />
                Again
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {failed && !spinning && (
        <button onClick={spin} className="btn btn-accent mt-8">
          <Shuffle size={18} />
          Try again
        </button>
      )}
    </main>
  );
}
