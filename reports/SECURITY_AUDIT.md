# Security review

An internal review with automated tools, not an external penetration test.

| Check | Result |
| --- | --- |
| `npm audit` | 0 known vulnerabilities |
| `pip-audit` on `requirements.txt` | 0 known vulnerabilities |
| Secret patterns in every line this branch adds | 0 found |
| Game endpoints | Require sign-in, are scoped to the owner, and validated on the server |
| Double spending | Request ids and a unique ledger; covered by tests |
| Rate limits | Cannot be switched off when a database URL is set |
| Content policy | Tightened: Google Fonts removed |

No exploitable vulnerability was found in this pass. That is not proof that none exist.

Open risks
- The sign-in token is in `localStorage`, so a script injection could read it. The content policy blocks inline and third-party scripts, which reduces but does not remove this.
- Rate limits are kept in memory: they reset on restart and are not shared between servers.
- No second factor and no alerts for unusual sign-ins.
- Photos go to Google or Anthropic. Macro Garden does not store them, and the photo page says so.
