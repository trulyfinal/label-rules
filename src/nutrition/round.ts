// Rounding rules for declared amounts: 21 CFR 101.9(c).
// Every threshold below was checked against the eCFR text (title 21 current as of 2026-11-25).
import type { Authority } from "../cite.js";
import { nutrient, RDI, VITAMIN_MINERAL_GUIDANCE_INCREMENT, type NutrientId, type VitaminMineralId } from "./data.js";
import { NUTRITION_RULES, type NutritionRuleId } from "./rules.js";

const EPS = 1e-9;
/** Remove binary float noise (0.1 + 0.2 -> 0.3) before comparing with a threshold. */
const tidy = (x: number): number => Math.round(x * 1e9) / 1e9;

/**
 * Round to the nearest multiple of `step`. A value exactly halfway rounds up.
 * GUIDANCE: the CFR says "nearest"; FDA's Food Labeling Guide, Appendix H, says halfway values round up.
 */
export function roundToIncrement(x: number, step: number): number {
  return tidy(Math.floor(x / step + 0.5 + EPS) * step);
}

/** Amounts are per serving, finite and not negative. */
export function assertAmount(x: number, what = "amount"): number {
  if (typeof x !== "number" || !Number.isFinite(x) || x < 0) {
    throw new RangeError(`${what} must be a finite number >= 0, got ${String(x)}`);
  }
  return tidy(x);
}

/**
 * Calories.
 * 21 CFR 101.9(c)(1): nearest 5-calorie increment up to and including 50 calories; nearest 10-calorie
 * increment above 50 calories; amounts less than 5 calories may be expressed as zero.
 */
export function roundCalories(calories: number): number {
  const x = assertAmount(calories, "calories");
  if (x < 5) return 0; // (c)(1): < 5 -> 0
  if (x <= 50) return roundToIncrement(x, 5); // (c)(1): <= 50 -> nearest 5
  return roundToIncrement(x, 10); // (c)(1): > 50 -> nearest 10
}

/**
 * Total fat, saturated fat, trans fat, polyunsaturated fat, monounsaturated fat (grams).
 * 21 CFR 101.9(c)(2), (c)(2)(i)-(iv): < 0.5 g -> 0; below 5 g -> nearest 0.5 g; above 5 g -> nearest 1 g.
 */
export function roundFat(grams: number): number {
  const x = assertAmount(grams, "grams");
  if (x < 0.5) return 0; // (c)(2): < 0.5 g "shall be expressed as zero"
  if (x < 5) return roundToIncrement(x, 0.5); // (c)(2): below 5 g -> nearest 0.5 g
  return roundToIncrement(x, 1); // (c)(2): above 5 g -> nearest 1 g (exactly 5 g is 5 either way)
}

/**
 * Sodium (milligrams).
 * 21 CFR 101.9(c)(4): < 5 mg -> 0; 5 to 140 mg -> nearest 5 mg; > 140 mg -> nearest 10 mg.
 */
export function roundSodium(milligrams: number): number {
  const x = assertAmount(milligrams, "milligrams");
  if (x < 5) return 0; // (c)(4): < 5 mg -> zero
  if (x <= 140) return roundToIncrement(x, 5); // (c)(4): 5 to 140 mg -> nearest 5 mg
  return roundToIncrement(x, 10); // (c)(4): > 140 mg -> nearest 10 mg
}

/**
 * Fluoride (milligrams, voluntary).
 * 21 CFR 101.9(c)(5): < 0.1 mg -> 0; <= 0.8 mg -> nearest 0.1 mg; > 0.8 mg -> nearest 0.2 mg.
 */
export function roundFluoride(milligrams: number): number {
  const x = assertAmount(milligrams, "milligrams");
  if (x < 0.1) return 0; // (c)(5): < 0.1 mg -> zero
  if (x <= 0.8) return roundToIncrement(x, 0.1); // (c)(5): <= 0.8 mg -> nearest 0.1 mg
  return roundToIncrement(x, 0.2); // (c)(5): > 0.8 mg -> nearest 0.2 mg
}

export interface Declared {
  id: NutrientId;
  /** The number the declaration stands for: 0 for zero, the bound for a "less than" statement. */
  amount: number;
  /** True for "less than 5 mg" (cholesterol) and "less than 1 g". */
  lessThan: boolean;
  /** The number as printed, without the unit: "8", "0.5", "<1". */
  value: string;
  unit: "" | "g" | "mg" | "mcg";
  /** Amount and unit as printed: "8g", "<5mg", "230". 101.9(d)(7)(i): "<" may stand for "less than". */
  text: string;
  /** The rule that produced this value. */
  rule: NutritionRuleId;
  cite: string;
  url: string;
  authority: Authority;
}

export interface DeclareOptions {
  /**
   * Use the optional "less than 1 g" statement for gram nutrients between 0.5 g and 1 g
   * (101.9(c)(6), (c)(7)). When false, those amounts round to the nearest gram ("1g"). Default true.
   */
  lessThan?: boolean;
  /**
   * How vitamin and mineral amounts are rounded.
   * - "regulation" (default): the levels of significance of the RDI table, 101.9(c)(8)(iii) and (iv).
   * - "guidance": FDA's recommended increments (Dec. 2019 Q&A). Guidance, not binding.
   */
  vitaminMineralIncrement?: "regulation" | "guidance";
  /**
   * Vitamin and mineral amounts under 2% of the RDI. 101.9(c)(8)(iii) lets them be declared "by a
   * zero"; declaring the amount is also allowed. "round" (default) prints the amount, with extra
   * decimal places as needed ("0.3mcg"), and its percent rounded normally; "zero" prints "0" and "0%".
   */
  belowTwoPercent?: "round" | "zero";
}

const show = (x: number): string => String(tidy(x));

/**
 * Cholesterol (milligrams).
 * 21 CFR 101.9(c)(3): nearest 5 mg; < 2 mg may be stated as zero; 2 to 5 mg may be stated as
 * "less than 5 milligrams". Both permissions are used; exactly 5 mg is declared as "5".
 */
function declareCholesterol(x: number): Pick<Declared, "amount" | "lessThan"> {
  if (x < 2) return { amount: 0, lessThan: false }; // (c)(3): < 2 mg -> zero
  if (x < 5) return { amount: 5, lessThan: true }; // (c)(3): 2 to 5 mg -> "less than 5 milligrams"
  return { amount: roundToIncrement(x, 5), lessThan: false }; // (c)(3): nearest 5 mg
}

/**
 * Total carbohydrate, dietary/soluble/insoluble fiber, total sugars, added sugars, sugar alcohol, protein (grams).
 * 21 CFR 101.9(c)(6), (c)(6)(i)-(iv), (c)(7): nearest gram; < 1 g may be "less than 1 gram";
 * < 0.5 g may be expressed as zero.
 */
function declareGrams(x: number, lessThan: boolean): Pick<Declared, "amount" | "lessThan"> {
  if (x < 0.5) return { amount: 0, lessThan: false }; // < 0.5 g -> zero
  if (x < 1 && lessThan) return { amount: 1, lessThan: true }; // < 1 g -> "less than 1 gram"
  return { amount: roundToIncrement(x, 1), lessThan: false }; // nearest gram
}

/** Decimal places the RDI table gives for this nutrient: 0 for "18", 1 for "1.2". */
const rdiDecimals = (id: VitaminMineralId): number => (Number.isInteger(RDI[id]) ? 0 : 1);

/**
 * Vitamin and mineral amounts.
 * 21 CFR 101.9(c)(8)(iii): "using the units of measurement and the levels of significance given in
 * paragraph (c)(8)(iv) ..., except that zeros following decimal points may be dropped, and additional
 * levels of significance may be used when the number of decimal places indicated is not sufficient to
 * express lower amounts". Under 2% of the RDI a zero is allowed.
 */
function declareVitaminMineral(id: VitaminMineralId, x: number, mode: "regulation" | "guidance", belowTwoPercent: "round" | "zero"): number {
  if (belowTwoPercent === "zero" && x / RDI[id] < 0.02) return 0; // (c)(8)(iii): "may be declared by a zero"
  if (mode === "guidance") return roundToIncrement(x, VITAMIN_MINERAL_GUIDANCE_INCREMENT[id]);
  let decimals = rdiDecimals(id);
  // (c)(8)(iii): "additional levels of significance may be used when the number of decimal places
  // indicated is not sufficient to express lower amounts (e.g., the RDI for zinc is given in whole
  // milligrams, but the quantitative amount may be declared in tenths of a milligram)". An amount
  // smaller than the table's last decimal place gets more places until its first digit shows:
  // iron 0.6 mg -> "0.6mg", not "1mg"; iron 1.4 mg -> "1mg".
  while (x > 0 && x < 10 ** -decimals && decimals < 3) decimals += 1;
  return roundToIncrement(x, 10 ** -decimals);
}

const RULE_FOR: Record<string, NutritionRuleId> = {
  calories: "NF_ROUND_CALORIES",
  fat: "NF_ROUND_FAT",
  cholesterol: "NF_ROUND_CHOLESTEROL",
  sodium: "NF_ROUND_SODIUM",
  fluoride: "NF_ROUND_FLUORIDE",
  gram: "NF_ROUND_GRAMS",
  vitaminMineral: "NF_ROUND_VITAMIN_MINERAL",
};

/**
 * The declared amount for any nutrient of 21 CFR 101.9(c), from the actual amount per serving.
 *
 * @example declare("totalFat", 7.8).text // "8g"
 * @example declare("cholesterol", 3).text // "<5mg"
 */
export function declare(id: NutrientId, actual: number, options: DeclareOptions = {}): Declared {
  const meta = nutrient(id);
  const x = assertAmount(actual, meta.name);
  let amount: number;
  let lessThan = false;
  let rule = RULE_FOR[meta.rounding]!;
  switch (meta.rounding) {
    case "calories": amount = roundCalories(x); break;
    case "fat": amount = roundFat(x); break;
    case "sodium": amount = roundSodium(x); break;
    case "fluoride": amount = roundFluoride(x); break;
    case "cholesterol": ({ amount, lessThan } = declareCholesterol(x)); break;
    case "gram": ({ amount, lessThan } = declareGrams(x, options.lessThan ?? true)); break;
    case "vitaminMineral": {
      const mode = options.vitaminMineralIncrement ?? "regulation";
      amount = declareVitaminMineral(id as VitaminMineralId, x, mode, options.belowTwoPercent ?? "round");
      if (mode === "guidance") rule = "NF_ROUND_VITAMIN_MINERAL_GUIDANCE";
      break;
    }
  }
  const value = `${lessThan ? "<" : ""}${show(amount)}`;
  const info = NUTRITION_RULES[rule];
  // the paragraph for this nutrient, e.g. (c)(2)(i) for saturated fat
  const specific = info.authority === "regulation" && meta.rounding !== "vitaminMineral";
  return {
    id, amount, lessThan, value, unit: meta.unit, text: `${value}${meta.unit}`, rule,
    cite: specific ? `21 CFR 101.9${meta.paragraph}` : info.cite,
    url: specific ? info.url.replace(/#.*$/, `#p-101.9${meta.paragraph}`) : info.url,
    authority: info.authority,
  };
}

/**
 * Is `amount` a value the rounding rule for this nutrient can print?
 * Vitamins and minerals always pass: 101.9(c)(8)(iii) lets them carry extra decimal places.
 *
 * @example isDeclarableAmount("calories", 55) // false: above 50, calories go in tens
 */
export function isDeclarableAmount(id: NutrientId, amount: number, lessThan = false): boolean {
  const meta = nutrient(id);
  if (typeof amount !== "number" || !Number.isFinite(amount) || amount < 0) return false;
  if (lessThan) {
    // "less than 5 mg" (c)(3) and "less than 1 g" (c)(6), (c)(7) are the only such statements
    return (meta.rounding === "cholesterol" && amount === 5) || (meta.rounding === "gram" && amount === 1);
  }
  if (meta.rounding === "vitaminMineral") return true;
  const d = declare(id, amount, { lessThan: false });
  // cholesterol between 2 and 5 mg prints as "less than 5", never as a bare number below 5
  return !d.lessThan && Math.abs(d.amount - tidy(amount)) < EPS;
}

/**
 * The actual amounts that are declared as `amount`: [low, high), found on the rounding function itself.
 * Used to check a printed % Daily Value against the amount printed beside it.
 */
export function actualRange(id: NutrientId, amount: number, lessThan = false, options: DeclareOptions = {}): [number, number] | null {
  if (!isDeclarableAmount(id, amount, lessThan)) return null;
  const meta = nutrient(id);
  if (lessThan) return meta.rounding === "cholesterol" ? [2, 5] : [0, 1];
  const f = (x: number) => { const d = declare(id, x, options); return d.lessThan ? d.amount - 0.5 : d.amount; };
  const target = tidy(amount);
  const top = target * 2 + 50;
  // f is a non-decreasing step function: bisect for the first x with f(x) >= target and the first with f(x) > target
  const first = (pred: (v: number) => boolean): number => {
    if (pred(f(0))) return 0;
    let lo = 0, hi = top;
    for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (pred(f(mid))) hi = mid; else lo = mid; }
    return Math.round(hi * 1e6) / 1e6;
  };
  return [first((v) => v >= target - EPS), first((v) => v > target + EPS)];
}
