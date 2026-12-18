import React, { useEffect, useMemo, useRef, useState } from 'react';

// A custom-styled player on top of SoundCloud's Widget API.
// The real SoundCloud widget stays mounted but hidden and does the playback;
// this component only draws the controls.

const API_SRC = 'https://w.soundcloud.com/player/api.js';
const BAR_COUNT = 64;
const READY_TIMEOUT_MS = 8000;

let apiPromise;
const loadWidgetApi = () => {
  if (window.SC && window.SC.Widget) return Promise.resolve(window.SC);
  if (!apiPromise) {
    apiPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = API_SRC;
      s.async = true;
      s.onload = () => (window.SC && window.SC.Widget ? resolve(window.SC) : reject(new Error('no SC')));
      s.onerror = () => {
        apiPromise = undefined;
        reject(new Error('SoundCloud API failed to load'));
      };
      document.body.appendChild(s);
    });
  }
  return apiPromise;
};

// Stand-in waveform until (or if) the real one loads.
const fallbackBars = () =>
  Array.from({ length: BAR_COUNT }, (_, i) => 0.35 + 0.45 * Math.abs(Math.sin(i * 0.55) * Math.cos(i * 0.17)));

// SoundCloud waveform JSON holds ~1800 samples; squash it to BAR_COUNT bars.
// Loud masters look flat, so stretch the bars between the quietest and loudest.
const toBars = (samples) => {
  const size = samples.length / BAR_COUNT;
  const peaks = Array.from({ length: BAR_COUNT }, (_, i) => {
    const slice = samples.slice(Math.floor(i * size), Math.floor((i + 1) * size));
    return slice.length ? slice.reduce((sum, v) => sum + v, 0) / slice.length : 0;
  });
  const lo = Math.min(...peaks);
  const hi = Math.max(...peaks);
  return peaks.map((p) => (hi > lo ? 0.15 + 0.85 * ((p - lo) / (hi - lo)) : 0.6));
};

const fmt = (ms) => {
  const total = Math.max(0, Math.floor((ms || 0) / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
};

const MusicPlayer = ({ trackUrl, artist = 'Aidan Day' }) => {
  const frameRef = useRef(null);
  const widgetRef = useRef(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const [sound, setSound] = useState(null);
  const [bars, setBars] = useState(fallbackBars);
  const [volume, setVolume] = useState(80);
  const [muted, setMuted] = useState(false);
  const volumeRef = useRef(80);

  const src = useMemo(
    () =>
      `https://w.soundcloud.com/player/?url=${encodeURIComponent(trackUrl)}&auto_play=false&hide_related=true&show_comments=false&show_user=false&show_reposts=false&show_teaser=false&visual=false`,
    [trackUrl]
  );

  useEffect(() => {
    let cancelled = false;
    let isReady = false;
    const timer = setTimeout(() => {
      if (!cancelled && !isReady) setFailed(true);
    }, READY_TIMEOUT_MS);

    loadWidgetApi()
      .then((SC) => {
        if (cancelled || !frameRef.current) return;
        const widget = SC.Widget(frameRef.current);
        widgetRef.current = widget;
        const E = SC.Widget.Events;
        widget.bind(E.READY, () => {
          if (cancelled) return;
          isReady = true;
          clearTimeout(timer);
          setReady(true);
          widget.setVolume(volumeRef.current);
          widget.getDuration((d) => !cancelled && setDuration(d));
          widget.getCurrentSound((s) => {
            if (cancelled || !s) return;
            setSound(s);
            if (s.duration) setDuration(s.duration);
            if (s.waveform_url && typeof fetch === 'function') {
              fetch(s.waveform_url.replace(/\.png$/, '.json'))
                .then((r) => r.json())
                .then((w) => !cancelled && w.samples && setBars(toBars(w.samples)))
                .catch(() => {});
            }
          });
        });
        widget.bind(E.PLAY, () => !cancelled && setPlaying(true));
        widget.bind(E.PAUSE, () => !cancelled && setPlaying(false));
        widget.bind(E.FINISH, () => {
          if (cancelled) return;
          setPlaying(false);
          setPosition(0);
        });
        widget.bind(E.PLAY_PROGRESS, (e) => !cancelled && setPosition(e.currentPosition));
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [src]);

  const toggle = () => widgetRef.current && widgetRef.current.toggle();

  const onSeek = (e) => {
    const ms = Number(e.target.value);
    setPosition(ms);
    if (widgetRef.current) widgetRef.current.seekTo(ms);
  };

  const applyVolume = (v, isMuted) => {
    volumeRef.current = isMuted ? 0 : v;
    if (widgetRef.current) widgetRef.current.setVolume(volumeRef.current);
  };

  const onVolume = (e) => {
    const v = Number(e.target.value);
    setVolume(v);
    setMuted(v === 0);
    applyVolume(v, v === 0);
  };

  const toggleMute = () => {
    const next = !muted;
    const v = !next && volume === 0 ? 80 : volume;
    setMuted(next);
    setVolume(v);
    applyVolume(v, next);
  };

  const trackLink = (sound && sound.permalink_url) || trackUrl;
  const sourceLink = (
    <a className="music-source" href={trackLink} target="_blank" rel="noopener noreferrer">
      Open on SoundCloud ↗
    </a>
  );

  if (failed && !ready) {
    return <div className="music-fallback">{sourceLink}</div>;
  }

  const progress = duration ? position / duration : 0;
  const title = sound ? sound.title : 'loading track...';
  const artwork = sound && (sound.artwork_url || (sound.user && sound.user.avatar_url));

  return (
    <div className={`music-card${playing ? ' is-playing' : ''}`}>
      <iframe
        ref={frameRef}
        className="music-engine"
        title="SoundCloud playback"
        src={src}
        allow="autoplay"
        aria-hidden="true"
        tabIndex={-1}
      />
      <div className="music-top">
        <span className="music-cmd">$ play {sound ? `"${sound.title}"` : ''}</span>
        <span className={`music-eq${playing ? ' is-on' : ''}`} aria-hidden="true">
          <i /><i /><i /><i />
        </span>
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
          <img className="music-art" src={artwork.replace('-large', '-t200x200')} alt="" />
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
          {bars.map((h, i) => (
            <span
              key={i}
              className={(i + 0.5) / BAR_COUNT <= progress ? 'is-played' : undefined}
              style={{ height: `${Math.round(h * 100)}%` }}
            />
          ))}
        </div>
        <input
          type="range"
          className="music-seek"
          aria-label="Seek"
          min={0}
          max={duration || 0}
          step={1000}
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
        {sourceLink}
      </div>
    </div>
  );
};

export default MusicPlayer;
