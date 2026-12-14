import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { userApi } from '../lib/api';

export function useUserMediaStatus(kind, animeId, item) {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [active, setActive] = useState(false);
  const [busy, setBusy] = useState(false);

  const actions =
    kind === 'fav'
      ? {
          status: 'getFavoriteStatus',
          key: 'isFavorite',
          add: 'addToFavorites',
          remove: 'removeFromFavorites',
        }
      : {
          status: 'getWatchlistStatus',
          key: 'isInWatchlist',
          add: 'addToWatchlist',
          remove: 'removeFromWatchlist',
        };

  useEffect(() => {
    if (!isAuthenticated || !animeId) return;
    userApi[actions.status](animeId)
      .then((res) => setActive(!!res?.[actions.key]))
      .catch(() => {});
  }, [isAuthenticated, animeId]);

  const toggle = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    if (!item) return;
    setBusy(true);
    try {
      if (active) {
        await userApi[actions.remove](animeId);
      } else {
        await userApi[actions.add]({ id: animeId, title: item.title, poster: item.poster });
      }
      setActive(!active);
    } catch (err) {
      console.error(err);
    } finally {
      setBusy(false);
    }
  };

  return [active, busy, toggle];
}
