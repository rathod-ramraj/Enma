import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Captions, Mic, Play } from 'lucide-react';
import { useTitle } from '../context/LanguageContext';
import { proxyImage, getWatchUrl } from '../lib/constants';
import { FadeImg } from './UI';

export const PosterCard = React.memo(function PosterCard({ item, style }) {
  const navigate = useNavigate();
  const getTitle = useTitle();
  const info = item.tvInfo || {};
  const sub = info.sub ?? info.episodeInfo?.sub;
  const dub = info.dub ?? info.episodeInfo?.dub;
  const is18 = info.rating === '18+' || item.adultContent === true;
  const meta = [
    info.showType?.split(' ')[0],
    info.duration && !['m', '?'].includes(info.duration) ? info.duration : null,
  ].filter(Boolean);

  return (
    <Link
      to={`/${item.id}`}
      className="pc"
      style={style}
      data-hc={item.id}
      data-hc-title={item.title}
      data-hc-jtitle={item.japanese_title || ''}
      data-hc-poster={item.poster}
    >
      <div className="pc-art">
        <FadeImg src={proxyImage(item.poster)} alt={item.title} />
        {is18 && <span className="chip chip-red pc-18">18+</span>}
        {(sub || dub) && (
          <div className="pc-badges">
            {sub && (
              <span className="chip">
                <Captions size={12} />
                {sub}
              </span>
            )}
            {dub && (
              <span className="chip">
                <Mic size={11} />
                {dub}
              </span>
            )}
          </div>
        )}
        <button
          type="button"
          className="pc-play"
          aria-label={`Play ${item.title}`}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            navigate(getWatchUrl(item.id));
          }}
        >
          <Play size={16} fill="currentColor" className="ml-0.5" />
        </button>
      </div>
      <div className="pc-title clamp-2">{getTitle(item)}</div>
      {meta.length > 0 && (
        <div className="pc-meta dotsep flex">
          <span>{meta[0]}</span>
          {meta[1] && <span>{meta[1]}</span>}
        </div>
      )}
    </Link>
  );
});

export function PosterGrid({ items }) {
  return (
    <div className="grid-posters">
      {items.map((item, i) => (
        <PosterCard key={`${item.id}-${i}`} item={item} />
      ))}
    </div>
  );
}
