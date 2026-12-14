import React, { useState, useEffect, useRef, useLayoutEffect, useMemo } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  LayoutGrid,
  List,
  Maximize2,
  Minimize2,
  Search,
  X,
} from 'lucide-react';
import {
  fetchAnimeInfo,
  fetchEpisodes,
  fetchNextSchedule,
  fetchServers,
  fetchStream,
} from '../lib/api';
import { SITE_NAME, proxyImage, readStorage } from '../lib/constants';
import { useTitle } from '../context/LanguageContext';
import { useAmbient } from '../context/AmbientContext';
import { SEOWatch } from '../lib/seo';
import { SegmentedControl, Spinner, Switch } from '../components/UI';
import { PosterShelf } from '../components/Shelf';
import { CastShelf, SeasonsRow, useDownloadLinks } from './DetailPage';

// --- WebGL Ambient Gradient Shader (while player loads/buffers) ---
const VERT_SRC = `attribute vec2 a_position;
void main() {
  gl_Position = vec4(a_position, 0.0, 1.0);
}`;

const FRAG_SRC = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform vec3 u_colors[8];
uniform vec4 u_scene;
uniform vec4 u_shape;
uniform vec4 u_surface;
uniform vec4 u_finish;
uniform vec4 u_transform;
uniform vec4 u_space;
uniform vec4 u_cursor;

#define u_resolution u_scene.xy
#define u_time u_scene.z
#define u_colorCount u_scene.w
#define u_scale u_shape.x
#define u_intensity u_shape.y
#define u_paramA u_shape.z
#define u_warp u_shape.w
#define u_detail u_surface.x
#define u_contrast u_surface.y
#define u_brightness u_surface.z
#define u_saturation u_surface.w
#define u_hue u_finish.x
#define u_vignette u_finish.y
#define u_blur u_finish.z
#define u_grain u_finish.w
#ifdef GL_FRAGMENT_PRECISION_HIGH
#define u_seed u_transform.x
#else
#define u_seed mod(u_transform.x, 31.0)
#endif
#define u_rotate u_transform.y
#define u_drift u_transform.z
#define u_oklab u_transform.w
#define u_offset u_space.xy
#define u_mouse u_space.zw
#define u_cursorPresence u_cursor.x
#define u_cursorEffect u_cursor.y
#define u_cursorStrength u_cursor.z
#define u_cursorRadius u_cursor.w

float hash21(vec2 p) {
#ifndef GL_FRAGMENT_PRECISION_HIGH
  p = mod(p, 31.0);
#endif
  p = fract(p * vec2(234.34, 435.345));
  p += dot(p, p + 34.23);
  return fract(p.x * p.y);
}

float grainHash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
    u.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 5; i++) {
    v += a * noise(p);
    p = p * 2.03 + vec2(17.0, 9.2);
    a *= 0.5;
  }
  return v;
}

vec3 hueRotate(vec3 col, float a) {
  const mat3 toYIQ = mat3(0.299, 0.596, 0.211,
                          0.587, -0.274, -0.523,
                          0.114, -0.322, 0.312);
  const mat3 toRGB = mat3(1.0, 1.0, 1.0,
                          0.956, -0.272, -1.106,
                          0.621, -0.647, 1.703);
  vec3 yiq = toYIQ * col;
  float ca = cos(a), sa = sin(a);
  yiq = vec3(yiq.x, yiq.y * ca - yiq.z * sa, yiq.y * sa + yiq.z * ca);
  return toRGB * yiq;
}

vec3 shade(vec2 uv, vec2 p, float t) {
  vec3 acc = u_colors[0] * 0.15;
  float total = 0.15;
  for (int i = 0; i < 8; i++) {
    if (float(i) >= u_colorCount) break;
    float fi = float(i);
    vec2 c = vec2(
      sin(t * (0.21 + fi * 0.071) + fi * 2.4 + u_seed),
      cos(t * (0.17 + fi * 0.093) + fi * 1.7)) * (0.45 + u_intensity * 0.35);
    float w = exp(-dot(p - c, p - c) * 6.0);
    acc += u_colors[i] * w;
    total += w;
  }
  return acc / total;
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution.xy;
  vec2 screenUv = uv;
  vec2 p = (gl_FragCoord.xy - 0.5 * u_resolution.xy) / min(u_resolution.x, u_resolution.y);
  float cursorMask = 0.0;

  if (u_cursorPresence > 0.001) {
    vec2 cursor = (0.5 * u_mouse * u_resolution.xy) / min(u_resolution.x, u_resolution.y);
    vec2 cursorDelta = p - cursor;
    if (u_cursorEffect < 0.5) {
      p += cursor * u_cursorPresence * u_cursorStrength * 0.55;
    } else {
      float cursorDistance = length(cursorDelta);
      vec2 cursorDirection = cursorDelta / max(cursorDistance, 0.0001);
      cursorMask = u_cursorPresence * (1.0 - smoothstep(0.0, u_cursorRadius, cursorDistance));
      if (u_cursorEffect < 1.5) {
        p -= cursorDirection * cursorMask * u_cursorStrength * 0.24;
      } else if (u_cursorEffect < 2.5) {
        float cursorAngle = cursorMask * u_cursorStrength * 2.2;
        float cc = cos(cursorAngle), cs = sin(cursorAngle);
        p = cursor + mat2(cc, -cs, cs, cc) * cursorDelta;
      } else if (u_cursorEffect < 3.5) {
        float ripple = sin(cursorDistance / max(u_cursorRadius, 0.001) * 18.0 - u_time * 5.0);
        p -= cursorDirection * ripple * cursorMask * u_cursorStrength * 0.07;
      }
    }
  }

  uv = p * min(u_resolution.x, u_resolution.y) / u_resolution.xy + 0.5;
  p *= u_scale;
  if (abs(u_rotate) > 0.0001) {
    float cr = cos(u_rotate), sr = sin(u_rotate);
    p = mat2(cr, -sr, sr, cr) * p;
  }
  p += u_offset;
  if (u_drift > 0.0001)
    p += u_drift * vec2(sin(u_time * 0.31), cos(u_time * 0.23));
  if (u_warp > 0.0) {
    p += u_warp * (vec2(fbm(p * u_detail + u_seed), fbm(p * u_detail + vec2(5.2, 1.3))) - 0.5);
  }
  vec3 col = shade(uv, p, u_time);
  if (abs(u_contrast - 1.0) > 0.0001) col = (col - 0.5) * u_contrast + 0.5;
  if (abs(u_saturation - 1.0) > 0.0001) {
    float luma = dot(col, vec3(0.299, 0.587, 0.114));
    col = mix(vec3(luma), col, u_saturation);
  }
  if (abs(u_hue) > 0.0001) col = hueRotate(col, u_hue);
  if (abs(u_brightness) > 0.0001) col += u_brightness;
  if (u_vignette > 0.0001) {
    float vd = length(screenUv - 0.5) * 1.41421356;
    col *= 1.0 - u_vignette * smoothstep(0.35, 1.0, vd);
  }
  if (u_cursorPresence > 0.001 && u_cursorEffect > 3.5)
    col += (vec3(0.18) + col * 0.12) * cursorMask * u_cursorStrength;
  if (u_grain > 0.0001)
    col += (grainHash(gl_FragCoord.xy + vec2(u_seed * 17.0, u_seed * 31.0)) - 0.5) * u_grain;
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

const SHADER_CFG = {
  colors: [
    [0.011764705882352941, 0.027450980392156862, 0.07058823529411765],
    [0.058823529411764705, 0.2196078431372549, 0.4470588235294118],
    [0.11764705882352941, 0.5647058823529412, 1],
    [0.7803921568627451, 0.8901960784313725, 1],
    [0.7803921568627451, 0.8901960784313725, 1],
    [0.7803921568627451, 0.8901960784313725, 1],
    [0.7803921568627451, 0.8901960784313725, 1],
    [0.7803921568627451, 0.8901960784313725, 1],
  ],
  colorCount: 4,
  scale: 1.16,
  intensity: 0.34,
  paramA: 0.5,
  warp: 0,
  detail: 2.4,
  contrast: 1.158,
  brightness: 0,
  saturation: 1,
  hue: 0,
  vignette: 0,
  blur: 0,
  grain: 0.091,
  seed: 1453,
  rotate: 0,
  offsetX: 0,
  offsetY: 0,
  drift: 0,
  cursorEffect: 2,
  cursorStrength: 0.65,
  cursorRadius: 0.46,
  oklab: 0,
  timeScale: 0.727,
};

const cleanupTimers = new WeakMap();

function ShaderBackdrop({ className }) {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const prevTimer = cleanupTimers.get(canvas);
    if (prevTimer !== undefined) window.clearTimeout(prevTimer);
    cleanupTimers.delete(canvas);

    const gl = canvas.getContext('webgl', { antialias: false });
    if (!gl) return;

    const compile = (type, src) => {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      return sh;
    };

    const prog = gl.createProgram();
    const vs = compile(gl.VERTEX_SHADER, VERT_SRC);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG_SRC);
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const locPos = gl.getAttribLocation(prog, 'a_position');
    gl.enableVertexAttribArray(locPos);
    gl.vertexAttribPointer(locPos, 2, gl.FLOAT, false, 0, 0);

    const u = {
      colors: gl.getUniformLocation(prog, 'u_colors'),
      scene: gl.getUniformLocation(prog, 'u_scene'),
      shape: gl.getUniformLocation(prog, 'u_shape'),
      surface: gl.getUniformLocation(prog, 'u_surface'),
      finish: gl.getUniformLocation(prog, 'u_finish'),
      transform: gl.getUniformLocation(prog, 'u_transform'),
      space: gl.getUniformLocation(prog, 'u_space'),
      cursor: gl.getUniformLocation(prog, 'u_cursor'),
    };

    gl.uniform3fv(u.colors, new Float32Array(SHADER_CFG.colors.flat()));
    gl.uniform4f(u.shape, SHADER_CFG.scale, SHADER_CFG.intensity, SHADER_CFG.paramA, SHADER_CFG.warp);
    gl.uniform4f(u.surface, SHADER_CFG.detail, SHADER_CFG.contrast, SHADER_CFG.brightness, SHADER_CFG.saturation);
    gl.uniform4f(u.finish, SHADER_CFG.hue, SHADER_CFG.vignette, SHADER_CFG.blur, SHADER_CFG.grain);
    gl.uniform4f(u.transform, SHADER_CFG.seed, SHADER_CFG.rotate, SHADER_CFG.drift, SHADER_CFG.oklab);
    gl.uniform4f(u.cursor, 0, SHADER_CFG.cursorEffect, SHADER_CFG.cursorStrength, SHADER_CFG.cursorRadius);

    let rect = canvas.getBoundingClientRect();
    let raf = 0;
    let visible = document.visibilityState === 'visible';
    let intersecting = true;
    let disposed = false;
    const startMs = performance.now();

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rw = Math.max(1, Math.round(rect.width * dpr));
      const rh = Math.max(1, Math.round(rect.height * dpr));
      const scale = Math.min(1, Math.sqrt(2e6 / Math.max(1, rw * rh)));
      const w = Math.max(1, Math.round(rw * scale));
      const h = Math.max(1, Math.round(rh * scale));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
    };

    const schedule = () => {
      if (!disposed && visible && intersecting && raf === 0) {
        raf = requestAnimationFrame(draw);
      }
    };

    const onResize = () => {
      rect = canvas.getBoundingClientRect();
      resize();
      schedule();
    };
    window.addEventListener('resize', onResize);
    const ro = new ResizeObserver(onResize);
    ro.observe(canvas);

    const io = new IntersectionObserver(([entry]) => {
      intersecting = entry?.isIntersecting ?? true;
      if (intersecting) schedule();
      else if (raf !== 0) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    });
    io.observe(canvas);

    const onVis = () => {
      visible = document.visibilityState === 'visible';
      if (visible) schedule();
      else if (raf !== 0) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    };
    document.addEventListener('visibilitychange', onVis);

    function draw(now) {
      raf = 0;
      if (disposed || !visible || !intersecting) return;
      resize();
      gl.uniform4f(
        u.scene,
        canvas.width,
        canvas.height,
        ((now - startMs) / 1000) * SHADER_CFG.timeScale,
        SHADER_CFG.colorCount
      );
      gl.uniform4f(u.space, SHADER_CFG.offsetX, SHADER_CFG.offsetY, 0, 0);
      gl.uniform4f(u.cursor, 0, SHADER_CFG.cursorEffect, SHADER_CFG.cursorStrength, SHADER_CFG.cursorRadius);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      schedule();
    }

    schedule();

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('resize', onResize);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      const t = window.setTimeout(() => {
        if (cleanupTimers.get(canvas) === t) {
          cleanupTimers.delete(canvas);
          gl.getExtension('WEBGL_lose_context')?.loseContext();
          canvas.width = 1;
          canvas.height = 1;
        }
      }, 0);
      cleanupTimers.set(canvas, t);
    };
  }, []);

  return <canvas ref={ref} className={className} style={{ display: 'block', width: '100%', height: '100%' }} />;
}

// --- Rotating loading verbs ---
const LOADING_VERBS = [
  'Cooking',
  'Brewing',
  'Summoning',
  'Conjuring',
  'Pondering',
  'Scheming',
  'Simmering',
  'Marinating',
  'Divining',
  'Percolating',
  'Noodling',
  'Finessing',
  'Weaving',
  'Tinkering',
  'Buffering',
  'Polishing',
  'Rummaging',
  'Wrangling',
  'Plotting',
  'Loading',
  'Hustling',
  'Vibing',
  'Stirring',
  'Crafting',
  'Sprouting',
  'Blooming',
  'Churning',
  'Whisking',
  'Spinning',
  'Fermenting',
  'Ruminating',
  'Mulling',
  'Herding',
  'Untangling',
  'Shuffling',
  'Decoding',
  'Assembling',
  'Calibrating',
  'Reticulating',
  'Juggling',
  'Orchestrating',
  'Rendering',
  'Hatching',
  'Jiving',
  'Dreaming',
  'Grinding',
  'Puttering',
  'Humming',
  'Zhuzhing',
  'Fiddling',
  'Sizzling',
  'Doodling',
  'Hopping',
  'Prancing',
  'Gallivanting',
  'Schmoozing',
  'Tuning',
];

let currentVerb = LOADING_VERBS[Math.floor(Math.random() * LOADING_VERBS.length)];
const verbListeners = new Set();
let verbInterval = null;
let verbDelay = null;
let verbUsers = 0;

function useLoadingVerb(active) {
  const [verb, setVerb] = useState(currentVerb);

  useEffect(() => {
    if (!active) return;
    verbListeners.add(setVerb);
    setVerb(currentVerb);
    verbUsers++;
    if (verbUsers === 1 && !verbInterval && !verbDelay) {
      verbDelay = setTimeout(() => {
        verbDelay = null;
        verbInterval = setInterval(() => {
          let next = currentVerb;
          while (next === currentVerb) {
            next = LOADING_VERBS[Math.floor(Math.random() * LOADING_VERBS.length)];
          }
          currentVerb = next;
          verbListeners.forEach((fn) => fn(currentVerb));
        }, 1400);
      }, 700);
    }
    return () => {
      verbListeners.delete(setVerb);
      verbUsers--;
      if (verbUsers === 0) {
        clearTimeout(verbDelay);
        clearInterval(verbInterval);
        verbDelay = null;
        verbInterval = null;
      }
    };
  }, [active]);

  return verb;
}

const getEpIdFromObj = (ep) => ep?.id?.match(/ep=(\d+)/)?.[1];

function useWatchData(animeId, initialEp) {
  const [error, setError] = useState(null);
  const [buffering, setBuffering] = useState(true);
  const [serverLoading, setServerLoading] = useState(true);
  const [streamInfo, setStreamInfo] = useState(null);
  const [animeInfo, setAnimeInfo] = useState(null);
  const [episodes, setEpisodes] = useState(null);
  const [animeInfoLoading, setAnimeInfoLoading] = useState(false);
  const [totalEpisodes, setTotalEpisodes] = useState(null);
  const [seasons, setSeasons] = useState(null);
  const [servers, setServers] = useState(null);
  const [episodeId, setEpisodeId] = useState(null);
  const [activeEpisodeNum, setActiveEpisodeNum] = useState(null);
  const [activeServerId, setActiveServerId] = useState(null);
  const [nextEpisodeSchedule, setNextEpisodeSchedule] = useState(null);
  const [iframeUrl, setIframeUrl] = useState(null);
  const [isIframeMode, setIsIframeMode] = useState(false);
  const fetchingServersRef = useRef(false);
  const fetchingStreamRef = useRef(false);

  useEffect(() => {
    setEpisodes(null);
    setEpisodeId(null);
    setActiveEpisodeNum(null);
    setServers(null);
    setActiveServerId(null);
    setStreamInfo(null);
    setBuffering(true);
    setServerLoading(true);
    setError(null);
    setIframeUrl(null);
    setIsIframeMode(false);
    setAnimeInfo(null);
    setSeasons(null);
    setTotalEpisodes(null);
    setAnimeInfoLoading(true);
    fetchingServersRef.current = false;
    fetchingStreamRef.current = false;
  }, [animeId]);

  useEffect(() => {
    (async () => {
      try {
        setAnimeInfoLoading(true);
        const [infoRes, epRes] = await Promise.all([fetchAnimeInfo(animeId, false), fetchEpisodes(animeId)]);
        setAnimeInfo(infoRes?.data || null);
        setSeasons(infoRes?.seasons || infoRes?.data?.seasons || null);
        setEpisodes(epRes?.episodes || null);
        setTotalEpisodes(epRes?.totalEpisodes ?? null);
        const firstEp = epRes?.episodes?.length > 0 ? getEpIdFromObj(epRes.episodes[0]) : '1';
        setEpisodeId(initialEp || firstEp);
      } catch (err) {
        console.error('Error fetching initial watch data:', err);
        setError(err.message || 'An error occurred.');
      } finally {
        setAnimeInfoLoading(false);
      }
    })();
  }, [animeId]);

  useEffect(() => {
    fetchNextSchedule(animeId)
      .then(setNextEpisodeSchedule)
      .catch((err) => console.error('Error fetching next episode schedule:', err));
  }, [animeId]);

  useEffect(() => {
    if (!episodes || !episodeId) {
      setActiveEpisodeNum(null);
      return;
    }
    const found = episodes.find((ep) => getEpIdFromObj(ep) === episodeId);
    const num = found ? found.episode_no : parseInt(episodeId, 10);
    if (activeEpisodeNum !== num) setActiveEpisodeNum(num);
  }, [episodeId, episodes]);

  useEffect(() => {
    if (!episodeId || !episodes || fetchingServersRef.current) return;
    (async () => {
      fetchingServersRef.current = true;
      setServerLoading(true);
      try {
        const raw = await fetchServers(animeId, episodeId);
        const list = [];
        const addGroup = (type) => {
          (raw?.filter((s) => s.type === type) || []).forEach((s, idx) => {
            list.push({
              ...s,
              serverName: `ENMA-${idx + 1}`,
              data_id: `${type}-enma-${idx + 1}`,
              type,
              originalServerName: s.serverName,
            });
          });
        };
        addGroup('sub');
        addGroup('dub');
        addGroup('hsub');

        const savedType = localStorage.getItem('server_type') || 'sub';
        const savedName = localStorage.getItem('server_name') || 'ENMA-1';
        const chosen =
          list.find((s) => s.type === savedType && s.serverName === savedName) ||
          list.find((s) => s.serverName === savedName) ||
          list.find((s) => s.type === savedType && s.serverName === 'ENMA-1') ||
          list.find((s) => s.serverName === 'ENMA-1') ||
          list[0];

        setServers(list);
        setActiveServerId(chosen?.data_id || null);
      } catch (err) {
        console.error('Error fetching servers:', err);
        setError(err.message || 'An error occurred.');
      } finally {
        setServerLoading(false);
        fetchingServersRef.current = false;
      }
    })();
  }, [episodeId, episodes]);

  useEffect(() => {
    if (!episodeId || !activeServerId || !servers || fetchingServersRef.current || fetchingStreamRef.current) {
      return;
    }
    (async () => {
      fetchingStreamRef.current = true;
      setBuffering(true);
      try {
        const srv = servers.find((s) => s.data_id === activeServerId);
        if (!srv) {
          setError('No server found with the activeServerId.');
          return;
        }
        const orig = srv.originalServerName || 'HD-1';
        const res = await fetchStream(animeId, episodeId, orig.toLowerCase(), srv.type.toLowerCase());
        setStreamInfo(res);
        setIframeUrl(res?.streamingLink?.iframe || null);
        setIsIframeMode(true);
      } catch (err) {
        console.error('Error fetching stream info:', err);
        setError(err.message || 'An error occurred.');
      } finally {
        setBuffering(false);
        fetchingStreamRef.current = false;
      }
    })();
  }, [episodeId, activeServerId, servers]);

  return {
    error,
    buffering,
    serverLoading,
    streamInfo,
    animeInfo,
    episodes,
    nextEpisodeSchedule,
    animeInfoLoading,
    totalEpisodes,
    seasons,
    servers,
    episodeId,
    setEpisodeId,
    activeEpisodeNum,
    activeServerId,
    setActiveServerId,
    iframeUrl,
    isIframeMode,
  };
}

function usePlayerPrefs() {
  const [autoPlay, setAutoPlay] = useState(() => readStorage('enma-autoplay', true));
  const [autoSkipIntro, setAutoSkipIntro] = useState(() => readStorage('enma-autoskip', true));
  const [autoSkipOutro, setAutoSkipOutro] = useState(() => readStorage('enma-autoskip-outro', true));
  const [autoNext, setAutoNext] = useState(() => readStorage('enma-autonext', true));

  useEffect(() => localStorage.setItem('enma-autoplay', JSON.stringify(autoPlay)), [autoPlay]);
  useEffect(() => localStorage.setItem('enma-autoskip', JSON.stringify(autoSkipIntro)), [autoSkipIntro]);
  useEffect(() => localStorage.setItem('enma-autoskip-outro', JSON.stringify(autoSkipOutro)), [autoSkipOutro]);
  useEffect(() => localStorage.setItem('enma-autonext', JSON.stringify(autoNext)), [autoNext]);

  return {
    autoPlay,
    setAutoPlay,
    autoSkipIntro,
    setAutoSkipIntro,
    autoSkipOutro,
    setAutoSkipOutro,
    autoNext,
    setAutoNext,
  };
}

function getSkipSpec(serverName, isHsub) {
  const name = String(serverName || '');
  if (/enma-?2$/i.test(name) && !isHsub) {
    return { seekKey: 'startAt', autoPlayKey: 'autoplay', skip: { mode: 'single', key: 'autoSkip' } };
  }
  if ((/enma-?4$/i.test(name) && !isHsub) || (isHsub && /enma-?1$/i.test(name))) {
    return {
      seekKey: 'time',
      autoPlayKey: 'autoPlay',
      skip: { mode: 'split', introKey: 'skipIntro', outroKey: 'skipOutro', format: '10' },
    };
  }
  return { seekKey: 'time', autoPlayKey: 'autoPlay', skip: { mode: 'none' } };
}

function buildPlayerUrl(baseUrl, spec, { seekTime, autoPlay, autoSkipIntro, autoSkipOutro }) {
  if (!baseUrl) return baseUrl;
  const fmt = (val) => (spec.skip.format === '10' ? (val ? '1' : '0') : val ? 'true' : 'false');
  const apply = (set) => {
    if (seekTime != null) set(spec.seekKey, String(seekTime));
    set(spec.autoPlayKey, fmt(autoPlay));
    if (spec.skip.mode === 'single') {
      set(spec.skip.key, fmt(autoSkipIntro || autoSkipOutro));
    } else if (spec.skip.mode === 'split') {
      set(spec.skip.introKey, fmt(autoSkipIntro));
      set(spec.skip.outroKey, fmt(autoSkipOutro));
    }
  };
  try {
    const u = new URL(baseUrl);
    apply((k, v) => u.searchParams.set(k, v));
    return u.toString();
  } catch {
    const qs = [];
    apply((k, v) => qs.push(`${encodeURIComponent(k)}=${encodeURIComponent(v)}`));
    return `${baseUrl}${baseUrl.includes('?') ? '&' : '?'}${qs.join('&')}`;
  }
}

function VideoPlayer({
  autoPlay,
  autoNext,
  autoSkipIntro,
  autoSkipOutro,
  episodeId,
  episodes,
  playNext,
  animeInfo,
  episodeNum,
  iframeUrl,
  isIframeMode,
  buffering,
}) {
  const wrapRef = useRef(null);
  const iframeRef = useRef(null);
  const [iframeLoading, setIframeLoading] = useState(true);
  const [iframeReady, setIframeReady] = useState(false);
  const [reloading, setReloading] = useState(false);
  const verb = useLoadingVerb(!iframeUrl || !iframeReady || iframeLoading);
  const nextTriggeredRef = useRef(false);
  const prevUrlRef = useRef(null);
  const mountedAutoRef = useRef(false);

  const findNextEp = () => {
    if (!episodes?.length || !episodeId) return null;
    const idx = episodes.findIndex((e) => getEpIdFromObj(e) === episodeId);
    if (idx === -1 || idx >= episodes.length - 1) return null;
    return getEpIdFromObj(episodes[idx + 1]);
  };

  useEffect(() => {
    nextTriggeredRef.current = false;
    const ALLOWED = ['https://megaplay.buzz', 'https://tryembed.us.cc', 'https://novuscloud.buzz'];

    const onMsg = (ev) => {
      if (!ALLOWED.includes(ev.origin)) return;
      let payload = ev.data;
      if (typeof payload === 'string') {
        try {
          payload = JSON.parse(payload);
        } catch {
          return;
        }
      }
      let curTime = null;
      let dur = null;
      if (payload.channel === 'megacloud' && payload.event === 'time') {
        curTime = payload.time;
        dur = payload.duration;
      }
      if (payload.type === 'TIME_UPDATE') {
        curTime = payload.currentTime;
        dur = payload.duration;
      }
      if (payload.type === 'NEXT_EPISODE') {
        if (autoNext && !nextTriggeredRef.current) {
          const next = findNextEp();
          if (next) {
            nextTriggeredRef.current = true;
            setTimeout(() => playNext(next), 300);
          }
        }
        return;
      }
      let ended = false;
      if (payload.type === 'PLAYER_EVENT' && payload.data && typeof payload.data === 'object') {
        if (typeof payload.data.currentTime === 'number' && typeof payload.data.duration === 'number') {
          curTime = payload.data.currentTime;
          dur = payload.data.duration;
          ended = payload.data.event === 'ended';
        }
      }
      if (curTime != null && dur != null && animeInfo && episodeId) {
        try {
          const hist = JSON.parse(localStorage.getItem('enma-watchhistory') || '{}');
          const pct = dur > 0 ? Math.round((curTime / dur) * 100) : 0;
          const prev = hist[animeInfo.id] || {};
          const epMap = prev.episodes && typeof prev.episodes === 'object' ? prev.episodes : {};
          epMap[episodeId] = {
            episodeId,
            episodeNum: parseInt(episodeNum, 10) || 1,
            currentTime: curTime,
            duration: dur,
            progress: pct,
            last_watched: Date.now(),
          };
          hist[animeInfo.id] = {
            id: animeInfo.id,
            data_id: animeInfo.data_id || animeInfo.id.split('-').pop(),
            episodeId,
            episodeNum: parseInt(episodeNum, 10) || 1,
            title: animeInfo.title,
            japanese_title: animeInfo.japanese_title || animeInfo.title,
            poster: animeInfo.poster,
            adultContent: animeInfo.adultContent || false,
            currentTime: curTime,
            duration: dur,
            progress: pct,
            last_watched: Date.now(),
            episodes: epMap,
          };
          localStorage.setItem('enma-watchhistory', JSON.stringify(hist));
        } catch (err) {
          console.error('Error saving watch history:', err);
        }
        if (autoNext && !nextTriggeredRef.current && (ended || (dur > 0 && curTime >= dur - 1))) {
          const next = findNextEp();
          if (next) {
            nextTriggeredRef.current = true;
            setTimeout(() => playNext(next), 300);
          }
        }
      }
    };

    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, [animeInfo, episodeId, episodeNum, autoNext, episodes, playNext]);

  const isMegaplay = (iframeUrl || '').includes('megaplay.buzz');
  const skipAny = !!(autoSkipIntro || autoSkipOutro);
  const skipAnyRef = useRef(skipAny);
  skipAnyRef.current = skipAny;

  const sendSkip = (val) => {
    try {
      iframeRef.current?.contentWindow?.postMessage(JSON.stringify({ cmd: 'SKP_DATA', auto: !!val }), '*');
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (!isMegaplay) return;
    const onMsg = (ev) => {
      if (!(ev.origin === 'https://megaplay.buzz' || String(ev.origin).includes('megaplay.buzz'))) return;
      let data = ev.data;
      if (typeof data === 'string') {
        try {
          data = JSON.parse(data);
        } catch {
          return;
        }
      }
      if (data?.event === 'PLAYER_READY') sendSkip(skipAnyRef.current);
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, [isMegaplay, iframeUrl, iframeReady]);

  useEffect(() => {
    if (!isMegaplay || !iframeReady) return;
    sendSkip(skipAny);
    const timers = [
      setTimeout(() => sendSkip(skipAny), 500),
      setTimeout(() => sendSkip(skipAny), 1500),
      setTimeout(() => sendSkip(skipAny), 3000),
    ];
    return () => timers.forEach(clearTimeout);
  }, [isMegaplay, skipAny, iframeReady, iframeUrl]);

  useEffect(() => {
    if (iframeUrl && iframeUrl !== prevUrlRef.current) {
      prevUrlRef.current = iframeUrl;
      setIframeReady(false);
      setIframeLoading(true);
      const t = setTimeout(() => setIframeReady(true), 400);
      return () => clearTimeout(t);
    }
  }, [iframeUrl]);

  useEffect(() => {
    if (!mountedAutoRef.current) {
      mountedAutoRef.current = true;
      return;
    }
    if (iframeUrl && iframeReady) {
      setIframeReady(false);
      setTimeout(() => setIframeReady(true), 100);
    }
  }, [autoPlay]);

  useEffect(() => {
    if (!iframeReady) return;
    const t = setTimeout(() => setIframeLoading(false), 2000);
    return () => clearTimeout(t);
  }, [iframeReady]);

  useEffect(() => {
    if (isIframeMode && iframeUrl && animeInfo && episodeId && episodeNum) {
      const list = JSON.parse(localStorage.getItem('continueWatching')) || [];
      const entry = {
        id: animeInfo.id,
        data_id: animeInfo.data_id,
        episodeId,
        episodeNum,
        adultContent: animeInfo.adultContent,
        poster: animeInfo.poster,
        title: animeInfo.title,
        japanese_title: animeInfo.japanese_title,
        last_watched: Date.now(),
      };
      if (!entry.data_id) return;
      const idx = list.findIndex((it) => it.data_id === entry.data_id);
      if (idx !== -1) list[idx] = entry;
      else list.push(entry);
      localStorage.setItem('continueWatching', JSON.stringify(list));
    }
  }, [isIframeMode, iframeUrl, animeInfo, episodeId, episodeNum]);

  const reloadPlayer = () => {
    setIframeReady(false);
    setIframeLoading(true);
    setReloading(true);
    setTimeout(() => setReloading(false), 700);
    setTimeout(() => setIframeReady(true), 100);
  };

  if (!(isIframeMode || iframeUrl || buffering)) {
    return (
      <div className="w-full h-full relative bg-black">
        <ShaderBackdrop className="absolute inset-0 w-full h-full" />
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-white text-[20px] leading-none font-semibold tracking-[-0.01em]">
            No Video Available
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full relative bg-black" ref={wrapRef}>
      <button
        onClick={reloadPlayer}
        className="absolute top-3 right-3 z-50 group glass w-9 h-9 rounded-full flex items-center justify-center"
        title="Reload player"
        aria-label="Reload video player"
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ transform: reloading ? 'rotate(-360deg)' : 'rotate(0deg)', transition: 'transform 0.6s ease-in-out' }}
          className="text-white/80 group-hover:text-[#1E90FF]"
        >
          <polyline points="23 4 23 10 17 10" />
          <polyline points="1 20 1 14 7 14" />
          <path d="m3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
        </svg>
      </button>

      {(!iframeUrl || !iframeReady || iframeLoading) && (
        <div className="absolute inset-0 pointer-events-none z-20 bg-black">
          <ShaderBackdrop className="absolute inset-0 w-full h-full" />
          <div className="absolute inset-0 flex items-center justify-center gap-3">
            <span
              key={verb}
              className="text-white text-[20px] leading-none font-semibold tracking-[-0.01em] enma-verb-in"
            >
              {verb}
            </span>
            <style>{`
              @keyframes enma-verb-in { from { opacity: 0; transform: translateY(4px) } to { opacity: 1; transform: none } }
              .enma-verb-in { animation: enma-verb-in .3s ease-out }
              @media (prefers-reduced-motion: reduce) { .enma-verb-in { animation: none } }
            `}</style>
            <div className="w-5 h-5 border-[2px] border-white/30 border-t-white rounded-full animate-spin" />
          </div>
        </div>
      )}

      {iframeUrl && iframeReady && (
        <iframe
          ref={iframeRef}
          src={iframeUrl}
          className="w-full h-full border-0 relative z-10"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
          allowFullScreen
          referrerPolicy="origin"
          title="Video Player"
          onLoad={() => setIframeLoading(false)}
        />
      )}
    </div>
  );
}

// --- Comments ---
const TAC_CSS = `
  html, body { background: #000 !important; color: #fff !important; }
  .mantine-Paper-root, .mantine-Card-root {
    background: #000 !important;
    border: 1px solid rgba(255, 255, 255, 0.06) !important;
    border-radius: 12px !important;
    box-shadow: none !important;
  }
  .mantine-Text-root { color: #fff !important; }
  .mantine-Text-root[data-c="dimmed"], .mantine-Text-root[data-dimmed="true"] { color: rgba(255, 255, 255, 0.55) !important; }
  .mantine-Button-root[data-variant="filled"] {
    background: linear-gradient(to bottom, #4FB4FF 0%, #0066E0 100%) !important;
    color: #fff !important;
    border: 1px solid rgba(255, 255, 255, 0.2) !important;
  }
  a { color: #1E90FF !important; }
`.trim();

function CommentsSection({ animeSlug, episodeNumber }) {
  const anilistMatch = animeSlug?.match(/-(\d+)$/);
  const anilistId = anilistMatch ? Number(anilistMatch[1]) : null;
  const ready = !!anilistId;

  useEffect(() => {
    if (!ready || !anilistId || !episodeNumber) return;
    window.theAnimeCommunityConfig = {
      AniList_ID: String(anilistId),
      episodeChapterNumber: String(episodeNumber),
      mediaType: 'anime',
      primaryColor: '#1E90FF',
      backgroundColor: '#000',
      strongTextColor: '#1E90FF',
      primaryTextColor: '#ffffff',
      secondaryTextColor: 'rgba(255,255,255,0.65)',
      dropDownTextColor: '#ffffff',
      iconColor: 'rgba(255,255,255,0.8)',
      accentColor: 'rgba(255,255,255,0.1)',
      removeBorder: 'true',
      customCSS: TAC_CSS,
    };
    if (window.theAnimeCommunity?.reload) {
      window.theAnimeCommunity.reload();
      return;
    }
    const embedSrc = 'https://theanimecommunity.com/embed.js';
    if (document.querySelector(`script[src="${embedSrc}"]`)) return;
    const s = document.createElement('script');
    s.src = embedSrc;
    s.defer = true;
    document.body.appendChild(s);
  }, [ready, anilistId, episodeNumber]);

  useEffect(() => {
    const onMsg = (ev) => {
      if (ev.data?.type === 'TAC-TIMESTAMP-CLICK') {
        window.dispatchEvent(new CustomEvent('tac-timestamp', { detail: { time: ev.data.time } }));
      }
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, []);

  return (
    <div className="comments-section w-full">
      <div className="mb-5">
        <div className="t-cap c-accent mb-1">Community</div>
        <h2 className="t-title2">
          Discussion{episodeNumber && <span className="c-2"> · Episode {episodeNumber}</span>}
        </h2>
      </div>
      {!ready && (
        <div className="card-surface rounded-[20px] p-6">
          <p className="text-white/60 text-sm">No discussion available for this title yet.</p>
        </div>
      )}
      <div
        id="anime-community-comment-section"
        className="w-full"
        style={{ display: ready ? 'block' : 'none' }}
      />
    </div>
  );
}

// --- Mini Player Hook ---
function useMiniPlayer({ theatre, resetKey }) {
  const sentinelRef = useRef(null);
  const wrapRef = useRef(null);
  const [scrolledPast, setScrolledPast] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const posRef = useRef({ x: null, y: null, w: 384 });

  useEffect(() => {
    setDismissed(false);
    posRef.current = { x: null, y: null, w: 384 };
  }, [resetKey]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;
    if (theatre) {
      setScrolledPast(false);
      return;
    }
    const mq = window.matchMedia('(min-width: 1024px)');
    let raf = 0;
    const check = () => {
      raf = 0;
      if (!mq.matches) {
        setScrolledPast(false);
        return;
      }
      const r = sentinel.getBoundingClientRect();
      const passed = -r.top - ((r.width || window.innerWidth * 0.6) * 9) / 16;
      setScrolledPast((prev) => (prev ? passed > 100 : passed >= 300));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(check);
    };
    check();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [theatre, resetKey]);

  const show = scrolledPast && !dismissed;

  const applyPos = () => {
    const el = wrapRef.current;
    if (!el) return;
    const { x, y, w } = posRef.current;
    el.style.setProperty('--mini-w', `${w}px`);
    if (x != null && y != null) {
      el.style.setProperty('--mini-x', `${x}px`);
      el.style.setProperty('--mini-y', `${y}px`);
      el.classList.add('is-placed');
    } else {
      el.classList.remove('is-placed');
    }
  };

  useEffect(() => {
    if (show) applyPos();
  }, [show]);

  const prevShowRef = useRef(show);
  const prevRectRef = useRef(null);
  if (prevShowRef.current !== show && wrapRef.current) {
    prevRectRef.current = wrapRef.current.getBoundingClientRect();
  }

  useLayoutEffect(() => {
    const el = wrapRef.current;
    const oldRect = prevRectRef.current;
    const wasShown = prevShowRef.current;
    prevShowRef.current = show;
    if (!el || !oldRect || wasShown === show) return;
    const newRect = el.getBoundingClientRect();
    const sx = oldRect.width / newRect.width;
    const sy = oldRect.height / newRect.height;
    if (!isFinite(sx) || !isFinite(sy) || !sx || !sy) return;
    el.classList.remove('flip');
    el.style.transformOrigin = 'top left';
    el.style.transform = `translate(${oldRect.left - newRect.left}px, ${oldRect.top - newRect.top}px) scale(${sx}, ${sy})`;
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        if (wrapRef.current) {
          wrapRef.current.classList.add('flip');
          wrapRef.current.style.transform = '';
        }
      })
    );
    const t = setTimeout(() => {
      if (wrapRef.current) {
        wrapRef.current.classList.remove('flip');
        wrapRef.current.style.transformOrigin = '';
      }
    }, 380);
    return () => clearTimeout(t);
  }, [show]);

  const gesture = (kind, ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    const el = wrapRef.current;
    if (!el) return;
    if (posRef.current.x == null || posRef.current.y == null) {
      const r = el.getBoundingClientRect();
      posRef.current = { x: r.left, y: r.top, w: r.width };
    }
    const start = { ...posRef.current };
    const sx = ev.clientX;
    const sy = ev.clientY;
    el.dataset.gesturing = '1';
    let raf = 0;

    const onMove = (e) => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const dx = e.clientX - sx;
        const dy = e.clientY - sy;
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        if (kind === 'drag') {
          const h = (start.w * 9) / 16;
          posRef.current = {
            x: Math.max(32, Math.min(vw - start.w - 32, start.x + dx)),
            y: Math.max(32, Math.min(vh - h - 32, start.y + dy)),
            w: start.w,
          };
        } else {
          const w = Math.max(240, Math.min(720, start.w - dx));
          const h = (w * 9) / 16;
          posRef.current = {
            x: Math.max(32, Math.min(vw - w - 32, start.x - (w - start.w))),
            y: Math.max(32, Math.min(vh - h - 32, start.y)),
            w,
          };
        }
        applyPos();
      });
    };

    const onUp = () => {
      if (raf) cancelAnimationFrame(raf);
      delete el.dataset.gesturing;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  return { sentinelRef, wrapRef, show, dismiss: () => setDismissed(true), gesture };
}

function getEpProgressMap(animeId) {
  try {
    const entry = JSON.parse(localStorage.getItem('enma-watchhistory') || '{}')[animeId];
    const map = {};
    if (entry?.episodes) {
      Object.values(entry.episodes).forEach((ep) => {
        if (ep?.episodeId) map[ep.episodeId] = ep.progress || 0;
      });
    }
    if (entry?.episodeId && !(entry.episodeId in map)) {
      map[entry.episodeId] = entry.progress || 0;
    }
    return map;
  } catch {
    return {};
  }
}

function NextEpisodeCountdown({ at }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);

  const diff = new Date(at).getTime() - now;
  if (!(diff > 0)) return null;
  const d = Math.floor(diff / 86400000);
  const h = Math.floor((diff % 86400000) / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);

  return (
    <div
      className="mx-3 mb-3 rounded-[14px] px-4 py-3 flex items-center justify-between"
      style={{ background: 'rgba(30, 144, 255,.12)' }}
    >
      <span className="t-sub font-semibold c-accent">Next episode</span>
      <span className="t-sub tabular font-semibold">
        {d > 0 && `${d}d `}
        {h}h {m}m
      </span>
    </div>
  );
}

function EpisodesPanel({ animeId, episodes, current, onPick, nextAt, total }) {
  const getTitle = useTitle();
  const [view, setView] = useState('list');
  const userToggledRef = useRef(false);

  useEffect(() => {
    if (!userToggledRef.current && episodes?.length) {
      setView(episodes.length > 40 || (episodes.length > 12 && window.innerWidth < 760) ? 'grid' : 'list');
    }
  }, [episodes?.length]);

  const [filter, setFilter] = useState('');
  const pageSize = 100;
  const currentIdx = Math.max(0, episodes?.findIndex((e) => getEpIdFromObj(e) === current) ?? 0);
  const [rangePage, setRangePage] = useState(Math.floor(currentIdx / pageSize));
  const [progressMap, setProgressMap] = useState({});
  const listRef = useRef(null);

  useEffect(() => setRangePage(Math.floor(currentIdx / pageSize)), [currentIdx]);

  useEffect(() => {
    setProgressMap(getEpProgressMap(animeId));
    const timer = setInterval(() => setProgressMap(getEpProgressMap(animeId)), 10000);
    return () => clearInterval(timer);
  }, [animeId, current]);

  useEffect(() => {
    const el = listRef.current;
    const onEl = el?.querySelector('.is-on');
    if (onEl) el.scrollTop = onEl.offsetTop - (el.clientHeight - onEl.clientHeight) / 2;
  }, [current, view, rangePage]);

  if (!episodes) {
    return (
      <div className="ep-panel glass p-4 gap-2">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="sk" style={{ height: 44 }} />
        ))}
      </div>
    );
  }

  const totalPages = Math.ceil(episodes.length / pageSize);
  const numQuery = Number(filter);
  const shown = filter.trim()
    ? episodes.filter(
        (ep) =>
          String(ep.episode_no) === filter.trim() ||
          (!numQuery && getTitle(ep).toLowerCase().includes(filter.toLowerCase()))
      )
    : episodes.slice(rangePage * pageSize, rangePage * pageSize + pageSize);

  return (
    <aside className="ep-panel glass">
      <div className="p-4 pb-3 flex items-center justify-between gap-3">
        <div>
          <h2 className="t-title3">Episodes</h2>
          <div className="t-foot c-2">{total ?? episodes.length} total</div>
        </div>
        <SegmentedControl
          id="epview"
          value={view}
          onChange={(v) => {
            userToggledRef.current = true;
            setView(v);
          }}
          options={[
            { value: 'list', label: <List size={15} /> },
            { value: 'grid', label: <LayoutGrid size={15} /> },
          ]}
        />
      </div>

      <div className="px-4 pb-3 flex gap-2">
        <label className="flex-1 flex items-center gap-2 h-10 px-3 rounded-[11px] bg-white/[0.07]">
          <Search size={15} className="c-3" />
          <input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Find episode"
            className="bg-transparent flex-1 min-w-0 t-sub"
            aria-label="Find episode"
          />
          {filter && (
            <button onClick={() => setFilter('')} aria-label="Clear">
              <X size={14} className="c-2" />
            </button>
          )}
        </label>
        {totalPages > 1 && !filter && (
          <select
            value={rangePage}
            onChange={(e) => setRangePage(Number(e.target.value))}
            className="h-10 px-3 rounded-[11px] bg-white/[0.07] t-sub font-semibold"
            aria-label="Episode range"
          >
            {Array.from({ length: totalPages }, (_, i) => (
              <option key={i} value={i} className="bg-black">
                {i * pageSize + 1}–{Math.min(episodes.length, (i + 1) * pageSize)}
              </option>
            ))}
          </select>
        )}
      </div>

      {nextAt && <NextEpisodeCountdown at={nextAt} />}

      <div ref={listRef} className="overflow-y-auto px-2 pb-3 flex-1 relative">
        {view === 'grid' ? (
          <div className="ep-grid px-2">
            {shown.map((ep) => {
              const epId = getEpIdFromObj(ep);
              const pct = progressMap[epId] || 0;
              const active = epId === current;
              return (
                <button
                  key={ep.id}
                  title={getTitle(ep)}
                  onClick={() => onPick(epId)}
                  className={`ep-cell ${active ? 'is-on' : ''} ${ep.filler ? 'is-filler' : ''} ${
                    pct >= 90 ? 'is-watched' : ''
                  }`}
                >
                  {ep.episode_no}
                  {pct > 0 && pct < 90 && !active && <i style={{ width: `${pct}%` }} />}
                </button>
              );
            })}
          </div>
        ) : (
          shown.map((ep) => {
            const epId = getEpIdFromObj(ep);
            const pct = progressMap[epId] || 0;
            const active = epId === current;
            return (
              <button
                key={ep.id}
                onClick={() => onPick(epId)}
                className={`ep-row ${active ? 'is-on' : ''}`}
              >
                <span className="ep-num">{ep.episode_no}</span>
                <span className="min-w-0">
                  <span className={`t-sub font-semibold clamp-1 ${pct >= 90 && !active ? 'c-3' : ''}`}>
                    {getTitle(ep) || `Episode ${ep.episode_no}`}
                  </span>
                  {pct > 0 && pct < 90 && (
                    <span className="bar mt-1.5 block" style={{ height: 3 }}>
                      <i style={{ width: `${pct}%`, background: 'var(--accent)' }} />
                    </span>
                  )}
                </span>
                <span className="flex items-center gap-1.5">
                  {ep.filler && (
                    <span
                      className="chip"
                      style={{ height: 20, fontSize: 10.5, color: '#ffd60a', background: 'rgba(255,214,10,.14)' }}
                    >
                      Filler
                    </span>
                  )}
                  {pct >= 90 && !active && <Check size={15} className="text-[var(--green)]" />}
                </span>
              </button>
            );
          })
        )}
        {shown.length === 0 && <p className="t-sub c-2 text-center py-8">No matching episodes.</p>}
      </div>
    </aside>
  );
}

const SERVER_TYPES = { sub: 'Subtitled', dub: 'Dubbed', hsub: 'Hard Sub' };

function ServerPicker({ servers, activeId, onPick, loading }) {
  if (loading && !servers) {
    return <div className="sk mt-4" style={{ height: 96, borderRadius: 20 }} />;
  }
  if (!servers?.length) return null;

  const groups = ['sub', 'dub', 'hsub']
    .map((type) => [type, servers.filter((s) => s.type === type)])
    .filter(([, list]) => list.length);

  return (
    <div className="servers card-surface rounded-[20px] p-4 mt-4 flex flex-col gap-3">
      {groups.map(([type, list]) => (
        <div key={type} className="flex flex-wrap items-center gap-3">
          <span className="t-cap c-2 w-[86px] shrink-0">{SERVER_TYPES[type]}</span>
          <div className="server-row flex flex-wrap gap-2">
            {list.map((s) => {
              const active = s.data_id === activeId;
              return (
                <button
                  key={s.data_id}
                  onClick={() => {
                    localStorage.setItem('server_name', s.serverName);
                    localStorage.setItem('server_type', s.type);
                    onPick(s.data_id);
                  }}
                  className={`btn btn-sm ${active ? 'btn-primary' : 'btn-fill'}`}
                >
                  {s.serverName.replace('ENMA-', 'Server ')}
                </button>
              );
            })}
          </div>
        </div>
      ))}
      <p className="t-foot c-3">If playback stalls, switch to another server.</p>
    </div>
  );
}

export default function WatchPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const getTitle = useTitle();
  const { id } = useParams();
  const initialEp = new URLSearchParams(location.search).get('ep');
  const firstReplaceRef = useRef(true);

  const {
    autoPlay,
    setAutoPlay,
    autoSkipIntro,
    setAutoSkipIntro,
    autoSkipOutro,
    setAutoSkipOutro,
    autoNext,
    setAutoNext,
  } = usePlayerPrefs();

  const {
    buffering,
    streamInfo,
    animeInfo,
    episodes,
    nextEpisodeSchedule,
    totalEpisodes,
    seasons,
    episodeId,
    setEpisodeId,
    activeEpisodeNum,
    activeServerId,
    setActiveServerId,
    servers,
    serverLoading,
    iframeUrl,
    isIframeMode,
  } = useWatchData(id, initialEp);

  const [seekTime, setSeekTime] = useState(null);
  const [theatre, setTheatre] = useState(false);
  const mini = useMiniPlayer({ theatre, resetKey: `${id}:${episodeId}` });

  useAmbient(animeInfo ? proxyImage(animeInfo.poster) : null);

  const currentServer = servers?.find((s) => s.data_id === activeServerId);
  const isHsub = currentServer?.type === 'hsub';
  const skipSpec = getSkipSpec(currentServer?.serverName, isHsub);
  const resolvedUrl = buildPlayerUrl(iframeUrl, skipSpec, {
    seekTime,
    autoPlay,
    autoSkipIntro,
    autoSkipOutro,
  });

  const serverName = String(currentServer?.serverName || '');
  const splitSkipToggles = (isHsub && /enma-?1$/i.test(serverName)) || (!isHsub && /enma-?4$/i.test(serverName));

  useEffect(() => {
    const onKey = (e) => {
      const tag = (e.target?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || e.target?.isContentEditable) return;
      if (e.key === 't' || e.key === 'T') setTheatre((t) => !t);
      else if (e.key === 'Escape') setTheatre(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    setSeekTime(null);
  }, [episodeId, activeServerId, id]);

  useEffect(() => {
    const onTs = (e) => {
      const sec = Math.floor(Number(e?.detail?.time));
      if (!Number.isFinite(sec) || sec < 0) return;
      setSeekTime(sec);
      document.querySelector('.screen')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    window.addEventListener('tac-timestamp', onTs);
    return () => window.removeEventListener('tac-timestamp', onTs);
  }, []);

  useEffect(() => {
    if (!episodes?.length) return;
    if (!episodeId || !episodes.some((ep) => ep.id.split('ep=')[1] === episodeId)) {
      const fallback = getEpIdFromObj(episodes[0]);
      if (fallback && fallback !== episodeId) setEpisodeId(fallback);
      return;
    }
    const target = `/watch/${id}?ep=${episodeId}`;
    if (firstReplaceRef.current) {
      navigate(target, { replace: true });
      firstReplaceRef.current = false;
    } else {
      navigate(target);
    }
  }, [episodeId, id, navigate, episodes]);

  useEffect(() => {
    if (totalEpisodes === 0) navigate(`/${id}`);
  }, [totalEpisodes, id, navigate]);

  useEffect(() => {
    if (!animeInfo) return;
    document.title = `Watch ${animeInfo.title} English Sub/Dub online Free on ${SITE_NAME}`;
    return () => {
      document.title = `${SITE_NAME} | Free anime streaming platform`;
    };
  }, [animeInfo]);

  const currentIdx = useMemo(
    () => episodes?.findIndex((ep) => getEpIdFromObj(ep) === episodeId) ?? -1,
    [episodes, episodeId]
  );
  const currentEpObj = currentIdx >= 0 ? episodes[currentIdx] : null;
  const pickAt = (idx) => {
    const epId = getEpIdFromObj(episodes?.[idx]);
    if (epId) setEpisodeId(epId);
  };

  const { episodes: dlEpisodes } = useDownloadLinks(animeInfo?.anilistId);
  const dlLink = dlEpisodes.find((ep) => ep.number === Number(activeEpisodeNum))?.[
    currentServer?.type === 'dub' ? 'dub' : 'sub'
  ];

  return (
    <div className={`watch-page page pt-[92px] ${theatre ? 'is-theatre-page' : ''}`}>
      <SEOWatch anime={animeInfo} episode={{ number: activeEpisodeNum, id: episodeId }} />
      <div className={`cinema ${theatre ? 'is-theatre' : ''}`}>
        <div className="w-main min-w-0">
          <div className="screen">
            {animeInfo && (
              <div className="screen-glow" aria-hidden="true">
                <img src={proxyImage(animeInfo.poster)} alt="" />
              </div>
            )}
            <div ref={mini.sentinelRef} aria-hidden="true" className="w-full h-0" />
            <div className="screen-frame">
              <div className="screen-slot">
                <div ref={mini.wrapRef} className={`mini-wrap ${mini.show ? 'is-mini' : ''}`}>
                  <div className="mini-video w-full h-full relative bg-black">
                    <VideoPlayer
                      autoSkipIntro={autoSkipIntro}
                      autoSkipOutro={autoSkipOutro}
                      autoPlay={autoPlay}
                      autoNext={autoNext}
                      episodeId={episodeId}
                      episodes={episodes}
                      playNext={(ep) => setEpisodeId(ep)}
                      animeInfo={animeInfo}
                      episodeNum={activeEpisodeNum}
                      iframeUrl={resolvedUrl}
                      isIframeMode={isIframeMode}
                      buffering={buffering}
                    />
                    {!buffering && !streamInfo && (
                      <div className="absolute inset-0 grid place-items-center pointer-events-none z-30">
                        <div className="glass rounded-[20px] px-6 py-5 text-center max-w-xs">
                          <div className="t-headline">Server unavailable</div>
                          <p className="t-sub c-2 mt-1">
                            {servers ? 'Try a different server or reload.' : 'Streaming is down. Try again later.'}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                  {mini.show && (
                    <>
                      <div
                        onPointerDown={(e) => mini.gesture('drag', e)}
                        className="mini-drag"
                        aria-label="Drag mini player"
                      />
                      <button
                        type="button"
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={mini.dismiss}
                        aria-label="Close mini player"
                        className="mini-close glass"
                      >
                        <X size={14} />
                      </button>
                      <div
                        onPointerDown={(e) => mini.gesture('resize', e)}
                        className="mini-resize"
                        aria-label="Resize mini player"
                      />
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="w-meta flex flex-wrap items-start justify-between gap-4 mt-5">
            <div className="min-w-0 flex-1">
              {animeInfo ? (
                <Link to={`/${id}`} className="t-cap c-accent hover:underline">
                  {getTitle(animeInfo)}
                </Link>
              ) : (
                <div className="sk" style={{ height: 12, width: 160 }} />
              )}
              <h1 className="w-title t-title1 mt-1 clamp-2">
                {activeEpisodeNum ? `Episode ${activeEpisodeNum}` : 'Loading…'}
                {currentEpObj &&
                  getTitle(currentEpObj) &&
                  getTitle(currentEpObj) !== `Episode ${activeEpisodeNum}` && (
                    <span className="c-2 font-semibold"> · {getTitle(currentEpObj)}</span>
                  )}
              </h1>
            </div>
            <div className="flex items-center gap-2">
              <button
                className="btn btn-fill btn-icon"
                disabled={currentIdx <= 0}
                onClick={() => pickAt(currentIdx - 1)}
                aria-label="Previous episode"
              >
                <ChevronLeft size={20} />
              </button>
              <button
                className="btn btn-fill w-next"
                disabled={!episodes || currentIdx >= episodes.length - 1}
                onClick={() => pickAt(currentIdx + 1)}
                aria-label="Next episode"
              >
                <span className="max-[760px]:hidden">Next</span>
                <ChevronRight size={18} />
              </button>
              {dlLink && (
                <a
                  href={dlLink.page}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-fill btn-icon"
                  aria-label="Download episode"
                  title="Download"
                >
                  <Download size={18} />
                </a>
              )}
              <button
                className="btn btn-fill btn-icon max-[1100px]:hidden"
                onClick={() => setTheatre((t) => !t)}
                aria-label={theatre ? 'Exit theatre (T)' : 'Theatre mode (T)'}
                title="Theatre (T)"
              >
                {theatre ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
              </button>
            </div>
          </div>

          <div className="w-toggles no-scrollbar flex flex-wrap gap-x-7 gap-y-4 mt-5">
            <Switch label="Autoplay" checked={autoPlay} onChange={(v) => setAutoPlay(() => v)} />
            <Switch label="Auto next" checked={autoNext} onChange={(v) => setAutoNext(() => v)} />
            {splitSkipToggles ? (
              <>
                <Switch label="Skip intro" checked={autoSkipIntro} onChange={(v) => setAutoSkipIntro(() => v)} />
                <Switch label="Skip outro" checked={autoSkipOutro} onChange={(v) => setAutoSkipOutro(() => v)} />
              </>
            ) : (
              <Switch
                label="Auto skip"
                checked={autoSkipIntro || autoSkipOutro}
                onChange={(v) => {
                  setAutoSkipIntro(() => v);
                  setAutoSkipOutro(() => v);
                }}
              />
            )}
          </div>

          <div className="w-servers theatre-dim">
            <ServerPicker
              servers={servers}
              activeId={activeServerId}
              onPick={setActiveServerId}
              loading={serverLoading}
            />
          </div>
        </div>

        <EpisodesPanel
          animeId={id}
          episodes={episodes}
          current={episodeId}
          onPick={setEpisodeId}
          nextAt={nextEpisodeSchedule?.nextEpisodeSchedule}
          total={totalEpisodes}
        />
      </div>

      <div className="theatre-dim -mx-[var(--gutter)]">
        <SeasonsRow seasons={seasons} currentId={id} />
        {animeInfo && <CastShelf cast={animeInfo.charactersVoiceActors} animeId={id} />}
        <section className="page mt-12">
          {id && activeEpisodeNum ? (
            <CommentsSection animeSlug={id} episodeNumber={activeEpisodeNum} />
          ) : (
            <div className="grid place-items-center h-24">
              <Spinner />
            </div>
          )}
        </section>
        {animeInfo && <PosterShelf title="You Might Also Like" items={animeInfo.recommended_data} />}
        {animeInfo && <PosterShelf title="Related" items={animeInfo.related_data} />}
      </div>
    </div>
  );
}
