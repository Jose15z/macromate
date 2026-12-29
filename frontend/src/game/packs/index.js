import { ORIGINAL_PACK } from "../art/registry";

/* Which drawings to use. `original` is the only pack in this repository and
   the only one that can be built for release. `local_reference` lets an
   artist try temporary references on their own machine: put an index.js
   exporting PACK in packs/local_reference/ (git-ignored). Production builds
   refuse it, so unlicensed art cannot ship by accident. */
const wanted = import.meta.env.VITE_CREATURE_ASSET_PACK || "original";

async function load() {
  if (wanted === "original") return ORIGINAL_PACK;
  if (import.meta.env.PROD) throw new Error("Only the original creature pack may be built for release");
  const found = import.meta.glob("./local_reference/index.js");
  const entry = found["./local_reference/index.js"];
  return entry ? { ...ORIGINAL_PACK, ...(await entry()).PACK } : ORIGINAL_PACK;
}

export let PACK = ORIGINAL_PACK;
if (wanted !== "original") load().then((p) => (PACK = p));
