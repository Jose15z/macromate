# Accuracy

## Labels (60 real products, 240 values)
| | Before | After |
| --- | --- | --- |
| Missing values shown as zero | 36 | 0 |
| Products affected | 18.3 % | 0 % |
| Wrong values | 0 | 0 |

## Nutrient lookup (held-out, 75 weighed dishes, true names and grams given)
Coverage: 91.0 % of ingredients, 92.5 % of weight. Errors on the 47 dishes with every ingredient matched:

| | Mean abs. error (95 % CI) | Median error | Mean % error | Within 20 % |
| --- | --- | --- | --- | --- |
| Calories | 39.9 kcal (17.7 to 69.9) | 2.4 % | 16.0 % | 85.1 % |
| Protein | 2.41 g (1.21 to 3.86) | 5.3 % | 24.7 % | 77.1 % |
| Carbs | 7.77 g (2.95 to 14.56) | 4.9 % | 23.3 % | 79.5 % |
| Fat | 1.67 g (0.85 to 2.83) | 7.0 % | 18.2 % | 70.6 % |

Means are far above medians: most dishes are close and a few are badly wrong. By group, calorie error is 7.5 kcal for single foods and 87.4 kcal for composite dishes. None of 20 adversarial names matched a food.

Before this work nutrients came from the vision model's memory, so no comparable earlier figure exists.

## Colombian dishes
The recipes in `backend/data/colombia.json` were written first and compared afterwards. Nothing was adjusted to the results. Calories per 100 g, our estimate against a laboratory figure for the same kind of dish:

| Dish | Difference | Compared with |
| --- | --- | --- |
| Bandeja paisa | 0 % | ICBF |
| Ajiaco | -1 % | ICBF |
| Fried ripe plantain | -5 % | USDA |
| Rice pudding | +13 % | USDA |
| Mondongo | -14 % | USDA |
| Lechona | +15 % | ICBF |
| Arroz con pollo | -22 % | USDA |
| Chicken sancocho | -24 % | ICBF |
| Mute | -26 % | ICBF |
| Arroz atollado | +28 % | ICBF |
| Fish sancocho (viudo de bocachico) | -32 % | ICBF |
| Tamal tolimense | +42 % | ICBF |

Median 18.5 %, mean 18.5 %, with no clear lean to high or low. Protein is further off in soups with a lot of meat: ICBF's sancocho has over four times ours, because it uses 450 g of chicken per person.

- Only 12 of the dishes have such a figure, so the rest are unchecked. The choice of which dishes are "the same" was ours. Left out on purpose: USDA's arepa (219 kcal, ours 180), which contains fat and is listed separately as "Arepa con mantequilla", and its empanada and buñuelo, which are other recipes.
- Fried plantain and rice pudding now use the USDA figure itself.
- Before this work, 1 of 77 dishes matched a USDA entry by its Spanish name.
- ICBF: "Caracterizacion de la composicion nutricional de 18 preparaciones tradicionales" (Universidad Nacional and ICBF). Its figures are not copied here or used in the app, because the study forbids reproduction.

## Photos
**Not measured.** No API key was available. Real photo error will be larger than the table above, because recognition and portion size add their own error. See `benchmarks/README.md` for limits.
