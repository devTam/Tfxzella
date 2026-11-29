# Economic calendar news

Current-week events come from Forex Factory's public weekly JSON feed:
https://nfs.faireconomy.media/ff_calendar_thisweek.json

Recent historical events come from Janick Farrell's free Forex Factory archive:
https://github.com/janickfarrell/forfac
The publisher documents times as GMT and refreshes the calendar daily. The app
checks the dates actually returned before treating a day as covered.
`usd-news-recent.json` retains the November 29, 2026 snapshot for January 1
through December 31, 2026, so historical dates remain available if the upstream
archive rolls to a new year or becomes unavailable. The live archive is preferred.
Pass its downloaded CSV as a second input to `scripts/build-news-history.ts` to
refresh this compact snapshot.

`usd-news-history.json` contains daily USD labels derived from Ehsanrs2's
Forex Factory Historical Economic Calendar Dataset (2007–2025):
https://huggingface.co/datasets/Ehsanrs2/Forex_Factory_Calendar
Source CSV: https://huggingface.co/datasets/Ehsanrs2/Forex_Factory_Calendar/resolve/main/forex_factory_cache.csv
Snapshot coverage: January 1, 2007 through April 7, 2025.
Retrieved November 29, 2026. Dataset license metadata: MIT.

Rebuild the compact history with `scripts/build-news-history.ts` and a downloaded
copy of the source CSV. Only USD events and daily news labels are retained;
actuals, forecasts, descriptions and event-level release times are excluded.
Timed events are grouped by New York day. Midnight placeholders in the older
snapshot are treated as date-only records. The source's recorded holiday dates
are preserved. These independent archives are not official Forex Factory APIs
and their coverage does not guarantee that every event was captured.

High-impact event names are retained. Medium and low events become `Orange folder`
and `Yellow folder`. Bank Holiday events become `Bank holidays`. Covered days
without matching USD events become `No news`. Missing coverage and fetch errors
remain unavailable, with manual editing allowed.
