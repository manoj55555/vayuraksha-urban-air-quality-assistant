# VayuRaksha — Urban Air Quality Assistant

**PromptWars: Virtual · Main Challenge 06: Urban Air Quality Assistant**
Built by **Pachakantham Manoj**

## What it does
VayuRaksha helps urban families handle winter smog with practical, actionable guidance:

- **Live AQI** for 8 Indian cities (or your own location) from the free Open-Meteo Air Quality API (CAMS) — US AQI, PM2.5 and PM10, no login wall.
- **Best ventilation window** — computed from today's hourly AQI forecast, so families know *when* to open windows.
- **Family-specific advice** — separate guidance tabs for everyone, children, elderly, people with asthma/lung conditions, and outdoor workers/commuters.
- **Winter smog routine** — morning / daytime / evening routines that change with the live AQI, plus low-emission choices (commute, home, no burning, cooking).
- **Ask the Assistant** — a plain-language Q&A (walk? kids playing? mask? windows? purifier? why AQI matters) that answers using the live AQI and explains the *impact and reasoning*, not just yes/no.

## Why it matters
Winter smog in Indian cities is driven by PM2.5 — particles that cross from lungs into blood. Kids and the elderly inhale a higher dose and are hurt first. Most AQI apps show a number; VayuRaksha turns that number into a daily family routine.

## Tech
Single-file static web app (`index.html`, vanilla HTML/CSS/JS). Data: Open-Meteo Air Quality API. Guidance aligned to CPCB / US EPA AQI category health advice. No build step, no tracking, no login.

## Run it
Open `index.html` in any browser, or visit the live deployment linked in this repository.

## Disclaimer
General information only, not medical advice. People with respiratory illness should follow their doctor's plan.
