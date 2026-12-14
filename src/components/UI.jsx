import React, { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { SPRING, isChristmasSeason } from '../lib/constants';

export function Logo({ width = 104, className = '' }) {
  return (
    <span className={`logo ${className}`} style={{ width }}>
      <img
        src={isChristmasSeason() ? '/logo-ui.webp' : '/_logo-ui.webp'}
        alt="Enma"
        draggable="false"
        width="480"
        height="480"
        decoding="async"
      />
    </span>
  );
}

export function Spinner({ size = 18 }) {
  return (
    <span
      className="spin inline-block rounded-full border-2 border-white/25 border-t-white"
      style={{ width: size, height: size }}
    />
  );
}

export function FadeImg({ src, alt = '', className = '', eager = false, ...rest }) {
  const [loaded, setLoaded] = useState(false);
  return (
    <img
      src={src}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      onLoad={() => setLoaded(true)}
      className={`${className} ${loaded ? 'is-loaded' : ''}`}
      {...rest}
    />
  );
}

export function SegmentedControl({ id, options, value, onChange, className = '' }) {
  return (
    <div className={`seg ${className}`} role="group">
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            className="seg-btn"
            aria-pressed={active}
            onClick={() => onChange(opt.value)}
          >
            {active && <motion.i layoutId={`seg-${id}`} className="seg-thumb" transition={SPRING} />}
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export function Switch({ checked, onChange, label, hideLabel }) {
  return (
    <label className="flex items-center gap-3 cursor-pointer select-none">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        className="switch"
        onClick={() => onChange(!checked)}
      />
      {!hideLabel && <span className="t-sub font-medium">{label}</span>}
    </label>
  );
}

export function Sheet({ open, onClose, title, children }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            key="bd"
            className="sheet-backdrop"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />
          <motion.div
            key="sh"
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className="sheet"
            initial={{ y: 80, opacity: 0, scale: 0.96 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 60, opacity: 0, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 380, damping: 36 }}
          >
            <div className="sheet-grabber min-[700px]:hidden" />
            <div className="flex items-center justify-between px-6 pt-5 pb-3">
              <h3 className="t-title3">{title}</h3>
              <button onClick={onClose} className="btn btn-fill btn-icon btn-sm" aria-label="Close">
                <X size={17} />
              </button>
            </div>
            <div className="overflow-y-auto px-6 pb-8">{children}</div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

export function LargeTitle({ title, eyebrow, children }) {
  return (
    <header className="large-title page">
      <div className="compact-title">
        <span className="clamp-1 px-24 capitalize">{title}</span>
      </div>
      {eyebrow && <div className="t-cap c-accent mb-2">{eyebrow}</div>}
      <h1 className="t-large capitalize">{title}</h1>
      {children}
    </header>
  );
}

export function EmptyState({ title, body, action }) {
  return (
    <div className="flex flex-col items-center text-center py-24 fade-in">
      <h2 className="t-title1">{title}</h2>
      {body && <p className="t-body c-2 mt-2 max-w-md">{body}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function PosterGridSkeleton({ count = 18 }) {
  return (
    <div className="grid-posters">
      {Array.from({ length: count }, (_, i) => (
        <div key={i}>
          <div className="sk" style={{ aspectRatio: '2/3', borderRadius: 14 }} />
          <div className="sk mt-3" style={{ height: 12, width: '80%' }} />
          <div className="sk mt-2" style={{ height: 10, width: '40%' }} />
        </div>
      ))}
    </div>
  );
}

export function LoadMoreSentinel({ state }) {
  return (
    <div ref={state.sentinel} className="h-20 grid place-items-center mt-8">
      {state.more ? (
        <Spinner />
      ) : state.done && state.items.length > 24 ? (
        <span className="t-foot c-3">You’ve reached the end</span>
      ) : null}
    </div>
  );
}
