# QA

| Suite | Result on 2026-12-29 |
| --- | --- |
| Backend, SQLite | 195 passed, 2 skipped (need a live Gemini key) |
| Backend, PostgreSQL 17 | 195 passed, 2 skipped. Migrating an old-schema database was checked once, earlier in this work |
| Frontend unit | 25 passed |
| End to end in Chrome, real API, production content policy | 27 passed |
| Lint (`eslint`, `ruff`) | Clean; there were 12 `eslint` errors before |
| Production build | Passes |

In the end-to-end tests the photo model and the product lookup are replaced by fixed answers. They check our screens, not the model.

Not tested: Safari, Firefox, physical phones, the camera with a real barcode, screen readers with real users, real email delivery.
