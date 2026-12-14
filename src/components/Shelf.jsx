import React, { useRef, useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { PosterCard } from './PosterCard';

export function Shelf({ title, eyebrow, to, children, className = '', trackClass = '' }) {
  const trackRef = useRef(null);
  const [edges, setEdges] = useState({ start: true, end: false });
  const rafRef = useRef(0);

  const updateEdges = () => {
    if (rafRef.current) return;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = 0;
      const el = trackRef.current;
      if (!el) return;
      const start = el.scrollLeft < 8;
      const end = el.scrollLeft + el.clientWidth >= el.scrollWidth - 8;
      setEdges((prev) => (prev.start === start && prev.end === end ? prev : { start, end }));
    });
  };

  useEffect(updateEdges, [children]);

  const scrollByDir = (dir) => {
    trackRef.current?.scrollBy({ left: dir * trackRef.current.clientWidth * 0.85, behavior: 'smooth' });
  };

  const showControls = !(edges.start && edges.end);

  return (
    <section className={`shelf reveal ${className}`}>
      <div className="shelf-head">
        <div className="min-w-0">
          {eyebrow && <div className="t-cap c-accent mb-1">{eyebrow}</div>}
          {to ? (
            <Link to={to} className="shelf-title">
              <h2 className="t-title2">{title}</h2>
              <ChevronRight size={22} strokeWidth={2.6} />
            </Link>
          ) : (
            <h2 className="t-title2">{title}</h2>
          )}
        </div>
        {showControls && (
          <div className="flex gap-2 shrink-0">
            <button
              className="shelf-btn"
              disabled={edges.start}
              onClick={() => scrollByDir(-1)}
              aria-label={`Scroll ${title} left`}
            >
              <ChevronLeft size={19} />
            </button>
            <button
              className="shelf-btn"
              disabled={edges.end}
              onClick={() => scrollByDir(1)}
              aria-label={`Scroll ${title} right`}
            >
              <ChevronRight size={19} />
            </button>
          </div>
        )}
      </div>
      <div ref={trackRef} onScroll={updateEdges} className={`shelf-track no-scrollbar ${trackClass}`}>
        {children}
      </div>
    </section>
  );
}

export function PosterShelf({ items, limit = 20, ...props }) {
  if (!items?.length) return null;
  return (
    <Shelf {...props}>
      {items.slice(0, limit).map((item, i) => (
        <PosterCard key={`${item.id}-${i}`} item={item} />
      ))}
    </Shelf>
  );
}
