import React, { useEffect, useRef, useState } from 'react';
import useParallax from '../../hooks/useParallax';
import { cachedWeather, describeSky, loadWeather, mixHex, portlandClock } from '../../data/portlandSky';
import SkyPreviewControls, { showSkyPreview } from './SkyPreviewControls';

// Decorative About-section illustration (drawn as inline SVG). Animations live
// in index.css. The sky follows Portland's real time and weather, and the
// mountains shift with the cursor; the cities and the I-5 drive stay put.

const STARS = Array.from({ length: 46 }, (_, i) => ({
  x: (i * 137.5 + 23) % 600,
  y: 8 + ((i * 61.8) % 150),
  r: i % 7 === 0 ? 1.3 : 0.7,
}));

// Clouds appear in this order as cover increases.
const CLOUDS = [
  { x: 330, y: 62, s: 1 },
  { x: 60, y: 96, s: 0.8 },
  { x: 505, y: 82, s: 0.9 },
  { x: 210, y: 46, s: 1.15 },
  { x: 415, y: 34, s: 1.25 },
  { x: 95, y: 40, s: 1.2 },
];

const DROPS = Array.from({ length: 54 }, (_, i) => ({
  x: (i * 97.3) % 700,
  y: (i * 211.7) % 340,
}));

const Moon = ({ x, y, phase, opacity }) => {
  // The lit edge is a half circle; the terminator is an ellipse that narrows
  // toward the quarters. Waxing moons are lit on the right.
  const r = 13;
  const waxing = phase < 0.5;
  const k = Math.cos(phase * 2 * Math.PI);
  const outer = waxing ? 1 : 0;
  const inner = (k > 0) === waxing ? 0 : 1;
  return (
    <g transform={`translate(${x} ${y})`} opacity={opacity}>
      <circle r={r} fill="#8fa0bd" opacity="0.22" />
      <path
        d={`M0 ${-r} A${r} ${r} 0 0 ${outer} 0 ${r} A${Math.abs(k) * r} ${r} 0 0 ${inner} 0 ${-r} Z`}
        fill="#f3efdc"
      />
    </g>
  );
};

const Precipitation = ({ kind, intensity }) => {
  const drops = DROPS.slice(0, 18 * intensity);
  // Two stacked copies, so the fall loops without a seam.
  return (
    <g className={`precip precip-${kind}`}>
      {[0, 1].map((copy) => (
        <g key={copy} transform={`translate(${copy * 78} ${copy * -340})`}>
          {drops.map((d) =>
            kind === 'snow' ? (
              <circle key={d.x} cx={d.x} cy={d.y} r="1.8" fill="#ffffff" />
            ) : (
              <path key={d.x} d={`M${d.x} ${d.y} l-3 13`} stroke="#dce8ee" strokeWidth="1.1" />
            )
          )}
        </g>
      ))}
    </g>
  );
};

// The current minute, and the weather once the scene is close to the screen.
const usePortlandNow = (ref) => {
  const [date, setDate] = useState(() => new Date());
  const [weather, setWeather] = useState(cachedWeather);

  useEffect(() => {
    let live = true;
    let near = false;
    const refresh = () =>
      loadWeather().then((latest) => {
        if (live && latest) setWeather(latest);
      });
    const timer = setInterval(() => {
      setDate(new Date());
      if (near) refresh();
    }, 60000);

    let observer;
    if (typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        ([entry]) => {
          near = entry.isIntersecting;
          if (near) refresh();
        },
        { rootMargin: '600px' }
      );
      observer.observe(ref.current);
    }
    return () => {
      live = false;
      clearInterval(timer);
      if (observer) observer.disconnect();
    };
  }, [ref]);

  return { date, weather };
};

const PnwIllustration = () => {
  const ref = useRef(null);
  const real = usePortlandNow(ref);
  const [preview, setPreview] = useState(null);
  const { date, weather } = preview || real;
  useParallax(ref);

  const sky = describeSky(date, weather);
  const windows = mixHex('#f1dcae', '#ffd27a', sky.night);
  const clouds = CLOUDS.slice(0, Math.round(sky.cloud * CLOUDS.length));

  return (
<div ref={ref} className="pnw">
<svg viewBox="0 0 600 340" className="illo-svg" aria-hidden="true" focusable="false">
<defs>
<linearGradient id="pnw-sky" x1="0" y1="0" x2="0" y2="1">
<stop offset="0" stopColor={sky.top}></stop>
<stop offset="0.72" stopColor={sky.low}></stop>
</linearGradient>
</defs>
<rect x="0" y="0" width="600" height="340" fill="url(#pnw-sky)"></rect>
<g className="pnw-layer pnw-layer-sky">
<g opacity={sky.stars} fill="#f3efdc">{STARS.map((s) => <circle key={s.x} cx={s.x} cy={s.y} r={s.r}></circle>)}</g>
<g className="fade" style={{ animationDelay: '0.5s' }}>
<g opacity={sky.sun.opacity} fill={sky.sun.color}><circle cx={sky.sun.x} cy={sky.sun.y} r="34" opacity="0.25"></circle><circle cx={sky.sun.x} cy={sky.sun.y} r="20"></circle></g>
<Moon {...sky.moon} />
</g>
<g className="fade" style={{ animationDelay: '0.5s' }}>
<g className="pnw-clouds" fill={sky.cloudColor} opacity="0.85">
{clouds.map((c) => <path key={c.x} transform={`translate(${c.x} ${c.y}) scale(${c.s})`} d="M-46 12 C-58 12 -58 -3 -44 -4 C-42 -17 -24 -20 -16 -11 C-8 -26 16 -24 19 -8 C32 -14 44 -4 40 3 C52 3 52 12 42 12 Z"></path>)}
</g>
</g>
</g>
<g className="pnw-layer pnw-layer-far">
<g className="slide" style={{ animationDelay: '0s' }}>
<path d="M0 266 L0 252 C40 238 80 206 110 172 L134 132 L148 113 L154 121 L166 100 C174 88 186 80 200 78 C212 77 222 79 230 84 L238 89 L245 92 C262 112 284 140 308 168 C332 196 356 222 384 244 L384 266 L0 266 Z" fill={sky.lit('#c4cfd4')}></path>
<path d="M200 78 C212 77 222 79 230 84 L238 89 L245 92 C262 112 284 140 308 168 C332 196 356 222 384 244 L384 258 L236 258 C224 200 212 130 200 78 Z" fill={sky.lit('#b0bfc5')}></path>
<path d="M102 186 L110 172 L134 132 L148 113 L154 121 L166 100 C174 88 186 80 200 78 C212 77 222 79 230 84 L238 89 L245 92 C262 112 284 140 304 164 L296 160 L292 186 L282 168 L276 198 L266 174 L258 194 L250 172 L242 204 L234 176 L226 192 L218 170 L210 200 L200 174 L192 192 L184 168 L176 196 L168 172 L160 190 L152 166 L142 186 L134 168 L124 188 L116 172 Z" fill={sky.lit('#ffffff')}></path>
<path d="M200 78 C212 77 222 79 230 84 L238 89 L245 92 C262 112 284 140 304 164 L296 160 L292 186 L282 168 L276 198 L266 174 L258 194 L250 172 L242 204 L234 176 L226 192 L218 170 L214 150 C210 125 206 100 200 78 Z" fill={sky.lit('#e1e8eb')}></path>
<g fill={sky.lit('#a7b6bc')}><path d="M194 96 L186 132 L182 166 L190 134 Z"></path><path d="M224 92 L238 130 L250 168 L241 131 Z"></path><path d="M168 108 L158 142 L150 164 L163 141 Z"></path><path d="M210 88 L213 122 L211 150 L217 121 Z"></path><path d="M148 113 L154 121 L150 128 L144 122 Z"></path><path d="M262 124 L276 150 L284 166 L272 148 Z"></path></g>
<path d="M330 258 C356 236 380 212 402 182 C418 160 432 136 444 114 C448 106 451 99 454 92 C457 99 460 104 464 110 C474 128 488 150 504 172 C526 202 552 228 584 258 Z" fill={sky.lit('#cbd5d9')}></path>
<path d="M454 92 C457 99 460 104 464 110 C474 128 488 150 504 172 C526 202 552 228 584 258 L470 258 C466 200 460 140 454 92 Z" fill={sky.lit('#b4c3c8')}></path>
<path d="M424 148 C432 136 438 124 444 114 C448 106 451 99 454 92 C457 99 460 104 464 110 C470 120 476 132 484 144 L478 140 L474 160 L468 142 L463 176 L458 146 L452 182 L448 148 L442 168 L438 146 L432 160 Z" fill={sky.lit('#ffffff')}></path>
<path d="M454 92 C457 99 460 104 464 110 C470 120 476 132 484 144 L478 140 L474 160 L468 142 L463 176 L458 146 C457 128 456 110 454 92 Z" fill={sky.lit('#e1e8eb')}></path>
<path d="M454 92 L452 118 L449 134 M454 92 L458 120 L461 140" stroke={sky.lit('#b4c3c8')} strokeWidth="1.2" fill="none"></path>
</g>
</g>
<rect x="0" y="0" width="600" height="300" fill={sky.low} opacity={sky.haze}></rect>
<g className="pnw-layer pnw-layer-mid">
<path className="slide" style={{ animationDelay: '0.14s' }} d="M0 262 L50 238 L100 248 L160 218 L220 244 L280 228 L330 248 L390 224 L450 242 L520 218 L600 244 L600 340 L0 340 Z" fill={sky.lit('#a8babe')}></path>
</g>
<g className="pnw-layer pnw-layer-near">
<g className="slide" style={{ animationDelay: '0.28s' }}>
<path d="M0 290 L80 271 L170 284 L260 266 L340 284 L430 269 L520 281 L600 268 L600 340 L0 340 Z" fill={sky.lit('#7b9195')}></path>
<g fill={sky.lit('#55696d')}><path d="M262 284 L268 262 L274 284 Z"></path><path d="M276 286 L281 268 L286 286 Z"></path><path d="M300 288 L306 266 L312 288 Z"></path><path d="M318 288 L322 272 L326 288 Z"></path><path d="M340 290 L345 274 L350 290 Z"></path><path d="M356 288 L360 276 L364 288 Z"></path><path d="M14 292 L20 274 L26 292 Z"></path></g>
</g>
</g>
<path className="draw" style={{ animationDelay: '1.9s' }} d="M226 298 C 258 301, 286 286, 312 289 S 356 301, 388 296" pathLength="1" stroke="#3fb950" strokeWidth="2.5" strokeLinecap="round" fill="none"></path>
<g className="drive" style={{ animationDelay: '1.9s' }}>
{/* Blue-gray 2005 Outback. Its rear bumper is at x=0 and its tires touch y=0, the point that follows the road. */}
<path d="M0.6 -2.4 L0.4 -6.4 L1.2 -7.2 L3.2 -10.5 L15.4 -10.6 L20.4 -7.3 L27.6 -6.2 L29.4 -4.9 L29.6 -2.4 Z" fill="#4d6c8b"></path>
<path d="M0.5 -3.9 L29.5 -3.9 L29.6 -1.9 L0.6 -1.9 Z" fill="#b4bab9"></path>
<path d="M2.9 -7.2 L4.5 -9.8 L8.2 -9.8 L8.2 -7.2 Z M8.9 -7.2 L8.9 -9.8 L13 -9.8 L13 -7.2 Z M13.7 -7.2 L13.7 -9.8 L15.1 -9.8 L18.9 -7.2 Z" fill="#1b2530"></path>
<path d="M4.4 -11.2 L14.6 -11.2" stroke="#16191d" strokeWidth="0.6"></path>
<rect x="0.4" y="-6.5" width="1" height="1.8" fill="#c8443a"></rect><rect x="27.4" y="-5.9" width="1.7" height="1.3" fill="#fff3c9"></rect>
<circle cx="6.4" cy="-2.5" r="2.5" fill="#16191d"></circle><circle cx="6.4" cy="-2.5" r="1.1" fill="#d7dee6"></circle>
<circle cx="23.4" cy="-2.5" r="2.5" fill="#16191d"></circle><circle cx="23.4" cy="-2.5" r="1.1" fill="#d7dee6"></circle>
</g>
<rect className="rise" style={{ animationDelay: '1.10s' }} x="92" y="252" width="14" height="48" fill="#3d464e"></rect><rect className="rise" style={{ animationDelay: '1.14s' }} x="108" y="264" width="16" height="36" fill="#3d464e"></rect><path className="rise" style={{ animationDelay: '1.18s' }} d="M176 300 L176 238 L180 238 L184 228 L188 238 L192 238 L192 300 Z" fill="#3d464e"></path><g className="rise" style={{ animationDelay: '1.22s' }}><path d="M195 300 L195 264 L199.5 252 L204 264 L204 300 Z" fill="#3d464e"></path><path d="M198 258 L199.5 252 L201 258 Z" fill="#f7f5ee"></path></g><rect className="rise" style={{ animationDelay: '1.26s' }} x="207" y="274" width="20" height="26" fill="#3d464e"></rect><g className="rise" style={{ animationDelay: '1.30s' }}><g transform="translate(-37 4)"><clipPath id="f5clip"><path d="M173 300 C169 276 166 256 167 241 C168 229 170 223 171 218 L183 211 C186 224 187 240 186 253 C185 270 183 286 181 300 Z"></path></clipPath><path d="M173 300 C169 276 166 256 167 241 C168 229 170 223 171 218 L183 211 C186 224 187 240 186 253 C185 270 183 286 181 300 Z" fill="#2c4656"></path><g clipPath="url(#f5clip)" stroke="#8fb0c2" strokeWidth="0.35" strokeLinejoin="round"><path d="M155 221 L159 208 L163 221 Z" fill="#2b475b"></path><path d="M159 208 L163 221 L167 208 Z" fill="#1f3445"></path><path d="M163 221 L167 208 L171 221 Z" fill="#2b475b"></path><path d="M167 208 L171 221 L175 208 Z" fill="#1f3445"></path><path d="M171 221 L175 208 L179 221 Z" fill="#6890a6"></path><path d="M175 208 L179 221 L183 208 Z" fill="#4a6f85"></path><path d="M179 221 L183 208 L187 221 Z" fill="#6890a6"></path><path d="M183 208 L187 221 L191 208 Z" fill="#4a6f85"></path><path d="M187 221 L191 208 L195 221 Z" fill="#6890a6"></path><path d="M191 208 L195 221 L199 208 Z" fill="#4a6f85"></path><path d="M159 234 L163 221 L167 234 Z" fill="#2b475b"></path><path d="M163 221 L167 234 L171 221 Z" fill="#1f3445"></path><path d="M167 234 L171 221 L175 234 Z" fill="#2b475b"></path><path d="M171 221 L175 234 L179 221 Z" fill="#4a6f85"></path><path d="M175 234 L179 221 L183 234 Z" fill="#6890a6"></path><path d="M179 221 L183 234 L187 221 Z" fill="#4a6f85"></path><path d="M183 234 L187 221 L191 234 Z" fill="#6890a6"></path><path d="M187 221 L191 234 L195 221 Z" fill="#4a6f85"></path><path d="M191 234 L195 221 L199 234 Z" fill="#6890a6"></path><path d="M195 221 L199 234 L203 221 Z" fill="#4a6f85"></path><path d="M155 247 L159 234 L163 247 Z" fill="#2b475b"></path><path d="M159 234 L163 247 L167 234 Z" fill="#1f3445"></path><path d="M163 247 L167 234 L171 247 Z" fill="#2b475b"></path><path d="M167 234 L171 247 L175 234 Z" fill="#1f3445"></path><path d="M171 247 L175 234 L179 247 Z" fill="#2b475b"></path><path d="M175 234 L179 247 L183 234 Z" fill="#4a6f85"></path><path d="M179 247 L183 234 L187 247 Z" fill="#6890a6"></path><path d="M183 234 L187 247 L191 234 Z" fill="#4a6f85"></path><path d="M187 247 L191 234 L195 247 Z" fill="#6890a6"></path><path d="M191 234 L195 247 L199 234 Z" fill="#4a6f85"></path><path d="M159 260 L163 247 L167 260 Z" fill="#2b475b"></path><path d="M163 247 L167 260 L171 247 Z" fill="#1f3445"></path><path d="M167 260 L171 247 L175 260 Z" fill="#2b475b"></path><path d="M171 247 L175 260 L179 247 Z" fill="#1f3445"></path><path d="M175 260 L179 247 L183 260 Z" fill="#6890a6"></path><path d="M179 247 L183 260 L187 247 Z" fill="#4a6f85"></path><path d="M183 260 L187 247 L191 260 Z" fill="#6890a6"></path><path d="M187 247 L191 260 L195 247 Z" fill="#4a6f85"></path><path d="M191 260 L195 247 L199 260 Z" fill="#6890a6"></path><path d="M195 247 L199 260 L203 247 Z" fill="#4a6f85"></path><path d="M155 273 L159 260 L163 273 Z" fill="#2b475b"></path><path d="M159 260 L163 273 L167 260 Z" fill="#1f3445"></path><path d="M163 273 L167 260 L171 273 Z" fill="#2b475b"></path><path d="M167 260 L171 273 L175 260 Z" fill="#1f3445"></path><path d="M171 273 L175 260 L179 273 Z" fill="#2b475b"></path><path d="M175 260 L179 273 L183 260 Z" fill="#4a6f85"></path><path d="M179 273 L183 260 L187 273 Z" fill="#6890a6"></path><path d="M183 260 L187 273 L191 260 Z" fill="#4a6f85"></path><path d="M187 273 L191 260 L195 273 Z" fill="#6890a6"></path><path d="M191 260 L195 273 L199 260 Z" fill="#4a6f85"></path><path d="M159 286 L163 273 L167 286 Z" fill="#2b475b"></path><path d="M163 273 L167 286 L171 273 Z" fill="#1f3445"></path><path d="M167 286 L171 273 L175 286 Z" fill="#2b475b"></path><path d="M171 273 L175 286 L179 273 Z" fill="#1f3445"></path><path d="M175 286 L179 273 L183 286 Z" fill="#2b475b"></path><path d="M179 273 L183 286 L187 273 Z" fill="#4a6f85"></path><path d="M183 286 L187 273 L191 286 Z" fill="#6890a6"></path><path d="M187 273 L191 286 L195 273 Z" fill="#4a6f85"></path><path d="M191 286 L195 273 L199 286 Z" fill="#6890a6"></path><path d="M195 273 L199 286 L203 273 Z" fill="#4a6f85"></path><path d="M155 299 L159 286 L163 299 Z" fill="#2b475b"></path><path d="M159 286 L163 299 L167 286 Z" fill="#1f3445"></path><path d="M163 299 L167 286 L171 299 Z" fill="#2b475b"></path><path d="M167 286 L171 299 L175 286 Z" fill="#1f3445"></path><path d="M171 299 L175 286 L179 299 Z" fill="#2b475b"></path><path d="M175 286 L179 299 L183 286 Z" fill="#1f3445"></path><path d="M179 299 L183 286 L187 299 Z" fill="#6890a6"></path><path d="M183 286 L187 299 L191 286 Z" fill="#4a6f85"></path><path d="M187 299 L191 286 L195 299 Z" fill="#6890a6"></path><path d="M191 286 L195 299 L199 286 Z" fill="#4a6f85"></path><path d="M159 312 L163 299 L167 312 Z" fill="#2b475b"></path><path d="M163 299 L167 312 L171 299 Z" fill="#1f3445"></path><path d="M167 312 L171 299 L175 312 Z" fill="#2b475b"></path><path d="M171 299 L175 312 L179 299 Z" fill="#1f3445"></path><path d="M175 312 L179 299 L183 312 Z" fill="#2b475b"></path><path d="M179 299 L183 312 L187 299 Z" fill="#4a6f85"></path><path d="M183 312 L187 299 L191 312 Z" fill="#6890a6"></path><path d="M187 299 L191 312 L195 299 Z" fill="#4a6f85"></path><path d="M191 312 L195 299 L199 312 Z" fill="#6890a6"></path><path d="M195 299 L199 312 L203 299 Z" fill="#4a6f85"></path></g><path d="M171 218 L183 211" stroke="#a9c3d1" strokeWidth="1.2"></path></g></g><g className="rise" style={{ animationDelay: '1.38s' }}><path d="M151 300 L151 226 L154 226 L154 208 L157 208 L157 196 L160 189 L166 189 L169 196 L169 208 L172 208 L172 226 L175 226 L175 300 Z" fill="#16191d"></path><path d="M163 189 L166 189 L169 196 L169 208 L172 208 L172 226 L175 226 L175 300 L163 300 Z" fill="#2a3037"></path><path d="M157 196 L169 196 M154 208 L172 208 M151 226 L175 226" stroke="#4a545c" strokeWidth="0.7"></path></g>
{/* Space Needle: hourglass tripod, SkyLine level, saucer with halo ring, spire */}
<g className="rise" style={{ animationDelay: '1.00s' }} fill="#16191d">
<rect x="60.8" y="190" width="2.4" height="110" fill="#3d464e"></rect>
<path d="M48.5 300 C53 272 58 246 58.4 218 C58.4 208 56.5 198 53 190 L56 190 C58.8 199 60 208 60 218 C59.8 246 55.8 274 51.8 300 Z"></path>
<path d="M75.5 300 C71 272 66 246 65.6 218 C65.6 208 67.5 198 71 190 L68 190 C65.2 199 64 208 64 218 C64.2 246 68.2 274 72.2 300 Z"></path>
<path d="M57 244 L67 244 M55 260 L69 260" stroke="#16191d" strokeWidth="1"></path>
<path d="M50.5 275.5 L73.5 275.5 L71.8 279 L52.2 279 Z"></path>
<path d="M47 186.4 L77 186.4 L72 191.2 L52 191.2 Z" fill="#3d464e"></path>
<rect x="45" y="184.6" width="34" height="2" rx="1"></rect>
<path d="M49.5 184.8 L52 180.8 L72 180.8 L74.5 184.8 Z"></path>
<path d="M51 181 C55 179.6 58.2 178.8 59 176.2 L65 176.2 C65.8 178.8 69 179.6 73 181 Z"></path>
<path d="M60.2 176.4 L60.6 173.4 L61.4 172.8 L61.8 161 L62.2 161 L62.6 172.8 L63.4 173.4 L63.8 176.4 Z"></path>
</g>
<g className="rise" style={{ animationDelay: '0.95s' }} fill={sky.lit('#24302f')}><circle cx="10" cy="294" r="12"></circle><circle cx="28" cy="297" r="10"></circle><circle cx="84" cy="297" r="9"></circle><circle cx="44" cy="299" r="7"></circle></g>
<g className="fade" style={{ animationDelay: '1.7s' }} fill={windows}><rect x="156" y="236" width="2" height="2"></rect><rect x="166" y="252" width="2" height="2"></rect><rect x="158" y="270" width="2" height="2"></rect><rect x="160" y="214" width="2" height="2"></rect><rect x="168" y="284" width="2" height="2"></rect><rect x="182" y="256" width="2" height="2"></rect><rect x="96" y="268" width="2" height="2"></rect><rect x="53.3" y="182.2" width="2.2" height="1.3"></rect><rect x="57.1" y="182.2" width="2.2" height="1.3"></rect><rect x="60.9" y="182.2" width="2.2" height="1.3"></rect><rect x="64.7" y="182.2" width="2.2" height="1.3"></rect><rect x="68.5" y="182.2" width="2.2" height="1.3"></rect></g>
<g opacity={sky.night} fill={windows}><rect x="96" y="260" width="2" height="2"></rect><rect x="100" y="276" width="2" height="2"></rect><rect x="112" y="272" width="2" height="2"></rect><rect x="118" y="284" width="2" height="2"></rect><rect x="183" y="246" width="2" height="2"></rect><rect x="187" y="270" width="2" height="2"></rect><rect x="156" y="222" width="2" height="2"></rect><rect x="168" y="240" width="2" height="2"></rect><rect x="212" y="282" width="2" height="2"></rect><rect x="219" y="290" width="2" height="2"></rect></g>
<rect className="rise" style={{ animationDelay: '3.05s' }} x="384" y="274" width="14" height="26" fill="#16191d"></rect><g className="rise" style={{ animationDelay: '3.12s' }}><path d="M401 300 L401 250 L414 250 L414 300 Z" fill="#16191d"></path><path d="M400 251 L407.5 234 L415 251 Z" fill="#3a6a86"></path><rect x="407" y="229" width="1.2" height="6" fill="#16191d"></rect></g><rect className="rise" style={{ animationDelay: '3.19s' }} x="418" y="228" width="18" height="72" fill="#16191d"></rect><g className="rise" style={{ animationDelay: '3.26s' }}><path d="M440 300 L440 227 L452 222 L452 300 Z" fill="#cf8378"></path><path d="M452 222 L460 227 L460 300 L452 300 Z" fill="#a95f56"></path></g><rect className="rise" style={{ animationDelay: '3.33s' }} x="464" y="256" width="14" height="44" fill="#16191d"></rect><rect className="rise" style={{ animationDelay: '3.40s' }} x="481" y="266" width="12" height="34" fill="#16191d"></rect><g className="rise" style={{ animationDelay: '3.55s' }}><path d="M538 258.6 L538 292 M543 264.0 L543 292 M548 267.9 L548 292 M553 270.2 L553 292 M558 271.0 L558 292 M563 270.2 L563 292 M568 267.9 L568 292 M573 264.0 L573 292 M578 258.6 L578 292 M520 281 L520 292 M525 281 L525 292" stroke="#4f8a78" strokeWidth="0.7" fill="none"></path><path d="M514 284 Q522 270 532 250 Q558.0 292 584 250 Q593 266 600 274" stroke="#4f8a78" strokeWidth="1.6" fill="none"></path><rect x="512" y="291" width="88" height="3" fill="#4f8a78"></rect><path d="M527.5 300 L527.5 254 L529.5 249 L532 243 L534.5 249 L536.5 254 L536.5 300 Z" fill="#4f8a78"></path><path d="M530.2 292 L530.2 263 L532 258 L533.8 263 L533.8 292 Z" fill="#7b9195"></path><path d="M530.4 272 L533.6 272" stroke="#4f8a78" strokeWidth="1.2"></path><path d="M579.5 300 L579.5 254 L581.5 249 L584 243 L586.5 249 L588.5 254 L588.5 300 Z" fill="#4f8a78"></path><path d="M582.2 292 L582.2 263 L584 258 L585.8 263 L585.8 292 Z" fill="#7b9195"></path><path d="M582.4 272 L585.6 272" stroke="#4f8a78" strokeWidth="1.2"></path><path d="M529.5 249 L532 229 L534.5 249 Z M581.5 249 L584 229 L586.5 249 Z" fill="#4f8a78"></path><circle cx="532" cy="229" r="0.8" fill="#4f8a78"></circle><circle cx="584" cy="229" r="0.8" fill="#4f8a78"></circle></g><rect className="rise" style={{ animationDelay: '3.46s' }} x="496" y="278" width="18" height="22" fill="#16191d"></rect>
<g className="fade" style={{ animationDelay: '3.8s' }} fill={windows}><rect x="422" y="240" width="2" height="2"></rect><rect x="429" y="258" width="2" height="2"></rect><rect x="422" y="276" width="2" height="2"></rect><rect x="468" y="266" width="2" height="2"></rect><rect x="406" y="262" width="2" height="2"></rect></g>
<g className="fade" style={{ animationDelay: '3.8s' }}><g opacity={sky.night} fill={windows}><rect x="388" y="282" width="2" height="2"></rect><rect x="410" y="276" width="2" height="2"></rect><rect x="429" y="236" width="2" height="2"></rect><rect x="425" y="266" width="2" height="2"></rect><rect x="431" y="286" width="2" height="2"></rect><rect x="444" y="240" width="2" height="2"></rect><rect x="448" y="262" width="2" height="2"></rect><rect x="472" y="280" width="2" height="2"></rect><rect x="485" y="274" width="2" height="2"></rect><rect x="502" y="286" width="2" height="2"></rect></g></g>
{sky.precipitation && <Precipitation kind={sky.precipitation} intensity={sky.intensity} />}
<g className="slide" style={{ animationDelay: '0.3s' }}>
<rect x="0" y="300" width="600" height="40" fill="#16191d"></rect>
</g>
<text className="fade illo-mono" style={{ animationDelay: '1.5s', fontSize: 12 }}  x="24" y="325" fill="#d7dee6">SEA · grew up</text>
<text className="fade illo-mono" style={{ animationDelay: '3.7s', fontSize: 12 }}  x="576" y="325" textAnchor="end" fill="#d7dee6">PDX · home, 8 yrs</text>
<text className="fade illo-mono" style={{ animationDelay: '4.0s', fontSize: 12, fontWeight: 700 }}  x="300" y="325" textAnchor="middle" fill="#3fb950">I-5 · 174 mi ✓</text>
</svg>
<p className="pnw-now">
  Portland now: {portlandClock(date)}
  {weather && (
    <>
      , {weather.label}
      {weather.temperature !== null && ` ${Math.round(weather.temperature)}°F`}{' '}
      <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo</a>
    </>
  )}
</p>
{showSkyPreview && <SkyPreviewControls onChange={setPreview} />}
</div>
  );
};

export default PnwIllustration;
