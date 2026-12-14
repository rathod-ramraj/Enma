import React, { useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bookmark,
  BookmarkCheck,
  Captions,
  Download,
  Heart,
  Mic,
  Play,
  Star,
} from 'lucide-react';
import { fetchAnimeInfo, fetchDownloadLinks } from '../lib/api';
import { SITE_NAME, proxyImage, getWatchUrl } from '../lib/constants';
import { useTitle } from '../context/LanguageContext';
import { useHomeInfo } from '../context/HomeInfoContext';
import { useAmbient } from '../context/AmbientContext';
import { useUserMediaStatus } from '../hooks/useUserMediaStatus';
import { SEOAnime } from '../lib/seo';
import { SegmentedControl, Sheet, Spinner } from '../components/UI';
import { PosterShelf, Shelf } from '../components/Shelf';
import { ErrorPage } from './ErrorPage';

export function useDownloadLinks(anilistId) {
  const [state, setState] = useState({ loading: false, episodes: [] });

  useEffect(() => {
    if (!anilistId) return;
    let cancelled = false;
    setState({ loading: true, episodes: [] });
    fetchDownloadLinks(anilistId)
      .then((episodes) => {
        if (!cancelled) setState({ loading: false, episodes });
      })
      .catch(() => {
        if (!cancelled) setState({ loading: false, episodes: [] });
      });
    return () => {
      cancelled = true;
    };
  }, [anilistId]);

  return state;
}

export const producerSlug = (name) =>
  name
    .replace(/[&'"^%$#@!()+=<>:;,.?/\\|{}[\]`~*_]/g, '')
    .split(' ')
    .join('-')
    .replace(/-+/g, '-');

function ActionCircle({ on, busy, onClick, label, onLabel, icon: Icon, onIcon: OnIcon = Icon, fillOn }) {
  return (
    <div className="flex flex-col items-center gap-1.5">
      <button
        onClick={onClick}
        disabled={busy}
        aria-pressed={!!on}
        aria-label={on ? onLabel : label}
        className={`btn btn-icon act-round ${on ? 'btn-primary' : 'btn-glass'}`}
      >
        {busy ? (
          <Spinner />
        ) : (
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={on ? 'on' : 'off'}
              initial={{ scale: 0.3, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.3, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 500, damping: 24 }}
            >
              {on ? <OnIcon size={20} fill={fillOn ? 'currentColor' : 'none'} /> : <Icon size={20} />}
            </motion.span>
          </AnimatePresence>
        )}
      </button>
      <span className="t-foot c-2">{on ? onLabel : label}</span>
    </div>
  );
}

export function DownloadSheet({ open, onClose, anilistId, title }) {
  const { loading, episodes } = useDownloadLinks(open ? anilistId : null);
  const [kind, setKind] = useState('sub');
  const filtered = episodes.filter((ep) => ep[kind]);

  return (
    <Sheet open={open} onClose={onClose} title="Download">
      <p className="t-sub c-2 -mt-1 mb-4 clamp-1">{title}</p>
      <SegmentedControl
        id="dl"
        value={kind}
        onChange={setKind}
        options={[
          { value: 'sub', label: 'Subtitled' },
          { value: 'dub', label: 'Dubbed' },
        ]}
      />
      <div className="group mt-4">
        {loading ? (
          <div className="grid place-items-center h-24">
            <Spinner />
          </div>
        ) : filtered.length === 0 ? (
          <p className="t-sub c-2 p-5">No {kind} downloads are ready yet.</p>
        ) : (
          filtered.map((ep) => (
            <a
              key={ep.number}
              href={ep[kind].page}
              target="_blank"
              rel="noopener noreferrer"
              className="group-row"
            >
              <span className="group-icon" style={{ background: 'var(--accent-grad)' }}>
                <Download size={15} />
              </span>
              <span className="flex-1 t-headline">Episode {ep.number}</span>
              <span className="t-sub c-2">Open ↗</span>
            </a>
          ))
        )}
      </div>
    </Sheet>
  );
}

export function SeasonsRow({ seasons, currentId }) {
  if (!seasons?.length) return null;
  return (
    <Shelf title="Seasons" trackClass="!gap-3">
      {seasons.map((s) => {
        const active = String(s.id) === String(currentId);
        return (
          <Link
            key={s.id}
            to={`/${s.id}`}
            className={`relative w-[220px] h-[92px] rounded-[18px] overflow-hidden flex items-end p-3.5 ${
              active ? 'ring-2 ring-white' : ''
            }`}
          >
            <img
              src={proxyImage(s.season_poster)}
              alt=""
              loading="lazy"
              className="absolute inset-0 w-full h-full object-cover scale-125 blur-[2px] brightness-50"
            />
            <span className="relative t-headline clamp-2">{s.season}</span>
            {active && (
              <span className="absolute right-3 top-3 chip" style={{ background: '#fff', color: '#000' }}>
                Now
              </span>
            )}
          </Link>
        );
      })}
    </Shelf>
  );
}

export function CastShelf({ cast, animeId }) {
  if (!cast?.length) return null;
  return (
    <Shelf title="Cast & Characters" to={animeId ? `/cast/${animeId}` : undefined}>
      {cast.slice(0, 20).map((entry, i) => {
        const va = entry.voiceActors?.[0];
        return (
          <div key={i} className="cast">
            <div className="cast-art">
              <img src={entry.character?.poster} alt={entry.character?.name || ''} loading="lazy" />
              {va?.poster && <img src={va.poster} alt={va.name || ''} loading="lazy" className="cast-va" />}
            </div>
            <div className="t-sub font-semibold mt-2.5 clamp-1">{entry.character?.name}</div>
            {va?.name && <div className="t-foot c-2 clamp-1">{va.name}</div>}
          </div>
        );
      })}
    </Shelf>
  );
}

function InfoField({ label, value }) {
  if (!value || (Array.isArray(value) && !value.length)) return null;
  const isProducer = label === 'Studios' || label === 'Producers';
  const vals = Array.isArray(value) ? value : [value];

  return (
    <div>
      <div className="t-cap c-3 mb-1.5">{label}</div>
      <div className="t-sub">
        {vals.map((v, i) => (
          <span key={i}>
            {isProducer ? (
              <Link to={`/producer/${producerSlug(v)}`} className="hover:text-[var(--accent)] transition-colors">
                {v}
              </Link>
            ) : (
              v
            )}
            {i < vals.length - 1 && ', '}
          </span>
        ))}
      </div>
    </div>
  );
}

export default function DetailPage() {
  const { id } = useParams();
  const getTitle = useTitle();
  const { homeInfo } = useHomeInfo();

  const [anime, setAnime] = useState(null);
  const [seasons, setSeasons] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showMore, setShowMore] = useState(false);
  const [showDownload, setShowDownload] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    fetchAnimeInfo(id, false)
      .then((res) => {
        if (!active) return;
        setAnime(res?.data || null);
        setSeasons(res?.seasons || null);
      })
      .catch((err) => active && setError(err))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    if (!anime) return;
    document.title = `Watch ${anime.title} English Sub/Dub online Free on ${SITE_NAME}`;
    return () => {
      document.title = `${SITE_NAME} | Free anime streaming platform`;
    };
  }, [anime]);

  const [inWatchlist, wlBusy, toggleWatchlist] = useUserMediaStatus('list', id, anime);
  const [isFavorite, favBusy, toggleFavorite] = useUserMediaStatus('fav', id, anime);

  useAmbient(anime ? proxyImage(anime.poster) : null);

  if (loading) {
    return (
      <div className="page page-top">
        <div className="detail-hero pt-10">
          <div className="sk" style={{ aspectRatio: '2/3', borderRadius: 20 }} />
          <div className="w-full">
            <div className="sk" style={{ height: 64, width: '70%' }} />
            <div className="sk mt-4" style={{ height: 16, width: '40%' }} />
            <div className="sk mt-8" style={{ height: 52, width: 260, borderRadius: 99 }} />
            <div className="sk mt-8" style={{ height: 80, width: '90%' }} />
          </div>
        </div>
      </div>
    );
  }

  if (error) return <ErrorPage />;
  if (!anime) return <ErrorPage code="404" />;

  const info = anime.animeInfo || {};
  const tv = info.tvInfo || {};
  const year = info.Aired?.match(/\d{4}/)?.[0];
  const notAired = info.Status?.toLowerCase() === 'not-yet-aired';
  const overview = info.Overview || '';

  const heroSections = [
    <div key="eb" className="t-cap c-2 flex gap-2 max-[760px]:justify-center">
      {tv.showType && <span className="c-accent">{tv.showType}</span>}
      {info.Status && <span>{info.Status.replace(/-/g, ' ')}</span>}
    </div>,
    <h1
      key="t"
      className="t-hero mt-3"
      style={{ fontSize: 'clamp(36px, 5vw, 76px)', textWrap: 'balance' }}
    >
      {getTitle(anime)}
    </h1>,
    anime.japanese_title && getTitle(anime) !== anime.japanese_title ? (
      <p key="jp" className="t-title3 c-2 font-medium mt-2">
        {anime.japanese_title}
      </p>
    ) : null,
    <div key="m" className="flex flex-wrap items-center gap-1.5 mt-5 max-[760px]:justify-center">
      {tv.rating && <span className="chip chip-outline">{tv.rating}</span>}
      {tv.quality && <span className="chip chip-outline">{tv.quality}</span>}
      {tv.sub && (
        <span className="chip">
          <Captions size={12} />
          {tv.sub}
        </span>
      )}
      {tv.dub && (
        <span className="chip">
          <Mic size={11} />
          {tv.dub}
        </span>
      )}
      {info['MAL Score'] && info['MAL Score'] !== '?' && (
        <span className="chip">
          <Star size={11} fill="#ffd60a" color="#ffd60a" />
          {info['MAL Score']}
        </span>
      )}
      <span className="t-sub c-2 ml-1 dotsep flex">
        {[year, tv.duration].filter(Boolean).map((v) => (
          <span key={v}>{v}</span>
        ))}
      </span>
    </div>,
    <div key="a" className="act-row flex flex-wrap items-start gap-5 mt-8 max-[760px]:justify-center">
      {notAired ? (
        <button disabled className="btn btn-primary act-play">
          Not yet aired
        </button>
      ) : (
        <Link to={getWatchUrl(anime.id)} className="btn btn-primary act-play">
          <Play size={19} fill="currentColor" /> Play
        </Link>
      )}
      <ActionCircle
        on={inWatchlist}
        busy={wlBusy}
        onClick={toggleWatchlist}
        label="Watchlist"
        onLabel="Saved"
        icon={Bookmark}
        onIcon={BookmarkCheck}
      />
      <ActionCircle
        on={isFavorite}
        busy={favBusy}
        onClick={toggleFavorite}
        label="Favorite"
        onLabel="Loved"
        icon={Heart}
        fillOn
      />
      {anime.anilistId && (
        <ActionCircle onClick={() => setShowDownload(true)} label="Download" icon={Download} />
      )}
    </div>,
    overview ? (
      <div key="o" className="mt-7 max-w-[720px] max-[760px]:mx-auto">
        <p className="t-body c-2 clamp-4">{overview}</p>
        {overview.length > 260 && (
          <button
            className="t-sub font-bold mt-1 hover:text-[var(--accent)] transition-colors"
            onClick={() => setShowMore(true)}
          >
            MORE
          </button>
        )}
      </div>
    ) : null,
    info.Genres?.length > 0 ? (
      <div key="g" className="flex flex-wrap gap-2 mt-6 max-[760px]:justify-center">
        {info.Genres.map((g) => (
          <Link key={g} to={`/genre/${g.toLowerCase().replace(/\s+/g, '-')}`} className="btn btn-fill btn-sm">
            {g}
          </Link>
        ))}
      </div>
    ) : null,
  ].filter(Boolean);

  return (
    <>
      <SEOAnime anime={anime} />
      <section className="page pt-[120px] max-[760px]:pt-[96px]">
        <div className="detail-hero">
          <motion.div
            className="detail-poster"
            initial={{ opacity: 0, y: 30, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: 'spring', stiffness: 200, damping: 26 }}
          >
            <img src={proxyImage(anime.poster)} alt={`${anime.title} poster`} />
          </motion.div>

          <motion.div
            initial="in"
            animate="on"
            variants={{ on: { transition: { staggerChildren: 0.06, delayChildren: 0.08 } } }}
            className="min-w-0 w-full"
          >
            {heroSections.map((sec) => (
              <motion.div
                key={sec.key}
                variants={{
                  in: { opacity: 0, y: 20, filter: 'blur(8px)' },
                  on: {
                    opacity: 1,
                    y: 0,
                    filter: 'blur(0px)',
                    transition: { type: 'spring', stiffness: 240, damping: 28 },
                  },
                }}
              >
                {sec}
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      <div className="mt-20 max-[760px]:mt-10">
        <SeasonsRow seasons={seasons} currentId={id} />
        <CastShelf cast={anime.charactersVoiceActors} animeId={anime.id} />

        <section className="page mt-16 reveal">
          <h2 className="t-title2 mb-6">Information</h2>
          <div className="info-grid card-surface rounded-[22px] p-7">
            {[
              ['Japanese', info.Japanese],
              ['Synonyms', info.Synonyms],
              ['Aired', info.Aired],
              ['Premiered', info.Premiered],
              ['Status', info.Status],
              ['Duration', info.Duration || tv.duration],
              ['MAL Score', info['MAL Score']],
              ['Studios', info.Studios],
              ['Producers', info.Producers],
            ].map(([label, value]) => (
              <InfoField key={label} label={label} value={value} />
            ))}
          </div>
        </section>

        <PosterShelf title="Related" items={anime.related_data} />
        <PosterShelf title="You Might Also Like" items={anime.recommended_data} />
        {homeInfo?.most_popular && (
          <PosterShelf title="Popular on Enma" items={homeInfo.most_popular} to="/most-popular" />
        )}
      </div>

      <Sheet open={showMore} onClose={() => setShowMore(false)} title={getTitle(anime)}>
        <p className="t-body c-2 whitespace-pre-line">{overview}</p>
      </Sheet>
      <DownloadSheet
        open={showDownload}
        onClose={() => setShowDownload(false)}
        anilistId={anime.anilistId}
        title={anime.title}
      />
    </>
  );
}
