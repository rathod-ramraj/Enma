import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, CornerDownLeft, Mic, Search, Shuffle } from 'lucide-react';
import { fetchSearchSuggestions, fetchTopSearch } from '../lib/api';
import { proxyImage } from '../lib/constants';
import { useTitle } from '../context/LanguageContext';
import { Spinner } from './UI';

function useVoiceSearch({ onPartial, onFinal }) {
  const [state, setState] = useState('idle');
  const [error, setError] = useState('');
  const recRef = useRef(null);
  const levelEl = useRef(null);
  const cbRef = useRef({ onPartial, onFinal });
  cbRef.current = { onPartial, onFinal };

  const stop = useCallback(() => {
    const rec = recRef.current;
    recRef.current = null;
    if (rec) {
      try {
        rec.stop();
      } catch {
        // ignore
      }
    }
    levelEl.current?.style.setProperty('--level', 0);
    setState((s) => (s === 'error' ? s : 'idle'));
  }, []);

  const start = useCallback(async () => {
    if (recRef.current) return stop();
    setError('');
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      setError('Voice search isn’t supported in this browser.');
      setState('error');
      return;
    }
    try {
      const rec = new SpeechRec();
      rec.lang = 'en-US';
      rec.interimResults = true;
      rec.maxAlternatives = 1;
      rec.onresult = (ev) => {
        const res = ev.results[ev.results.length - 1];
        const text = res?.[0]?.transcript?.trim();
        if (!text) return;
        if (res.isFinal) {
          cbRef.current.onFinal?.(text);
          stop();
        } else {
          cbRef.current.onPartial?.(text);
        }
      };
      rec.onerror = (ev) => {
        setError(
          ev.error === 'not-allowed' ? 'Microphone access was blocked.' : 'Couldn’t start voice search.'
        );
        setState('error');
        recRef.current = null;
      };
      rec.onend = () => {
        recRef.current = null;
        setState((s) => (s === 'error' ? s : 'idle'));
      };
      recRef.current = rec;
      rec.start();
      setState('listening');
    } catch {
      setError('Couldn’t start voice search.');
      setState('error');
    }
  }, [stop]);

  useEffect(() => stop, [stop]);

  return { state, error, start, stop, levelEl };
}

export function SpotlightSearch() {
  const navigate = useNavigate();
  const getTitle = useTitle();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [trending, setTrending] = useState([]);
  const inputRef = useRef(null);

  const voice = useVoiceSearch({ onPartial: setQuery, onFinal: setQuery });
  const listening = voice.state === 'listening';

  useEffect(() => {
    const onOpen = () => setOpen(true);
    const onKey = (e) => {
      const tag = document.activeElement?.tagName;
      const inInput = /^(INPUT|TEXTAREA)$/.test(tag) || document.activeElement?.isContentEditable;
      if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !inInput)) {
        e.preventDefault();
        setOpen((v) => !v);
      }
    };
    window.addEventListener('enma:search', onOpen);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('enma:search', onOpen);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  useEffect(() => {
    if (!open) {
      setQuery('');
      setResults([]);
      voice.stop();
      return;
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    if (!trending.length) {
      fetchTopSearch().then((data) => {
        if (Array.isArray(data)) setTrending(data.slice(0, 8));
      });
    }
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    let active = true;
    const timer = setTimeout(async () => {
      const data = await fetchSearchSuggestions(encodeURIComponent(trimmed));
      if (active) {
        setResults(Array.isArray(data) ? data.slice(0, 7) : []);
        setSelectedIdx(0);
        setLoading(false);
      }
    }, 220);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query]);

  const goTo = (path) => {
    setOpen(false);
    navigate(path);
  };

  const searchAll = () => {
    if (query.trim()) goTo(`/search?keyword=${encodeURIComponent(query.trim())}`);
  };

  const totalRows = results.length + (query.trim() ? 1 : 0);

  const onKeyDown = (e) => {
    if (e.key === 'Escape') {
      setOpen(false);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIdx((i) => Math.min(totalRows - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIdx((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (selectedIdx < results.length) {
        goTo(`/${results[selectedIdx].id}`);
      } else {
        searchAll();
      }
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            key="bd"
            className="spot-backdrop"
            onClick={() => setOpen(false)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
          />
          <motion.div
            key="panel"
            className="spot-panel glass"
            role="dialog"
            aria-label="Search"
            initial={{ opacity: 0, scale: 0.94, y: -14, filter: 'blur(10px)' }}
            animate={{ opacity: 1, scale: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, scale: 0.96, y: -8, filter: 'blur(8px)' }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            onAnimationComplete={() => inputRef.current?.focus()}
          >
            <div className="flex items-center gap-3 px-5 border-b border-white/[0.07]">
              {loading ? <Spinner size={20} /> : <Search size={22} className="c-2 shrink-0" />}
              <input
                ref={inputRef}
                autoFocus
                className="spot-input"
                placeholder={listening ? 'Listening…' : 'Search anime, movies, studios…'}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={onKeyDown}
                aria-label="Search"
              />
              <button
                type="button"
                ref={voice.levelEl}
                onClick={voice.start}
                className={`mic ${listening ? 'is-on' : ''}`}
                aria-label={listening ? 'Stop voice search' : 'Search by voice'}
                aria-pressed={listening}
                title="Voice search"
              >
                {voice.state === 'loading' ? <Spinner size={17} /> : <Mic size={18} />}
              </button>
              <span className="kbd max-sm:hidden">esc</span>
            </div>

            {(voice.state === 'loading' || listening || voice.error) && (
              <div className="px-5 py-2.5 t-foot flex items-center gap-2 border-b border-white/[0.07]" role="status">
                {voice.error ? (
                  <span className="text-[#ff453a]">{voice.error}</span>
                ) : voice.state === 'loading' ? (
                  <span className="c-2">Loading on-device voice model… (first use only)</span>
                ) : (
                  <>
                    <span className="voice-dot" />{' '}
                    <span className="c-2">Listening — speak a title. Everything stays on your device.</span>
                  </>
                )}
              </div>
            )}

            <div className="p-2 max-h-[60vh] overflow-y-auto">
              {!query.trim() && (
                <div className="p-3">
                  <div className="t-cap c-3 mb-3">Trending searches</div>
                  <div className="flex flex-wrap gap-2">
                    {trending.map((item, i) => {
                      const label = item.title || item.name || String(item);
                      return (
                        <button
                          key={i}
                          className="btn btn-fill btn-sm"
                          onClick={() => goTo(`/search?keyword=${encodeURIComponent(label)}`)}
                        >
                          {label}
                        </button>
                      );
                    })}
                    <button className="btn btn-accent btn-sm" onClick={() => goTo('/random')}>
                      <Shuffle size={15} />
                      Surprise me
                    </button>
                  </div>
                </div>
              )}

              {results.map((item, i) => (
                <button
                  key={item.id}
                  className="spot-row w-full text-left"
                  aria-selected={selectedIdx === i}
                  onMouseEnter={() => setSelectedIdx(i)}
                  onClick={() => goTo(`/${item.id}`)}
                >
                  <img
                    src={proxyImage(item.poster)}
                    alt=""
                    className="w-11 h-[62px] rounded-lg object-cover bg-white/5 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="t-headline clamp-1">{getTitle(item)}</div>
                    <div className="t-foot c-2 clamp-1 dotsep flex">
                      {[item.showType, item.releaseDate, item.duration].filter(Boolean).map((m, idx) => (
                        <span key={idx}>{m}</span>
                      ))}
                    </div>
                  </div>
                  {selectedIdx === i && <CornerDownLeft size={16} className="c-3 shrink-0" />}
                </button>
              ))}

              {query.trim() && (
                <button
                  className="spot-row w-full text-left"
                  aria-selected={selectedIdx === results.length}
                  onMouseEnter={() => setSelectedIdx(results.length)}
                  onClick={searchAll}
                >
                  <span
                    className="w-11 h-11 rounded-xl grid place-items-center shrink-0"
                    style={{ background: 'var(--accent-grad)' }}
                  >
                    <Search size={18} />
                  </span>
                  <span className="t-headline flex-1 clamp-1">
                    Search all results for “{query.trim()}”
                  </span>
                  <ArrowUpRight size={17} className="c-3" />
                </button>
              )}

              {query.trim() && !loading && !results.length && (
                <p className="t-sub c-2 px-4 py-3">No quick matches — press Enter to search everything.</p>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
