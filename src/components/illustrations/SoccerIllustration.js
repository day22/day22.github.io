import React from 'react';

// Decorative About-section illustration (drawn as inline SVG). Animations live in index.css.
const SoccerIllustration = () => (
<svg viewBox="0 0 600 340" className="illo-svg" aria-hidden="true" focusable="false">
<defs>
<mask id="pass-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="600" height="340">
<path className="pass-reveal" d="M62 212 L200 140 L290 232 L382 118 L452 222 L566 186" pathLength="1" stroke="#ffffff" strokeWidth="8" fill="none" strokeLinejoin="round"></path>
</mask>
</defs>
<rect x="0" y="0" width="600" height="340" fill="#e4eedf"></rect>
<rect x="0" y="0" width="600" height="40" fill="#16191d"></rect>
<rect x="0" y="12" width="600" height="10" fill="#4f8a2e"></rect>
<rect x="0" y="24" width="600" height="5" fill="#2a5d8f"></rect>
<rect x="20" y="50" width="28" height="270" fill="#d9e6d2"></rect><rect x="76" y="50" width="28" height="270" fill="#d9e6d2"></rect><rect x="132" y="50" width="28" height="270" fill="#d9e6d2"></rect><rect x="188" y="50" width="28" height="270" fill="#d9e6d2"></rect><rect x="244" y="50" width="28" height="270" fill="#d9e6d2"></rect><rect x="300" y="50" width="28" height="270" fill="#d9e6d2"></rect><rect x="356" y="50" width="28" height="270" fill="#d9e6d2"></rect><rect x="412" y="50" width="28" height="270" fill="#d9e6d2"></rect><rect x="468" y="50" width="28" height="270" fill="#d9e6d2"></rect><rect x="524" y="50" width="28" height="270" fill="#d9e6d2"></rect>
<g stroke="#ffffff" strokeWidth="2.5" fill="none">
<rect x="20" y="50" width="560" height="270"></rect>
<path d="M300 50 L300 320"></path>
<circle cx="300" cy="185" r="42"></circle>
<rect x="20" y="115" width="75" height="140"></rect>
<rect x="20" y="152" width="28" height="66"></rect>
<rect x="505" y="115" width="75" height="140"></rect>
<rect x="552" y="152" width="28" height="66"></rect>
</g>
<rect x="580" y="164" width="12" height="44" fill="none" stroke="#16191d" strokeWidth="2"></rect>
<path d="M62 212 L200 140 L290 232 L382 118 L452 222 L566 186" mask="url(#pass-mask)" stroke="#16191d" strokeWidth="2" strokeDasharray="5 6" fill="none"></path>
<g className="tick" style={{ animationDelay: 'calc(var(--soccer-start, 0s) + 0.30s)' }}><circle cx="131.0" cy="176.0" r="7" fill="#1f7a35"></circle><path d="M128.0 176.0 L130.0 178.5 L134.5 173.5" stroke="#ffffff" strokeWidth="1.6" fill="none"></path></g><g className="tick" style={{ animationDelay: 'calc(var(--soccer-start, 0s) + 0.85s)' }}><circle cx="245.0" cy="186.0" r="7" fill="#1f7a35"></circle><path d="M242.0 186.0 L244.0 188.5 L248.5 183.5" stroke="#ffffff" strokeWidth="1.6" fill="none"></path></g><g className="tick" style={{ animationDelay: 'calc(var(--soccer-start, 0s) + 1.38s)' }}><circle cx="336.0" cy="175.0" r="7" fill="#1f7a35"></circle><path d="M333.0 175.0 L335.0 177.5 L339.5 172.5" stroke="#ffffff" strokeWidth="1.6" fill="none"></path></g><g className="tick" style={{ animationDelay: 'calc(var(--soccer-start, 0s) + 1.90s)' }}><circle cx="417.0" cy="170.0" r="7" fill="#1f7a35"></circle><path d="M414.0 170.0 L416.0 172.5 L420.5 167.5" stroke="#ffffff" strokeWidth="1.6" fill="none"></path></g><g className="tick" style={{ animationDelay: 'calc(var(--soccer-start, 0s) + 2.37s)' }}><circle cx="509.0" cy="204.0" r="7" fill="#1f7a35"></circle><path d="M506.0 204.0 L508.0 206.5 L512.5 201.5" stroke="#ffffff" strokeWidth="1.6" fill="none"></path></g>
<circle cx="62" cy="212" r="9" fill="#1d5fbf" stroke="#ffffff" strokeWidth="2"></circle><circle cx="200" cy="140" r="9" fill="#e0884a" stroke="#ffffff" strokeWidth="2"></circle><circle cx="290" cy="232" r="9" fill="#6b58b5" stroke="#ffffff" strokeWidth="2"></circle><circle cx="382" cy="118" r="9" fill="#16191d" stroke="#ffffff" strokeWidth="2"></circle><circle cx="452" cy="222" r="9" fill="#c8776d" stroke="#ffffff" strokeWidth="2"></circle>
<g className="ball">
<circle cx="0" cy="0" r="8" fill="#ffffff" stroke="#16191d" strokeWidth="2"></circle>
<path d="M-4 -3 L0 -6 L4 -3 L2.5 2 L-2.5 2 Z" fill="#16191d"></path>
</g>
<text className="fade illo-mono" style={{ animationDelay: 'calc(var(--soccer-start, 0s) + 2.7s)', fontSize: 12, fontWeight: 700 }} x="30" y="308" fill="#1f7a35">box to box · 5 passes · 1 goal ✓</text>
</svg>
);

export default SoccerIllustration;
