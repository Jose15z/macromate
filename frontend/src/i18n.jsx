import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { APP_STRINGS } from "./i18n.app";
import { FOOD_STRINGS } from "./i18n.food";
import { LOCAL_STRINGS } from "./i18n.local";
import { OPS_STRINGS } from "./i18n.ops";
import { GAME_STRINGS } from "./game/strings";

const STRINGS = {
  en: {
    "nav.diary": "Diary",
    "nav.trends": "Progress",
    "nav.goals": "Goals",

    "common.cancel": "Cancel",
    "common.back": "← Back",
    "common.retry": "Retry",
    "common.loading": "Loading…",
    "common.saving": "Saving…",
    "common.saved": "Saved ✓",
    "common.close": "Close",

    "date.today": "Today",
    "date.yesterday": "Yesterday",

    "meals.breakfast": "Breakfast",
    "meals.lunch": "Lunch",
    "meals.dinner": "Dinner",
    "meals.snack": "Snacks",

    "auth.loginTagline": "Your diary and your camp are right where you left them.",
    "auth.registerTagline": "A food diary you can check, and a camp that is always glad to see you.",
    "auth.email": "Email",
    "auth.password": "Password",
    "auth.login": "Log in",
    "auth.loggingIn": "Logging in…",
    "auth.noAccount": "No account yet?",
    "auth.createOne": "Create one",
    "auth.forgot": "Forgot your password?",
    "auth.name": "Name",
    "auth.namePlaceholder": "How should we call you?",
    "auth.passwordMin": "At least 8 characters",
    "auth.passwordTooShort": "Password must be at least 8 characters",
    "auth.signup": "Sign up",
    "auth.creating": "Creating account…",
    "auth.haveAccount": "Already registered?",
    "auth.loginFailed": "Login failed",
    "auth.registerFailed": "Registration failed",

    "forgot.title": "Reset your password",
    "forgot.text": "Enter your email and we'll send you a reset link.",
    "forgot.send": "Send reset link",
    "forgot.sending": "Sending…",
    "forgot.sent": "If that email has an account, a reset link is on its way. Check your inbox.",
    "reset.title": "Choose a new password",
    "reset.newPassword": "New password",
    "reset.confirm": "Change password",
    "reset.changing": "Changing…",
    "reset.done": "Password changed — you can log in now.",
    "reset.invalid": "This reset link is missing its code. Request a new one.",

    "dash.yourDay": "Your day",
    "dash.usersDay": "{name}'s day",
    "dash.protein": "Protein",
    "dash.carbs": "Carbohydrates",
    "dash.fat": "Fat",
    "dash.scan": "Scan barcode",
    "dash.photo": "Photo of meal",
    "dash.manual": "Manual entry",
    "dash.suggest": "What should I eat?",
    "dash.loading": "Loading your diary…",
    "dash.loadError": "Could not load this day",
    "dash.prevDay": "Previous day",
    "dash.nextDay": "Next day",

    "ring.of": "of {goal} kcal",
    "ring.left": "{n} left",
    "ring.over": "{n} over",
    "ring.aria": "{consumed} of {goal} calories eaten",

    "meal.noFoods": "No foods logged yet.",
    "meal.addFood": "Add food",
    "meal.copyYesterday": "Copy from yesterday",
    "meal.nothingYesterday": "Nothing logged yesterday for this meal.",
    "meal.editAmount": "Edit amount",
    "meal.remove": "Remove",
    "meal.removeConfirm": "Remove {name} from {meal}?",
    "meal.save": "Save",

    "suggest.title": "Meal ideas",
    "suggest.subtitle": "Based on what you have left today.",
    "suggest.loading": "Thinking of ideas…",

    "add.title": "Add food",
    "add.search": "Search your foods…",
    "add.recent": "Recent",
    "add.saved": "Saved",
    "add.frequent": "Frequent",
    "add.scanned": "Scanned",
    "add.recipes": "Recipes",
    "add.empty": "Nothing here yet.",
    "add.emptyHintScan": "Foods you scan will show up here for quick re-use.",
    "add.emptyHintLog": "Foods you log or save will show up here for quick re-use.",
    "add.offResults": "OpenFoodFacts results",
    "add.offSearching": "Searching OpenFoodFacts…",
    "add.offNone": "No products found for \"{q}\".",
    "add.loadError": "Could not load foods",
    "add.deleteFood": "Remove \"{name}\" from your library?",
    "add.manageRecipes": "Manage recipes",
    "add.noRecipes": "No recipes yet. Create one to log several foods in one tap.",

    "qty.amount": "Amount (g)",
    "qty.serving": "serving",
    "qty.servings": "servings",
    "qty.addToDiary": "Add to diary",
    "qty.adding": "Adding…",

    "recipe.logTitle": "Log recipe",
    "recipe.portions": "Portions",
    "recipe.logN": "Add {n} ingredients",
    "recipes.title": "Recipes",
    "recipes.intro": "Group foods you eat together and log them in one tap.",
    "recipes.new": "New recipe",
    "recipes.name": "Recipe name",
    "recipes.namePlaceholder": "e.g. Chicken salad",
    "recipes.addIngredients": "Add ingredients from your library",
    "recipes.empty": "No recipes yet.",
    "recipes.save": "Save recipe",
    "recipes.deleteConfirm": "Delete recipe \"{name}\"?",
    "recipes.items": "{n} ingredients",
    "recipes.needItems": "Add at least one ingredient",
    "recipes.perRecipe": "per recipe",

    "product.loading": "Looking up product…",
    "product.notFound": "Product not found",
    "product.stillManual": "You can still add this food by hand if you know its nutrition values.",
    "product.enterManually": "Enter manually",
    "product.barcode": "Barcode {code}",
    "product.meal": "Meal",
    "product.calories": "Calories",
    "product.addTo": "Add to {meal}",
    "product.failed": "Failed to add entry",
    "product.fiber": "Fiber",
    "product.sugar": "Sugar",
    "product.sodium": "Sodium",
    "product.per100": "per 100 g",

    "manual.title": "New food",
    "manual.intro": "Create a food once — it stays in your library for quick logging later.",
    "manual.name": "Name",
    "manual.namePlaceholder": "e.g. Overnight oats",
    "manual.brand": "Brand",
    "manual.optional": "(optional)",
    "manual.barcodeLink": "Will be linked to barcode {code}.",
    "manual.basis": "Nutrition values are",
    "manual.perServing": "Per serving",
    "manual.per100": "Per 100 g",
    "manual.servingSize": "Serving size (g)",
    "manual.calories": "Calories (kcal)",
    "manual.more": "More nutrients (optional)",
    "manual.logNow": "Also log it now",
    "manual.amountToLog": "Amount to log (g)",
    "manual.defaultAmount": "default: {n} g",
    "manual.saveLog": "Save & log",
    "manual.saveOnly": "Save food",
    "manual.servingRequired": "Enter the serving size in grams",
    "manual.saveError": "Could not save the food",

    "photo.title": "Photo of your meal",
    "photo.intro": "Take a picture and let AI estimate what's on the plate. You review and adjust everything before it is saved.",
    "photo.take": "Take a photo",
    "photo.upload": "Upload from library",
    "photo.preparing": "Preparing photo…",
    "photo.retake": "Retake",
    "photo.chooseAnother": "Choose another",
    "photo.analyze": "Analyze photo",
    "photo.analyzing": "Analyzing…",
    "photo.identifying": "Identifying foods in your photo…",
    "photo.detected": "Detected foods",
    "photo.detectedHint": "Adjust names, portions and nutrition before saving. Uncheck anything that's wrong.",
    "photo.noFoods": "No foods were detected in this photo.",
    "photo.portion": "Portion (g)",
    "photo.addToMeal": "Add to meal",
    "photo.addN": "Add {n} item(s)",
    "photo.analyzeError": "Could not analyze the photo",
    "photo.saveError": "Could not save the entries",

    "scan.title": "Scan a barcode",
    "scan.intro": "Point your camera at a product barcode — it looks up nutrition on OpenFoodFacts.",
    "scan.denied": "Camera access was denied. Allow camera permission in your browser, or type the barcode below.",
    "scan.noCamera": "No camera found on this device. Type the barcode below instead.",
    "scan.failed": "Could not start the camera. Type the barcode below instead.",
    "scan.typePlaceholder": "…or type the barcode number",
    "scan.search": "Search",

    "trends.title": "Progress",
    "trends.days7": "7 days",
    "trends.days30": "30 days",
    "trends.calories": "Calories per day",
    "trends.streak": "{n}-day logging streak",
    "trends.streakNone": "No streak yet — log something today.",
    "trends.avg": "Daily averages (logged days)",
    "trends.weight": "Body weight",
    "trends.logWeight": "Log weight",
    "trends.weightKg": "Weight (kg)",
    "trends.noWeights": "No weight entries yet — log your first one above.",
    "trends.noData": "Nothing logged in this period yet.",
    "trends.goal": "goal",
    "trends.loadError": "Could not load your progress",

    "goals.title": "Profile & daily targets",
    "goals.signedInAs": "Signed in as {email}",
    "goals.displayName": "Display name",
    "goals.dailyCalories": "Daily calories (kcal)",
    "goals.macroSum": "Your macro targets add up to ≈{kcal} kcal (4 kcal/g protein & carbs, 9 kcal/g fat).",
    "goals.saveTargets": "Save targets",
    "goals.diary": "← Diary",
    "goals.saveError": "Could not save your goals",
    "goals.calc": "Calculate my targets",
    "goals.calcIntro": "Estimates calories with the Mifflin-St Jeor formula and splits macros (1.8 g/kg protein, 25% of calories from fat).",
    "goals.sex": "Sex",
    "goals.male": "Male",
    "goals.female": "Female",
    "goals.age": "Age",
    "goals.height": "Height (cm)",
    "goals.weight": "Weight (kg)",
    "goals.activity": "Activity",
    "goals.act.sedentary": "Sedentary",
    "goals.act.light": "Light (1–3 workouts/week)",
    "goals.act.moderate": "Moderate (3–5/week)",
    "goals.act.active": "Active (6–7/week)",
    "goals.objective": "Objective",
    "goals.obj.lose": "Lose fat",
    "goals.obj.maintain": "Maintain",
    "goals.obj.gain": "Gain muscle",
    "goals.applyCalc": "Use these values",

    "account.title": "Account",
    "account.language": "Language",
    "account.changePassword": "Change password",
    "account.currentPassword": "Current password",
    "account.newPassword": "New password",
    "account.passwordChanged": "Password changed ✓",
    "account.export": "Download my data (CSV)",
    "account.exportError": "Could not download the export",
    "account.delete": "Delete account",
    "account.deleteWarning": "This permanently deletes your account and all logged data. Type your password to confirm.",
    "account.deleteBtn": "Delete permanently",
    "account.logout": "Log out",

    "api.network": "Cannot reach the server. Is the backend running?",

    "seo.heading": "What you can do with MacroMate",
    "seo.f1": "Scan barcodes — nutrition for 2.9M+ products via OpenFoodFacts.",
    "seo.f2": "Snap a photo of your plate — AI identifies the foods and estimates portions.",
    "seo.f3": "Track calories, protein, carbs and fat against your daily goals.",
    "seo.f4": "Recipes, weight log, progress charts and CSV export — free.",
  },

  es: {
    "nav.diary": "Diario",
    "nav.trends": "Progreso",
    "nav.goals": "Objetivos",

    "common.cancel": "Cancelar",
    "common.back": "← Volver",
    "common.retry": "Reintentar",
    "common.loading": "Cargando…",
    "common.saving": "Guardando…",
    "common.saved": "Guardado ✓",
    "common.close": "Cerrar",

    "date.today": "Hoy",
    "date.yesterday": "Ayer",

    "meals.breakfast": "Desayuno",
    "meals.lunch": "Almuerzo",
    "meals.dinner": "Cena",
    "meals.snack": "Snacks",

    "auth.loginTagline": "Tu diario y tu campamento siguen donde los dejaste.",
    "auth.registerTagline": "Un diario de comidas que puedes verificar y un campamento que siempre se alegra de verte.",
    "auth.email": "Correo",
    "auth.password": "Contraseña",
    "auth.login": "Iniciar sesión",
    "auth.loggingIn": "Entrando…",
    "auth.noAccount": "¿No tienes cuenta?",
    "auth.createOne": "Crea una",
    "auth.forgot": "¿Olvidaste tu contraseña?",
    "auth.name": "Nombre",
    "auth.namePlaceholder": "¿Cómo te llamamos?",
    "auth.passwordMin": "Mínimo 8 caracteres",
    "auth.passwordTooShort": "La contraseña debe tener al menos 8 caracteres",
    "auth.signup": "Crear cuenta",
    "auth.creating": "Creando cuenta…",
    "auth.haveAccount": "¿Ya tienes cuenta?",
    "auth.loginFailed": "No se pudo iniciar sesión",
    "auth.registerFailed": "No se pudo crear la cuenta",

    "forgot.title": "Recupera tu contraseña",
    "forgot.text": "Escribe tu correo y te enviaremos un enlace para restablecerla.",
    "forgot.send": "Enviar enlace",
    "forgot.sending": "Enviando…",
    "forgot.sent": "Si ese correo tiene cuenta, el enlace va en camino. Revisa tu bandeja.",
    "reset.title": "Elige una contraseña nueva",
    "reset.newPassword": "Contraseña nueva",
    "reset.confirm": "Cambiar contraseña",
    "reset.changing": "Cambiando…",
    "reset.done": "Contraseña cambiada — ya puedes iniciar sesión.",
    "reset.invalid": "Al enlace le falta el código. Pide uno nuevo.",

    "dash.yourDay": "Tu día",
    "dash.usersDay": "El día de {name}",
    "dash.protein": "Proteína",
    "dash.carbs": "Carbohidratos",
    "dash.fat": "Grasa",
    "dash.scan": "Escanear código",
    "dash.photo": "Foto del plato",
    "dash.manual": "Entrada manual",
    "dash.suggest": "¿Qué como ahora?",
    "dash.loading": "Cargando tu diario…",
    "dash.loadError": "No se pudo cargar este día",
    "dash.prevDay": "Día anterior",
    "dash.nextDay": "Día siguiente",

    "ring.of": "de {goal} kcal",
    "ring.left": "te quedan {n}",
    "ring.over": "{n} de más",
    "ring.aria": "{consumed} de {goal} calorías consumidas",

    "meal.noFoods": "Aún no hay comidas registradas.",
    "meal.addFood": "Añadir comida",
    "meal.copyYesterday": "Copiar de ayer",
    "meal.nothingYesterday": "Ayer no registraste nada en esta comida.",
    "meal.editAmount": "Editar cantidad",
    "meal.remove": "Quitar",
    "meal.removeConfirm": "¿Quitar {name} de {meal}?",
    "meal.save": "Guardar",

    "suggest.title": "Ideas para tu comida",
    "suggest.subtitle": "Según lo que te queda hoy.",
    "suggest.loading": "Pensando ideas…",

    "add.title": "Añadir comida",
    "add.search": "Busca en tus alimentos…",
    "add.recent": "Recientes",
    "add.saved": "Guardados",
    "add.frequent": "Frecuentes",
    "add.scanned": "Escaneados",
    "add.recipes": "Recetas",
    "add.empty": "Aquí no hay nada todavía.",
    "add.emptyHintScan": "Los productos que escanees aparecerán aquí para reutilizarlos.",
    "add.emptyHintLog": "Los alimentos que registres o guardes aparecerán aquí.",
    "add.offResults": "Resultados de OpenFoodFacts",
    "add.offSearching": "Buscando en OpenFoodFacts…",
    "add.offNone": "No hay productos para «{q}».",
    "add.loadError": "No se pudieron cargar los alimentos",
    "add.deleteFood": "¿Quitar «{name}» de tu biblioteca?",
    "add.manageRecipes": "Gestionar recetas",
    "add.noRecipes": "Aún no tienes recetas. Crea una para registrar varios alimentos de un toque.",

    "qty.amount": "Cantidad (g)",
    "qty.serving": "ración",
    "qty.servings": "raciones",
    "qty.addToDiary": "Añadir al diario",
    "qty.adding": "Añadiendo…",

    "recipe.logTitle": "Registrar receta",
    "recipe.portions": "Porciones",
    "recipe.logN": "Añadir {n} ingredientes",
    "recipes.title": "Recetas",
    "recipes.intro": "Agrupa alimentos que comes juntos y regístralos de un toque.",
    "recipes.new": "Nueva receta",
    "recipes.name": "Nombre de la receta",
    "recipes.namePlaceholder": "p. ej., Ensalada de pollo",
    "recipes.addIngredients": "Añade ingredientes de tu biblioteca",
    "recipes.empty": "Aún no tienes recetas.",
    "recipes.save": "Guardar receta",
    "recipes.deleteConfirm": "¿Eliminar la receta «{name}»?",
    "recipes.items": "{n} ingredientes",
    "recipes.needItems": "Añade al menos un ingrediente",
    "recipes.perRecipe": "por receta",

    "product.loading": "Buscando el producto…",
    "product.notFound": "Producto no encontrado",
    "product.stillManual": "Aún puedes añadirlo a mano si conoces sus valores nutricionales.",
    "product.enterManually": "Añadir a mano",
    "product.barcode": "Código {code}",
    "product.meal": "Comida",
    "product.calories": "Calorías",
    "product.addTo": "Añadir a {meal}",
    "product.failed": "No se pudo añadir",
    "product.fiber": "Fibra",
    "product.sugar": "Azúcar",
    "product.sodium": "Sodio",
    "product.per100": "por 100 g",

    "manual.title": "Nuevo alimento",
    "manual.intro": "Créalo una vez y quedará en tu biblioteca para registrarlo rápido.",
    "manual.name": "Nombre",
    "manual.namePlaceholder": "p. ej., Avena con yogur",
    "manual.brand": "Marca",
    "manual.optional": "(opcional)",
    "manual.barcodeLink": "Se vinculará al código {code}.",
    "manual.basis": "Los valores nutricionales son",
    "manual.perServing": "Por ración",
    "manual.per100": "Por 100 g",
    "manual.servingSize": "Tamaño de la ración (g)",
    "manual.calories": "Calorías (kcal)",
    "manual.more": "Más nutrientes (opcional)",
    "manual.logNow": "Registrarlo ahora también",
    "manual.amountToLog": "Cantidad a registrar (g)",
    "manual.defaultAmount": "por defecto: {n} g",
    "manual.saveLog": "Guardar y registrar",
    "manual.saveOnly": "Guardar alimento",
    "manual.servingRequired": "Indica el tamaño de la ración en gramos",
    "manual.saveError": "No se pudo guardar el alimento",

    "photo.title": "Foto de tu plato",
    "photo.intro": "Haz una foto y la IA estima qué hay en el plato. Revisas y ajustas todo antes de guardar.",
    "photo.take": "Hacer una foto",
    "photo.upload": "Subir de la galería",
    "photo.preparing": "Preparando la foto…",
    "photo.retake": "Repetir foto",
    "photo.chooseAnother": "Elegir otra",
    "photo.analyze": "Analizar foto",
    "photo.analyzing": "Analizando…",
    "photo.identifying": "Identificando alimentos en tu foto…",
    "photo.detected": "Alimentos detectados",
    "photo.detectedHint": "Ajusta nombres, porciones y valores antes de guardar. Desmarca lo que no cuadre.",
    "photo.noFoods": "No se detectaron alimentos en la foto.",
    "photo.portion": "Porción (g)",
    "photo.addToMeal": "Añadir a la comida",
    "photo.addN": "Añadir {n} elemento(s)",
    "photo.analyzeError": "No se pudo analizar la foto",
    "photo.saveError": "No se pudieron guardar los registros",

    "scan.title": "Escanear un código",
    "scan.intro": "Apunta la cámara al código de barras del producto — la nutrición se busca en OpenFoodFacts.",
    "scan.denied": "Sin permiso de cámara. Actívalo en el navegador o escribe el código abajo.",
    "scan.noCamera": "Este dispositivo no tiene cámara. Escribe el código abajo.",
    "scan.failed": "No se pudo iniciar la cámara. Escribe el código abajo.",
    "scan.typePlaceholder": "…o escribe el número del código",
    "scan.search": "Buscar",

    "trends.title": "Progreso",
    "trends.days7": "7 días",
    "trends.days30": "30 días",
    "trends.calories": "Calorías por día",
    "trends.streak": "Racha de {n} días registrando",
    "trends.streakNone": "Sin racha todavía — registra algo hoy.",
    "trends.avg": "Promedios diarios (días con registro)",
    "trends.weight": "Peso corporal",
    "trends.logWeight": "Registrar peso",
    "trends.weightKg": "Peso (kg)",
    "trends.noWeights": "Aún no hay registros de peso — añade el primero arriba.",
    "trends.noData": "Nada registrado en este periodo todavía.",
    "trends.goal": "objetivo",
    "trends.loadError": "No se pudo cargar tu progreso",

    "goals.title": "Perfil y objetivos diarios",
    "goals.signedInAs": "Sesión iniciada como {email}",
    "goals.displayName": "Nombre",
    "goals.dailyCalories": "Calorías diarias (kcal)",
    "goals.macroSum": "Tus macros suman ≈{kcal} kcal (4 kcal/g proteína y carbohidratos, 9 kcal/g grasa).",
    "goals.saveTargets": "Guardar objetivos",
    "goals.diary": "← Diario",
    "goals.saveError": "No se pudieron guardar los objetivos",
    "goals.calc": "Calcular mis objetivos",
    "goals.calcIntro": "Estima las calorías con la fórmula Mifflin-St Jeor y reparte macros (1,8 g/kg de proteína, 25 % de calorías de grasa).",
    "goals.sex": "Sexo",
    "goals.male": "Hombre",
    "goals.female": "Mujer",
    "goals.age": "Edad",
    "goals.height": "Estatura (cm)",
    "goals.weight": "Peso (kg)",
    "goals.activity": "Actividad",
    "goals.act.sedentary": "Sedentaria",
    "goals.act.light": "Ligera (1–3 entrenos/sem)",
    "goals.act.moderate": "Moderada (3–5/sem)",
    "goals.act.active": "Alta (6–7/sem)",
    "goals.objective": "Objetivo",
    "goals.obj.lose": "Perder grasa",
    "goals.obj.maintain": "Mantener",
    "goals.obj.gain": "Ganar músculo",
    "goals.applyCalc": "Usar estos valores",

    "account.title": "Cuenta",
    "account.language": "Idioma",
    "account.changePassword": "Cambiar contraseña",
    "account.currentPassword": "Contraseña actual",
    "account.newPassword": "Contraseña nueva",
    "account.passwordChanged": "Contraseña cambiada ✓",
    "account.export": "Descargar mis datos (CSV)",
    "account.exportError": "No se pudo descargar el archivo",
    "account.delete": "Eliminar cuenta",
    "account.deleteWarning": "Esto elimina tu cuenta y todos tus datos de forma permanente. Escribe tu contraseña para confirmar.",
    "account.deleteBtn": "Eliminar definitivamente",
    "account.logout": "Cerrar sesión",

    "api.network": "No se pudo conectar con el servidor. ¿Está encendido?",

    "seo.heading": "Qué puedes hacer con MacroMate",
    "seo.f1": "Escanea códigos de barras: nutrición de más de 2,9 millones de productos (OpenFoodFacts).",
    "seo.f2": "Haz una foto del plato: la IA identifica los alimentos y estima las porciones.",
    "seo.f3": "Sigue calorías, proteína, carbohidratos y grasa frente a tus objetivos diarios.",
    "seo.f4": "Recetas, registro de peso, gráficas de progreso y exportación CSV — gratis.",
  },
};

// redesign strings override / extend the base dictionaries
for (const lang of Object.keys(STRINGS)) Object.assign(STRINGS[lang], APP_STRINGS[lang], FOOD_STRINGS[lang], GAME_STRINGS[lang], OPS_STRINGS[lang], LOCAL_STRINGS[lang]);

const LANG_KEY = "mm_lang";

function detectLang() {
  try {
    const stored = localStorage.getItem(LANG_KEY);
    if (stored === "en" || stored === "es") return stored;
  } catch {
    /* private mode */
  }
  return (navigator.language || "en").toLowerCase().startsWith("es") ? "es" : "en";
}

// module-level mirror so non-React code (api.js) can localize messages
let currentLang = detectLang();
export function getLang() {
  return currentLang;
}
export function translate(key, vars) {
  let s = STRINGS[currentLang][key] ?? STRINGS.en[key] ?? key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, v);
  }
  return s;
}

const I18nContext = createContext(null);

export function I18nProvider({ children }) {
  const [lang, setLangState] = useState(currentLang);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const value = useMemo(() => {
    const t = (key, vars) => {
      let s = STRINGS[lang][key] ?? STRINGS.en[key] ?? key;
      if (vars) {
        for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, v);
      }
      return s;
    };
    const setLang = (l) => {
      currentLang = l;
      try {
        localStorage.setItem(LANG_KEY, l);
      } catch {
        /* private mode */
      }
      setLangState(l);
    };
    return { t, lang, setLang };
  }, [lang]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useT() {
  return useContext(I18nContext);
}
