/**
 * Hinglish Normalization & Terminology Engine
 * Maps natural Hindi-English mixed gym phrases into normalized concepts.
 */

export const HINGLISH_NUMBER_WORDS = {
  ek: 1,
  do: 2,
  teen: 3,
  char: 4,
  chaar: 4,
  paanch: 5,
  panch: 5,
  chhe: 6,
  che: 6,
  saat: 7,
  aath: 8,
  nau: 9,
  das: 10,
  gyarah: 11,
  barah: 12,
  pandrah: 15,
  bees: 20,
  pachees: 25,
  tees: 30,
  paintis: 35,
  chalis: 40,
  chaalis: 40,
  paintalis: 45,
  pachaas: 50,
  saath: 60,
  sattar: 70,
  assi: 80,
  nabbe: 90,
  sau: 100,
};

export const COMMON_EXERCISES = [
  { keywords: ["bench", "chest press", "bench press"], standard: "Bench Press" },
  { keywords: ["incline bench", "incline press"], standard: "Incline Dumbbell Press" },
  { keywords: ["decline bench"], standard: "Decline Bench Press" },
  { keywords: ["squat", "squats"], standard: "Barbell Back Squat" },
  { keywords: ["deadlift", "deadlifts"], standard: "Conventional Deadlift" },
  { keywords: ["overhead press", "ohp", "military press", "shoulder press"], standard: "Overhead Shoulder Press" },
  { keywords: ["lat pulldown", "pulldown"], standard: "Lat Pulldown" },
  { keywords: ["barbell row", "bent over row", "rowing"], standard: "Bent Over Barbell Row" },
  { keywords: ["bicep curl", "biceps curl", "dumbbell curl", "curl"], standard: "Dumbbell Bicep Curl" },
  { keywords: ["hammer curl"], standard: "Hammer Curl" },
  { keywords: ["tricep pushdown", "cable pushdown"], standard: "Tricep Rope Pushdown" },
  { keywords: ["skull crusher", "skullcrusher"], standard: "Skull Crusher" },
  { keywords: ["leg press"], standard: "Leg Press" },
  { keywords: ["leg curl", "hamstring curl"], standard: "Lying Leg Curl" },
  { keywords: ["leg extension", "quad extension"], standard: "Leg Extension" },
  { keywords: ["lateral raise", "side raise", "delts raise"], standard: "Dumbbell Lateral Raise" },
  { keywords: ["pull up", "pullups", "chin up"], standard: "Pull Up" },
  { keywords: ["push up", "pushups"], standard: "Push Up" },
  { keywords: ["plank"], standard: "Plank" },
  { keywords: ["calf raise"], standard: "Standing Calf Raise" },
];

export const COMMON_FOODS = [
  { keywords: ["doodh", "milk", "glass milk"], name: "Milk", unit: "glass", calories: 150, protein: 8, carbs: 12, fats: 8 },
  { keywords: ["anda", "ande", "egg", "eggs", "boiled egg"], name: "Boiled Eggs", unit: "piece", calories: 75, protein: 6, carbs: 0.5, fats: 5 },
  { keywords: ["kela", "kele", "banana", "bananas"], name: "Banana", unit: "piece", calories: 105, protein: 1.3, carbs: 27, fats: 0.3 },
  { keywords: ["roti", "rotis", "chapati", "phulka"], name: "Roti (Chapati)", unit: "piece", calories: 95, protein: 3, carbs: 19, fats: 0.5 },
  { keywords: ["chawal", "rice", "white rice", "brown rice"], name: "Cooked Rice", unit: "bowl", calories: 200, protein: 4, carbs: 45, fats: 0.4 },
  { keywords: ["daal", "dal", "lentil", "lentils"], name: "Cooked Dal", unit: "bowl", calories: 160, protein: 9, carbs: 22, fats: 3.5 },
  { keywords: ["paneer", "cottage cheese"], name: "Paneer", unit: "g", calories: 265, protein: 18, carbs: 4, fats: 20 },
  { keywords: ["chicken", "chicken breast"], name: "Chicken Breast", unit: "g", calories: 165, protein: 31, carbs: 0, fats: 3.6 },
  { keywords: ["oats", "oatmeal"], name: "Oats", unit: "bowl", calories: 220, protein: 8, carbs: 38, fats: 4 },
  { keywords: ["soya chunks", "soyabean", "soya"], name: "Soya Chunks", unit: "g", calories: 345, protein: 52, carbs: 33, fats: 0.5 },
  { keywords: ["whey", "protein shake", "scoop whey"], name: "Whey Protein", unit: "scoop", calories: 120, protein: 24, carbs: 3, fats: 1.5 },
];

/**
 * Normalizes input speech string by substituting phonetic number words
 */
export function normalizeHinglishTranscript(transcript = "") {
  if (!transcript || typeof transcript !== "string") return "";

  let cleaned = transcript.trim().toLowerCase();

  // Replace Hinglish numbers with digits
  for (const [word, val] of Object.entries(HINGLISH_NUMBER_WORDS)) {
    const regex = new RegExp(`\\b${word}\\b`, "gi");
    cleaned = cleaned.replace(regex, String(val));
  }

  // Normalize weight terms
  cleaned = cleaned.replace(/\b(kilo|kilos|kg|kgs)\b/gi, "kg");
  cleaned = cleaned.replace(/\b(pounds|pound|lbs|lb)\b/gi, "lbs");

  // Normalize rep terms
  cleaned = cleaned.replace(/\b(repetitions|repetition|reps|rep|baar)\b/gi, "reps");

  // Normalize sets terms
  cleaned = cleaned.replace(/\b(rounds|round|sets|set)\b/gi, "sets");

  // Normalize timer terms
  cleaned = cleaned.replace(/\b(second|seconds|sec|secs|s)\b/gi, "seconds");
  cleaned = cleaned.replace(/\b(minute|minutes|min|mins|m)\b/gi, "minutes");

  // Normalize water & hydration terms
  cleaned = cleaned.replace(/\b(litres|litre|liters|liter|ltrs|ltr)\b/gi, "liter");
  cleaned = cleaned.replace(/\b(milliliters|milliliter|milli|mls|ml)\b/gi, "ml");
  cleaned = cleaned.replace(/\b(gilaas|glass|glasses|cup|cups)\b/gi, "glass");
  cleaned = cleaned.replace(/\b(paani|pani)\b/gi, "pani");

  return cleaned;
}

/**
 * Extracts exercise from transcript if present
 */
export function matchExercise(text = "") {
  const norm = text.toLowerCase();
  for (const ex of COMMON_EXERCISES) {
    if (ex.keywords.some((k) => norm.includes(k))) {
      return ex.standard;
    }
  }
  return null;
}

/**
 * Detects if user utterance is an affirmative confirmation
 */
export function isAffirmativeConfirmation(text = "") {
  const norm = text.trim().toLowerCase();
  const yesTokens = [
    "haan", "ha", "yes", "save", "save kar", "save kar do", "theek hai",
    "bilkul", "confirm", "ok", "okay", "done", "pakka", "kar do", "yes please"
  ];
  return yesTokens.some((t) => norm === t || norm.startsWith(t) || norm.endsWith(t));
}

/**
 * Detects if user utterance is a cancellation / rejection
 */
export function isNegativeCancellation(text = "") {
  const norm = text.trim().toLowerCase();
  const noTokens = [
    "nahi", "na", "no", "ruko", "cancel", "mat save kar", "stop", "rehndo",
    "chhod do", "galat hai", "wrong", "don't save", "undo"
  ];
  return noTokens.some((t) => norm === t || norm.startsWith(t) || norm.endsWith(t));
}
