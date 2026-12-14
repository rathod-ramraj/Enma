import React from 'react';
import { Link } from 'react-router-dom';
import { SITE_NAME } from '../lib/constants';
import { Logo } from './UI';

const AZ_LETTERS = ['All', '#', '0-9', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];

export function Footer() {
  return (
    <footer className="page pt-16 pb-36 mt-24 border-t border-white/[0.06]">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <Logo width={150} />
          <p className="t-sub c-2 mt-2 max-w-sm">
            Anime, beautifully. Stream subbed and dubbed series in HD — no sign-up needed.
          </p>
        </div>
        <nav className="flex gap-5 t-sub c-2">
          <Link to="/browse" className="hover:text-white">
            Browse
          </Link>
          <Link to="/most-popular" className="hover:text-white">
            Popular
          </Link>
          <Link to="/schedule" className="hover:text-white">
            Schedule
          </Link>
          <Link to="/top-10" className="hover:text-white">
            Top 10
          </Link>
          <Link to="/random" className="hover:text-white">
            Shuffle
          </Link>
          <Link to="/profile" className="hover:text-white">
            Library
          </Link>
        </nav>
      </div>
      <div className="flex flex-wrap gap-1.5 mt-10">
        {AZ_LETTERS.map((ch) => (
          <Link
            key={ch}
            to={ch === 'All' ? '/az-list' : `/az-list/${ch === '#' ? 'other' : ch.toLowerCase()}`}
            className="min-w-[34px] h-[34px] px-2 grid place-items-center rounded-[10px] bg-white/[0.06] hover:bg-white/[0.14] t-foot font-semibold transition-colors"
          >
            {ch}
          </Link>
        ))}
      </div>
      <p className="t-foot c-3 mt-10 max-w-3xl">
        {SITE_NAME} does not store any files on its server. All contents are provided by non-affiliated third parties.
        Metadata courtesy of{' '}
        <a href="https://anilist.co" target="_blank" rel="noreferrer" className="underline hover:text-white">
          AniList
        </a>
        .
      </p>
    </footer>
  );
}
