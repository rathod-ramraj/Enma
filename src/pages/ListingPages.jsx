import React from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { fetchCategory, fetchProducer, fetchSearchResults } from '../lib/api';
import { SEOCategory, SEOSearch } from '../lib/seo';
import { useInfiniteList } from '../hooks/useInfiniteList';
import { EmptyState, LargeTitle, LoadMoreSentinel, PosterGridSkeleton } from '../components/UI';
import { PosterGrid } from '../components/PosterCard';
import { openSearch } from '../components/Dock';
import { ErrorPage } from './ErrorPage';

const formatSlug = (s) => s.split('/').pop().replace(/-/g, ' ');

const CATEGORY_LABELS = {
  movie: ['Movies', 'Feature films'],
  tv: ['TV Shows', 'Series'],
  ova: ['OVA', 'Original video'],
  ona: ['ONA', 'Original net'],
  special: ['Specials', 'Extras'],
};

const normalizeListResult = (res) => ({
  items: res?.data || [],
  total: res?.totalPages ?? res?.totalPage ?? 0,
});

function ListingResults({ state, empty }) {
  return (
    <>
      {state.loading ? (
        <PosterGridSkeleton />
      ) : state.items.length ? (
        <PosterGrid items={state.items} />
      ) : (
        empty
      )}
      <LoadMoreSentinel state={state} />
    </>
  );
}

export function CategoryPage({ path }) {
  const params = useParams();
  const routePath = params.genre ? `genre/${params.genre}` : path;
  const list = useInfiniteList((page) => fetchCategory(routePath, page).then(normalizeListResult), routePath);

  if (list.error) return <ErrorPage />;

  return (
    <>
      <SEOCategory path={routePath} />
      <LargeTitle
        title={CATEGORY_LABELS[routePath]?.[0] || formatSlug(routePath)}
        eyebrow={CATEGORY_LABELS[routePath]?.[1] || (routePath.startsWith('genre/') ? 'Genre' : 'Collection')}
      />
      <div className="page page-end">
        <ListingResults state={list} empty={<EmptyState title="Nothing here yet" />} />
      </div>
    </>
  );
}

const AZ_TABS = [
  ['All', ''],
  ['#', 'other'],
  ['0-9', '0-9'],
  ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map((c) => [c, c.toLowerCase()]),
];

export function AZPage() {
  const { letter = '' } = useParams();
  const routePath = letter ? `az-list/${letter}` : 'az-list';
  const list = useInfiniteList((page) => fetchCategory(routePath, page).then(normalizeListResult), routePath);

  if (list.error) return <ErrorPage />;

  return (
    <>
      <SEOCategory path={routePath} />
      <LargeTitle
        title={letter ? `A–Z · ${letter === 'other' ? '#' : letter.toUpperCase()}` : 'A–Z'}
        eyebrow="Library index"
      >
        <div className="flex flex-wrap gap-1.5 mt-5">
          {AZ_TABS.map(([label, val]) => (
            <Link
              key={label}
              to={val ? `/az-list/${val}` : '/az-list'}
              className={`min-w-[36px] h-9 px-2.5 grid place-items-center rounded-[10px] t-sub font-semibold transition-colors ${
                val === letter ? 'bg-white text-black' : 'bg-white/[0.07] hover:bg-white/[0.14]'
              }`}
            >
              {label}
            </Link>
          ))}
        </div>
      </LargeTitle>

      <nav className="az-index glass" aria-label="Jump to letter">
        {AZ_TABS.slice(3).map(([label, val]) => (
          <Link key={val} to={`/az-list/${val}`} className={val === letter ? 'is-on' : ''}>
            {label}
          </Link>
        ))}
      </nav>

      <div className="page page-end">
        <ListingResults state={list} empty={<EmptyState title="No titles under this letter" />} />
      </div>
    </>
  );
}

export function ProducerPage() {
  const { id } = useParams();
  const list = useInfiniteList((page) => fetchProducer(id, page).then(normalizeListResult), id);

  if (list.error) return <ErrorPage />;

  return (
    <>
      <SEOCategory path={`producer/${id}`} />
      <LargeTitle title={formatSlug(id)} eyebrow="Studio & Producer" />
      <div className="page page-end">
        <ListingResults state={list} empty={<EmptyState title="No titles found" />} />
      </div>
    </>
  );
}

export function SearchPage() {
  const [searchParams] = useSearchParams();
  const keyword = searchParams.get('keyword') || '';
  const list = useInfiniteList(
    (page) => fetchSearchResults(keyword, page).then(normalizeListResult),
    keyword
  );

  return (
    <>
      <SEOSearch keyword={keyword} />
      <LargeTitle title={`“${keyword}”`} eyebrow="Search results">
        <button onClick={openSearch} className="btn btn-fill btn-sm mt-4">
          Refine search
        </button>
      </LargeTitle>

      <div className="page page-end">
        {list.error ? (
          <EmptyState title="Search is unavailable" body="Please try again in a moment." />
        ) : (
          <ListingResults
            state={list}
            empty={
              <EmptyState
                title="No results"
                body={`Nothing matched “${keyword}”. Try a different spelling or the Japanese title.`}
                action={
                  <button className="btn btn-primary" onClick={openSearch}>
                    Search again
                  </button>
                }
              />
            }
          />
        )}
      </div>
    </>
  );
}
