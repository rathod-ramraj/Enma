import React, { useRef, useEffect } from 'react';

const CURSOR_MQ = '(hover: hover) and (pointer: fine) and (min-width: 1024px)';
const LERP = 0.22;
const ROT_THRESHOLD = 2.5;
const SNAP_THRESHOLD = 0.05;
const RAD_TO_DEG = 180 / Math.PI;
export const CURSOR_STORAGE_KEY = 'enma-custom-cursor-v2';

const isCursorEnabled = () => {
  try {
    return localStorage.getItem(CURSOR_STORAGE_KEY) === 'on';
  } catch {
    return false;
  }
};

export function CustomCursor() {
  const ref = useRef(null);
  const activeRef = useRef(false);

  useEffect(() => {
    const mq = window.matchMedia(CURSOR_MQ);
    let raf = null;
    let running = false;
    let tx = window.innerWidth / 2;
    let ty = window.innerHeight / 2;
    let x = tx;
    let y = ty;
    let angle = 0;
    let smoothAngle = 0;
    let visible = true;

    const applyTransform = () => {
      const el = ref.current;
      if (el) {
        el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) translate(-50%, -50%) rotate(${angle.toFixed(2)}deg)`;
      }
    };

    const tick = () => {
      const dx = tx - x;
      const dy = ty - y;
      const dist = Math.abs(dx) + Math.abs(dy);
      if (dist < SNAP_THRESHOLD) {
        x = tx;
        y = ty;
        applyTransform();
        running = false;
        raf = null;
        return;
      }
      x += dx * LERP;
      y += dy * LERP;
      if (dist > ROT_THRESHOLD) {
        let delta = Math.atan2(dy, dx) * RAD_TO_DEG + 90 - smoothAngle;
        while (delta > 180) delta -= 360;
        while (delta < -180) delta += 360;
        smoothAngle += delta * 0.25;
        angle = smoothAngle;
      }
      applyTransform();
      raf = requestAnimationFrame(tick);
    };

    const schedule = () => {
      if (!running) {
        running = true;
        raf = requestAnimationFrame(tick);
      }
    };

    const onMove = (e) => {
      tx = e.clientX;
      ty = e.clientY;
      schedule();
    };

    const setVis = (v) => {
      if (visible === v) return;
      visible = v;
      if (ref.current) ref.current.style.opacity = v ? '1' : '0';
    };

    const onOver = (e) => {
      const el = e.target;
      if (!el) return;
      const isEmbed = el.tagName === 'IFRAME' || el.tagName === 'EMBED' || el.tagName === 'OBJECT';
      setVis(!isEmbed);
    };

    const onBlur = () => setVis(false);
    const onFocus = () => setVis(true);
    const onLeaveDoc = () => setVis(false);
    const onEnterDoc = () => setVis(true);

    const mount = () => {
      if (activeRef.current) return;
      activeRef.current = true;
      document.body.classList.add('custom-cursor-active');
      document.addEventListener('mousemove', onMove, { passive: true });
      document.addEventListener('mouseover', onOver, { passive: true });
      window.addEventListener('blur', onBlur);
      window.addEventListener('focus', onFocus);
      document.documentElement.addEventListener('mouseleave', onLeaveDoc);
      document.documentElement.addEventListener('mouseenter', onEnterDoc);
      applyTransform();
    };

    const unmount = () => {
      if (!activeRef.current) return;
      activeRef.current = false;
      document.body.classList.remove('custom-cursor-active');
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseover', onOver);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('focus', onFocus);
      document.documentElement.removeEventListener('mouseleave', onLeaveDoc);
      document.documentElement.removeEventListener('mouseenter', onEnterDoc);
      if (raf) cancelAnimationFrame(raf);
      raf = null;
      running = false;
    };

    const sync = () => {
      if (mq.matches && isCursorEnabled()) mount();
      else unmount();
    };

    const onStorage = (e) => {
      if (e.key === CURSOR_STORAGE_KEY) sync();
    };

    sync();
    mq.addEventListener('change', sync);
    window.addEventListener('enma-cursor-pref-change', sync);
    window.addEventListener('storage', onStorage);

    return () => {
      mq.removeEventListener('change', sync);
      window.removeEventListener('enma-cursor-pref-change', sync);
      window.removeEventListener('storage', onStorage);
      unmount();
    };
  }, []);

  return (
    <div className="custom-cursor" ref={ref} aria-hidden="true">
      <svg xmlns="http://www.w3.org/2000/svg" width="50" height="54" viewBox="0 0 50 54" fill="none">
        <path
          d="M42.6817 41.1495L27.5103 6.79925C26.7269 5.02557 24.2082 5.02558 23.3927 6.79925L7.59814 41.1495C6.75833 42.9759 8.52712 44.8902 10.4125 44.1954L24.3757 39.0496C24.8829 38.8627 25.4385 38.8627 25.9422 39.0496L39.8121 44.1954C41.6849 44.8902 43.4884 42.9759 42.6817 41.1495Z"
          fill="black"
        />
        <path
          d="M43.7146 40.6933L28.5431 6.34306C27.3556 3.65428 23.5772 3.69516 22.3668 6.32755L6.57226 40.6778C5.3134 43.4156 7.97238 46.298 10.803 45.2549L24.7662 40.109C25.0221 40.0147 25.2999 40.0156 25.5494 40.1082L39.4193 45.254C42.2261 46.2953 44.9254 43.4347 43.7146 40.6933Z"
          stroke="white"
          strokeWidth="2.2"
        />
      </svg>
    </div>
  );
}
