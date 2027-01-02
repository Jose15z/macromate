# Decisions

| Decision | Why | Cost |
| --- | --- | --- |
| Code-drawn SVG creatures with CSS animation; one `requestAnimationFrame` loop for helpers and one 30 fps canvas for weather | Sharp at any size, small download, themeable, no licence questions | Less painterly than hand-drawn art; no skeletal animation |
| No PixiJS or Phaser | One scene with six characters runs at 60 fps without them, and DOM buttons keep creatures reachable by keyboard and screen readers | A much busier scene would need a rethink |
| Reference database first, model second | The photo model names foods and weighs them; USDA SR Legacy supplies nutrients when there is a safe match | Foods without a match still use the model's values, and are labelled so |
| Missing label values are `null` | Adding zeros made incomplete products look healthy | The person has to copy a number from the package |
| Game state is decided on the server, with a ledger and request ids | Retries cannot pay twice and the client cannot mint rewards | Needs a connection |
| Rewards ignore how much was eaten | See `design/GAME_DESIGN_DOCUMENT.md` | None |
| Randomness is seeded by player, day and event | Reloading cannot fish for a better result; odds are published | None |
| Weather is invented, not local | Real weather would need location permission | Not realistic |
| `/today` keeps the plain dashboard | People who switch the camp off lose nothing | Two home screens to maintain |
| Creature art packs: `original`, or a git-ignored `packs/local_reference/` | Artists can test references locally; production builds refuse anything but `original` | None |
| Fonts are self-hosted | No visitor data goes to a font service | About 100 kB cached once |
| Errors and usage are kept in our own database | No outside service sees visitors, and nothing new to pay for | No session replay or browser error messages; the totals page is basic |
| Error reports never include the message | A message can quote what someone typed | Harder to diagnose from the alert alone; server detail is in the log |
| The owner is set by account number, not email | Sign-up does not prove that an email belongs to the person | One setting to copy once |
| Colombian dishes are our own recipes worked out from USDA | The ICBF table is not openly licensed and its study of 18 dishes forbids reproduction | Estimates, labelled as such |
| A measured figure wins over our recipe | "Rice" in a photo keeps the USDA value even though we have a recipe for it | Two sources to explain |
