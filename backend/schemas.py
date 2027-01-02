from datetime import date as _date
from typing import Annotated, Literal, Optional

from pydantic import AfterValidator, BaseModel, Field, model_validator

EMAIL_PATTERN = r"^[^@\s]+@[^@\s]+\.[^@\s]+$"
DATE_PATTERN = r"^\d{4}-\d{2}-\d{2}$"


def _real_date(value: str) -> str:
    """Reject 2026-02-31 and friends, which the pattern alone lets through."""
    _date.fromisoformat(value)
    return value


IsoDate = Annotated[str, Field(pattern=DATE_PATTERN), AfterValidator(_real_date)]

# EAN/UPC/GTIN style product codes. Keeping them numeric also keeps them
# safe to interpolate into the OpenFoodFacts URL path.
BARCODE_PATTERN = r"^\d{4,32}$"
# Only empty or absolute http(s) URLs: no javascript:, data:, file: etc.
IMAGE_URL_PATTERN = r"^(https?://[^\s\"'<>]+)?$"

MealType = Literal["breakfast", "lunch", "dinner", "snack"]
FoodSource = Literal["off", "manual", "ai"]


# ---------- Auth ----------

class RegisterRequest(BaseModel):
    email: str = Field(pattern=EMAIL_PATTERN, max_length=254)
    password: str = Field(min_length=8, max_length=128)
    display_name: str = Field(default="", max_length=80)


class LoginRequest(BaseModel):
    email: str = Field(pattern=EMAIL_PATTERN, max_length=254)
    password: str = Field(min_length=1, max_length=128)


class Preferences(BaseModel):
    """How MacroMate should look and behave. All optional extras can be off."""

    game: bool = True
    quests: bool = True
    hide_calories: bool = False
    hide_targets: bool = False


class PreferencesUpdate(BaseModel):
    game: Optional[bool] = None
    quests: Optional[bool] = None
    hide_calories: Optional[bool] = None
    hide_targets: Optional[bool] = None


class ProfileUpdate(BaseModel):
    prefs: Optional[PreferencesUpdate] = None
    display_name: Optional[str] = Field(default=None, max_length=80)
    kcal_goal: Optional[float] = Field(default=None, gt=0, le=20000)
    protein_goal: Optional[float] = Field(default=None, gt=0, le=2000)
    carbs_goal: Optional[float] = Field(default=None, gt=0, le=2000)
    fat_goal: Optional[float] = Field(default=None, gt=0, le=2000)
    water_goal_ml: Optional[float] = Field(default=None, gt=0, le=10000)


# ---------- Foods ----------

class FoodCreate(BaseModel):
    """Create a reusable food. Macros are interpreted according to `basis`:
    per_100g (default) or per_serving (requires serving_size_g)."""

    name: str = Field(min_length=1, max_length=200)
    brand: str = Field(default="", max_length=200)
    barcode: Optional[str] = Field(default=None, pattern=BARCODE_PATTERN)
    image_url: str = Field(default="", max_length=1000, pattern=IMAGE_URL_PATTERN)
    basis: Literal["per_100g", "per_serving"] = "per_100g"
    serving_size_g: Optional[float] = Field(default=None, gt=0, le=5000)
    kcal: float = Field(ge=0, le=10000)
    protein: float = Field(ge=0, le=1000)
    carbs: float = Field(ge=0, le=1000)
    fat: float = Field(ge=0, le=1000)
    fiber: Optional[float] = Field(default=None, ge=0, le=1000)
    sugar: Optional[float] = Field(default=None, ge=0, le=1000)
    sodium: Optional[float] = Field(default=None, ge=0, le=100)

    @model_validator(mode="after")
    def check_serving(self):
        if self.basis == "per_serving" and not self.serving_size_g:
            raise ValueError("serving_size_g is required when basis is per_serving")
        return self

    def per_100g(self) -> dict:
        if self.basis == "per_100g":
            factor = 1.0
        else:
            factor = 100.0 / self.serving_size_g
        return {
            "kcal_100g": self.kcal * factor,
            "protein_100g": self.protein * factor,
            "carbs_100g": self.carbs * factor,
            "fat_100g": self.fat * factor,
            "fiber_100g": self.fiber * factor if self.fiber is not None else None,
            "sugar_100g": self.sugar * factor if self.sugar is not None else None,
            "sodium_100g": self.sodium * factor if self.sodium is not None else None,
        }


class FoodUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=200)
    brand: Optional[str] = Field(default=None, max_length=200)
    serving_size_g: Optional[float] = Field(default=None, gt=0, le=5000)
    kcal_100g: Optional[float] = Field(default=None, ge=0, le=10000)
    protein_100g: Optional[float] = Field(default=None, ge=0, le=1000)
    carbs_100g: Optional[float] = Field(default=None, ge=0, le=1000)
    fat_100g: Optional[float] = Field(default=None, ge=0, le=1000)
    fiber_100g: Optional[float] = Field(default=None, ge=0, le=1000)
    sugar_100g: Optional[float] = Field(default=None, ge=0, le=1000)
    sodium_100g: Optional[float] = Field(default=None, ge=0, le=100)
    is_saved: Optional[bool] = None


class InlineFood(BaseModel):
    """Food definition embedded in a diary-entry request (macros per 100 g)."""

    name: str = Field(min_length=1, max_length=200)
    brand: str = Field(default="", max_length=200)
    barcode: Optional[str] = Field(default=None, pattern=BARCODE_PATTERN)
    image_url: str = Field(default="", max_length=1000, pattern=IMAGE_URL_PATTERN)
    source: FoodSource = "manual"
    kcal_100g: float = Field(ge=0, le=10000)
    protein_100g: float = Field(ge=0, le=1000)
    carbs_100g: float = Field(ge=0, le=1000)
    fat_100g: float = Field(ge=0, le=1000)
    fiber_100g: Optional[float] = Field(default=None, ge=0, le=1000)
    sugar_100g: Optional[float] = Field(default=None, ge=0, le=1000)
    sodium_100g: Optional[float] = Field(default=None, ge=0, le=100)
    serving_size_g: Optional[float] = Field(default=None, gt=0, le=5000)
    is_saved: Optional[bool] = None  # default depends on source
    # A food from our Colombian list. The server then uses its own values.
    ref_id: Optional[str] = Field(default=None, pattern=r"^[a-z0-9-]{1,40}$")


# ---------- Diary ----------

class EntryCreate(BaseModel):
    date: IsoDate
    meal_type: MealType
    grams: float = Field(gt=0, le=5000)
    food_id: Optional[int] = None
    food: Optional[InlineFood] = None

    @model_validator(mode="after")
    def check_food(self):
        if (self.food_id is None) == (self.food is None):
            raise ValueError("Provide exactly one of food_id or food")
        return self


class EntryUpdate(BaseModel):
    grams: Optional[float] = Field(default=None, gt=0, le=5000)
    meal_type: Optional[MealType] = None
    date: Optional[IsoDate] = None


class CopyDayRequest(BaseModel):
    from_date: IsoDate
    to_date: IsoDate
    meal_type: Optional[MealType] = None  # None copies every meal


# ---------- weight log ----------

class WeightUpsert(BaseModel):
    date: IsoDate
    weight_kg: float = Field(gt=20, le=500)


# ---------- water ----------

class WaterSet(BaseModel):
    ml: int = Field(ge=0, le=10000)


# ---------- recipes ----------

class RecipeItemIn(BaseModel):
    food_id: int
    grams: float = Field(gt=0, le=5000)


class RecipeCreate(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    items: list[RecipeItemIn] = Field(min_length=1, max_length=30)


class RecipeLogRequest(BaseModel):
    date: IsoDate
    meal_type: MealType
    factor: float = Field(default=1.0, gt=0, le=10)


# ---------- account ----------

class ForgotPasswordRequest(BaseModel):
    email: str = Field(pattern=EMAIL_PATTERN, max_length=254)


class ResetPasswordRequest(BaseModel):
    token: str = Field(min_length=10, max_length=128)
    password: str = Field(min_length=8, max_length=128)


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(min_length=1, max_length=128)
    new_password: str = Field(min_length=8, max_length=128)


class DeleteAccountRequest(BaseModel):
    password: str = Field(min_length=1, max_length=128)


# ---------- AI suggestions ----------

class SuggestRequest(BaseModel):
    date: IsoDate
    meal_type: MealType
    lang: Literal["en", "es"] = "en"
