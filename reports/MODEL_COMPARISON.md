# Model comparison

**Not run.** It needs an API key and paid calls, and neither was available. No model is recommended here on accuracy grounds.

The code supports Gemini (first choice, picks the newest Flash model the key can use) and Claude. To compare, run `benchmarks/evaluate.py --live N` once per provider with the same N, setting `GEMINI_MODEL` to fix the version.

One risk: since the Gemini model is chosen automatically, accuracy and price can change without a release. Set `GEMINI_MODEL` in production.
