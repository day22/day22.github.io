// Works out what the sky over Portland looks like right now. The sun and moon
// are computed from the clock; only the weather needs the network, and the
// scene falls back to a mostly clear sky if that request fails.

const LAT = 45.52;
const LON = -122.68;
const RAD = Math.PI / 180;
const TIME_ZONE = 'America/Los_Angeles';

const WEATHER_URL =
  `https://api.open-meteo.com/v1/forecast?latitude=${LAT}&longitude=${LON}` +
  '&current=temperature_2m,weather_code,cloud_cover&temperature_unit=fahrenheit';

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const lerp = (a, b, t) => a + (b - a) * t;

/* ---------- Colors ---------- */
const toRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const toHex = (rgb) =>
  `#${rgb.map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('')}`;
const mix = (a, b, t) => toRgb(a).map((v, i) => lerp(v, toRgb(b)[i], t));
export const mixHex = (a, b, t) => toHex(mix(a, b, t));

// Sky and light at different sun elevations, in degrees above the horizon.
const KEYFRAMES = [
  { at: -14, top: '#0d1830', low: '#2b3d5e', light: '#5a6b96' },
  { at: -6, top: '#263a60', low: '#9a7a92', light: '#8587ae' },
  { at: -1, top: '#6484ad', low: '#f2b48a', light: '#d9b8b4' },
  { at: 6, top: '#a9c8de', low: '#f8e3c4', light: '#fff1df' },
  { at: 15, top: '#bcd9ea', low: '#eef1ec', light: '#ffffff' },
];

const atElevation = (elevation, key) => {
  const last = KEYFRAMES.length - 1;
  if (elevation <= KEYFRAMES[0].at) return KEYFRAMES[0][key];
  if (elevation >= KEYFRAMES[last].at) return KEYFRAMES[last][key];
  const i = KEYFRAMES.findIndex((k) => k.at > elevation);
  const [a, b] = [KEYFRAMES[i - 1], KEYFRAMES[i]];
  return mixHex(a[key], b[key], (elevation - a.at) / (b.at - a.at));
};

/* ---------- Sun and moon ---------- */
// Low-precision solar position (good to a fraction of a degree).
export const sunPosition = (date) => {
  const days = date.getTime() / 86400000 - 10957.5; // since J2000
  const meanLon = 280.46 + 0.9856474 * days;
  const anomaly = (357.528 + 0.9856003 * days) * RAD;
  const eclipticLon = (meanLon + 1.915 * Math.sin(anomaly) + 0.02 * Math.sin(2 * anomaly)) * RAD;
  const tilt = 23.439 * RAD;
  const declination = Math.asin(Math.sin(tilt) * Math.sin(eclipticLon));
  const rightAscension = Math.atan2(Math.cos(tilt) * Math.sin(eclipticLon), Math.cos(eclipticLon));
  const sidereal = (280.46062 + 360.98564737 * days + LON) * RAD;
  let hourAngle = (sidereal - rightAscension) % (2 * Math.PI);
  if (hourAngle > Math.PI) hourAngle -= 2 * Math.PI;
  if (hourAngle < -Math.PI) hourAngle += 2 * Math.PI;
  const lat = LAT * RAD;
  const elevation =
    Math.asin(
      Math.sin(lat) * Math.sin(declination) +
        Math.cos(lat) * Math.cos(declination) * Math.cos(hourAngle)
    ) / RAD;
  // Hour angle of sunset, so the arc spans the frame in any season.
  const sunset = Math.acos(clamp(-Math.tan(lat) * Math.tan(declination), -1, 1));
  return { elevation, hourAngle, sunset };
};

// 0 is a new moon, 0.5 is full.
const moonPhase = (date) => {
  const phase = ((date.getTime() / 86400000 - 10962.76) / 29.530588) % 1;
  return phase < 0 ? phase + 1 : phase;
};

/* ---------- Weather ---------- */
const describe = (code) => {
  if (code === 0) return ['clear', 0, 'clear'];
  if (code === 1) return ['clear', 0, 'mostly clear'];
  if (code === 2) return ['clouds', 0, 'partly cloudy'];
  if (code === 3) return ['clouds', 0, 'overcast'];
  if (code <= 48) return ['fog', 0, 'fog'];
  if (code <= 57) return ['rain', 1, 'drizzle'];
  if (code === 61 || code === 66 || code === 80) return ['rain', 1, 'light rain'];
  if (code === 65 || code === 67 || code === 82) return ['rain', 3, 'heavy rain'];
  if (code <= 67 || code === 81) return ['rain', 2, 'rain'];
  if (code === 75 || code === 86) return ['snow', 3, 'heavy snow'];
  if (code <= 86) return ['snow', 2, 'snow'];
  return ['rain', 3, 'thunderstorms'];
};

export const toWeather = ({ code, cloudCover, temperature }) => {
  const [kind, intensity, label] = describe(code);
  return { kind, intensity, label, cloud: clamp(cloudCover / 100, 0, 1), temperature };
};

const FALLBACK_WEATHER = { kind: 'clear', intensity: 0, label: '', cloud: 0.25, temperature: null };

// Shared across Replay remounts, so replaying the scene never refetches.
const MAX_AGE = 15 * 60 * 1000;
let cached = null;

export const cachedWeather = () => (cached ? cached.weather : null);

export const loadWeather = async () => {
  if (cached && Date.now() - cached.at < MAX_AGE) return cached.weather;
  if (typeof fetch !== 'function') return null;
  try {
    const response = await fetch(WEATHER_URL);
    if (!response.ok) return null;
    const { current } = await response.json();
    const weather = toWeather({
      code: current.weather_code,
      cloudCover: current.cloud_cover,
      temperature: current.temperature_2m,
    });
    cached = { at: Date.now(), weather };
    return weather;
  } catch {
    return null;
  }
};

/* ---------- The scene ---------- */
const HORIZON_Y = 222;

const arcPoint = (progress, height) => ({
  x: 300 + progress * 262,
  y: HORIZON_Y - height * 178,
});

export const describeSky = (date, weather) => {
  const sky = weather || FALLBACK_WEATHER;
  const { elevation, hourAngle, sunset } = sunPosition(date);
  const daylight = clamp((elevation + 8) / 16, 0, 1);
  const gray = sky.kind === 'fog' ? 0.9 : Math.pow(sky.cloud, 1.6) * 0.88;
  const wet = sky.kind === 'rain' || sky.kind === 'snow';

  const cloudTop = mixHex('#1b2433', wet ? '#a9b5bb' : '#c6cfd2', daylight);
  const cloudLow = mixHex('#2f3b4d', wet ? '#cdd4d5' : '#e6e9e5', daylight);
  const light = toRgb(mixHex(atElevation(elevation, 'light'), mixHex('#66718c', '#e9eef0', daylight), gray * 0.7));

  const nightLength = Math.PI - sunset;
  const fromMidnight = hourAngle > 0 ? hourAngle - Math.PI : hourAngle + Math.PI;
  const moonProgress = clamp(fromMidnight / nightLength, -1, 1);

  return {
    top: mixHex(atElevation(elevation, 'top'), cloudTop, gray),
    low: mixHex(atElevation(elevation, 'low'), cloudLow, gray),
    // Tints a daytime color by the current light.
    lit: (hex) => toHex(toRgb(hex).map((v, i) => (v * light[i]) / 255)),
    night: 1 - daylight,
    sun: {
      ...arcPoint(hourAngle / sunset, elevation / 68),
      color: mixHex('#f4a261', '#f6d98f', clamp(elevation / 20, 0, 1)),
      opacity: elevation > -4 ? 1 - gray * 0.95 : 0,
    },
    moon: {
      ...arcPoint(moonProgress, 0.92 * Math.cos((moonProgress * Math.PI) / 2)),
      phase: moonPhase(date),
      opacity: elevation < -2 ? clamp((-2 - elevation) / 6, 0, 1) * (1 - gray * 0.9) : 0,
    },
    stars: clamp((-6 - elevation) / 8, 0, 1) * (1 - gray),
    cloud: sky.cloud,
    cloudColor: mixHex('#3a475c', wet ? '#dfe4e5' : '#ffffff', daylight),
    // How much of the mountains the weather hides.
    haze: sky.kind === 'fog' ? 0.72 : wet ? 0.18 + sky.intensity * 0.1 : gray * 0.18,
    precipitation: wet ? sky.kind : null,
    intensity: sky.intensity,
  };
};

export const portlandClock = (date) =>
  new Intl.DateTimeFormat('en-US', {
    timeZone: TIME_ZONE,
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);

export const portlandMinutes = (date) => {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: TIME_ZONE,
    hour: 'numeric',
    minute: 'numeric',
    hourCycle: 'h23',
  }).formatToParts(date);
  const get = (type) => Number(parts.find((p) => p.type === type).value);
  return get('hour') * 60 + get('minute');
};
