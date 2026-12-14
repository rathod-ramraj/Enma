import React, { useEffect } from 'react';
import { prefersReducedMotion } from '../lib/constants';

const DISPLACEMENT_MAP =
  'data:image/svg+xml,' +
  encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" preserveAspectRatio="none">
      <linearGradient id="x"><stop offset="0" stop-color="#f00"/><stop offset=".14" stop-color="#800000"/><stop offset=".86" stop-color="#800000"/><stop offset="1" stop-color="#000"/></linearGradient>
      <linearGradient id="y" x2="0" y2="1"><stop offset="0" stop-color="#0f0"/><stop offset=".3" stop-color="#008000"/><stop offset=".7" stop-color="#008000"/><stop offset="1" stop-color="#000"/></linearGradient>
      <rect width="100" height="100" fill="url(#x)"/>
      <rect width="100" height="100" fill="url(#y)" style="mix-blend-mode:screen"/>
    </svg>`);

function usePosterTilt() {
  useEffect(() => {
    if (prefersReducedMotion()) return;
    let activeEl = null;
    let raf = 0;
    let cx = 0;
    let cy = 0;

    const update = () => {
      raf = 0;
      if (!activeEl) return;
      const r = activeEl.getBoundingClientRect();
      const px = (cx - r.left) / r.width;
      const py = (cy - r.top) / r.height;
      activeEl.style.setProperty('--ry', `${(px - 0.5) * 18}deg`);
      activeEl.style.setProperty('--rx', `${(0.5 - py) * 18}deg`);
      activeEl.style.setProperty('--gx', `${px * 100}%`);
      activeEl.style.setProperty('--gy', `${py * 100}%`);
    };

    const reset = () => {
      if (!activeEl) return;
      activeEl.removeAttribute('data-tilt');
      activeEl.style.removeProperty('--rx');
      activeEl.style.removeProperty('--ry');
      activeEl = null;
    };

    const onMove = (e) => {
      if (e.pointerType !== 'mouse') return reset();
      const card = e.target.closest?.('.pc-art');
      if (card !== activeEl) {
        reset();
        activeEl = card;
        activeEl?.setAttribute('data-tilt', '');
      }
      if (activeEl) {
        cx = e.clientX;
        cy = e.clientY;
        if (!raf) raf = requestAnimationFrame(update);
      }
    };

    document.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerleave', reset);
    window.addEventListener('blur', reset);

    return () => {
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', reset);
      window.removeEventListener('blur', reset);
      if (raf) cancelAnimationFrame(raf);
      reset();
    };
  }, []);
}

export function LensFilter() {
  usePosterTilt();

  useEffect(() => {
    const onDrag = (e) => {
      if (!e.target.closest?.('input, textarea, [contenteditable]')) {
        e.preventDefault();
      }
    };
    document.addEventListener('dragstart', onDrag);
    return () => document.removeEventListener('dragstart', onDrag);
  }, []);

  useEffect(() => {
    if (navigator.userAgentData) {
      document.documentElement.classList.add('fx-refract');
    }
  }, []);

  return (
    <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute' }}>
      <filter id="enma-lens" x="0%" y="0%" width="100%" height="100%" colorInterpolationFilters="sRGB">
        <feImage href={DISPLACEMENT_MAP} x="0%" y="0%" width="100%" height="100%" preserveAspectRatio="none" result="map" />
        <feDisplacementMap in="SourceGraphic" in2="map" scale="44" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </svg>
  );
}
