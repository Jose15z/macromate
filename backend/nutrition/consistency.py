"""Sanity checks on nutrition values. They flag, they never rewrite: a real
label can legitimately differ from 4/4/9 because of fibre, alcohol,
polyols and rounding rules."""

MAX_KCAL_100G = 902  # pure fat, the densest food there is


def atwater_kcal(protein: float, carbs: float, fat: float) -> float:
    return 4 * protein + 4 * carbs + 9 * fat


def label_warnings(kcal, protein, carbs, fat) -> list[str]:
    """Codes for values that cannot be right, or are worth a second look."""
    out = []
    if kcal is not None and kcal > MAX_KCAL_100G:
        out.append("energy_impossible")
    known = [v for v in (protein, carbs, fat) if v is not None]
    if sum(known) > 105:  # 100 g plus label rounding
        out.append("macros_exceed_weight")
    if None not in (kcal, protein, carbs, fat):
        expected = atwater_kcal(protein, carbs, fat)
        # wide on purpose: fibre lowers and alcohol raises the real figure
        if abs(expected - kcal) > max(60, 0.35 * max(expected, kcal)):
            out.append("energy_mismatch")
    return out
