const SKIN_ROUTINE_TYPES = new Set(["am", "pm", "weekly", "custom"]);
const HAIR_ROUTINE_TYPES = new Set(["am", "pm", "wash_day", "weekly", "custom"]);

const SKIN_CATEGORIES = new Set([
  "cleanser",
  "toner",
  "serum",
  "treatment",
  "moisturizer",
  "sunscreen",
  "exfoliant",
  "mask",
  "eye_care",
  "lip_care",
  "other",
]);

const HAIR_CATEGORIES = new Set([
  "oil_massage",
  "pre_wash",
  "shampoo",
  "conditioner",
  "hair_mask",
  "serum_tonic",
  "leave_in",
  "scalp_treatment",
  "heat_protectant",
  "supplement_habit",
  "other",
]);

const DAY_NAME_MAP = {
  sun: 0,
  sunday: 0,
  mon: 1,
  monday: 1,
  tue: 2,
  tues: 2,
  tuesday: 2,
  wed: 3,
  wednesday: 3,
  thu: 4,
  thur: 4,
  thurs: 4,
  thursday: 4,
  fri: 5,
  friday: 5,
  sat: 6,
  saturday: 6,
};

const normalizeWeekdays = (rawWeekdays, frequency) => {
  if (Array.isArray(rawWeekdays) && rawWeekdays.length > 0) {
    const parsed = rawWeekdays
      .map((item) => {
        if (typeof item === "number" && Number.isInteger(item)) return item;
        const trimmed = String(item || "").trim().toLowerCase();
        if (/^[0-6]$/.test(trimmed)) return Number(trimmed);
        return DAY_NAME_MAP[trimmed];
      })
      .filter((d) => Number.isInteger(d) && d >= 0 && d <= 6);
    if (parsed.length > 0) return Array.from(new Set(parsed));
  }
  if (frequency === "weekdays") return [1, 2, 3, 4, 5];
  return [0, 1, 2, 3, 4, 5, 6];
};

export const getSampleCareJson = (domain = "skin") => {
  if (domain === "hair") {
    return JSON.stringify(
      {
        routines: [
          {
            name: "Daily Scalp AM Routine",
            routineType: "am",
            timeOfDay: "08:00",
            description: "Quick daily hydration and light scalp care",
            steps: [
              {
                name: "Gentle Finger Detangling",
                category: "other",
                productName: "Wide-tooth comb",
                frequency: "daily",
                estimatedMinutes: 2,
              },
              {
                name: "Leave-In Hydration Mist",
                category: "leave_in",
                productName: "Light Peptide Leave-In",
                frequency: "daily",
                estimatedMinutes: 2,
                notes: "Apply to mid-lengths and ends",
              },
            ],
          },
          {
            name: "Wash Day Recovery Routine",
            routineType: "wash_day",
            timeOfDay: "19:00",
            description: "Twice-weekly cleanse and deep conditioning",
            steps: [
              {
                name: "Pre-Wash Warm Oil Massage",
                category: "oil_massage",
                productName: "Rosemary & Jojoba Oil",
                frequency: "custom",
                weekdays: ["Wed", "Sun"],
                estimatedMinutes: 10,
              },
              {
                name: "Gentle Sulfate-Free Shampoo",
                category: "shampoo",
                frequency: "custom",
                weekdays: ["Wed", "Sun"],
                estimatedMinutes: 4,
              },
              {
                name: "Nourishing Hair Mask",
                category: "hair_mask",
                frequency: "custom",
                weekdays: ["Sun"],
                estimatedMinutes: 10,
                isOptional: true,
              },
            ],
          },
        ],
      },
      null,
      2
    );
  }

  return JSON.stringify(
    {
      routines: [
        {
          name: "Morning Glow AM",
          routineType: "am",
          timeOfDay: "07:30",
          description: "Hydrate and protect with SPF",
          steps: [
            {
              name: "Gentle Gel Cleanser",
              category: "cleanser",
              productName: "pH-Balanced Cleanser",
              frequency: "daily",
              estimatedMinutes: 2,
            },
            {
              name: "Vitamin C Antioxidant Serum",
              category: "serum",
              frequency: "daily",
              estimatedMinutes: 1,
            },
            {
              name: "Broad Spectrum Sunscreen SPF 50",
              category: "sunscreen",
              frequency: "daily",
              estimatedMinutes: 2,
              notes: "Apply two fingers worth 15 mins before sun",
            },
          ],
        },
        {
          name: "Evening Repair PM",
          routineType: "pm",
          timeOfDay: "21:30",
          steps: [
            {
              name: "Double Cleanse",
              category: "cleanser",
              frequency: "daily",
              estimatedMinutes: 3,
            },
            {
              name: "Barrier Repair Moisturizer",
              category: "moisturizer",
              frequency: "daily",
              estimatedMinutes: 2,
            },
          ],
        },
      ],
    },
    null,
    2
  );
};

export const generateCareAiPrompt = (domain = "skin", customNotes = "") => {
  const isSkin = domain === "skin";
  const routineTypes = isSkin
    ? `"am" | "pm" | "weekly" | "custom"`
    : `"am" | "pm" | "wash_day" | "weekly" | "custom"`;
  const categories = isSkin
    ? `"cleanser" | "toner" | "serum" | "treatment" | "moisturizer" | "sunscreen" | "exfoliant" | "mask" | "eye_care" | "lip_care" | "other"`
    : `"oil_massage" | "pre_wash" | "shampoo" | "conditioner" | "hair_mask" | "serum_tonic" | "leave_in" | "scalp_treatment" | "heat_protectant" | "supplement_habit" | "other"`;

  return [
    `Create a practical, beginner-friendly ${isSkin ? "skincare" : "hair & scalp care"} routine plan as VALID JSON ONLY (wrapped in \`\`\`json ... \`\`\`).`,
    customNotes ? `My preferences / concerns: ${customNotes}` : null,
    `Follow this exact schema:`,
    `{`,
    `  "routines": [`,
    `    {`,
    `      "name": "Routine title",`,
    `      "routineType": ${routineTypes},`,
    `      "timeOfDay": "HH:MM (24h)",`,
    `      "description": "Short summary",`,
    `      "steps": [`,
    `        {`,
    `          "name": "Unique step name",`,
    `          "category": ${categories},`,
    `          "productName": "Optional product type or name",`,
    `          "description": "Short how-to",`,
    `          "frequency": "daily" | "weekdays" | "custom",`,
    `          "weekdays": [0,1,2,3,4,5,6],`,
    `          "estimatedMinutes": 2,`,
    `          "isOptional": false`,
    `        }`,
    `      ]`,
    `    }`,
    `  ]`,
    `}`,
    `Reply ONLY with the JSON code block.`,
  ]
    .filter(Boolean)
    .join("\n");
};

export const parseCareRoutineJson = (rawText, domain = "skin") => {
  let cleaned = String(rawText || "").trim();
  if (!cleaned) return { ok: false, error: "Paste routine JSON above to preview and import." };

  const fenceMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch && fenceMatch[1]) {
    cleaned = fenceMatch[1].trim();
  } else {
    const firstObj = cleaned.indexOf("{");
    const firstArr = cleaned.indexOf("[");
    let start = -1;
    let end = -1;
    if (firstObj !== -1 && (firstArr === -1 || firstObj < firstArr)) {
      start = firstObj;
      end = cleaned.lastIndexOf("}");
    } else if (firstArr !== -1) {
      start = firstArr;
      end = cleaned.lastIndexOf("]");
    }
    if (start !== -1 && end > start) {
      cleaned = cleaned.slice(start, end + 1);
    }
  }

  cleaned = cleaned.replace(/,\s*([}\]])/g, "$1");

  let parsed;
  try {
    parsed = JSON.parse(cleaned);
  } catch (_) {
    return {
      ok: false,
      error: "Could not parse JSON. Check quotes, commas, or brackets (you can paste a ```json block too).",
    };
  }

  let rawRoutines = [];
  if (Array.isArray(parsed)) {
    rawRoutines = parsed;
  } else if (parsed && typeof parsed === "object") {
    if (Array.isArray(parsed.routines)) rawRoutines = parsed.routines;
    else if (parsed.routine && typeof parsed.routine === "object") rawRoutines = [parsed.routine];
    else if (parsed.name || Array.isArray(parsed.steps)) rawRoutines = [parsed];
  }

  if (!rawRoutines.length) {
    return {
      ok: false,
      error: 'Expected `{ "routines": [ ... ] }`, `[ ... ]`, or a single routine `{ "name": "...", "steps": [...] }`.',
    };
  }

  const allowedTypes = domain === "hair" ? HAIR_ROUTINE_TYPES : SKIN_ROUTINE_TYPES;
  const allowedCategories = domain === "hair" ? HAIR_CATEGORIES : SKIN_CATEGORIES;

  const routines = [];
  let totalSteps = 0;

  for (let i = 0; i < rawRoutines.length; i++) {
    const r = rawRoutines[i];
    if (!r || typeof r !== "object") {
      return { ok: false, error: `Routine #${i + 1} must be a JSON object.` };
    }
    const name = String(r.name || r.title || "").trim();
    if (!name) {
      return { ok: false, error: `Routine #${i + 1} is missing a "name".` };
    }
    if (!Array.isArray(r.steps) || r.steps.length === 0) {
      return { ok: false, error: `Routine "${name}" must include a non-empty "steps" array.` };
    }

    const typeRaw = String(r.routineType || r.type || "custom").trim().toLowerCase();
    const routineType = allowedTypes.has(typeRaw) ? typeRaw : "custom";

    const seenNames = new Set();
    const steps = [];
    for (let j = 0; j < r.steps.length; j++) {
      const rawStep = typeof r.steps[j] === "string" ? { name: r.steps[j] } : r.steps[j];
      const stepName = String(rawStep?.name || rawStep?.title || rawStep?.stepName || "").trim();
      if (!stepName) {
        return { ok: false, error: `"${name}" step #${j + 1} is missing a "name".` };
      }
      const lower = stepName.toLowerCase();
      if (seenNames.has(lower)) {
        return { ok: false, error: `"${name}" has duplicate step "${stepName}". Step names must be unique per routine.` };
      }
      seenNames.add(lower);

      const freqRaw = String(rawStep?.frequency || "daily").trim().toLowerCase();
      const frequency = ["daily", "weekdays", "custom"].includes(freqRaw) ? freqRaw : "daily";
      const catRaw = String(rawStep?.category || "other").trim().toLowerCase();

      steps.push({
        name: stepName.slice(0, 100),
        category: allowedCategories.has(catRaw) ? catRaw : "other",
        productName: String(rawStep?.productName || "").trim().slice(0, 140),
        description: String(rawStep?.description || "").trim().slice(0, 400),
        scheduledTime: String(rawStep?.scheduledTime || "").trim().slice(0, 20),
        frequency,
        weekdays: normalizeWeekdays(rawStep?.weekdays, frequency),
        estimatedMinutes: Math.min(90, Math.max(1, Number(rawStep?.estimatedMinutes) || (domain === "hair" ? 3 : 2))),
        notes: String(rawStep?.notes || "").trim().slice(0, 300),
        isOptional: Boolean(rawStep?.isOptional),
        isActive: rawStep?.isActive !== false,
      });
    }

    totalSteps += steps.length;
    routines.push({
      name: name.slice(0, 100),
      routineType,
      timeOfDay: String(
        r.timeOfDay || (routineType === "am" ? "08:00" : routineType === "pm" ? "21:30" : "19:00")
      ).trim(),
      description: String(r.description || "").trim().slice(0, 400),
      steps,
    });
  }

  return {
    ok: true,
    routines,
    totalSteps,
  };
};
