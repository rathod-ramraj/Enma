import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronRight, Globe, KeyRound, LogOut, MousePointer2, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useContinueWatching } from '../hooks/useContinueWatching';
import { USERDATA_BASE, authFetch, userApi } from '../lib/api';
import { proxyImage } from '../lib/constants';
import { disintegrateElement } from '../lib/thanos';
import { SEOPage } from '../lib/seo';
import { EmptyState, FadeImg, LargeTitle, SegmentedControl, Sheet, Spinner, Switch } from '../components/UI';
import { ContinueWatchingCard, CW_EXIT } from '../components/ContinueWatchingCard';
import { CURSOR_STORAGE_KEY } from '../components/CustomCursor';
import { Field } from './AuthPage';

const SavedCard = React.forwardRef(function SavedCard({ item, onRemove }, ref) {
  const [removing, setRemoving] = useState(false);

  return (
    <motion.div
      ref={ref}
      layout
      exit={CW_EXIT}
      transition={{ type: 'spring', stiffness: 320, damping: 32 }}
    >
      <Link to={`/${item.animeId}`} className="pc" style={{ width: 'auto' }}>
        <div className="pc-art">
          <FadeImg src={proxyImage(item.animeImage)} alt={item.animeTitle} />
          <button
            className="cw-x glass"
            style={{ opacity: 1 }}
            aria-label={`Remove ${item.animeTitle}`}
            onClick={async (e) => {
              e.preventDefault();
              e.stopPropagation();
              if (removing) return;
              const card = e.currentTarget.closest('.pc');
              setRemoving(true);
              try {
                await Promise.all([onRemove(item.animeId, true), disintegrateElement(card)]);
                onRemove(item.animeId);
              } catch {
                card.style.opacity = '';
                card.style.pointerEvents = '';
                setRemoving(false);
              }
            }}
          >
            {removing ? <Spinner size={13} /> : <X size={15} />}
          </button>
        </div>
        <div className="pc-title clamp-2">{item.animeTitle}</div>
        {item.addedAt && (
          <div className="pc-meta">Added {new Date(item.addedAt).toLocaleDateString()}</div>
        )}
      </Link>
    </motion.div>
  );
});

function ChangePasswordSheet({ open, onClose }) {
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);

  const onChange = (field) => (e) => setForm((p) => ({ ...p, [field]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    if (form.newPassword !== form.confirmPassword) {
      return setMsg({ err: true, text: 'New passwords don’t match.' });
    }
    if (form.newPassword.length < 6) {
      return setMsg({ err: true, text: 'Use at least 6 characters.' });
    }
    setBusy(true);
    setMsg(null);
    try {
      const res = await authFetch(`${USERDATA_BASE}/api/auth/change-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({
          currentPassword: form.currentPassword,
          newPassword: form.newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Password change failed');
      setMsg({ text: 'Password updated.' });
      setForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setTimeout(onClose, 1200);
    } catch (err) {
      if (err.message !== 'Session expired') setMsg({ err: true, text: err.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet open={open} onClose={onClose} title="Change Password">
      <form onSubmit={onSubmit} className="flex flex-col gap-3 pt-1">
        <Field
          label="Current password"
          type="password"
          value={form.currentPassword}
          onChange={onChange('currentPassword')}
          autoComplete="current-password"
        />
        <Field
          label="New password"
          type="password"
          value={form.newPassword}
          onChange={onChange('newPassword')}
          autoComplete="new-password"
        />
        <Field
          label="Confirm new password"
          type="password"
          value={form.confirmPassword}
          onChange={onChange('confirmPassword')}
          autoComplete="new-password"
        />
        {msg && <p className={`t-sub ${msg.err ? 'text-[#ff453a]' : 'text-[var(--green)]'}`}>{msg.text}</p>}
        <button className="btn btn-primary mt-2" disabled={busy}>
          {busy ? <Spinner /> : 'Update Password'}
        </button>
      </form>
    </Sheet>
  );
}

export default function LibraryPage() {
  const { user, isAuthenticated, logout } = useAuth();
  const { language, toggleLanguage } = useLanguage();
  const [continueItems, removeContinue] = useContinueWatching();
  const [tab, setTab] = useState('continue');
  const [saved, setSaved] = useState({ favorites: [], watchlist: [], loading: true });
  const [pwOpen, setPwOpen] = useState(false);
  const [customCursor, setCustomCursor] = useState(
    () => localStorage.getItem(CURSOR_STORAGE_KEY) === 'on'
  );

  const onToggleCursor = (val) => {
    setCustomCursor(val);
    localStorage.setItem(CURSOR_STORAGE_KEY, val ? 'on' : 'off');
    window.dispatchEvent(new CustomEvent('enma-cursor-pref-change'));
  };

  useEffect(() => {
    if (!isAuthenticated) {
      setSaved({ favorites: [], watchlist: [], loading: false });
      return;
    }
    authFetch(`${USERDATA_BASE}/api/user/profile`, {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) =>
        setSaved({
          favorites: data?.user?.favorites || [],
          watchlist: data?.user?.watchlist || [],
          loading: false,
        })
      )
      .catch(() => setSaved({ favorites: [], watchlist: [], loading: false }));
  }, [isAuthenticated]);

  const removeSaved = (kind) => async (animeId, remoteOnly) => {
    if (remoteOnly) {
      return kind === 'favorites'
        ? userApi.removeFromFavorites(animeId)
        : userApi.removeFromWatchlist(animeId);
    }
    setSaved((prev) => ({
      ...prev,
      [kind]: prev[kind].filter((it) => it.animeId !== animeId),
    }));
  };

  const activeList = tab === 'continue' ? continueItems : saved[tab];

  return (
    <>
      <SEOPage title="Your Library" path="profile" noindex />
      <LargeTitle
        title="Library"
        eyebrow={isAuthenticated ? `Signed in as ${user?.username}` : 'Your stuff'}
      />

      <div className="page page-end">
        {isAuthenticated ? (
          <div className="flex items-center gap-4 mb-8">
            <div
              className="w-[68px] h-[68px] rounded-full grid place-items-center text-[28px] font-bold"
              style={{ background: 'var(--accent-grad)' }}
            >
              {(user?.username || 'U').charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="t-title2 clamp-1">{user?.username}</div>
              <div className="t-sub c-2 clamp-1">{user?.email}</div>
            </div>
          </div>
        ) : (
          <div className="glass rounded-[24px] p-6 mb-8 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="t-title3">Sync your watchlist &amp; favorites</div>
              <p className="t-sub c-2 mt-1">
                Sign in to save titles across devices. Continue Watching works without an account.
              </p>
            </div>
            <div className="flex gap-2">
              <Link to="/login" className="btn btn-primary">
                Sign In
              </Link>
              <Link to="/signup" className="btn btn-glass">
                Create Account
              </Link>
            </div>
          </div>
        )}

        <SegmentedControl
          id="lib"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'continue', label: 'Continue Watching' },
            ...(isAuthenticated
              ? [
                  { value: 'watchlist', label: 'Watchlist' },
                  { value: 'favorites', label: 'Favorites' },
                ]
              : []),
          ]}
        />

        <div className="mt-7 min-h-[200px]">
          {tab !== 'continue' && saved.loading ? (
            <div className="grid place-items-center h-40">
              <Spinner />
            </div>
          ) : activeList.length === 0 ? (
            <EmptyState
              title={
                tab === 'continue'
                  ? 'Nothing in progress'
                  : tab === 'watchlist'
                    ? 'Your watchlist is empty'
                    : 'No favorites yet'
              }
              body={
                tab === 'continue'
                  ? 'Episodes you start will show up here.'
                  : 'Tap the bookmark or heart on any title to save it.'
              }
              action={
                <Link to="/browse" className="btn btn-primary">
                  Browse anime
                </Link>
              }
            />
          ) : tab === 'continue' ? (
            <div
              className="cw-grid grid gap-4"
              style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 300px), 1fr))' }}
            >
              <AnimatePresence>
                {continueItems.map((item) => (
                  <ContinueWatchingCard key={item.id} item={item} onRemove={removeContinue} />
                ))}
              </AnimatePresence>
            </div>
          ) : (
            <div className="grid-posters">
              <AnimatePresence>
                {activeList.map((item) => (
                  <SavedCard key={item.animeId} item={item} onRemove={removeSaved(tab)} />
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>

        <h2 className="t-title2 mt-16 mb-4">Settings</h2>
        <div className="group max-w-[640px]">
          <div className="group-row">
            <span className="group-icon" style={{ background: '#0a84ff' }}>
              <Globe size={16} />
            </span>
            <span className="flex-1 t-headline">Title language</span>
            <SegmentedControl
              id="lib-lang"
              value={language}
              onChange={toggleLanguage}
              options={[
                { value: 'EN', label: 'English' },
                { value: 'JP', label: 'Japanese' },
              ]}
            />
          </div>
          <div className="group-row max-[900px]:hidden">
            <span className="group-icon" style={{ background: '#bf5af2' }}>
              <MousePointer2 size={15} />
            </span>
            <span className="flex-1 t-headline">Custom cursor</span>
            <Switch label="Custom cursor" hideLabel checked={customCursor} onChange={onToggleCursor} />
          </div>
          {isAuthenticated && (
            <>
              <button className="group-row" onClick={() => setPwOpen(true)}>
                <span className="group-icon" style={{ background: '#8e8e93' }}>
                  <KeyRound size={16} />
                </span>
                <span className="flex-1 t-headline">Change password</span>
                <ChevronRight size={18} className="c-3" />
              </button>
              <button className="group-row" onClick={() => logout()}>
                <span className="group-icon" style={{ background: '#ff453a' }}>
                  <LogOut size={16} />
                </span>
                <span className="flex-1 t-headline text-[#ff453a]">Sign out</span>
              </button>
            </>
          )}
        </div>
      </div>

      <ChangePasswordSheet open={pwOpen} onClose={() => setPwOpen(false)} />
    </>
  );
}
