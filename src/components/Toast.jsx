import React, { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { SPRING } from '../lib/constants';

export function Toast() {
  const [toast, setToast] = useState(null);

  useEffect(() => {
    let timer = 0;
    const onShow = (ev) => {
      setToast({ id: Date.now(), ...ev.detail });
      clearTimeout(timer);
      timer = setTimeout(() => setToast(null), 4500);
    };
    window.addEventListener('toast:show', onShow);
    return () => {
      window.removeEventListener('toast:show', onShow);
      clearTimeout(timer);
    };
  }, []);

  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          key={toast.id}
          role="status"
          className="toast glass"
          initial={{ opacity: 0, y: -24, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -16, scale: 0.96 }}
          transition={SPRING}
        >
          <span className={`toast-dot ${toast.type === 'warning' ? 'is-warn' : ''}`} />
          <span className="t-sub font-semibold">{toast.message}</span>
          <button onClick={() => setToast(null)} aria-label="Dismiss" className="c-2 hover:text-white">
            <X size={15} />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
