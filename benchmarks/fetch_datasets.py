"""Download the public datasets the benchmarks use into benchmarks/.cache.

- USDA FoodData Central, SR Legacy (public domain, CC0 1.0)
- Nutrition5k metadata (CC BY 4.0, Thames et al., CVPR 2021): dishes whose
  ingredients were weighed on a scale. Only the metadata is fetched; images
  stay on Google's servers and are referenced by URL.
"""

import urllib.request
from pathlib import Path

CACHE = Path(__file__).resolve().parent / ".cache"
N5K = "https://storage.googleapis.com/nutrition5k_dataset/nutrition5k_dataset"
FILES = {
    "fdc/sr.zip": "https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_sr_legacy_food_csv_2018-04.zip",
    "n5k/dish_metadata_cafe1.csv": f"{N5K}/metadata/dish_metadata_cafe1.csv",
    "n5k/dish_metadata_cafe2.csv": f"{N5K}/metadata/dish_metadata_cafe2.csv",
    "n5k/ingredients_metadata.csv": f"{N5K}/metadata/ingredients_metadata.csv",
    "n5k/depth_test_ids.txt": f"{N5K}/dish_ids/splits/depth_test_ids.txt",
    "n5k/depth_train_ids.txt": f"{N5K}/dish_ids/splits/depth_train_ids.txt",
}


def main():
    for name, url in FILES.items():
        target = CACHE / name
        if target.exists():
            continue
        target.parent.mkdir(parents=True, exist_ok=True)
        print("fetching", url)
        urllib.request.urlretrieve(url, target)


if __name__ == "__main__":
    main()
