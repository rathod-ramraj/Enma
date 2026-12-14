import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Play, X } from 'lucide-react';
import { useTitle } from '../context/LanguageContext';
import { proxyImage } from '../lib/constants';
import { disintegrateElement } from '../lib/thanos';

export const CW_EXIT = { opacity: 0, transition: { duration: 0 } };

export const ContinueWatchingCard = React.forwardRef(function ContinueWatchingCard(
  { item, onRemove },
  ref
) {
  const getTitle = useTitle();
  const removingRef = useRef(false);

  return (
    <motion.div
      ref={ref}
      layout
      exit={CW_EXIT}
      transition={{ type: 'spring', stiffness: 320, damping: 32 }}
    >
      <Link to={`/watch/${item.id}?ep=${item.episodeId}`} className="cw glass-thin">
        <div className="cw-bg">
          <img src={proxyImage(item.poster)} alt="" loading="lazy" />
        </div>
        <div className="cw-in">
          <div className="cw-art">
            <img src={proxyImage(item.poster)} alt="" loading="lazy" />
          </div>
          <div className="min-w-0 flex-1 pr-6">
            <div className="t-cap c-2">Episode {item.episodeNum}</div>
            <div className="t-headline clamp-2 mt-1">{getTitle(item)}</div>
            <div className="flex items-center gap-2 mt-3">
              <div className="bar flex-1">
                <i style={{ width: `${Math.max(4, item.progress)}%` }} />
              </div>
              <Play size={14} fill="currentColor" />
            </div>
          </div>
        </div>
        <button
          type="button"
          className="cw-x glass"
          aria-label={`Remove ${item.title} from Continue Watching`}
          onClick={async (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (removingRef.current) return;
            removingRef.current = true;
            await disintegrateElement(e.currentTarget.closest('.cw'));
            onRemove(item.id);
          }}
        >
          <X size={15} />
        </button>
      </Link>
    </motion.div>
  );
});
