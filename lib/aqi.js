/**
 * aqi.js — Pure, dependency-free AQI logic for VayuRaksha.
 * Shared by the browser app (app.js) and the Node test suite (tests/),
 * so the exact code that ships is the exact code that is tested.
 * No DOM, no network, no side effects — easy to test and to audit.
 */
(function (global) {
  'use strict';

  /** AQI category bands (US EPA). Upper bound is inclusive. */
  var BANDS = [
    { max: 50,  name: 'Good',                              color: '#22c55e' },
    { max: 100, name: 'Moderate',                          color: '#eab308' },
    { max: 150, name: 'Unhealthy for sensitive groups',    color: '#f97316' },
    { max: 200, name: 'Unhealthy',                         color: '#ef4444' },
    { max: 300, name: 'Very unhealthy',                    color: '#a855f7' },
    { max: Infinity, name: 'Hazardous',                    color: '#fb7185' }
  ];

  /** Return the category object for an AQI value, or null when unknown. */
  function category(aqi) {
    if (aqi === null || aqi === undefined || isNaN(aqi)) return null;
    for (var i = 0; i < BANDS.length; i++) {
      if (aqi <= BANDS[i].max) return BANDS[i];
    }
    return BANDS[BANDS.length - 1];
  }

  /** Headline health message for a category name. */
  function headline(aqi) {
    var c = category(aqi);
    if (!c) return 'Live data is loading.';
    switch (c.name) {
      case 'Good': return 'Air is clean today. Enjoy the outdoors, ventilate your home freely.';
      case 'Moderate': return 'Air is acceptable. Sensitive family members should watch for symptoms on long outdoor stays.';
      case 'Unhealthy for sensitive groups': return 'Sensitive groups (kids, elderly, asthma) should shorten outdoor time and keep inhalers handy.';
      case 'Unhealthy': return 'Everyone may feel effects. Limit outdoor exertion, wear a well-fitted N95 outside, keep windows closed.';
      case 'Very unhealthy': return 'Serious risk. Stay indoors as much as possible, run purifiers, wear an N95 if you must go out.';
      default: return 'Hazardous air. Avoid going outdoors; keep purifiers running and windows sealed.';
    }
  }

  /** Outdoor-exercise verdict for an AQI value: {verdict, reason}. */
  function exerciseAdvice(aqi) {
    if (aqi === null || aqi === undefined || isNaN(aqi)) return { verdict: 'Unknown', reason: '' };
    if (aqi <= 100) return { verdict: 'Yes — go ahead', reason: 'AQI is acceptable for outdoor exercise.' };
    if (aqi <= 150) return { verdict: 'Light only', reason: 'Sensitive people: keep it short and easy.' };
    return { verdict: 'Avoid today', reason: 'Move workouts indoors — exposure outweighs benefit.' };
  }

  /**
   * Find the best ventilation window from an hourly AQI forecast.
   * @param {number[]} hourlyAqi values (may contain nulls)
   * @param {string[]} hourlyTime ISO strings matching hourlyAqi
   * @returns {{index:number, aqi:number, time:string}|null}
   */
  function bestVentilationWindow(hourlyAqi, hourlyTime) {
    if (!Array.isArray(hourlyAqi) || !Array.isArray(hourlyTime)) return null;
    var best = null;
    for (var i = 0; i < hourlyAqi.length; i++) {
      var v = hourlyAqi[i];
      if (v === null || v === undefined || isNaN(v)) continue;
      if (best === null || v < best.aqi) best = { index: i, aqi: v, time: hourlyTime[i] };
    }
    return best;
  }

  /** Escape user text before it is inserted into HTML (XSS prevention). */
  function escapeHtml(text) {
    return String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  var api = {
    BANDS: BANDS,
    category: category,
    headline: headline,
    exerciseAdvice: exerciseAdvice,
    bestVentilationWindow: bestVentilationWindow,
    escapeHtml: escapeHtml
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.AQI = api;
})(typeof window !== 'undefined' ? window : globalThis);
