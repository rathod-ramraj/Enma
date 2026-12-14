import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Captions, ChevronRight, Mic, Play } from 'lucide-react';
import { useTitle } from '../../context/LanguageContext';
import { proxyImage } from '../../lib/constants';
import { FadeImg, SegmentedControl } from '../UI';

export function ChartsSection({ data }) {
  const getTitle = useTitle();
  const [period, setPeriod] = useState('today');
  const items = (data?.[period] || []).slice(0, 10);

  if (!data) return null;

  return (
    <section className="page mt-16 reveal">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-5">
        <div>
          <div className="t-cap c-accent mb-1">Top 10</div>
          <h2 className="t-title1">Charts</h2>
        </div>
        <Link to="/top-10" className="link-more ml-auto mr-2 max-sm:hidden">
          See All <ChevronRight size={17} />
        </Link>
        <SegmentedControl
          id="charts"
          value={period}
          onChange={setPeriod}
          options={[
            { value: 'today', label: 'Today' },
            { value: 'week', label: 'This Week' },
            { value: 'month', label: 'This Month' },
          ]}
        />
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={period}
          className="chart-grid"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
        >
          {items.map((item, i) => (
            <Link key={item.id} to={`/${item.id}`} className="chart-row">
              <span className="chart-num">{i + 1}</span>
              <span className="chart-art">
                <FadeImg src={proxyImage(item.poster)} alt="" />
              </span>
              <span className="min-w-0">
                <span className="t-headline clamp-1">{getTitle(item)}</span>
                <span className="t-foot c-2 flex gap-2 mt-0.5">
                  {item.tvInfo?.sub && (
                    <span className="inline-flex items-center gap-1">
                      <Captions size={12} />
                      {item.tvInfo.sub}
                    </span>
                  )}
                  {item.tvInfo?.dub && (
                    <span className="inline-flex items-center gap-1">
                      <Mic size={11} />
                      {item.tvInfo.dub}
                    </span>
                  )}
                </span>
              </span>
              <Play size={16} className="c-3" />
            </Link>
          ))}
        </motion.div>
      </AnimatePresence>
    </section>
  );
}
