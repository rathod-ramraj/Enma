import { useState, useEffect } from 'react';
import { readStorage } from '../lib/constants';

export function useContinueWatching() {
  const [items, setItems] = useState([]);

  useEffect(() => {
    const history = readStorage('enma-watchhistory', {});
    const list = readStorage('continueWatching', []).filter((entry) => history[entry.id]);
    setItems(
      list
        .sort((a, b) => (b.last_watched || 0) - (a.last_watched || 0))
        .map((entry) => {
          const hist = history[entry.id];
          return {
            ...entry,
            progress: (hist?.episodeId === entry.episodeId && hist.progress) || 0,
          };
        })
    );
  }, []);

  const removeItem = (id) => {
    setItems((prev) => {
      const next = prev.filter((item) => item.id !== id);
      localStorage.setItem(
        'continueWatching',
        JSON.stringify(readStorage('continueWatching', []).filter((item) => item.id !== id))
      );
      return next;
    });
    const history = readStorage('enma-watchhistory', {});
    delete history[id];
    localStorage.setItem('enma-watchhistory', JSON.stringify(history));
  };

  return [items, removeItem];
}
