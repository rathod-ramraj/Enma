import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { getCachedSchedule } from '../lib/api';
import { formatDateKey } from '../lib/constants';
import { SEOPage } from '../lib/seo';
import { LargeTitle, Spinner } from '../components/UI';

const formatHHMM = (d) =>
  `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

export default function SchedulePage() {
  const [weekOffset, setWeekOffset] = useState(0);
  const [now, setNow] = useState(() => new Date());
  const [daysData, setDaysData] = useState({});
  const weekRef = useRef(null);
  const todayKey = formatDateKey(new Date());

  const weekDays = useMemo(() => {
    const base = new Date();
    const monday = new Date(
      base.getFullYear(),
      base.getMonth(),
      base.getDate() - ((base.getDay() + 6) % 7) + weekOffset * 7
    );
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
      return {
        key: formatDateKey(d),
        wd: d.toLocaleString('default', { weekday: 'long' }),
        label: d.toLocaleString('default', { month: 'short', day: 'numeric' }),
      };
    });
  }, [weekOffset]);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let active = true;
    weekDays.forEach(({ key }) => {
      if (daysData[key]) return;
      getCachedSchedule(key)
        .then((list) => {
          if (active) setDaysData((prev) => ({ ...prev, [key]: list }));
        })
        .catch(() => {
          if (active) setDaysData((prev) => ({ ...prev, [key]: [] }));
        });
    });
    return () => {
      active = false;
    };
  }, [weekDays]);

  useEffect(() => {
    const el = weekRef.current;
    const todayEl = el?.querySelector('.is-today');
    if (todayEl) el.scrollLeft = todayEl.offsetLeft - 16;
  }, [weekDays]);

  const rangeLabel = `${weekDays[0].label} – ${weekDays[6].label}`;
  const nowStr = formatHHMM(now);

  return (
    <>
      <SEOPage
        title="Anime Airing Schedule This Week"
        description="See which anime episodes air this week, day by day with release times, and watch them free on Enma in English sub and dub."
        path="schedule"
      />
      <LargeTitle title="Schedule" eyebrow="Airing this week">
        <div className="flex items-center gap-3 mt-5">
          <button
            className="btn btn-fill btn-icon btn-sm"
            onClick={() => setWeekOffset((w) => w - 1)}
            aria-label="Previous week"
          >
            <ChevronLeft size={18} />
          </button>
          <span className="t-headline tabular min-w-[150px] text-center">{rangeLabel}</span>
          <button
            className="btn btn-fill btn-icon btn-sm"
            onClick={() => setWeekOffset((w) => w + 1)}
            aria-label="Next week"
          >
            <ChevronRight size={18} />
          </button>
          {weekOffset !== 0 && (
            <button className="btn btn-glass btn-sm" onClick={() => setWeekOffset(0)}>
              This week
            </button>
          )}
        </div>
      </LargeTitle>

      <div ref={weekRef} className="week no-scrollbar page page-end">
        {weekDays.map((day) => {
          const items = daysData[day.key];
          const isToday = day.key === todayKey;
          const nextIdx = isToday && items ? items.findIndex((it) => (it.time || '') >= nowStr) : -1;

          return (
            <section key={day.key} className={`week-col ${isToday ? 'is-today' : ''}`}>
              <header className="week-head">
                <div className="t-cap c-2">{day.label}</div>
                <div className="t-title3">{isToday ? 'Today' : day.wd}</div>
                {items && <div className="t-foot c-3">{items.length} airing</div>}
              </header>

              {!items ? (
                <div className="grid place-items-center h-32">
                  <Spinner />
                </div>
              ) : items.length === 0 ? (
                <p className="t-sub c-3 px-1 py-6">Nothing scheduled.</p>
              ) : (
                items.map((item, i) => (
                  <div key={`${item.id}-${i}`}>
                    {i === nextIdx && (
                      <div className="now-line">
                        <span>{nowStr}</span>
                      </div>
                    )}
                    <Link
                      to={`/${item.id}`}
                      className={`week-item ${isToday && (nextIdx === -1 || i < nextIdx) ? 'is-past' : ''}`}
                    >
                      <span className="t-foot tabular font-semibold c-accent">{item.time || 'TBA'}</span>
                      <span className="t-sub font-semibold clamp-2 mt-0.5">{item.title || 'Unknown'}</span>
                      <span className="t-foot c-2 mt-1">Episode {item.episode_no || '?'}</span>
                    </Link>
                  </div>
                ))
              )}

              {isToday && items?.length > 0 && nextIdx === -1 && (
                <div className="now-line">
                  <span>{nowStr}</span>
                </div>
              )}
            </section>
          );
        })}
      </div>
    </>
  );
}
