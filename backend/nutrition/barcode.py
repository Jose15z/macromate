"""GTIN handling: EAN-8, UPC-A (12), EAN-13 and GTIN-14."""

GTIN_LENGTHS = (8, 12, 13, 14)


def check_digit_ok(code: str) -> bool:
    """Mod-10 check used by every GTIN. Catches any single mistyped digit."""
    if not code.isdigit() or len(code) not in GTIN_LENGTHS:
        return False
    body, check = code[:-1], int(code[-1])
    total = sum(int(d) * (3 if i % 2 == 0 else 1) for i, d in enumerate(reversed(body)))
    return (10 - total % 10) % 10 == check


def is_probable_typo(code: str) -> bool:
    """A standard-length code whose check digit does not add up."""
    return len(code) in GTIN_LENGTHS and not check_digit_ok(code)


def lookup_codes(code: str) -> list[str]:
    """Equivalent spellings of a code, most likely first."""
    codes = [code]
    if len(code) == 12:
        codes.insert(0, "0" + code)
    elif len(code) == 13 and code.startswith("0"):
        codes.append(code[1:])
    elif len(code) == 14 and code.startswith("0"):
        codes.append(code[1:])
    return codes
