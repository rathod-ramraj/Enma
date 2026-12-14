import React, { createContext, useContext, useState, useEffect } from 'react';
import { fetchHomeInfo } from '../lib/api';

const HomeInfoContext = createContext();

export function HomeInfoProvider({ children }) {
  const [homeInfo, setHomeInfo] = useState(null);
  const [homeInfoLoading, setHomeInfoLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const data = await fetchHomeInfo();
        setHomeInfo(data);
      } catch (err) {
        console.error('Error fetching home info:', err);
        setError(err);
      } finally {
        setHomeInfoLoading(false);
      }
    })();
  }, []);

  return (
    <HomeInfoContext.Provider value={{ homeInfo, homeInfoLoading, error }}>
      {children}
    </HomeInfoContext.Provider>
  );
}

export function useHomeInfo() {
  return useContext(HomeInfoContext);
}
