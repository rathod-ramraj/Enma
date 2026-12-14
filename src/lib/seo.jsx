import React from 'react';
import { Helmet } from 'react-helmet-async';
import { SITE_NAME, SITE_ORIGIN, OG_IMAGE } from './constants';

const ROBOTS_INDEX = (
  <meta
    name="robots"
    content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1"
  />
);

const truncateDesc = (text, max = 155) => {
  const clean = (text || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const sliced = clean.slice(0, max - 1);
  return `${sliced.slice(0, sliced.lastIndexOf(' ')).replace(/[\s,.;:—–-]+$/, '')}…`;
};

const toIsoDate = (val) => {
  const d = val ? new Date(val) : null;
  return d && !Number.isNaN(d.getTime()) ? d.toISOString().slice(0, 10) : undefined;
};

const titleCaseSlug = (val) =>
  val
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w+/g, (w, i) => (i > 0 && /^(of|and|the|in|a|to)$/.test(w) ? w : w[0].toUpperCase() + w.slice(1)));

function extractAnimeMeta(anime) {
  const info = anime.animeInfo || {};
  const tv = info.tvInfo || {};
  const year = (info.Aired || info.Premiered || '').match(/\d{4}/)?.[0] || '';
  const isMovie = /movie/i.test(tv.showType || '');
  const hasDub = Number(tv.dub) > 0;
  const episodes = Math.max(Number(tv.sub) || 0, Number(tv.dub) || 0) || undefined;
  return {
    title: anime.title || '',
    japanese: anime.japanese_title || info.Japanese || '',
    overview: info.Overview || '',
    genres: Array.isArray(info.Genres) ? info.Genres : [],
    studios: info.Studios
      ? String(info.Studios)
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      : [],
    synonyms: info.Synonyms
      ? String(info.Synonyms)
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      : [],
    aired: (info.Aired || '').split(' to ')[0],
    status: info.Status || '',
    image: anime.poster || OG_IMAGE,
    year,
    isMovie,
    hasDub,
    episodes,
    lang: hasDub ? 'English Sub & Dub' : 'English Sub',
  };
}

const ogTags = ({ title, description, url, image, type }) => [
  <meta key="og:title" property="og:title" content={title} />,
  <meta key="og:description" property="og:description" content={description} />,
  <meta key="og:image" property="og:image" content={image} />,
  <meta key="og:url" property="og:url" content={url} />,
  <meta key="og:type" property="og:type" content={type} />,
  <meta key="og:site_name" property="og:site_name" content={SITE_NAME} />,
  <meta key="twitter:card" name="twitter:card" content="summary_large_image" />,
  <meta key="twitter:title" name="twitter:title" content={title} />,
  <meta key="twitter:description" name="twitter:description" content={description} />,
  <meta key="twitter:image" name="twitter:image" content={image} />,
];

const breadcrumbSchema = (items) => ({
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, item], i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name,
    item,
  })),
});

export function SEOHome() {
  const title = 'Enma - Watch Anime Online Free in HD | Best HiAnime & AniWatch Alternative';
  const desc =
    'Watch anime online free on Enma. Stream English subbed and dubbed anime in HD with no sign-up. The best HiAnime, AniWatch, 9Anime and GogoAnime alternative.';
  return (
    <Helmet>
      <title>{title}</title>
      <meta name="description" content={desc} />
      {ROBOTS_INDEX}
      <link rel="canonical" href={`${SITE_ORIGIN}/`} />
      {ogTags({ title, description: desc, url: `${SITE_ORIGIN}/`, image: OG_IMAGE, type: 'website' })}
    </Helmet>
  );
}

export function SEOAnime({ anime }) {
  if (!anime?.id) return null;
  const meta = extractAnimeMeta(anime);
  const url = `${SITE_ORIGIN}/${anime.id}`;
  const kind = meta.isMovie ? 'Movie' : '';
  const title = `Watch ${meta.title}${kind ? ` ${kind}` : ''} ${meta.lang} Online Free | ${SITE_NAME}`;
  const parts = [
    meta.year,
    meta.isMovie ? 'movie' : meta.episodes ? `${meta.episodes} episodes` : '',
    meta.genres.slice(0, 2).join(', '),
  ]
    .filter(Boolean)
    .join(' · ');
  const desc = truncateDesc(
    `Watch ${meta.title} ${meta.lang} online free in HD on Enma${parts ? ` (${parts})` : ''}. ${meta.overview}`
  );
  const schema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': meta.isMovie ? 'Movie' : 'TVSeries',
        '@id': `${url}#anime`,
        url,
        name: meta.title,
        alternateName: [meta.japanese, ...meta.synonyms].filter(Boolean),
        description: meta.overview || undefined,
        image: meta.image,
        genre: meta.genres,
        inLanguage: 'ja',
        countryOfOrigin: { '@type': 'Country', name: 'Japan' },
        productionCompany: meta.studios.map((s) => ({ '@type': 'Organization', name: s })),
        ...(meta.isMovie
          ? { datePublished: toIsoDate(meta.aired) }
          : { startDate: toIsoDate(meta.aired), numberOfEpisodes: meta.episodes }),
      },
      breadcrumbSchema([
        ['Home', `${SITE_ORIGIN}/`],
        [meta.title, url],
      ]),
    ],
  };

  return (
    <Helmet>
      <title>{title}</title>
      <meta name="description" content={desc} />
      {ROBOTS_INDEX}
      <link rel="canonical" href={url} />
      {ogTags({
        title,
        description: desc,
        url,
        image: meta.image,
        type: meta.isMovie ? 'video.movie' : 'video.tv_show',
      })}
      <script type="application/ld+json">{JSON.stringify(schema)}</script>
    </Helmet>
  );
}

export function SEOWatch({ anime, episode }) {
  if (!anime?.id) return null;
  const meta = extractAnimeMeta(anime);
  const num = Number(episode?.number) || null;
  const watchUrl = `${SITE_ORIGIN}/watch/${anime.id}${episode?.id ? `?ep=${episode.id}` : ''}`;
  const animeUrl = `${SITE_ORIGIN}/${anime.id}`;
  const label = meta.isMovie || !num ? meta.title : `${meta.title} Episode ${num}`;
  const title = `Watch ${label} ${meta.lang} Online Free | ${SITE_NAME}`;
  const desc = truncateDesc(
    `Watch ${label} ${meta.lang} online free in HD on Enma, no sign-up needed. ${meta.overview}`
  );
  const schema = {
    '@context': 'https://schema.org',
    '@graph': [
      meta.isMovie || !num
        ? {
            '@type': meta.isMovie ? 'Movie' : 'TVSeries',
            '@id': `${animeUrl}#anime`,
            url: animeUrl,
            name: meta.title,
            image: meta.image,
            genre: meta.genres,
          }
        : {
            '@type': 'TVEpisode',
            '@id': `${watchUrl}#episode`,
            url: watchUrl,
            name: `${meta.title} Episode ${num}`,
            episodeNumber: num,
            image: meta.image,
            partOfSeries: {
              '@type': 'TVSeries',
              '@id': `${animeUrl}#anime`,
              name: meta.title,
              url: animeUrl,
            },
          },
      breadcrumbSchema([
        ['Home', `${SITE_ORIGIN}/`],
        [meta.title, animeUrl],
        [label, watchUrl],
      ]),
    ],
  };

  return (
    <Helmet>
      <title>{title}</title>
      <meta name="description" content={desc} />
      {ROBOTS_INDEX}
      <link rel="canonical" href={watchUrl} />
      {ogTags({
        title,
        description: desc,
        url: watchUrl,
        image: meta.image,
        type: meta.isMovie ? 'video.movie' : 'video.episode',
      })}
      <script type="application/ld+json">{JSON.stringify(schema)}</script>
    </Helmet>
  );
}

export function SEOSearch({ keyword }) {
  const title = keyword ? `${keyword} - Search Anime | ${SITE_NAME}` : `Search Anime to Watch Free | ${SITE_NAME}`;
  return (
    <Helmet>
      <title>{title}</title>
      <meta
        name="description"
        content="Search thousands of anime to watch online free in English sub and dub on Enma."
      />
      <meta name="robots" content="noindex, follow" />
    </Helmet>
  );
}

const CATEGORY_COPY = {
  'top-airing': ['Top Airing Anime', 'the top airing anime this season'],
  'most-popular': ['Most Popular Anime', 'the most popular anime of all time'],
  'most-favorite': ['Most Favorite Anime', "fans' most favorited anime"],
  completed: ['Completed Anime', 'completed anime series you can binge start to finish'],
  'recently-updated': ['Latest Anime Episodes', 'the newest anime episodes as soon as they air'],
  'recently-added': ['Recently Added Anime', 'anime recently added to Enma'],
  'top-upcoming': ['Upcoming Anime', 'the most anticipated upcoming anime'],
  'subbed-anime': ['English Subbed Anime', 'anime with English subtitles'],
  'dubbed-anime': ['English Dubbed Anime', 'anime with English dub'],
  movie: ['Anime Movies', 'anime movies'],
  tv: ['Anime TV Series', 'anime TV series'],
  ova: ['OVA Anime', 'OVA anime'],
  ona: ['ONA Anime', 'ONA web anime'],
  special: ['Anime Specials', 'anime specials'],
};

export function SEOCategory({ path }) {
  if (!path) return null;
  let heading, phrase;
  if (path.startsWith('genre/')) {
    const g = titleCaseSlug(path.slice(6));
    heading = `${g} Anime`;
    phrase = `the best ${g.toLowerCase()} anime`;
  } else if (path.startsWith('az-list')) {
    const letter = path.split('/')[1];
    heading = letter ? `Anime A-Z: ${letter === 'other' ? 'Other' : letter.toUpperCase()}` : 'Anime A-Z List';
    phrase = letter
      ? `every anime starting with ${letter === 'other' ? 'symbols' : letter.toUpperCase()}`
      : 'every anime from A to Z';
  } else if (path.startsWith('producer/')) {
    const p = titleCaseSlug(path.slice(9));
    heading = `${p} Anime`;
    phrase = `anime produced by ${p}`;
  } else {
    [heading, phrase] = CATEGORY_COPY[path] || [
      `${titleCaseSlug(path)} Anime`,
      `${titleCaseSlug(path).toLowerCase()} anime`,
    ];
  }

  const url = `${SITE_ORIGIN}/${path}`;
  const title = `${heading} - Watch Free in English Sub & Dub | ${SITE_NAME}`;
  const desc = truncateDesc(
    `Watch ${phrase} online free on Enma. Stream in HD with English sub and dub, no sign-up needed, updated daily.`
  );

  return (
    <Helmet>
      <title>{title}</title>
      <meta name="description" content={desc} />
      {ROBOTS_INDEX}
      <link rel="canonical" href={url} />
      {ogTags({ title, description: desc, url, image: OG_IMAGE, type: 'website' })}
      <script type="application/ld+json">
        {JSON.stringify({
          '@context': 'https://schema.org',
          '@graph': [
            { '@type': 'CollectionPage', '@id': `${url}#page`, url, name: heading, description: desc },
            breadcrumbSchema([
              ['Home', `${SITE_ORIGIN}/`],
              [heading, url],
            ]),
          ],
        })}
      </script>
    </Helmet>
  );
}

export function SEOPage({ title, description, path, noindex = false }) {
  const url = `${SITE_ORIGIN}/${path || ''}`;
  const fullTitle = `${title} | ${SITE_NAME}`;
  const desc = truncateDesc(
    description || 'Watch anime online free on Enma. Stream English subbed and dubbed anime in HD with no sign-up.'
  );
  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={desc} />
      {noindex ? <meta name="robots" content="noindex, follow" /> : ROBOTS_INDEX}
      {!noindex && <link rel="canonical" href={url} />}
      {ogTags({ title: fullTitle, description: desc, url, image: OG_IMAGE, type: 'website' })}
    </Helmet>
  );
}
