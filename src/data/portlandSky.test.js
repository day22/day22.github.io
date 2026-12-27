import { describeSky, portlandClock, portlandMinutes, sunPosition, toWeather } from './portlandSky';

// Portland solar noon on the solstices: elevation is 90 - 45.52 ± 23.44.
test('puts the sun where it belongs over Portland', () => {
  expect(sunPosition(new Date('2026-06-21T20:12:00Z')).elevation).toBeCloseTo(67.9, 0);
  expect(sunPosition(new Date('2026-12-21T20:09:00Z')).elevation).toBeCloseTo(21.0, 0);
});

test('sunset lands on the horizon', () => {
  // Published Portland sunset, June 21: 9:03 PM PDT.
  expect(Math.abs(sunPosition(new Date('2026-06-22T04:03:00Z')).elevation)).toBeLessThan(1.5);
});

test('keeps Portland time in winter and summer', () => {
  expect(portlandClock(new Date('2026-12-27T20:30:00Z'))).toMatch(/12:30\sPM/);
  expect(portlandMinutes(new Date('2026-07-01T07:05:00Z'))).toBe(5);
});

test('shows stars on a clear night and hides them under clouds', () => {
  const night = new Date('2026-12-28T08:00:00Z');
  const clear = describeSky(night, toWeather({ code: 0, cloudCover: 0, temperature: 40 }));
  const overcast = describeSky(night, toWeather({ code: 3, cloudCover: 100, temperature: 40 }));
  expect(clear.stars).toBe(1);
  expect(clear.sun.opacity).toBe(0);
  expect(overcast.stars).toBeLessThan(0.2);
});

test('rains only when it is raining, and copes with no weather at all', () => {
  const noon = new Date('2026-12-27T20:00:00Z');
  expect(describeSky(noon, toWeather({ code: 61, cloudCover: 90, temperature: 48 })).precipitation).toBe('rain');
  expect(describeSky(noon, toWeather({ code: 73, cloudCover: 90, temperature: 30 })).precipitation).toBe('snow');
  expect(describeSky(noon, null).precipitation).toBeNull();
});
