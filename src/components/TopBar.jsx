import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Shuffle, UserRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { SITE_NAME } from '../lib/constants';
import { Logo, SegmentedControl } from './UI';

export function TopBar() {
  const { user, isAuthenticated } = useAuth();
  const { language, toggleLanguage } = useLanguage();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div className={scrolled ? 'is-scrolled' : ''}>
      <div className="topbar-edge" />
      <header className="topbar">
        <Link
          to="/home"
          aria-label={`${SITE_NAME} home`}
          className="transition-transform duration-500 hover:scale-105 active:scale-95"
        >
          <Logo width={100} />
        </Link>
        <div className="flex items-center gap-2.5">
          <Link
            to="/random"
            className="w-10 h-10 rounded-full grid place-items-center glass-thin hover:text-[var(--accent)] transition-colors"
            aria-label="Surprise me — random anime"
            title="Surprise me"
          >
            <Shuffle size={18} />
          </Link>
          <SegmentedControl
            id="lang"
            className="max-[520px]:hidden glass-thin"
            options={[
              { value: 'EN', label: 'EN' },
              { value: 'JP', label: '日本' },
            ]}
            value={language}
            onChange={toggleLanguage}
          />
          <Link
            to={isAuthenticated ? '/profile' : '/login'}
            className="w-10 h-10 rounded-full grid place-items-center glass-thin font-bold text-[15px]"
            style={isAuthenticated ? { background: 'var(--accent-grad)' } : undefined}
            aria-label={isAuthenticated ? 'Your library' : 'Sign in'}
          >
            {isAuthenticated ? (
              (user?.username || 'U').charAt(0).toUpperCase()
            ) : (
              <UserRound size={19} />
            )}
          </Link>
        </div>
      </header>
    </div>
  );
}
