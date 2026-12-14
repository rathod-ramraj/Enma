import React, { useRef, useEffect } from 'react';

const FONTS = [
  { family: 'Anton', spec: '400 3vw "Anton"' },
  { family: 'Jost', spec: 'italic 600 3vw "Jost"' },
  { family: 'Alkatra', spec: '400 3vw "Alkatra"' },
  { family: 'Nova Oval', spec: '400 3vw "Nova Oval"' },
  { family: 'Oswald', spec: '500 3vw "Oswald"' },
  { family: 'PT Serif', spec: '700 3vw "PT Serif"' },
  { family: 'Lexend', spec: '700 3vw "Lexend"' },
  { family: 'Poppins', spec: '900 3vw "Poppins"' },
  { family: 'Titillium Web', spec: '400 3vw "Titillium Web"' },
];

const FONT_SHEET =
  'https://fonts.googleapis.com/css2?family=Alkatra:wght@400&family=Anton&family=Jost:ital,wght@1,600&family=Lexend:wght@700&family=Nova+Oval&family=Oswald:wght@500&family=PT+Serif:wght@700&family=Poppins:wght@900&family=Titillium+Web:wght@400&display=block';

const CURVE = 'cubic-bezier(0.87, 0, 0.13, 1)';
const DURATION = 1500;
const FONT_TIMEOUT = 1500;

export function SplashIntro({ onFinish }) {
  const rootRef = useRef(null);
  const introRef = useRef(null);
  const redRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    const timers = [];
    const anims = [];

    if (!document.querySelector(`link[href="${FONT_SHEET}"]`)) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = FONT_SHEET;
      document.head.appendChild(link);
    }

    const start = () => {
      if (cancelled) return;
      const step = DURATION / FONTS.length;
      FONTS.forEach((f, idx) => {
        timers.push(
          setTimeout(() => {
            rootRef.current?.style.setProperty('--intro-font', `"${f.family}"`);
          }, step * (idx + 1))
        );
      });

      anims.push(
        introRef.current.animate([{ transform: 'scaleY(1)' }, { transform: 'scaleY(0)' }], {
          duration: 1000,
          delay: DURATION,
          easing: CURVE,
          fill: 'forwards',
        })
      );
      anims.push(
        redRef.current.animate([{ transform: 'scaleY(0)' }, { transform: 'scaleY(2)' }], {
          duration: 1000,
          delay: DURATION - 250,
          easing: CURVE,
          fill: 'forwards',
        })
      );

      anims[0].finished
        .then(() => {
          if (!cancelled) onFinish?.();
        })
        .catch(() => {});
    };

    const fontLoad =
      'fonts' in document ? Promise.all(FONTS.map((f) => document.fonts.load(f.spec))) : Promise.resolve();

    Promise.race([fontLoad, new Promise((r) => setTimeout(r, FONT_TIMEOUT))]).then(start, start);

    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
      anims.forEach((a) => a.cancel());
    };
  }, [onFinish]);

  return (
    <main ref={rootRef} className="flex__col splash-root" aria-hidden="true">
      <section ref={introRef} className="intro flex">
        ENMA
        <div ref={redRef} className="intro__red flex">
          <div>AAAAAAAAAAAAAAAAAAAAAAAAAAAAAA</div>
        </div>
      </section>
    </main>
  );
}
