// % Daily Value, serving declarations, calories from macronutrients, simplified-format test.
// 21 CFR 101.9(b)(7), (b)(8), (c)(1)(i), (c)(7), (c)(8)(iii), (d)(7)(ii), (f).
import { DRV, nutrient, RDI, type NutrientId, type VitaminMineralId } from "./data.js";
import { assertAmount, declare, roundToIncrement, type DeclareOptions } from "./round.js";

const EPS = 1e-9;

/**
 * Round a percent of a DRV.
 * 21 CFR 101.9(d)(7)(ii): "expressed to the nearest whole percent".
 */
export function roundPercentDRV(percent: number): number {
  return roundToIncrement(assertAmount(percent, "percent"), 1);
}

/**
 * Round a percent of an RDI (vitamins and minerals).
 * 21 CFR 101.9(c)(8)(iii): nearest 2% up to and including 10%; nearest 5% above 10% and up to and
 * including 50%; nearest 10% above 50%.
 * Under 2% the regulation also allows a zero; pass `belowTwoPercent: "zero"` to use that.
 */
export function roundPercentRDI(percent: number, options: { belowTwoPercent?: "round" | "zero" } = {}): number {
  const p = assertAmount(percent, "percent");
  if (p < 2 - EPS && options.belowTwoPercent === "zero") return 0; // (c)(8)(iii): < 2% "may be declared by a zero"
  if (p <= 10 + EPS) return roundToIncrement(p, 2); // <= 10% -> nearest 2%
  if (p <= 50 + EPS) return roundToIncrement(p, 5); // > 10% to 50% -> nearest 5%
  return roundToIncrement(p, 10); // > 50% -> nearest 10%
}

export interface PercentOptions extends DeclareOptions {
  /**
   * 21 CFR 101.9(d)(7)(ii) allows the percent to be calculated from "either the amount declared on the
   * label ... or the actual amount ... (i.e., before rounding)".
   * Default "actual". An amount declared as zero always gives 0%.
   */
  basis?: "actual" | "declared";
}

/**
 * % Daily Value for adults and children 4 years and older, or null when the nutrient has no Daily Value
 * (trans fat, total sugars, ...) and for protein, whose percent needs the PDCAAS: see
 * {@link percentDailyValueProtein}.
 *
 * @example percentDailyValue("totalFat", 8) // 10
 * @example percentDailyValue("iron", 8) // 45
 */
export function percentDailyValue(id: NutrientId, actual: number, options: PercentOptions = {}): number | null {
  const meta = nutrient(id);
  const x = assertAmount(actual, meta.name);
  if (meta.dailyValue === undefined || id === "protein") return null;
  const d = declare(id, x, options);
  if (d.amount === 0) return 0;
  // a "less than" statement has no single declared amount, so the actual amount is used
  const basis = options.basis === "declared" && !d.lessThan ? d.amount : x;
  const p = (basis / meta.dailyValue) * 100;
  return meta.dailyValueKind === "RDI" ? roundPercentRDI(p, options) : roundPercentDRV(p);
}

/**
 * Protein % Daily Value.
 * 21 CFR 101.9(c)(7)(ii): corrected amount = grams of protein x PDCAAS, the score set at 1.00 when above;
 * (c)(7)(iii): DRV of 50 g for adults and children >= 4 years; (c)(7)(i): nearest whole percent.
 */
export function percentDailyValueProtein(grams: number, pdcaas: number): number {
  const g = assertAmount(grams, "grams");
  const score = Math.min(1, assertAmount(pdcaas, "pdcaas")); // (c)(7)(ii): above 1.00 -> 1.00
  return roundPercentDRV(((g * score) / DRV.protein) * 100);
}

/**
 * Servings per container.
 * 21 CFR 101.9(b)(8)(i): nearest whole number, except between 2 and 5 servings: nearest 0.5.
 * "Rounding should be indicated by the use of the term about (e.g., about 2 servings, about 3.5 servings)."
 * Random-weight products ("varied", (b)(8)(iii)) are not handled.
 */
export function roundServingsPerContainer(servings: number): { value: number; about: boolean; text: string } {
  const x = assertAmount(servings, "servings");
  if (x === 0) throw new RangeError("servings must be greater than 0");
  const value = x >= 2 && x <= 5 ? roundToIncrement(x, 0.5) : Math.max(1, roundToIncrement(x, 1));
  const about = Math.abs(value - x) > 1e-6;
  return { value, about, text: `${about ? "about " : ""}${value} ${value === 1 ? "serving" : "servings"} per container` };
}

/**
 * Metric equivalent of the household measure, in g or mL.
 * 21 CFR 101.9(b)(7)(ii): nearest whole number, except: between 2 and 5 g (mL) -> nearest 0.5;
 * less than 2 g (mL) -> 0.1 increments.
 */
export function roundServingMetric(quantity: number): number {
  const x = assertAmount(quantity, "quantity");
  if (x < 2) return roundToIncrement(x, 0.1); // (b)(7)(ii): < 2 -> 0.1 increments
  if (x < 5) return roundToIncrement(x, 0.5); // (b)(7)(ii): 2 to 5 -> nearest 0.5
  return roundToIncrement(x, 1); // (b)(7)(ii): nearest whole number
}

export interface Macros {
  /** grams of total fat (actual, before rounding) */
  fat: number;
  /** grams of total carbohydrate */
  carbohydrate: number;
  /** grams of protein */
  protein: number;
  /** grams of dietary fiber (non-digestible carbohydrate), default 0 */
  fiber?: number;
  /** grams of sugar alcohol, default 0 */
  sugarAlcohol?: number;
}

/**
 * Calories from the general factors, applied to actual amounts (before rounding) as 101.9(c)(1)(i) requires.
 * - `general`: 21 CFR 101.9(c)(1)(i)(B), 4-4-9 for protein, total carbohydrate, total fat.
 * - `lowerBound`: 21 CFR 101.9(c)(1)(i)(C) with every gram of fiber and sugar alcohol counted as 0 calories.
 *   The real (C) figure is at or above this, because (C) gives soluble fiber 2 cal/g and most sugar
 *   alcohols 1.6 to 3.0 cal/g ((c)(1)(i)(F)); the library does not know the split.
 */
export function caloriesFromMacros(m: Macros): { general: number; lowerBound: number } {
  const fat = assertAmount(m.fat, "fat"), carb = assertAmount(m.carbohydrate, "carbohydrate"), protein = assertAmount(m.protein, "protein");
  const fiber = assertAmount(m.fiber ?? 0, "fiber"), sa = assertAmount(m.sugarAlcohol ?? 0, "sugarAlcohol");
  const general = 9 * fat + 4 * carb + 4 * protein;
  const lowerBound = 9 * fat + 4 * Math.max(0, carb - fiber - sa) + 4 * protein;
  return { general, lowerBound };
}

/** The fifteen nutrients 21 CFR 101.9(f) counts for the simplified format. */
export const SIMPLIFIED_FORMAT_NUTRIENTS = [
  "calories", "totalFat", "saturatedFat", "transFat", "cholesterol", "sodium", "totalCarbohydrate", "dietaryFiber",
  "totalSugars", "addedSugars", "protein", "vitaminD", "calcium", "iron", "potassium",
] as const satisfies readonly NutrientId[];

/**
 * Is this amount "insignificant" for the simplified format?
 * 21 CFR 101.9(f)(1): "that amount that allows a declaration of zero in nutrition labeling, except that
 * for total carbohydrate, dietary fiber, and protein, it shall be an amount that allows a declaration of
 * 'less than 1 gram.'" For vitamins and minerals a zero is allowed under 2% of the RDI ((c)(8)(iii)).
 */
export function isInsignificant(id: NutrientId, actual: number): boolean {
  const x = assertAmount(actual, id);
  if (id === "totalCarbohydrate" || id === "dietaryFiber" || id === "protein") return x < 1;
  if (id in RDI) return x / RDI[id as VitaminMineralId] < 0.02;
  return declare(id, x).amount === 0;
}

/**
 * 21 CFR 101.9(f): the simplified format may be used when a food "contains insignificant amounts of
 * eight or more" of the fifteen listed nutrients. A nutrient with no value given is not counted.
 * (The six-of-twelve test for foods for infants and children 1 through 3 is not covered.)
 */
export function simplifiedFormat(nutrients: Partial<Record<NutrientId, number>>): { eligible: boolean; insignificant: NutrientId[] } {
  const insignificant = SIMPLIFIED_FORMAT_NUTRIENTS.filter((id) => {
    const v = nutrients[id];
    return v !== undefined && isInsignificant(id, v);
  });
  return { eligible: insignificant.length >= 8, insignificant };
}
