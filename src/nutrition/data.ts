// Daily Values and the nutrient table of 21 CFR 101.9(c), for adults and children 4 years and older.
// Verified against the eCFR text of 21 CFR 101.9 (title 21 current as of 2026-11-25).

/**
 * Daily Reference Values, adults and children >= 4 years.
 * 21 CFR 101.9(c)(9); protein also in (c)(7)(iii).
 */
export const DRV = {
  totalFat: 78, // g
  saturatedFat: 20, // g
  cholesterol: 300, // mg
  totalCarbohydrate: 275, // g
  sodium: 2300, // mg
  dietaryFiber: 28, // g
  protein: 50, // g
  addedSugars: 50, // g
} as const;

/**
 * Reference Daily Intakes, adults and children >= 4 years.
 * 21 CFR 101.9(c)(8)(iv), in the order of that table.
 */
export const RDI = {
  vitaminD: 20, // mcg
  calcium: 1300, // mg
  iron: 18, // mg
  potassium: 4700, // mg
  vitaminA: 900, // mcg RAE
  vitaminC: 90, // mg
  vitaminE: 15, // mg
  vitaminK: 120, // mcg
  thiamin: 1.2, // mg
  riboflavin: 1.3, // mg
  niacin: 16, // mg NE
  vitaminB6: 1.7, // mg
  folate: 400, // mcg DFE
  vitaminB12: 2.4, // mcg
  biotin: 30, // mcg
  pantothenicAcid: 5, // mg
  phosphorus: 1250, // mg
  iodine: 150, // mcg
  magnesium: 420, // mg
  zinc: 11, // mg
  selenium: 55, // mcg
  copper: 0.9, // mg
  manganese: 2.3, // mg
  chromium: 35, // mcg
  molybdenum: 45, // mcg
  chloride: 2300, // mg
  choline: 550, // mg
} as const;

export type VitaminMineralId = keyof typeof RDI;

export type RoundingKind = "calories" | "fat" | "cholesterol" | "sodium" | "fluoride" | "gram" | "vitaminMineral";

export type NutrientId =
  | "calories"
  | "totalFat" | "saturatedFat" | "transFat" | "polyunsaturatedFat" | "monounsaturatedFat"
  | "cholesterol" | "sodium" | "fluoride"
  | "totalCarbohydrate" | "dietaryFiber" | "solubleFiber" | "insolubleFiber"
  | "totalSugars" | "addedSugars" | "sugarAlcohol"
  | "protein"
  | VitaminMineralId;

export interface Nutrient {
  id: NutrientId;
  /** The name on a standard vertical panel. */
  name: string;
  /** Unit appended to the amount: "" for calories, else "g", "mg", "mcg" (21 CFR 101.9(d)(7)(i)). */
  unit: "" | "g" | "mg" | "mcg";
  rounding: RoundingKind;
  /** The paragraph of 21 CFR 101.9 that covers this nutrient, e.g. "(c)(2)(i)". */
  paragraph: string;
  /** Mandatory under 101.9(c), subject to the exceptions that paragraph lists. */
  mandatory: boolean;
  /** Daily Value (DRV or RDI) for adults and children >= 4 years, if one is established. */
  dailyValue?: number;
  /** Which table the Daily Value comes from. */
  dailyValueKind?: "DRV" | "RDI";
  /** 0 = flush left, 1 = indented, 2 = indented twice (101.9(c), (d)). */
  indent: 0 | 1 | 2;
}

const n = (
  id: NutrientId, name: string, unit: Nutrient["unit"], rounding: RoundingKind, paragraph: string,
  mandatory: boolean, indent: 0 | 1 | 2, dv?: number, kind?: "DRV" | "RDI",
): Nutrient => ({ id, name, unit, rounding, paragraph, mandatory, indent, ...(dv === undefined ? {} : { dailyValue: dv, dailyValueKind: kind! }) });

const vm = (id: VitaminMineralId, name: string, unit: "mg" | "mcg", mandatory = false): Nutrient =>
  n(id, name, unit, "vitaminMineral", mandatory ? "(c)(8)(ii)" : "(c)(8)(iv)", mandatory, 0, RDI[id], "RDI");

/** Every nutrient 21 CFR 101.9(c) lets a Nutrition Facts panel declare, in the order (c) sets. */
export const NUTRIENTS: readonly Nutrient[] = [
  n("calories", "Calories", "", "calories", "(c)(1)", true, 0),
  n("totalFat", "Total Fat", "g", "fat", "(c)(2)", true, 0, DRV.totalFat, "DRV"),
  n("saturatedFat", "Saturated Fat", "g", "fat", "(c)(2)(i)", true, 1, DRV.saturatedFat, "DRV"),
  n("transFat", "Trans Fat", "g", "fat", "(c)(2)(ii)", true, 1),
  n("polyunsaturatedFat", "Polyunsaturated Fat", "g", "fat", "(c)(2)(iii)", false, 1),
  n("monounsaturatedFat", "Monounsaturated Fat", "g", "fat", "(c)(2)(iv)", false, 1),
  n("cholesterol", "Cholesterol", "mg", "cholesterol", "(c)(3)", true, 0, DRV.cholesterol, "DRV"),
  n("sodium", "Sodium", "mg", "sodium", "(c)(4)", true, 0, DRV.sodium, "DRV"),
  n("fluoride", "Fluoride", "mg", "fluoride", "(c)(5)", false, 0),
  n("totalCarbohydrate", "Total Carbohydrate", "g", "gram", "(c)(6)", true, 0, DRV.totalCarbohydrate, "DRV"),
  n("dietaryFiber", "Dietary Fiber", "g", "gram", "(c)(6)(i)", true, 1, DRV.dietaryFiber, "DRV"),
  n("solubleFiber", "Soluble Fiber", "g", "gram", "(c)(6)(i)(A)", false, 2),
  n("insolubleFiber", "Insoluble Fiber", "g", "gram", "(c)(6)(i)(B)", false, 2),
  n("totalSugars", "Total Sugars", "g", "gram", "(c)(6)(ii)", true, 1),
  n("addedSugars", "Added Sugars", "g", "gram", "(c)(6)(iii)", true, 2, DRV.addedSugars, "DRV"),
  n("sugarAlcohol", "Sugar Alcohol", "g", "gram", "(c)(6)(iv)", false, 1),
  n("protein", "Protein", "g", "gram", "(c)(7)", true, 0, DRV.protein, "DRV"),
  // 101.9(c)(8)(ii): vitamin D, calcium, iron and potassium, in that order
  vm("vitaminD", "Vitamin D", "mcg", true),
  vm("calcium", "Calcium", "mg", true),
  vm("iron", "Iron", "mg", true),
  vm("potassium", "Potassium", "mg", true),
  // voluntary, "in the order established in paragraph (c)(8)(iv)"
  vm("vitaminA", "Vitamin A", "mcg"),
  vm("vitaminC", "Vitamin C", "mg"),
  vm("vitaminE", "Vitamin E", "mg"),
  vm("vitaminK", "Vitamin K", "mcg"),
  vm("thiamin", "Thiamin", "mg"),
  vm("riboflavin", "Riboflavin", "mg"),
  vm("niacin", "Niacin", "mg"),
  vm("vitaminB6", "Vitamin B6", "mg"),
  vm("folate", "Folate", "mcg"),
  vm("vitaminB12", "Vitamin B12", "mcg"),
  vm("biotin", "Biotin", "mcg"),
  vm("pantothenicAcid", "Pantothenic Acid", "mg"),
  vm("phosphorus", "Phosphorus", "mg"),
  vm("iodine", "Iodine", "mcg"),
  vm("magnesium", "Magnesium", "mg"),
  vm("zinc", "Zinc", "mg"),
  vm("selenium", "Selenium", "mcg"),
  vm("copper", "Copper", "mg"),
  vm("manganese", "Manganese", "mg"),
  vm("chromium", "Chromium", "mcg"),
  vm("molybdenum", "Molybdenum", "mcg"),
  vm("chloride", "Chloride", "mg"),
  vm("choline", "Choline", "mg"),
];

const BY_ID = new Map(NUTRIENTS.map((x) => [x.id, x]));

/** Look a nutrient up by id. Throws on an unknown id. */
export function nutrient(id: NutrientId): Nutrient {
  const found = BY_ID.get(id);
  if (!found) throw new RangeError(`Unknown nutrient id: ${String(id)}`);
  return found;
}

/**
 * FDA's recommended increment for the declared amount of each vitamin and mineral.
 * GUIDANCE, not regulation: FDA, Nutrition and Supplement Facts Labels Q&A (Dec. 2019), section VI,
 * question 1 and its table "Recommendations for declaration of quantitative amounts of vitamins and minerals".
 */
export const VITAMIN_MINERAL_GUIDANCE_INCREMENT: Readonly<Record<VitaminMineralId, number>> = {
  vitaminA: 10, vitaminC: 1, calcium: 10, iron: 0.1, vitaminD: 0.1, vitaminE: 0.1, vitaminK: 1,
  thiamin: 0.01, riboflavin: 0.01, niacin: 0.1, vitaminB6: 0.01, folate: 5, vitaminB12: 0.01,
  biotin: 0.1, pantothenicAcid: 0.1, phosphorus: 10, iodine: 1, magnesium: 5, zinc: 0.1, selenium: 1,
  copper: 0.01, manganese: 0.01, chromium: 0.1, molybdenum: 0.1, chloride: 10, potassium: 10, choline: 10,
};
