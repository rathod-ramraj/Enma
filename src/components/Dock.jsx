import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LayoutGroup, motion } from 'framer-motion';
import { Clapperboard, Compass, House, LibraryBig, Search, Tv } from 'lucide-react';
import { SPRING } from '../lib/constants';

export const openSearch = () => window.dispatchEvent(new Event('enma:search'));

const DOCK_ITEMS = [
  { to: '/home', label: 'Home', icon: House, match: (p) => p === '/' || p === '/home' },
  { to: '/movie', label: 'Movies', icon: Clapperboard, match: (p) => p === '/movie' },
  { to: '/tv', label: 'TV Shows', icon: Tv, match: (p) => p === '/tv' },
  {
    to: '/browse',
    label: 'Browse',
    icon: Compass,
    match: (p) =>
      /^\/(browse|genre|az-list|producer|search|schedule|top-10|random|cast|top-|most-|recently-|completed|subbed|dubbed|ova|ona|special)/.test(
        p
      ),
  },
  {
    to: '/profile',
    label: 'Library',
    icon: LibraryBig,
    match: (p) => /^\/(profile|login|signup)/.test(p),
  },
];

export function Dock() {
  const { pathname } = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const collapsedRef = useRef(false);
  collapsedRef.current = collapsed;

  const hoverRef = useRef(false);
  const wasCollapsedRef = useRef(false);
  const timerRef = useRef(0);

  const onEnter = (e) => {
    if (e.pointerType !== 'mouse') return;
    hoverRef.current = true;
    clearTimeout(timerRef.current);
    if (collapsedRef.current) {
      wasCollapsedRef.current = true;
      setCollapsed(false);
    }
  };

  const onLeave = (e) => {
    if (e.pointerType !== 'mouse') return;
    hoverRef.current = false;
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      if (wasCollapsedRef.current && window.scrollY >= 120) {
        setCollapsed(true);
      }
      wasCollapsedRef.current = false;
    }, 650);
  };

  useEffect(() => () => clearTimeout(timerRef.current), []);

  useEffect(() => {
    let lastY = window.scrollY;
    let dir = 0;
    const mq = window.matchMedia('(max-width: 760px)');

    const onScroll = () => {
      if (mq.matches) {
        setCollapsed(false);
        return;
      }
      const y = window.scrollY;
      if (y < 120) {
        setCollapsed(false);
        wasCollapsedRef.current = false;
        lastY = y;
        dir = 0;
        return;
      }
      if (hoverRef.current) {
        lastY = y;
        return;
      }
      const s = Math.sign(y - lastY);
      if (s && s !== dir) {
        dir = s;
        lastY = y;
        return;
      }
      if (dir > 0 && y - lastY > 140) setCollapsed(true);
      if (dir < 0 && lastY - y > 60) {
        setCollapsed(false);
        wasCollapsedRef.current = false;
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => setCollapsed(false), [pathname]);

  const activeItem = DOCK_ITEMS.find((item) => item.match(pathname));

  return (
    <div className="dock-wrap" onPointerEnter={onEnter} onPointerLeave={onLeave}>
      <LayoutGroup id="dock">
        <motion.nav
          layout
          transition={SPRING}
          className="dock liquid"
          aria-label="Primary"
          onClick={() => collapsed && setCollapsed(false)}
        >
          {DOCK_ITEMS.map((item) => {
            const isActive = item === activeItem;
            if (collapsed && !isActive && activeItem) return null;
            const Icon = item.icon;
            return (
              <motion.div key={item.to} layout="position" transition={SPRING}>
                <Link
                  to={item.to}
                  className={`dock-item ${isActive ? 'is-active' : ''}`}
                  aria-current={isActive ? 'page' : undefined}
                >
                  {isActive && <motion.i layoutId="dock-lens" className="dock-lens" transition={SPRING} />}
                  <Icon size={22} strokeWidth={isActive ? 2.3 : 1.9} />
                  <span>{item.label}</span>
                </Link>
              </motion.div>
            );
          })}
        </motion.nav>
        <motion.button
          layout
          transition={SPRING}
          onClick={openSearch}
          className="dock-search liquid"
          aria-label="Search (⌘K)"
        >
          <Search size={24} strokeWidth={2.2} />
        </motion.button>
      </LayoutGroup>
    </div>
  );
}
