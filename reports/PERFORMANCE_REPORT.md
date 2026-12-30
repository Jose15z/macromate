# Performance

## Pages
`frontend/scripts/perf.mjs`: Chrome, 390 px, 4x slower CPU, 9 Mbit/s and 60 ms delay, one cold load each, app and API on the same machine.

| Page | LCP | Layout shift | Slowest interaction tried |
| --- | --- | --- | --- |
| Camp | 500 ms | 0 | 56 ms |
| Diary | 568 ms | 0.018 | 40 ms |
| Add food | 536 ms | 0 | - |
| Today | 712 ms | 0 | - |
| Sign in | 440 ms | 0 | 32 ms |

The camp held 60 fps under the same slowdown. Targets were 2.5 s, 0.1 and 200 ms. These are single lab runs against a local API; the browser may count a loading screen as the largest paint. A sleeping server on the hosting plan would add its start-up time, which was not measured.

Main script 570 kB (177 kB gzip) on 2026-12-30, up from 391 kB (118 kB). The barcode reader (456 kB) and most game pages load on demand.

## API load
Local PostgreSQL 17, one process, photo model replaced by a two-second wait, 10 s per level, about one second between a user's actions.

| Users | Requests | Errors | Median | 95 % | 99 % |
| --- | --- | --- | --- | --- | --- |
| 1 | 9 | 0 | 26.1 ms | 32.7 ms | 32.7 ms |
| 10 | 93 | 0 | 18.6 ms | 28.1 ms | 29.4 ms |
| 50 | 453 | 0 | 10.5 ms | 16.3 ms | 24.8 ms |
| 100 | 898 | 0 | 8.9 ms | 11.7 ms | 14.8 ms |

Photos are excluded from the timings. Production has a smaller machine and a remote database, so expect slower. Production was not load tested.
