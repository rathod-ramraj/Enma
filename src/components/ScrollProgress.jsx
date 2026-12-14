import React, { useState, useEffect } from 'react';

function throttle(fn, ms) {
  let timer = null;
  let last = 0;
  return function (...args) {
    const now = Date.now();
    const wait = ms - (now - last);
    if (wait <= 0 || wait > ms) {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
      last = now;
      fn.apply(this, args);
    } else if (!timer) {
      timer = setTimeout(() => {
        last = Date.now();
        timer = null;
        fn.apply(this, args);
      }, wait);
    }
  };
}

export function ScrollProgress() {
  const [offset, setOffset] = useState(360);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const update = () => {
      const top = window.pageYOffset || document.documentElement.scrollTop;
      const total = document.documentElement.scrollHeight - window.innerHeight;
      setVisible(top > 0);
      const progress = total > 0 ? (top / total) * 360 : 0;
      setOffset(360 - progress);
    };
    const throttled = throttle(update, 100);
    update();
    window.addEventListener('scroll', throttled, { passive: true });
    return () => window.removeEventListener('scroll', throttled);
  }, []);

  return (
    <div
      className={`fixed bottom-4 right-4 z-50 transition-all duration-500 ${
        visible ? 'opacity-100 scale-100' : 'opacity-0 scale-50 pointer-events-none'
      } md:flex hidden`}
    >
      <svg className="w-12 h-12" viewBox="0 0 100 100">
        <rect x="5" y="5" width="90" height="90" stroke="#ccc" opacity="0.2" strokeWidth="2" fill="none" />
        <rect
          x="5"
          y="5"
          width="90"
          height="90"
          stroke="#0278fd"
          strokeWidth="2"
          fill="none"
          style={{ strokeDasharray: 360, strokeDashoffset: offset }}
        />
      </svg>
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 500" width="30" height="30" preserveAspectRatio="xMidYMid meet">
          <defs>
            <clipPath id="scroll-indicator-clip">
              <rect width="500" height="500" x="0" y="0" />
            </clipPath>
          </defs>
          <g clipPath="url(#scroll-indicator-clip)">
            <g transform="matrix(0.8281,-0.0032,0.0038,1,250,250)" opacity="1">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                fillOpacity="0"
                stroke="rgb(255,255,255)"
                strokeOpacity="1"
                strokeWidth="10"
                d="M139.47,-64.8 C139.47,-64.8 139.47,64.8 139.47,64.8 C139.47,141.77 76.97,204.27 0,204.27 C0,204.27 0,204.27 0,204.27 C-76.97,204.27 -139.47,141.77 -139.47,64.8 C-139.47,64.8 -139.47,-64.8 -139.47,-64.8 C-139.47,-141.77 -76.97,-204.27 0,-204.27 C0,-204.27 0,-204.27 0,-204.27 C76.97,-204.27 139.47,-141.77 139.47,-64.8z"
              />
            </g>
            <g transform="matrix(1,0.0172,-0.0172,1,250,146.08)" opacity="1">
              <g>
                <path
                  fillRule="evenodd"
                  fill="rgb(255,255,255)"
                  fillOpacity="1"
                  d="M0,-20.02 C11.05,-20.02 20.02,-11.05 20.02,0 C20.02,11.05 11.05,20.02 0,20.02 C-11.05,20.02 -20.02,11.05 -20.02,0 C-20.02,-11.05 -11.05,-20.02 0,-20.02z"
                />
                <animateTransform
                  attributeName="transform"
                  attributeType="XML"
                  type="translate"
                  values="0 0; 0 -60; 0 0"
                  keyTimes="0; 0.5; 1"
                  dur="1.5s"
                  repeatCount="indefinite"
                  additive="sum"
                />
              </g>
            </g>
          </g>
        </svg>
      </div>
    </div>
  );
}
