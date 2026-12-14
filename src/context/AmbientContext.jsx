import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

const AmbientContext = createContext(() => {});

export function AmbientProvider({ children }) {
  const [layers, setLayers] = useState([]);

  const setAmbient = useCallback((src) => {
    setLayers((prev) => {
      if (!src || prev[prev.length - 1] === src) return prev;
      return [...prev.slice(-1), src];
    });
  }, []);

  return (
    <AmbientContext.Provider value={setAmbient}>
      <div className="ambient" aria-hidden="true">
        {layers.map((src, i) => (
          <img key={src} src={src} alt="" className={i === layers.length - 1 ? 'is-on' : ''} />
        ))}
      </div>
      {children}
    </AmbientContext.Provider>
  );
}

export function useAmbient(src) {
  const setAmbient = useContext(AmbientContext);
  useEffect(() => {
    setAmbient(src);
  }, [src, setAmbient]);
}
