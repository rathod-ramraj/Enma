import React from 'react';
import { Link } from 'react-router-dom';
import { useTitle } from '../../context/LanguageContext';
import { proxyImage } from '../../lib/constants';
import { Shelf } from '../Shelf';
import { FadeImg } from '../UI';

export function TrendingShelf({ items }) {
  const getTitle = useTitle();
  const list = (items || []).slice(0, 10);
  if (!list.length) return null;

  return (
    <Shelf title="Top 10 Trending" eyebrow="This week" trackClass="rk-track">
      {list.map((item, i) => (
        <Link
          key={item.id}
          to={`/${item.id}`}
          className={`rk ${i === 9 ? 'is-ten' : ''}`}
          data-hc={item.id}
          data-hc-title={item.title}
          data-hc-jtitle={item.japanese_title || ''}
          data-hc-poster={item.poster}
        >
          <span className="rk-num" aria-hidden="true">
            {i + 1}
          </span>
          <span className="rk-art pc-art">
            <FadeImg src={proxyImage(item.poster)} alt={item.title} />
          </span>
          <span className="rk-title clamp-2">{getTitle(item)}</span>
        </Link>
      ))}
    </Shelf>
  );
}
