import React from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import { fetchCharacters } from '../lib/api';
import { SEOPage } from '../lib/seo';
import { useInfiniteList } from '../hooks/useInfiniteList';
import { EmptyState, LargeTitle, LoadMoreSentinel } from '../components/UI';

function PersonRow({ src, name, sub, align = 'left' }) {
  return (
    <div className={`flex items-center gap-3 min-w-0 ${align === 'right' ? 'flex-row-reverse text-right' : ''}`}>
      <img
        src={src}
        alt={name || ''}
        loading="lazy"
        className="w-16 h-16 rounded-full object-cover bg-white/5 shrink-0 shadow-[inset_0_0_0_0.5px_rgba(255,255,255,.1)]"
      />
      <div className="min-w-0">
        <div className="t-sub font-semibold clamp-2">{name || 'Unknown'}</div>
        {sub && <div className="t-foot c-2 clamp-1">{sub}</div>}
      </div>
    </div>
  );
}

export default function CastPage() {
  const { id } = useParams();
  const { state } = useLocation();
  const list = useInfiniteList(
    (page) =>
      fetchCharacters(id, page).then((res) => ({
        items: res?.data || [],
        total: res?.totalPages || 0,
      })),
    id
  );

  const title = state?.title || id.replace(/-\d+$/, '').replace(/-/g, ' ');
  const capTitle = title.replace(/\b\w/g, (c) => c.toUpperCase());

  return (
    <>
      <SEOPage
        title={`${capTitle} Cast & Voice Actors`}
        description={`Full list of characters and Japanese voice actors in ${title}.`}
        path={`cast/${id}`}
      />
      <LargeTitle title="Cast & Characters" eyebrow={title}>
        <Link to={`/${id}`} className="btn btn-fill btn-sm mt-4">
          <ChevronLeft size={16} />
          Back to title
        </Link>
      </LargeTitle>

      <div className="page page-end">
        {list.loading ? (
          <div className="cast-grid">
            {Array.from({ length: 12 }, (_, i) => (
              <div key={i} className="sk" style={{ height: 96, borderRadius: 20 }} />
            ))}
          </div>
        ) : list.items.length === 0 ? (
          <EmptyState title="No cast information yet" />
        ) : (
          <div className="cast-grid">
            {list.items.map((entry, i) => {
              const vas = entry.voiceActors || [];
              return (
                <div key={i} className="cast-pair card-surface reveal">
                  <PersonRow
                    src={entry.character?.poster}
                    name={entry.character?.name}
                    sub={entry.character?.cast}
                  />
                  {vas[0] && (
                    <PersonRow
                      src={vas[0].poster}
                      name={vas[0].name}
                      sub={vas.length > 1 ? `+${vas.length - 1} more` : 'Voice actor'}
                      align="right"
                    />
                  )}
                </div>
              );
            })}
          </div>
        )}
        <LoadMoreSentinel state={list} />
      </div>
    </>
  );
}
