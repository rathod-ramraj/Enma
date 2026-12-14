function pickBucket(target, totalBuckets) {
  const weights = [];
  let sum = 0;
  for (let i = 0; i < totalBuckets; i++) {
    const w = Math.pow(totalBuckets - Math.abs(target - i), 3);
    weights.push(w);
    sum += w;
  }
  let r = Math.random() * sum;
  for (let i = 0; i < totalBuckets; i++) {
    r -= weights[i];
    if (r <= 0) return i;
  }
  return totalBuckets - 1;
}

function buildMasks(width, height, count) {
  const w = Math.ceil(width * 0.35);
  const h = Math.ceil(height * 0.35);
  const total = w * h;
  const buffers = Array.from({ length: count }, () => new Uint8ClampedArray(total * 4));

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const ratio = idx / (total * 4);
      const bucket = pickBucket(Math.floor(ratio * count), count);
      buffers[bucket][idx] = 255;
      buffers[bucket][idx + 1] = 255;
      buffers[bucket][idx + 2] = 255;
      buffers[bucket][idx + 3] = 255;
    }
  }

  return buffers.map((buf) => {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    canvas.getContext('2d').putImageData(new ImageData(buf, w, h), 0, 0);
    return canvas.toDataURL();
  });
}

export function disintegrateElement(el) {
  if (!el) return Promise.resolve();
  const rect = el.getBoundingClientRect();
  const w = Math.floor(rect.width);
  const h = Math.floor(rect.height);
  if (w === 0 || h === 0) return Promise.resolve();

  const layers = 32;
  const duration = 1800;
  const stagger = 45;
  const masks = buildMasks(w, h, layers);

  const container = document.createElement('div');
  container.style.cssText = `position: fixed; top: ${rect.top}px; left: ${rect.left}px; width: ${rect.width}px; height: ${rect.height}px; z-index: 9999; pointer-events: none; overflow: visible;`;
  document.body.appendChild(container);

  const clones = masks.map((mask) => {
    const clone = el.cloneNode(true);
    clone.style.cssText = `position: absolute; top: 0; left: 0; width: 100%; height: 100%; pointer-events: none; margin: 0; -webkit-mask-image: url(${mask}); mask-image: url(${mask}); -webkit-mask-size: 100% 100%; mask-size: 100% 100%; -webkit-mask-repeat: no-repeat; mask-repeat: no-repeat; will-change: transform, opacity, filter;`;
    container.appendChild(clone);
    return clone;
  });

  el.style.opacity = '0';
  el.style.pointerEvents = 'none';

  const anims = clones.map(
    (clone, i) =>
      new Promise((resolve) => {
        setTimeout(() => {
          const dx = 60 + Math.random() * 160;
          const dy = -(15 + Math.random() * 90);
          const rot = (Math.random() - 0.5) * 50;
          const dur = duration + Math.random() * 500;
          clone.animate(
            [
              { transform: 'rotate(0deg) translate(0px, 0px) scale(1)', opacity: 1, filter: 'blur(0px)' },
              {
                transform: `rotate(${rot}deg) translate(${dx}px, ${dy}px) scale(1.1)`,
                opacity: 0,
                filter: 'blur(4px)',
              },
            ],
            { duration: dur, easing: 'cubic-bezier(0.22, 0.6, 0.36, 1)', fill: 'forwards' }
          );
          setTimeout(() => {
            clone.remove();
            resolve();
          }, dur + 50);
        }, i * stagger);
      })
  );

  return Promise.all(anims).then(() => container.remove());
}
