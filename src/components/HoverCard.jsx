import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Bookmark, BookmarkCheck, Captions, ChevronRight, Mic, Play, Star } from 'lucide-react';
import { fetchQtipInfo } from '../lib/api';
import { proxyImage, getWatchUrl } from '../lib/constants';
import { useLanguage } from '../context/LanguageContext';
import { useUserMediaStatus } from '../hooks/useUserMediaStatus';
import { Spinner } from './UI';

const HOVER_DELAY = 550;
const LEAVE_DELAY = 180;
const CARD_W = 360;
const CARD_H = 470;
const qtipCache = new Map();

function HoverCardContent({ anchor, onEnter, onLeave }) {
  const navigate = useNavigate();
  const { language } = useLanguage();
  const [info, setInfo] = useState(() => qtipCache.get(anchor.id) || null);
  const [inWatchlist, busy, toggleWatchlist] = useUserMediaStatus('list', anchor.id, {
    title: anchor.title,
    poster: anchor.poster,
  });

  useEffect(() => {
    if (qtipCache.has(anchor.id)) return;
    let active = true;
    fetchQtipInfo(anchor.id).then((res) => {
      if (res) qtipCache.set(anchor.id, res);
      if (active) setInfo(res || {});
    });
    return () => {
      active = false;
    };
  }, [anchor.id]);

  const { rect } = anchor;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const left = Math.max(12, Math.min(cx - CARD_W / 2, vw - CARD_W - 12));
  const top = Math.max(12, Math.min(cy - CARD_H / 2, vh - CARD_H - 100));
  const origin = `${cx - left}px ${cy - top}px`;

  const displayTitle =
    (language === 'JP' && (info?.japanese_title || info?.jname || anchor.jtitle)) ||
    info?.title ||
    anchor.title;
  const genres = info?.genres || [];

  return (
    <motion.div
      className="hc glass"
      initial={{ opacity: 0, scale: Math.min(0.8, rect.width / CARD_W), filter: 'blur(6px)' }}
      animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
      exit={{ opacity: 0, scale: 0.92, filter: 'blur(6px)', transition: { duration: 0.16 } }}
      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
      onPointerEnter={onEnter}
      onPointerLeave={onLeave}
      onClick={(e) => {
        if (!e.target.closest('a, button')) navigate(`/${anchor.id}`);
      }}
      style={{ left, top, width: CARD_W, transformOrigin: origin, cursor: 'pointer' }}
      role="dialog"
      aria-label={displayTitle}
    >
      <Link to={`/${anchor.id}`} className="hc-art block" tabIndex={-1} aria-hidden="true">
        <img src={proxyImage(anchor.poster)} alt="" />
      </Link>
      <div className="hc-body">
        <Link to={`/${anchor.id}`} className="block">
          <h3 className="t-title3 clamp-2 hover:text-[var(--accent)] transition-colors">
            {displayTitle}
          </h3>
        </Link>

        {info ? (
          <>
            <div className="flex flex-wrap gap-1.5 mt-3">
              {info.rating && (
                <span className="chip">
                  <Star size={11} fill="#ffd60a" color="#ffd60a" />
                  {info.rating}
                </span>
              )}
              {info.quality && <span className="chip chip-outline">{info.quality}</span>}
              {info.subCount && (
                <span className="chip">
                  <Captions size={12} />
                  {info.subCount}
                </span>
              )}
              {info.dubCount && (
                <span className="chip">
                  <Mic size={11} />
                  {info.dubCount}
                </span>
              )}
              {info.type && <span className="chip">{info.type}</span>}
            </div>

            {(info.status || info.aired || info.airedDate) && (
              <div className="t-foot c-2 mt-2.5 dotsep flex">
                {[info.status, info.aired || info.airedDate].filter(Boolean).map((m) => (
                  <span key={m}>{m}</span>
                ))}
              </div>
            )}

            {info.description && <p className="t-sub c-2 clamp-4 mt-3">{info.description}</p>}

            {genres.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-3">
                {genres.slice(0, 4).map((g) => (
                  <Link
                    key={g}
                    to={`/genre/${g.toLowerCase().replace(/\s+/g, '-')}`}
                    className="t-foot font-semibold px-2.5 h-7 inline-flex items-center rounded-full bg-white/[0.08] hover:bg-white/[0.16] transition-colors"
                  >
                    {g}
                  </Link>
                ))}
              </div>
            )}
          </>
        ) : (
          <div className="mt-3 space-y-2">
            <div className="sk" style={{ height: 22, width: '70%' }} />
            <div className="sk" style={{ height: 12 }} />
            <div className="sk" style={{ height: 12, width: '85%' }} />
            <div className="sk" style={{ height: 12, width: '60%' }} />
          </div>
        )}

        <div className="flex gap-2 mt-5">
          <button
            className="btn btn-primary flex-1"
            onClick={() => navigate(getWatchUrl(anchor.id))}
          >
            <Play size={17} fill="currentColor" /> Play
          </button>
          <button
            className={`btn btn-icon ${inWatchlist ? 'btn-primary' : 'btn-fill'}`}
            onClick={toggleWatchlist}
            disabled={busy}
            aria-label={inWatchlist ? 'Remove from watchlist' : 'Add to watchlist'}
            title="Watchlist"
          >
            {busy ? <Spinner /> : inWatchlist ? <BookmarkCheck size={18} /> : <Bookmark size={18} />}
          </button>
          <Link to={`/${anchor.id}`} className="btn btn-fill btn-icon" aria-label="Details" title="Details">
            <ChevronRight size={20} />
          </Link>
        </div>
      </div>
    </motion.div>
  );
}

export function HoverCard() {
  const [anchor, setAnchor] = useState(null);
  const openTimer = useRef(0);
  const closeTimer = useRef(0);
  const targetRef = useRef(null);
  const insideRef = useRef(false);
  const posRef = useRef(null);
  const { pathname } = useLocation();

  useEffect(() => {
    const mobileMq = window.matchMedia('(max-width: 760px)');
    const clearAll = () => {
      clearTimeout(openTimer.current);
      targetRef.current = null;
      setAnchor(null);
    };
    const scheduleClose = () => {
      clearTimeout(closeTimer.current);
      closeTimer.current = setTimeout(() => {
        if (!insideRef.current) clearAll();
      }, LEAVE_DELAY);
    };

    const onOver = (e) => {
      if (e.pointerType !== 'mouse' || mobileMq.matches || e.target.closest?.('.hc')) return;
      const el = e.target.closest?.('[data-hc]');
      if (el === targetRef.current) {
        if (el) clearTimeout(closeTimer.current);
        return;
      }
      clearTimeout(openTimer.current);
      targetRef.current = el;
      if (!el) {
        scheduleClose();
        return;
      }
      clearTimeout(closeTimer.current);
      openTimer.current = setTimeout(() => {
        if (!el.isConnected || targetRef.current !== el) return;
        const art = el.querySelector('.pc-art') || el;
        const r = art.getBoundingClientRect();
        posRef.current = { el: art, top: r.top, left: r.left };
        setAnchor({
          id: el.dataset.hc,
          title: el.dataset.hcTitle,
          jtitle: el.dataset.hcJtitle,
          poster: el.dataset.hcPoster,
          rect: art.getBoundingClientRect(),
        });
      }, HOVER_DELAY);
    };

    const onKey = (e) => e.key === 'Escape' && clearAll();
    const onDown = (e) => {
      if (!e.target.closest?.('.hc')) clearAll();
    };
    const onScroll = () => {
      const ref = posRef.current;
      if (!ref) return;
      const r = ref.el.getBoundingClientRect();
      if (Math.abs(r.top - ref.top) > 24 || Math.abs(r.left - ref.left) > 24) {
        posRef.current = null;
        clearAll();
      }
    };

    document.addEventListener('pointerover', onOver);
    window.addEventListener('pointerdown', onDown, true);
    window.addEventListener('scroll', onScroll, { passive: true, capture: true });
    window.addEventListener('keydown', onKey);
    window.addEventListener('blur', clearAll);

    return () => {
      document.removeEventListener('pointerover', onOver);
      window.removeEventListener('pointerdown', onDown, true);
      window.removeEventListener('scroll', onScroll, { capture: true });
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('blur', clearAll);
      clearTimeout(openTimer.current);
      clearTimeout(closeTimer.current);
    };
  }, []);

  useEffect(() => {
    clearTimeout(openTimer.current);
    setAnchor(null);
    targetRef.current = null;
  }, [pathname]);

  return createPortal(
    <AnimatePresence>
      {anchor && (
        <HoverCardContent
          key={anchor.id}
          anchor={anchor}
          onEnter={() => {
            insideRef.current = true;
            clearTimeout(closeTimer.current);
          }}
          onLeave={() => {
            insideRef.current = false;
            targetRef.current = null;
            setAnchor(null);
          }}
        />
      )}
    </AnimatePresence>,
    document.body
  );
}
