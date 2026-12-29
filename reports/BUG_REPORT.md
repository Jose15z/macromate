# Bugs found and fixed

| Bug | Effect |
| --- | --- |
| Missing label values became zero | Incomplete products looked low in calories |
| kJ-only labels were not read | Energy missing or wrong |
| Rounded values were added up | Daily totals drifted |
| Impossible dates accepted | Entries that could not be found again |
| Mistyped barcodes looked like unknown products | Confusing error |
| Very small recipe portions crashed logging | Meal not saved |
| Retrying a photo save after a failure logged foods twice | Duplicate entries |
| Switches lost their shape in Settings | Hard to read on or off |
| "Hide calories" missed lists, dialogs and summaries | Numbers shown to people who asked not to see them |
| The night shade left a hard band across the ground | Visual |
| Two font pieces were inlined and blocked by the content policy in production | Console errors, rare characters in a fallback font. Found after the first release; every end-to-end test now runs under that policy |
| `/today` jumped while loading (shift 0.156) | Mis-taps; now 0 |
| Three accessible names did not match visible text | Voice control could not find the buttons |
