/**
 * app.js — VayuRaksha UI wiring.
 * All AQI decision logic lives in lib/aqi.js (pure + unit-tested);
 * this file only handles the network fetch and DOM rendering.
 * Security: user text is always inserted with escapeHtml / textContent,
 * never raw innerHTML. A strict CSP is set in index.html.
 */
'use strict';

var state = { aqi: null, pm25: null, pm10: null, bestHour: null };
var $ = function (id) { return document.getElementById(id); };

/** Fetch live AQI from the Open-Meteo Air Quality API (no key, CORS open). */
function load() {
  var parts = $('city').value.split(',');
  var lat = parts[0], lon = parts[1];
  $('headline').textContent = 'Fetching live air-quality data…';
  var url = 'https://air-quality-api.open-meteo.com/v1/air-quality?latitude=' + encodeURIComponent(lat) +
    '&longitude=' + encodeURIComponent(lon) + '&current=us_aqi,pm2_5,pm10&hourly=us_aqi&forecast_days=1&timezone=auto';
  fetch(url)
    .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
    .then(function (d) {
      state.aqi = Math.round(d.current.us_aqi);
      state.pm25 = d.current.pm2_5;
      state.pm10 = d.current.pm10;
      var best = AQI.bestVentilationWindow(d.hourly.us_aqi, d.hourly.time);
      state.bestHour = best ? best.time.slice(11, 16) + ' (AQI ' + Math.round(best.aqi) + ')' : null;
      render();
    })
    .catch(function () {
      $('headline').textContent = 'Live data could not load (network). Please refresh in a moment.';
    });
}

function render() {
  var a = state.aqi;
  var c = AQI.category(a) || { name: '—', color: '#64748b' };
  $('aqi').textContent = (a === null ? '--' : a);
  var pill = $('cat');
  pill.textContent = c.name;
  pill.style.background = c.color;
  $('marker').style.left = Math.min(100, (a / 500) * 100) + '%';
  $('pm25').textContent = (state.pm25 === null ? '--' : state.pm25);
  $('pm10').textContent = (state.pm10 === null ? '--' : state.pm10);
  $('bestWindow').textContent = state.bestHour || '--';
  $('updated').textContent = 'Updated ' + new Date().toLocaleTimeString();
  var ex = AQI.exerciseAdvice(a);
  $('exercise').textContent = ex.verdict;
  $('exerciseWhy').textContent = ex.reason;
  $('headline').textContent = AQI.headline(a);
  renderAdvice(a);
  renderRoutine(a);
}

function listInto(el, items) {
  el.innerHTML = '';
  var ul = document.createElement('ul');
  items.forEach(function (x) {
    var li = document.createElement('li');
    li.textContent = x;
    ul.appendChild(li);
  });
  el.appendChild(ul);
}

function renderAdvice(a) {
  var adv = {
    general: a <= 100
      ? ['Normal activities are fine.', 'Ventilate your home during the cleanest hour shown above.', 'Keep a mask handy — winter evenings often spike.']
      : ['Cut long/heavy outdoor exertion; take breaks indoors.', 'Close windows during peak smog (early morning & late evening).', 'Run a HEPA purifier in living + bedrooms; check on neighbours who live alone.'],
    children: a <= 100
      ? ['Outdoor play is fine; wash hands & face after.', 'Teach kids the AQI colours like a traffic light.']
      : ['Shorten outdoor play; prefer indoor games today.', 'No early-morning outdoor sports — smog is densest then.', 'Watch for coughing / eye irritation; see a doctor if breathing is hard.'],
    elderly: a <= 100
      ? ['Morning walks are fine in the best-AQI window.', 'Carry water and prescribed medicines as usual.']
      : ['Shift walks to the cleanest hour, keep them gentle and shorter.', 'Keep windows closed at night; purifier on in the bedroom.', 'Do not skip medicines; keep the inhaler within reach.'],
    asthma: a <= 100
      ? ['Keep your reliever inhaler with you, as always.', 'Note today in your symptom diary — patterns help your doctor.']
      : ['Strongly limit outdoor exertion today.', 'Use your inhaler exactly as your doctor advised; seek care early for wheeze.', 'Sleep with the purifier on and doors closed.'],
    outdoor: a <= 100
      ? ['Normal work is fine; hydrate well.', 'A cloth/surgical mask helps with dust, N95 is better.']
      : ['Wear a well-fitted N95 — it is the single biggest exposure cut.', 'Take breaks in cleaner indoor air; wash face & hands after shifts.', 'If possible, shift heavy outdoor tasks away from early morning.']
  };
  Object.keys(adv).forEach(function (k) { listInto($('a-' + k), adv[k]); });
}

function renderRoutine(a) {
  var routine = a > 150 ? {
    m: ['Keep windows closed — overnight smog peaks early.', 'Purifier ON in bedrooms before waking.', 'Postpone the outdoor walk; do indoor stretches instead.'],
    d: ['Wet-mop floors; avoid dry sweeping.', 'Keep door gaps sealed; check on elderly neighbours.', 'Plan commutes by metro/bus where possible.'],
    e: ['N95 for any essential trip outside.', 'Shower / change clothes after coming home.', 'Purifier on overnight; no incense or candles tonight.']
  } : {
    m: ['Open windows in the cleanest hour for fresh air.', 'Morning walk is fine — enjoy it.', 'Dry laundry outdoors if AQI stays under 100.'],
    d: ['Ventilate while cooking with exhaust on.', 'Normal school, work and play routines.', 'Water indoor plants; wipe dust with a damp cloth.'],
    e: ['Evening stroll is fine; carry a light mask just in case.', 'Close windows if AQI starts climbing after 9 PM.', 'Check tomorrow\u2019s AQI before planning early sports.']
  };
  $('r-morning').innerHTML = ''; $('r-day').innerHTML = ''; $('r-evening').innerHTML = '';
  [['r-morning', routine.m], ['r-day', routine.d], ['r-evening', routine.e]].forEach(function (pair) {
    pair[1].forEach(function (x) {
      var li = document.createElement('li');
      li.textContent = x;
      $(pair[0]).appendChild(li);
    });
  });
}

/** Rule-based assistant: answers use the live AQI and explain impact. */
function answer(q) {
  var a = state.aqi;
  q = q.toLowerCase();
  if (q.indexOf('walk') > -1) {
    if (a <= 100) return 'Yes — live AQI is ' + a + '. Walking is safe; the cleanest hour today is around ' + state.bestHour + '.';
    if (a <= 150) return 'A short, gentle walk is okay at AQI ' + a + ', best around ' + state.bestHour + '. Skip it if you cough or feel breathless.';
    return 'Please skip the outdoor walk today — AQI is ' + a + '. Breathing hard pulls PM2.5 deep into the lungs. Indoor stretches give you the movement without the exposure.';
  }
  if (q.indexOf('kid') > -1 || q.indexOf('play') > -1 || q.indexOf('children') > -1) {
    if (a <= 100) return 'Yes, kids can play outside at AQI ' + a + '. Remind them to wash hands and face after.';
    return 'At AQI ' + a + ', please keep kids\u2019 outdoor play short or indoors. Children breathe faster than adults, so they inhale more particles per kilo of body weight — that is why the limit is stricter for them.';
  }
  if (q.indexOf('mask') > -1) {
    if (a <= 100) return 'A mask is optional at AQI ' + a + ' for healthy adults; sensitive people may still prefer one in traffic dust.';
    return 'Yes — wear a well-fitted N95/KN95 at AQI ' + a + '. Cloth and surgical masks block droplets, but N95s are the ones that filter PM2.5. Fit matters more than brand: no gaps at the nose.';
  }
  if (q.indexOf('window') > -1 || q.indexOf('open') > -1) {
    var base = 'Best window-opening time today is around ' + state.bestHour + ', when AQI is lowest. ';
    return base + (a > 150
      ? 'Right now AQI is ' + a + ', so keep windows closed and let the purifier do the work.'
      : 'At AQI ' + a + ', ventilating in that clean window is good — it flushes indoor CO\u2082 and cooking particles.');
  }
  if (q.indexOf('purifier') > -1) return 'Run the purifier in the room you occupy, doors closed, on auto/turbo for the first 30 minutes. Clean or replace filters on schedule — a clogged filter just moves air. Place it near the bed at night: we breathe the bedroom air for 7–8 straight hours.';
  if (q.indexOf('impact') > -1 || q.indexOf('matter') > -1 || q.indexOf('why') > -1 || q.indexOf('aqi') > -1) return 'AQI turns many pollutants into one number. The driver in winter smog is usually PM2.5 — particles 30\u00d7 thinner than a hair. They cross from lungs into blood, which is why high-AQI days raise asthma attacks, heart strain and poor sleep, especially for kids and the elderly. Small daily choices (timing walks, masks, purifiers) cut your dose a lot.';
  var c = AQI.category(a);
  return 'Live AQI is ' + (a === null ? 'loading' : a) + ' (' + (c ? c.name : '—') + '). In short: ' + (a <= 100
    ? 'normal routines are fine today, ventilate in the cleanest hour.'
    : 'limit outdoor exertion, N95 outside, purifier on inside. Best clean window: ' + state.bestHour + '.');
}

function ask(text) {
  var log = $('chatlog');
  var userMsg = document.createElement('div');
  userMsg.className = 'msg user';
  userMsg.textContent = text; // textContent — never raw HTML (XSS-safe)
  var botMsg = document.createElement('div');
  botMsg.className = 'msg bot';
  botMsg.textContent = answer(text);
  log.appendChild(userMsg);
  log.appendChild(botMsg);
  log.scrollTop = log.scrollHeight;
}

/* --- Wiring (all interactive elements are real <button>s: keyboard accessible) --- */
document.querySelectorAll('.chip').forEach(function (c) {
  c.addEventListener('click', function () { ask(c.getAttribute('data-q')); });
});
$('ask-form').addEventListener('submit', function (e) {
  e.preventDefault();
  var v = $('ask').value.trim();
  if (v) { ask(v); $('ask').value = ''; }
});
document.querySelectorAll('.tab').forEach(function (t) {
  t.addEventListener('click', function () {
    document.querySelectorAll('.tab').forEach(function (x) { x.setAttribute('aria-selected', 'false'); });
    document.querySelectorAll('.advice').forEach(function (x) { x.hidden = true; });
    t.setAttribute('aria-selected', 'true');
    $('a-' + t.getAttribute('data-t')).hidden = false;
  });
});
$('city').addEventListener('change', load);
$('refresh').addEventListener('click', load);
$('locate').addEventListener('click', function () {
  if (!navigator.geolocation) return;
  navigator.geolocation.getCurrentPosition(function (p) {
    var o = document.createElement('option');
    o.value = p.coords.latitude + ',' + p.coords.longitude;
    o.textContent = 'My location';
    o.selected = true;
    $('city').appendChild(o);
    load();
  }, function () { alert('Location permission denied — please pick your city.'); });
});

load();
