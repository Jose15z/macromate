# Benchmarks

```bash
backend/.venv/bin/python benchmarks/evaluate.py             # labels, reference lookup, adversarial names
backend/.venv/bin/python benchmarks/evaluate.py --live 30   # also photos; needs an API key and spends money
```

`nutrition_dataset.json` has 230 cases: 40 single foods, 80 composite dishes, 30 portion cases, 60 packaged products and 20 names that must not match anything. Dishes come from Nutrition5k (weighed ingredients, CC BY 4.0); labels from Open Food Facts. No value was written by a language model.

What the dish results mean: the test is given the true names and grams and checks only the **nutrient lookup**. It does not measure recognising a photo or estimating a portion.

- `dev` was used for tuning. `test` was held out, but its totals were looked at several times during the work, so treat it as slightly optimistic.
- Errors cover only dishes whose every ingredient was matched (47 of 75 in `test`).
- There are no Colombian dishes in the set. See "Colombian dishes" in `reports/ACCURACY_REPORT.md` for a separate, smaller check.
- The Open Food Facts sample was taken by hand from the live service; `fetch_datasets.py` does not recreate that exact sample.

Load test, against a local server only:

```bash
cd backend && PYTHONPATH=../benchmarks:. .venv/bin/uvicorn mock_ai_app:app --port 8012
backend/.venv/bin/python benchmarks/load_test.py http://127.0.0.1:8012
```
