import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  CalendarClock,
  CalendarDays,
  Captions,
  CircleCheck,
  Disc3,
  Film,
  Flame,
  Heart,
  Medal,
  Mic,
  MonitorPlay,
  Shuffle,
  Sparkles,
  Star,
  TrendingUp,
  Tv,
} from 'lucide-react';
import { useHomeInfo } from '../context/HomeInfoContext';
import { CATEGORY_ROUTES } from '../lib/constants';
import { SEOPage } from '../lib/seo';
import { LargeTitle } from '../components/UI';
import { GenreTiles } from '../components/GenreTiles';

const COLLECTIONS = [
  { to: '/top-airing', label: 'Top Airing', icon: Flame, h: 14 },
  { to: '/most-popular', label: 'Most Popular', icon: TrendingUp, h: 330 },
  { to: '/most-favorite', label: 'Most Favorite', icon: Heart, h: 345 },
  { to: '/recently-updated', label: 'Latest Episodes', icon: Sparkles, h: 265 },
  { to: '/recently-added', label: 'New Arrivals', icon: Star, h: 45 },
  { to: '/top-upcoming', label: 'Coming Soon', icon: CalendarClock, h: 200 },
  { to: '/completed', label: 'Completed', icon: CircleCheck, h: 150 },
  { to: '/subbed-anime', label: 'Subbed', icon: Captions, h: 220 },
  { to: '/dubbed-anime', label: 'Dubbed', icon: Mic, h: 285 },
];

const FORMATS = [
  { to: '/tv', label: 'TV Series', icon: Tv },
  { to: '/movie', label: 'Movies', icon: Film },
  { to: '/ova', label: 'OVA', icon: Disc3 },
  { to: '/ona', label: 'ONA', icon: MonitorPlay },
  { to: '/special', label: 'Specials', icon: Award },
];

const AZ_CHARS = ['#', '0-9', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];

export default function BrowsePage() {
  const { homeInfo } = useHomeInfo();
  const genres = homeInfo?.genres?.length
    ? homeInfo.genres
    : CATEGORY_ROUTES.filter((r) => r.startsWith('genre/')).map((r) =>
        r
          .slice(6)
          .replace(/-/g, ' ')
          .replace(/\b\w/g, (c) => c.toUpperCase())
      );

  return (
    <>
      <SEOPage
        title="Browse Anime by Genre, Format & Collection"
        description="Browse anime on Enma by genre, format and curated collections — top airing, most popular, dubbed, movies, OVAs and an A–Z index."
        path="browse"
      />
      <LargeTitle title="Browse" eyebrow="Discover">
        <Link to="/random" className="btn btn-accent mt-5">
          <Shuffle size={17} /> Surprise me
        </Link>
      </LargeTitle>

      <div className="page page-end">
        <section className="reveal mb-14">
          <div
            className="grid gap-3"
            style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 300px), 1fr))' }}
          >
            {[
              {
                to: '/schedule',
                title: 'Airing Schedule',
                body: 'The whole week at a glance, with a live now-line.',
                icon: CalendarDays,
              },
              {
                to: '/top-10',
                title: 'Top 10 Charts',
                body: 'Today, this week and this month — on the podium.',
                icon: Medal,
              },
              {
                to: '/random',
                title: 'Shuffle',
                body: 'Can’t decide? Let the slot machine pick tonight’s show.',
                icon: Shuffle,
              },
            ].map(({ to, title, body, icon: Icon }) => (
              <Link key={to} to={to} className="feature glass">
                <span className="feature-icon">
                  <Icon size={22} />
                </span>
                <span className="t-title3 mt-4 block">{title}</span>
                <span className="t-sub c-2 mt-1 block">{body}</span>
              </Link>
            ))}
          </div>
        </section>

        <section className="reveal">
          <h2 className="t-title2 mb-4">Collections</h2>
          <div
            className="tiles"
            style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(min(46%, 230px), 1fr))' }}
          >
            {COLLECTIONS.map(({ to, label, icon: Icon, h }) => (
              <Link key={to} to={to} className="tile" style={{ '--h': h, aspectRatio: '16/9', fontSize: 19 }}>
                <Icon size={26} />
                {label}
              </Link>
            ))}
          </div>
        </section>

        <section className="mt-14 reveal">
          <h2 className="t-title2 mb-4">Formats</h2>
          <div className="flex flex-wrap gap-2.5">
            {FORMATS.map(({ to, label, icon: Icon }) => (
              <Link key={to} to={to} className="btn btn-fill" style={{ '--h': '50px', padding: '0 22px' }}>
                <Icon size={18} /> {label}
              </Link>
            ))}
          </div>
        </section>

        <section className="mt-14 reveal">
          <h2 className="t-title2 mb-4">Genres</h2>
          <GenreTiles genres={genres} />
        </section>

        <section className="mt-14 reveal">
          <div className="flex items-baseline justify-between mb-4">
            <h2 className="t-title2">A–Z</h2>
            <Link to="/az-list" className="link-more">
              All titles <ArrowRight size={15} className="ml-1" />
            </Link>
          </div>
          <div className="grid gap-2" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(54px, 1fr))' }}>
            {AZ_CHARS.map((ch) => (
              <Link
                key={ch}
                to={`/az-list/${ch === '#' ? 'other' : ch.toLowerCase()}`}
                className="h-14 grid place-items-center rounded-[14px] bg-white/[0.07] hover:bg-white hover:text-black t-title3 transition-colors"
              >
                {ch}
              </Link>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
