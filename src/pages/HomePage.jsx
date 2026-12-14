import React from 'react';
import { useHomeInfo } from '../context/HomeInfoContext';
import { SITE_NAME, isChristmasSeason, isHalloweenSeason } from '../lib/constants';
import { SEOHome } from '../lib/seo';
import { SpotlightHero } from '../components/home/SpotlightHero';
import { ChristmasBanner, HalloweenBanner } from '../components/home/SeasonalBanners';
import { ContinueWatchingShelf } from '../components/home/ContinueWatchingShelf';
import { EnmaWrapped } from '../components/home/EnmaWrapped';
import { PosterShelf } from '../components/Shelf';
import { TrendingShelf } from '../components/home/TrendingShelf';
import { ChartsSection } from '../components/home/ChartsSection';
import { ScheduleSection } from '../components/home/ScheduleSection';
import { GenreTiles } from '../components/GenreTiles';
import { ErrorPage } from './ErrorPage';

function HomeSkeleton() {
  return (
    <div>
      <div className="sk" style={{ height: '88svh', borderRadius: 0 }} />
      {[0, 1].map((idx) => (
        <div key={idx} className="page mt-12">
          <div className="sk" style={{ height: 22, width: 200 }} />
          <div className="flex gap-4 mt-5 overflow-hidden">
            {Array.from({ length: 8 }, (_, i) => (
              <div key={i} className="sk shrink-0" style={{ width: 180, aspectRatio: '2/3' }} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export default function HomePage() {
  const { homeInfo, homeInfoLoading, error } = useHomeInfo();

  if (homeInfoLoading) return <HomeSkeleton />;
  if (error || !homeInfo) return <ErrorPage />;

  return (
    <>
      <SEOHome />
      <SpotlightHero items={homeInfo.spotlights} />
      <div className="relative">
        {(isChristmasSeason() || isHalloweenSeason()) && (
          <section className="page mt-10 reveal">
            {isChristmasSeason() ? <ChristmasBanner /> : <HalloweenBanner />}
          </section>
        )}
        <ContinueWatchingShelf />
        <EnmaWrapped />
        <PosterShelf
          title="Latest Episodes"
          eyebrow="Just dropped"
          items={homeInfo.latest_episode}
          to="/recently-updated"
        />
        <TrendingShelf items={homeInfo.trending} />
        <PosterShelf title="Top Airing" items={homeInfo.top_airing} to="/top-airing" />
        <ChartsSection data={homeInfo.topten} />
        <PosterShelf
          title={`New on ${SITE_NAME}`}
          eyebrow="Fresh"
          items={homeInfo.recently_added}
          to="/recently-added"
        />
        <PosterShelf title="Most Popular" items={homeInfo.most_popular} to="/most-popular" />
        <ScheduleSection />
        <PosterShelf title="Fan Favorites" items={homeInfo.most_favorite} to="/most-favorite" />
        <PosterShelf
          title="Coming Soon"
          eyebrow="Top upcoming"
          items={homeInfo.top_upcoming}
          to="/top-upcoming"
        />
        <PosterShelf title="Recently Completed" items={homeInfo.latest_completed} to="/completed" />
        {homeInfo.genres?.length > 0 && (
          <section className="page mt-16 reveal">
            <div className="t-cap c-accent mb-1">Explore</div>
            <h2 className="t-title1 mb-5">Genres</h2>
            <GenreTiles genres={homeInfo.genres.slice(0, 18)} />
          </section>
        )}
      </div>
    </>
  );
}
