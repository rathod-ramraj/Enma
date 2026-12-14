import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Captions, Mic, Play } from 'lucide-react';
import { useHomeInfo } from '../context/HomeInfoContext';
import { useTitle } from '../context/LanguageContext';
import { useAmbient } from '../context/AmbientContext';
import { proxyImage, getWatchUrl } from '../lib/constants';
import { SEOPage } from '../lib/seo';
import { FadeImg, LargeTitle, PosterGridSkeleton, SegmentedControl } from '../components/UI';

const PERIODS = [
  { value: 'today', label: 'Today' },
  { value: 'week', label: 'This Week' },
  { value: 'month', label: 'This Month' },
];

function EpisodeCounts({ tv }) {
  return (
    <span className="t-foot c-2 flex gap-2.5">
      {tv?.sub && (
        <span className="inline-flex items-center gap-1">
          <Captions size={12} />
          {tv.sub}
        </span>
      )}
      {tv?.dub && (
        <span className="inline-flex items-center gap-1">
          <Mic size={11} />
          {tv.dub}
        </span>
      )}
    </span>
  );
}

export default function ChartsPage() {
  const { homeInfo, homeInfoLoading } = useHomeInfo();
  const getTitle = useTitle();
  const navigate = useNavigate();
  const [period, setPeriod] = useState('today');

  const items = (homeInfo?.topten?.[period] || []).slice(0, 10);
  useAmbient(items[0] ? proxyImage(items[0].poster) : null);

  const podium = [items[1], items[0], items[2]].filter(Boolean);

  return (
    <>
      <SEOPage
        title="Top 10 Anime Today, This Week & This Month"
        description="The top 10 most watched anime on Enma today, this week and this month. Stream every one free in HD with English sub and dub."
        path="top-10"
      />
      <LargeTitle title="Top 10" eyebrow="Charts">
        <SegmentedControl
          id="charts-page"
          className="mt-5"
          value={period}
          onChange={setPeriod}
          options={PERIODS}
        />
      </LargeTitle>

      <div className="page page-end">
        {homeInfoLoading ? (
          <PosterGridSkeleton count={6} />
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key={period}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.3 }}
            >
              <div className="podium">
                {podium.map((item) => {
                  const rank = items.indexOf(item) + 1;
                  return (
                    <Link key={item.id} to={`/${item.id}`} className={`podium-item rank-${rank}`}>
                      <div className="podium-art">
                        <FadeImg src={proxyImage(item.poster)} alt={item.title} />
                        <span className="podium-num" aria-hidden="true">
                          {rank}
                        </span>
                      </div>
                      <div className="t-headline clamp-2 mt-3 text-center">{getTitle(item)}</div>
                      <div className="flex justify-center mt-1">
                        <EpisodeCounts tv={item.tvInfo} />
                      </div>
                    </Link>
                  );
                })}
              </div>

              <div className="chart-list mt-12 card-surface rounded-[24px] p-2">
                {items.slice(3).map((item, i) => (
                  <Link
                    key={item.id}
                    to={`/${item.id}`}
                    className="chart-row"
                    style={{ gridTemplateColumns: '48px 60px 1fr auto' }}
                  >
                    <span className="chart-num" style={{ fontSize: 28 }}>
                      {i + 4}
                    </span>
                    <span className="chart-art" style={{ width: 60 }}>
                      <FadeImg src={proxyImage(item.poster)} alt="" />
                    </span>
                    <span className="min-w-0">
                      <span className="t-headline clamp-1">{getTitle(item)}</span>
                      <span className="mt-1 block">
                        <EpisodeCounts tv={item.tvInfo} />
                      </span>
                    </span>
                    <button
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        navigate(getWatchUrl(item.id));
                      }}
                      className="btn btn-fill btn-icon btn-sm"
                      aria-label={`Play ${item.title}`}
                    >
                      <Play size={15} fill="currentColor" />
                    </button>
                  </Link>
                ))}
              </div>
            </motion.div>
          </AnimatePresence>
        )}
      </div>
    </>
  );
}
