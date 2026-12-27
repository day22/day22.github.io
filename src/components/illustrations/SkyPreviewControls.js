import React, { useState } from 'react';
import { portlandMinutes, toWeather } from '../../data/portlandSky';

// Lets us try any time and weather while developing. Never in a normal
// production build; set REACT_APP_SKY_PREVIEW=1 to include it in one.
export const showSkyPreview =
  process.env.NODE_ENV === 'development' || process.env.REACT_APP_SKY_PREVIEW === '1';

const WEATHERS = {
  clear: { code: 0, cloudCover: 0, temperature: 68 },
  'partly cloudy': { code: 2, cloudCover: 50, temperature: 60 },
  overcast: { code: 3, cloudCover: 100, temperature: 52 },
  fog: { code: 45, cloudCover: 100, temperature: 41 },
  'light rain': { code: 61, cloudCover: 90, temperature: 48 },
  'heavy rain': { code: 65, cloudCover: 100, temperature: 46 },
  snow: { code: 73, cloudCover: 100, temperature: 31 },
};

const SkyPreviewControls = ({ onChange }) => {
  const [minutes, setMinutes] = useState(() => portlandMinutes(new Date()));
  const [weather, setWeather] = useState('clear');

  const update = (nextMinutes, nextWeather) => {
    setMinutes(nextMinutes);
    setWeather(nextWeather);
    const now = new Date();
    onChange({
      date: new Date(now.getTime() + (nextMinutes - portlandMinutes(now)) * 60000),
      weather: toWeather(WEATHERS[nextWeather]),
    });
  };

  return (
    <div className="pnw-preview">
      <span>Preview only</span>
      <input
        type="range"
        min="0"
        max="1439"
        step="5"
        aria-label="Preview time of day"
        value={minutes}
        onChange={(e) => update(Number(e.target.value), weather)}
      />
      <select
        aria-label="Preview weather"
        value={weather}
        onChange={(e) => update(minutes, e.target.value)}
      >
        {Object.keys(WEATHERS).map((name) => (
          <option key={name}>{name}</option>
        ))}
      </select>
      <button type="button" onClick={() => onChange(null)}>
        Live
      </button>
    </div>
  );
};

export default SkyPreviewControls;
