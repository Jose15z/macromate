"""The real API with a stand-in for the photo model, for load tests only.

The stub waits as long as a hosted model typically would and returns a fixed
answer, so no key is needed and nothing is spent. Never deploy this module.
"""

import os
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "backend"))

import ratelimit  # noqa: E402
import recognition  # noqa: E402
from main import app  # noqa: E402,F401
from routers import recognize  # noqa: E402

DELAY = float(os.environ.get("MOCK_AI_SECONDS", "2"))
FOODS = [{"name": "white rice", "confidence": 0.9, "estimated_grams": 150,
          "kcal_100g": 130, "protein_100g": 2.7, "carbs_100g": 28, "fat_100g": 0.3}]


class MockProvider(recognition.DisabledProvider):
    name = "mock"

    def recognize(self, data, media_type):
        time.sleep(DELAY)
        return recognition.RecognitionResult(
            available=True, provider="mock", foods=recognition.clean_foods(FOODS)
        )


recognize.get_provider = MockProvider
# a hundred users share one address here; the real limits stay on elsewhere
ratelimit.hit = lambda *args, **kwargs: None
