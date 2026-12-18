import React, { useEffect, useRef, useState } from 'react';

// A custom-styled player on a plain <audio> element. On the first Play click it
// routes the audio through a Web Audio analyser, and the EQ panel's bars follow
// the live spectrum while the track plays.

// The EQ panel rests flat: every bar sits at a short stub (REST, a fraction of
// the panel's height) until music plays, and sinks slowly back after a pause.
const BAND_COUNT = 28;
const BANDS = Array.from({ length: BAND_COUNT }, (_, i) => i);
const LOW_HZ = 40;
const HIGH_HZ = 16000;
const FLOOR = 0.08; // spectrum level (0 to 1) that counts as silence
const REST = 0.06; // must match the scaleY default on .music-eq-panel i
const EASE = 0.35; // per 60 fps frame while playing
const SINK = 0.045; // per 60 fps frame after pause: about 1.5 to 2 s to flat
const FRAME_MS = 1000 / 60;

// The ease factors are tuned for 60 fps; scale them by the real frame time so
// the bars move at the same speed on 120 Hz screens and in throttled tabs.
const easeFor = (rate, dt) => 1 - (1 - rate) ** Math.min(dt / FRAME_MS, 30);

const fmt = (seconds) => {
  const total = Math.max(0, Math.floor(seconds || 0));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
};

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// FFT bin ranges [from, to) for BAND_COUNT log-spaced bands from LOW_HZ to HIGH_HZ.
const bandBins = (sampleRate, binCount) => {
  const hzPerBin = sampleRate / 2 / binCount;
  const ratio = HIGH_HZ / LOW_HZ;
  return Array.from({ length: BAND_COUNT }, (_, k) => {
    const from = Math.min(binCount - 1, Math.floor((LOW_HZ * ratio ** (k / BAND_COUNT)) / hzPerBin));
    const to = Math.min(binCount, Math.ceil((LOW_HZ * ratio ** ((k + 1) / BAND_COUNT)) / hzPerBin));
    return [from, Math.max(from + 1, to)];
  });
};

// Ramp time for volume changes on the gain node; short enough to feel instant,
// long enough to avoid clicks.
const GAIN_RAMP = 0.015;

const MusicPlayer = ({ src, title, artist = 'Aidan Day', artwork, soundcloudUrl, waveform = [] }) => {
  const audioRef = useRef(null);
  const graphRef = useRef(null); // { ctx, analyser, data, bands }
  const barRefs = useRef([]);
  const scalesRef = useRef(BANDS.map(() => REST));
  const rafRef = useRef(0);
  const settlingRef = useRef(false);
  const lastFrameRef = useRef(0);

  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(80);
  const [muted, setMuted] = useState(false);
  // Latest volume and mute, read when the audio graph is created mid-session.
  const levelRef = useRef({ volume: 80, muted: false });

  // Metadata can arrive before React attaches the listener (a cached file).
  useEffect(() => {
    const audio = audioRef.current;
    if (audio && audio.readyState >= 1) {
      setReady(true);
      if (Number.isFinite(audio.duration)) setDuration(audio.duration);
    }
  }, []);

  // Volume goes through a Web Audio gain node once one exists: iOS Safari
  // ignores audio.volume, so the element stays at full volume and the gain
  // does the work. Without Web Audio, fall back to the element's own controls.
  useEffect(() => {
    levelRef.current = { volume, muted };
    const audio = audioRef.current;
    const graph = graphRef.current;
    if (graph) {
      graph.gain.gain.setTargetAtTime(muted ? 0 : volume / 100, graph.ctx.currentTime, GAIN_RAMP);
    } else if (audio) {
      audio.volume = volume / 100;
      audio.muted = muted;
    }
  }, [volume, muted]);

  useEffect(
    () => () => {
      cancelAnimationFrame(rafRef.current);
      const graph = graphRef.current;
      graphRef.current = null;
      if (graph && graph.ctx.state !== 'closed') graph.ctx.close().catch(() => {});
    },
    []
  );

  // One loop drives the bars: toward the spectrum while playing, then slowly
  // down to flat once settling, then it stops. Resuming mid-descent just
  // switches targets, so there is no jump.
  const frame = (now) => {
    const dt = lastFrameRef.current ? now - lastFrameRef.current : FRAME_MS;
    lastFrameRef.current = now;
    const graph = graphRef.current;
    const scales = scalesRef.current;
    const settling = settlingRef.current || !graph;
    if (!settling) graph.analyser.getByteFrequencyData(graph.data);

    const step = easeFor(settling ? SINK : EASE, dt);
    let moving = false;
    for (let k = 0; k < BAND_COUNT; k += 1) {
      let target = REST;
      if (!settling) {
        const [from, to] = graph.bands[k];
        let sum = 0;
        for (let b = from; b < to; b += 1) sum += graph.data[b];
        const level = Math.max(0, (sum / (to - from) / 255 - FLOOR) / (1 - FLOOR));
        target = Math.min(1, Math.max(REST, REST + level * (1 - REST)));
      }
      scales[k] += (target - scales[k]) * step;
      if (Math.abs(target - scales[k]) > 0.002) moving = true;
      else if (settling) scales[k] = REST;
      const bar = barRefs.current[k];
      if (bar) bar.style.transform = `scaleY(${scales[k].toFixed(3)})`;
    }

    if (settling && !moving) {
      rafRef.current = 0;
      return;
    }
    rafRef.current = requestAnimationFrame(frame);
  };

  const startLoop = () => {
    if (rafRef.current || typeof requestAnimationFrame !== 'function') return;
    lastFrameRef.current = 0;
    rafRef.current = requestAnimationFrame(frame);
  };

  // Must run inside the click: browsers only start audio contexts on a gesture.
  const ensureGraph = () => {
    const audio = audioRef.current;
    if (graphRef.current || !audio) return;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    try {
      // Let iOS play Web Audio with the ringer switch on silent, like the
      // audio element itself would (Safari 16.4+; ignored elsewhere).
      if (navigator.audioSession) navigator.audioSession.type = 'playback';
      const ctx = new Ctx();
      const source = ctx.createMediaElementSource(audio);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0.8;
      // The analyser sits before the gain, so the EQ shows the music at full
      // level whatever the volume.
      const gain = ctx.createGain();
      const { volume: v, muted: m } = levelRef.current;
      gain.gain.value = m ? 0 : v / 100;
      source.connect(analyser);
      analyser.connect(gain);
      gain.connect(ctx.destination);
      audio.volume = 1;
      audio.muted = false;
      graphRef.current = {
        ctx,
        analyser,
        gain,
        data: new Uint8Array(analyser.frequencyBinCount),
        bands: bandBins(ctx.sampleRate, analyser.frequencyBinCount),
      };
    } catch (e) {
      graphRef.current = null;
    }
  };

  const toggle = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (!audio.paused) {
      audio.pause();
      return;
    }
    ensureGraph();
    const graph = graphRef.current;
    if (graph && graph.ctx.state === 'suspended') graph.ctx.resume().catch(() => {});
    const started = audio.play();
    if (started && typeof started.catch === 'function') started.catch(() => {});
  };

  const onPlay = () => {
    setPlaying(true);
    if (!graphRef.current || prefersReducedMotion()) return;
    settlingRef.current = false;
    startLoop();
  };

  const onStop = () => {
    setPlaying(false);
    settlingRef.current = true;
    if (rafRef.current === 0 && scalesRef.current.some((s) => s !== REST)) startLoop();
  };

  const onEnded = () => {
    onStop();
    setPosition(0);
    if (audioRef.current) audioRef.current.currentTime = 0;
  };

  const onLoadedMetadata = (e) => {
    setReady(true);
    if (Number.isFinite(e.currentTarget.duration)) setDuration(e.currentTarget.duration);
  };

  const onSeek = (e) => {
    const t = Number(e.target.value);
    setPosition(t);
    if (audioRef.current) audioRef.current.currentTime = t;
  };

  const onVolume = (e) => {
    const v = Number(e.target.value);
    setVolume(v);
    setMuted(v === 0);
  };

  const toggleMute = () => {
    const next = !muted;
    if (!next && volume === 0) setVolume(80);
    setMuted(next);
  };

  const progress = duration ? position / duration : 0;

  return (
    <div className={`music-card${playing ? ' is-playing' : ''}`}>
      <audio
        ref={audioRef}
        src={src}
        preload="metadata"
        onLoadedMetadata={onLoadedMetadata}
        onDurationChange={onLoadedMetadata}
        onTimeUpdate={(e) => setPosition(e.currentTarget.currentTime)}
        onPlay={onPlay}
        onPause={onStop}
        onEnded={onEnded}
      />
      <div className="music-top">
        <span className="music-cmd">$ play "{title}"</span>
      </div>

      <div className={`music-eq-panel${playing ? ' is-on' : ''}`} aria-hidden="true">
        {BANDS.map((i) => (
          <span key={i} style={{ '--i': i }}>
            <i
              ref={(el) => {
                barRefs.current[i] = el;
              }}
            />
          </span>
        ))}
      </div>

      <div className="music-main">
        <button
          type="button"
          className="music-toggle"
          onClick={toggle}
          disabled={!ready}
          aria-label={playing ? 'Pause' : 'Play'}
        >
          {playing ? (
            <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1" /><rect x="14" y="5" width="4" height="14" rx="1" /></svg>
          ) : (
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" /></svg>
          )}
        </button>
        {artwork ? (
          <img className="music-art" src={artwork} alt="" />
        ) : (
          <span className="music-art music-art-empty" aria-hidden="true" />
        )}
        <div className="music-meta">
          <span className="music-title">{title}</span>
          <span className="music-artist">{artist}</span>
        </div>
      </div>

      <div className="music-wave">
        <div className="music-bars" aria-hidden="true">
          {waveform.map((h, i) => (
            <span
              key={i}
              className={(i + 0.5) / waveform.length <= progress ? 'is-played' : undefined}
              style={{ height: `${Math.round(h * 100)}%`, '--i': i }}
            />
          ))}
        </div>
        <input
          type="range"
          className="music-seek"
          aria-label="Seek"
          min={0}
          max={duration || 0}
          step={1}
          value={Math.min(position, duration || 0)}
          onChange={onSeek}
          disabled={!ready || !duration}
          aria-valuetext={`${fmt(position)} of ${fmt(duration)}`}
        />
      </div>

      <div className="music-bottom">
        <span className="music-time">
          {fmt(position)} / {duration ? fmt(duration) : '–:––'}
        </span>
        <div className="music-volume">
          <button
            type="button"
            className="music-mute"
            onClick={toggleMute}
            aria-label={muted ? 'Unmute' : 'Mute'}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
              {muted ? (
                <path d="M15.5 9.5l5 5m0-5l-5 5" />
              ) : (
                <>
                  <path d="M15.5 9a4 4 0 0 1 0 6" />
                  {volume > 50 && <path d="M18 6.5a7.5 7.5 0 0 1 0 11" />}
                </>
              )}
            </svg>
          </button>
          <input
            type="range"
            className="music-vol"
            aria-label="Volume"
            min={0}
            max={100}
            step={1}
            value={muted ? 0 : volume}
            onChange={onVolume}
            style={{ '--fill': `${muted ? 0 : volume}%` }}
          />
        </div>
        <a className="music-source" href={soundcloudUrl} target="_blank" rel="noopener noreferrer">
          Open on SoundCloud ↗
        </a>
      </div>
    </div>
  );
};

export default MusicPlayer;
