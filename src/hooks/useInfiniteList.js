import { useState, useEffect, useRef } from 'react';

export function useInfiniteList(loader, key) {
  const [state, setState] = useState({
    items: [],
    page: 0,
    total: 0,
    loading: true,
    more: false,
    error: null,
  });

  const loaderRef = useRef(loader);
  loaderRef.current = loader;
  const fetchingRef = useRef(false);
  const sentinelRef = useRef(null);

  useEffect(() => {
    let active = true;
    fetchingRef.current = true;
    setState({ items: [], page: 0, total: 0, loading: true, more: false, error: null });
    window.scrollTo({ top: 0 });

    loaderRef
      .current(1)
      .then((res) => {
        if (!active) return;
        setState((prev) => ({
          ...prev,
          items: res.items,
          total: res.items.length ? res.total : 1,
          page: 1,
          loading: false,
        }));
      })
      .catch((err) => {
        if (active) setState((prev) => ({ ...prev, loading: false, error: err }));
      })
      .finally(() => {
        if (active) fetchingRef.current = false;
      });

    return () => {
      active = false;
    };
  }, [key]);

  const done = !state.loading && state.page >= state.total;

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || state.loading || done) return;

    const observer = new IntersectionObserver(
      async (entries) => {
        if (!entries[0].isIntersecting || fetchingRef.current) return;
        fetchingRef.current = true;
        setState((prev) => ({ ...prev, more: true }));
        try {
          const res = await loaderRef.current(state.page + 1);
          setState((prev) => ({
            ...prev,
            items: [...prev.items, ...res.items],
            page: prev.page + 1,
            total: res.items.length ? res.total : prev.page + 1,
            more: false,
          }));
        } catch {
          setState((prev) => ({ ...prev, more: false, total: prev.page }));
        } finally {
          fetchingRef.current = false;
        }
      },
      { rootMargin: '800px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [state.loading, state.page, done, key]);

  return { ...state, done, sentinel: sentinelRef };
}
