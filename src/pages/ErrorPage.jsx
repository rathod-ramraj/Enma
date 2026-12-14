import React from 'react';
import { Link } from 'react-router-dom';
import { House, RotateCw, Search } from 'lucide-react';
import { SEOPage } from '../lib/seo';
import { openSearch } from '../components/Dock';

const ERROR_COPY = {
  404: {
    big: '404',
    title: 'This page wandered off.',
    body: 'The link may be broken, or the title was moved.',
  },
  outage: {
    big: 'brb',
    title: 'We’re doing some maintenance.',
    body: 'Enma will be back shortly. Thanks for your patience.',
  },
  default: {
    big: 'oops',
    title: 'Something went wrong.',
    body: 'We couldn’t load this right now. Try again in a moment.',
  },
};

export function ErrorPage({ code = 'default' }) {
  const copy = ERROR_COPY[code] || ERROR_COPY.default;

  return (
    <main className="page min-h-[100svh] grid place-items-center text-center">
      <SEOPage title={code === '404' ? 'Page Not Found' : copy.title} noindex />
      <div className="fade-in">
        <div
          className="text-accent-grad font-extrabold tracking-[-0.06em] leading-none"
          style={{ fontSize: 'clamp(110px, 22vw, 260px)' }}
        >
          {copy.big}
        </div>
        <h1 className="t-title1 mt-2">{copy.title}</h1>
        <p className="t-body c-2 mt-2">{copy.body}</p>
        <div className="flex flex-wrap gap-3 justify-center mt-8">
          <Link to="/home" className="btn btn-primary">
            <House size={17} />
            Home
          </Link>
          {code === '404' ? (
            <button className="btn btn-glass" onClick={openSearch}>
              <Search size={17} />
              Search
            </button>
          ) : (
            <button className="btn btn-glass" onClick={() => window.location.reload()}>
              <RotateCw size={17} />
              Retry
            </button>
          )}
        </div>
      </div>
    </main>
  );
}

export default ErrorPage;
