import React from 'react';
import { AnimatePresence } from 'framer-motion';
import { useAuth } from '../../context/AuthContext';
import { useContinueWatching } from '../../hooks/useContinueWatching';
import { Shelf } from '../Shelf';
import { ContinueWatchingCard } from '../ContinueWatchingCard';

export function ContinueWatchingShelf() {
  const { user } = useAuth();
  const [items, removeItem] = useContinueWatching();

  if (!items.length) return null;

  return (
    <Shelf
      title={user?.username ? `Continue watching, ${user.username}` : 'Continue Watching'}
      eyebrow="Up next"
    >
      <AnimatePresence initial={false}>
        {items.map((item) => (
          <ContinueWatchingCard key={item.id} item={item} onRemove={removeItem} />
        ))}
      </AnimatePresence>
    </Shelf>
  );
}
