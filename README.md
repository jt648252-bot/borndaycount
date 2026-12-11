# BornDayCount

**Your Birthday. Your Age. Your Story. — Discover Your Life in Numbers.**

BornDayCount is a free, private birthday and age platform. Enter a date of birth and it shows your life as a calendar of week-dots — 3,848 dots at the default 74-year lifespan (the rounded global average life expectancy, 73.5 years, World Bank 2024) — plus 21 life statistics, milestone dates (your 10,000th day, your 1-billionth second), and a downloadable poster.

## Tools

Each tool has its own page:

- [Age Calculator](https://jt648252-bot.github.io/borndaycount/age-calculator/) — exact age in years, months and days, plus totals
- [Birthday Countdown](https://jt648252-bot.github.io/borndaycount/birthday-countdown/) — live countdown to your next birthday
- [Days Lived Calculator](https://jt648252-bot.github.io/borndaycount/days-lived/) — exact days lived and day-milestones
- [Next Birthday Finder](https://jt648252-bot.github.io/borndaycount/next-birthday/) — date, weekday and days remaining
- [Day of Birth Calculator](https://jt648252-bot.github.io/borndaycount/day-of-birth/) — weekday, zodiac sign and calendar facts
- [Birthday Compatibility](https://jt648252-bot.github.io/borndaycount/compatibility/) — compare two birth dates (calendar facts only)
- [Date Difference Calculator](https://jt648252-bot.github.io/borndaycount/date-difference/) — exact time between two dates
- [Birthday Card Generator](https://jt648252-bot.github.io/borndaycount/card-maker/) — personal birthday cards, PNG download

Plus [Life in Numbers](https://jt648252-bot.github.io/borndaycount/life/), [Birthday Tools](https://jt648252-bot.github.io/borndaycount/birthday-tools/), [Date Calculators](https://jt648252-bot.github.io/borndaycount/date-calculators/) and [Birthday Facts](https://jt648252-bot.github.io/borndaycount/birthday-facts/).

## Privacy

All calculations happen in the visitor's browser — the birth date never leaves the device, is never stored, and never appears in a URL. Share text uses rounded numbers so an exact birth date cannot be worked out from it. The only thing stored locally is the light/dark theme choice. No trackers, no analytics, no cookies. February 29 birthdays are observed on February 28 in non-leap years.

## Structure

Static site for GitHub Pages, no build step:

- `index.html` — homepage / Life in Numbers calculator (old `#/tool` hash links redirect to the new pages)
- `<tool>/index.html` — one real page per tool and info page, each with its own title, meta, canonical and structured data
- `assets/style.css`, `assets/app.js` — shared styles and logic
- `og-image.svg` — social share image (1200×630)
- `sitemap.xml`, `robots.txt`, `404.html`

## Tests

```sh
node tests/date-logic.test.mjs
```

Covers date parsing guards, February 29 handling, month-end age math, milestones beyond 20,000 days, and share-text rounding.

Live site: https://jt648252-bot.github.io/borndaycount/
