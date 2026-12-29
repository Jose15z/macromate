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

## Photos
**Not measured.** No API key was available. Real photo error will be larger than the table above, because recognition and portion size add their own error. See `benchmarks/README.md` for limits.
