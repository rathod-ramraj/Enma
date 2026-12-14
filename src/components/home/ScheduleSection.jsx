import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { getCachedSchedule } from '../../lib/api';
import { formatDateKey } from '../../lib/constants';
import { Spinner } from '../UI';

export function ScheduleSection() {
  const todayKey = formatDateKey(new Date());
  const days = useMemo(() => {
    const base = new Date();
    return Array.from({ length: 14 }, (_, i) => {
      const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() - 3 + i);
      return {
        key: formatDateKey(d),
        day: d.getDate(),
        wd: d.toLocaleString('default', { weekday: 'short' }),
      };
    });
  }, []);

  const [selectedDay, setSelectedDay] = useState(todayKey);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const daysRef = useRef(null);

  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 30000);
    const track = daysRef.current;
    const active = track?.querySelector('.is-on');
    if (active) {
      track.scrollLeft = active.offsetLeft - (track.clientWidth - active.clientWidth) / 2;
    }
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    let active = true;
    setExpanded(false);
    setLoading(true);
    getCachedSchedule(selectedDay)
      .then((res) => active && setItems(res))
      .catch(() => active && setItems([]))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [selectedDay]);

  const nowTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const nextIdx = selectedDay === todayKey ? items.findIndex((it) => (it.time || '') >= nowTime) : -1;
  const visibleItems = expanded ? items : items.slice(0, 8);

  return (
    <section className="page mt-16 reveal">
      <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
        <div>
          <div className="t-cap c-accent mb-1">Airing</div>
          <h2 className="t-title1">Schedule</h2>
        </div>
        <Link to="/schedule" className="link-more ml-auto mr-4">
          Full week <ChevronRight size={17} />
        </Link>
        <div className="t-sub c-2 tabular max-sm:hidden">
          {now.toLocaleString('default', { weekday: 'long', hour: '2-digit', minute: '2-digit' })}
        </div>
      </div>

      <div ref={daysRef} className="days no-scrollbar relative">
        {days.map((d) => (
          <button
            key={d.key}
            onClick={() => setSelectedDay(d.key)}
            className={`day ${d.key === selectedDay ? 'is-on' : ''} ${d.key === todayKey ? 'is-today' : ''}`}
          >
            <small>{d.wd}</small>
            <b>{d.day}</b>
          </button>
        ))}
      </div>

      <div className="mt-3 card-surface rounded-[20px] p-2 min-h-[120px]">
        {loading ? (
          <div className="grid place-items-center h-[120px]">
            <Spinner />
          </div>
        ) : items.length === 0 ? (
          <p className="t-sub c-2 p-6 text-center">Nothing scheduled for this day.</p>
        ) : (
          <>
            {visibleItems.map((item, i) => (
              <Link
                key={`${item.id}-${i}`}
                to={`/${item.id}`}
                className={`tl-row ${i === nextIdx ? 'is-next' : nextIdx >= 0 && i < nextIdx ? 'is-past' : ''}`}
              >
                <span className="t-headline tabular c-2">{item.time || 'TBA'}</span>
                <span className="tl-dot" />
                <span className="t-headline clamp-1">{item.title || 'Unknown'}</span>
                <span className="chip">EP {item.episode_no || '?'}</span>
              </Link>
            ))}
            {items.length > 8 && (
              <button
                className="w-full t-sub font-semibold c-accent py-3"
                onClick={() => setExpanded((e) => !e)}
              >
                {expanded ? 'Show less' : `Show all ${items.length}`}
              </button>
            )}
          </>
        )}
      </div>
    </section>
  );
}
