// Test suite for lib/aqi.js — run with: npm test  (or: node tests/aqi.test.js)
// Dependency-free runner so the suite works anywhere Node runs.
const AQI = require('../lib/aqi.js');
const fs = require('fs');
const path = require('path');

let passed = 0, failed = 0;
function eq(actual, expected, label) {
  const a = JSON.stringify(actual), e = JSON.stringify(expected);
  if (a === e) { passed++; console.log('PASS', label); }
  else { failed++; console.log('FAIL', label, '— got', a, 'expected', e); }
}
function ok(cond, label) { eq(!!cond, true, label); }

/* --- category(): every band boundary --- */
eq(AQI.category(0).name, 'Good', '0 is Good');
eq(AQI.category(50).name, 'Good', '50 is Good (upper bound inclusive)');
eq(AQI.category(51).name, 'Moderate', '51 is Moderate');
eq(AQI.category(100).name, 'Moderate', '100 is Moderate');
eq(AQI.category(101).name, 'Unhealthy for sensitive groups', '101 is USG');
eq(AQI.category(150).name, 'Unhealthy for sensitive groups', '150 is USG');
eq(AQI.category(151).name, 'Unhealthy', '151 is Unhealthy');
eq(AQI.category(200).name, 'Unhealthy', '200 is Unhealthy');
eq(AQI.category(201).name, 'Very unhealthy', '201 is Very unhealthy');
eq(AQI.category(300).name, 'Very unhealthy', '300 is Very unhealthy');
eq(AQI.category(301).name, 'Hazardous', '301 is Hazardous');
eq(AQI.category(500).name, 'Hazardous', '500 is Hazardous');
eq(AQI.category(null), null, 'null AQI is unknown');
eq(AQI.category(undefined), null, 'undefined AQI is unknown');
eq(AQI.category(NaN), null, 'NaN AQI is unknown');
ok(AQI.category(42).color.startsWith('#'), 'category returns a display colour');

/* --- headline(): a message for every band, none empty --- */
for (const v of [10, 75, 125, 175, 250, 400]) ok(AQI.headline(v).length > 20, 'headline for AQI ' + v);
ok(AQI.headline(null).length > 0, 'headline handles unknown AQI');

/* --- exerciseAdvice() --- */
eq(AQI.exerciseAdvice(80).verdict, 'Yes — go ahead', 'exercise ok at 80');
eq(AQI.exerciseAdvice(120).verdict, 'Light only', 'exercise light at 120');
eq(AQI.exerciseAdvice(180).verdict, 'Avoid today', 'exercise avoid at 180');
eq(AQI.exerciseAdvice(null).verdict, 'Unknown', 'exercise unknown when no data');

/* --- bestVentilationWindow() --- */
const times = ['2026-11-29T00:00', '2026-11-29T01:00', '2026-11-29T02:00', '2026-11-29T03:00'];
eq(AQI.bestVentilationWindow([120, 90, 140, 90], times).index, 1, 'picks first lowest hour');
eq(AQI.bestVentilationWindow([null, 80, null, 100], times).aqi, 80, 'skips null readings');
eq(AQI.bestVentilationWindow([null, null], times), null, 'all-null forecast returns null');
eq(AQI.bestVentilationWindow('nope', times), null, 'non-array input returns null');
eq(AQI.bestVentilationWindow([], []), null, 'empty forecast returns null');

/* --- escapeHtml(): XSS prevention --- */
eq(AQI.escapeHtml('<script>alert(1)</script>'), '&lt;script&gt;alert(1)&lt;/script&gt;', 'escapes angle brackets');
eq(AQI.escapeHtml('a & "b"'), 'a &amp; &quot;b&quot;', 'escapes ampersand and quotes');
eq(AQI.escapeHtml("it's"), 'it&#39;s', 'escapes apostrophe');
eq(AQI.escapeHtml('plain text'), 'plain text', 'plain text unchanged');

/* --- Accessibility & security structure checks on index.html --- */
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
ok(html.includes('lang="en"'), 'html has lang attribute');
ok(html.includes('skip-link'), 'page has a skip link');
ok(html.includes('role="tablist"'), 'tabs use tablist role');
ok(html.includes('aria-live="polite"'), 'live regions announce AQI updates');
ok(html.includes('for="city"'), 'city select has a label');
ok(html.includes('for="ask"'), 'question input has a label');
ok(html.includes('Content-Security-Policy'), 'page sets a CSP');
ok(!html.includes('onclick='), 'no inline event handlers');
const appJs = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
ok(!appJs.includes('eval('), 'app.js contains no eval()');
ok(appJs.includes('textContent'), 'app.js renders user text via textContent');

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
