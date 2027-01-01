# Cost of a photo analysis

Not measured: no paid call was made. Estimate with an **assumed** 3,000 input and 600 output tokens per photo, and list prices read on 2026-12-29:

| Model | Input / output per million | Per photo | Per 1,000 photos |
| --- | --- | --- | --- |
| Gemini 2.5 Flash | $0.30 / $2.50 | $0.0024 | $2.40 |
| Gemini 3.8 Flash, from 2027-01-01 | $1.50 / $7.50 | $0.0090 | $9.00 |
| Claude Opus 5.6 | $4 / $20 | $0.0240 | $24.00 |

- Thinking tokens are billed as output and could raise these figures. Log real usage before setting a price.
- The Claude path in the code uses `claude-opus-5`, whose price was not confirmed; the row shows 5.6.
- The Gemini free tier has quotas and different data terms. Read them before charging customers.
- Limits in place: 10 photos per person per day and 200 AI calls per day for the whole service (photos and meal ideas). At $0.009 that is at most about $1.80 a day, or $56 in a 31-day month. One photo can try several models when Gemini fails, and only the photo is counted.
- Barcodes, search, manual logging and the game use no AI. Hosting prices were not reviewed.

Sources: [Gemini API pricing](https://ai.google.dev/gemini-api/docs/pricing), [Claude pricing](https://platform.claude.com/docs/en/about-claude/pricing).
