// Checks on a set of nutrient values and the declared strings of a standard vertical panel.
import { finding, type Finding } from "../cite.js";
import { nutrient, NUTRIENTS, type NutrientId } from "./data.js";
import { caloriesFromMacros, percentDailyValue, percentDailyValueProtein, roundPercentDRV, roundPercentRDI, roundServingMetric, roundServingsPerContainer, type PercentOptions } from "./dv.js";
import { actualRange, declare, isDeclarableAmount, type Declared } from "./round.js";
import { NUTRITION_RULES, type NutritionRuleId } from "./rules.js";

export type NutritionFinding = Finding<NutritionRuleId>;
/** Actual (unrounded) amounts per serving, in the unit of each nutrient; calories under `calories`. */
export type NutrientValues = Partial<Record<NutrientId, number>>;

const flag = (id: NutritionRuleId, severity: NutritionFinding["severity"], message: string) => finding(NUTRITION_RULES, id, severity, message);
const fmt = (x: number) => String(Math.round(x * 1e6) / 1e6);

/** 101.9(f)(2)(i): declared even in the simplified format. */
const ALWAYS: readonly NutrientId[] = ["calories", "totalFat", "sodium", "totalCarbohydrate", "protein"];

/**
 * Tolerance of the calories sanity check, chosen by this library (not by FDA): declared calories may sit
 * 20% and 5 calories outside what the 4-4-9 factors give before a warning is raised. 5 calories covers
 * the rounding increment of 101.9(c)(1); 20% is the same figure 101.9(g)(5) uses for laboratory analysis
 * against the label, borrowed here only as a familiar margin.
 */
export const CALORIES_HEURISTIC_TOLERANCE = { relative: 0.2, absolute: 5 } as const;

/**
 * Check a set of actual per-serving values for missing mandatory nutrients and for totals that cannot
 * be true. Each finding carries its citation; `authority` says whether it is a regulation, a consequence
 * of the regulation's definitions ("derived") or this library's own heuristic.
 */
export function checkNutrients(values: NutrientValues): NutritionFinding[] {
  const out: NutritionFinding[] = [];
  const has = (id: NutrientId) => values[id] !== undefined;
  const g = (id: NutrientId) => values[id] ?? 0;
  for (const [id, v] of Object.entries(values)) {
    nutrient(id as NutrientId);
    if (typeof v !== "number" || !Number.isFinite(v) || v < 0) throw new RangeError(`${id} must be a finite number >= 0, got ${String(v)}`);
  }

  // 21 CFR 101.9(c): the mandatory declarations
  for (const meta of NUTRIENTS) {
    if (!meta.mandatory || has(meta.id)) continue;
    const always = ALWAYS.includes(meta.id);
    out.push(flag("NF_MANDATORY_NUTRIENT_MISSING", always ? "error" : "warning",
      always
        ? `${meta.name} has no value. It is declared on every Nutrition Facts panel, including the simplified format (21 CFR 101.9(f)(2)(i)).`
        : `${meta.name} has no value. 21 CFR 101.9${meta.paragraph} requires it unless one of that paragraph's exceptions applies.`));
  }

  // 21 CFR 101.9(c)(2)(iii), (iv): polyunsaturated and monounsaturated fat go together
  if (has("polyunsaturatedFat") !== has("monounsaturatedFat")) {
    out.push(flag("NF_POLY_MONO_TOGETHER", "error",
      `${has("polyunsaturatedFat") ? "Polyunsaturated" : "Monounsaturated"} fat is declared without ${has("polyunsaturatedFat") ? "monounsaturated" : "polyunsaturated"} fat. When one is declared the other is required.`));
  }

  // derived from the definitions: a part cannot be larger than its whole
  const tol = 1e-9;
  if (has("addedSugars") && has("totalSugars") && g("addedSugars") > g("totalSugars") + tol) {
    out.push(flag("NF_ADDED_SUGARS_EXCEED_TOTAL_SUGARS", "error", `Added sugars (${fmt(g("addedSugars"))} g) exceed total sugars (${fmt(g("totalSugars"))} g).`));
  }
  if (has("totalFat")) {
    const parts = g("saturatedFat") + g("transFat") + g("polyunsaturatedFat") + g("monounsaturatedFat");
    if (parts > g("totalFat") + tol) out.push(flag("NF_FAT_PARTS_EXCEED_TOTAL_FAT", "error", `The declared fat types add up to ${fmt(parts)} g, more than total fat (${fmt(g("totalFat"))} g).`));
  }
  if (has("totalCarbohydrate")) {
    const parts = g("dietaryFiber") + g("totalSugars") + g("sugarAlcohol");
    if (parts > g("totalCarbohydrate") + tol) out.push(flag("NF_CARBOHYDRATE_PARTS_EXCEED_TOTAL", "error", `Dietary fiber, total sugars and sugar alcohol add up to ${fmt(parts)} g, more than total carbohydrate (${fmt(g("totalCarbohydrate"))} g).`));
  }
  if (has("dietaryFiber") && g("solubleFiber") + g("insolubleFiber") > g("dietaryFiber") + tol) {
    out.push(flag("NF_FIBER_PARTS_EXCEED_DIETARY_FIBER", "error", `Soluble and insoluble fiber add up to ${fmt(g("solubleFiber") + g("insolubleFiber"))} g, more than dietary fiber (${fmt(g("dietaryFiber"))} g).`));
  }

  // HEURISTIC, not a rule: calories against the 4-4-9 general factors of 101.9(c)(1)(i)(B) and (C)
  if (has("calories") && has("totalFat") && has("totalCarbohydrate") && has("protein")) {
    const { general, lowerBound } = caloriesFromMacros({ fat: g("totalFat"), carbohydrate: g("totalCarbohydrate"), protein: g("protein"), fiber: g("dietaryFiber"), sugarAlcohol: g("sugarAlcohol") });
    const { relative, absolute } = CALORIES_HEURISTIC_TOLERANCE;
    const low = lowerBound * (1 - relative) - absolute, high = general * (1 + relative) + absolute;
    if (g("calories") < low || g("calories") > high) {
      const expect = Math.round(lowerBound) === Math.round(general) ? `about ${Math.round(general)}` : `${Math.round(lowerBound)} to ${Math.round(general)}`;
      out.push(flag("NF_CALORIES_MACRO_MISMATCH", "warning",
        `Heuristic: ${fmt(g("calories"))} calories is far from what the 4-4-9 general factors give for these amounts (${expect}). Not a rule; specific Atwater factors or other permitted methods can differ.`));
    }
  }
  return out;
}

export interface NutritionFactsInput {
  /** Servings in the container, unrounded. */
  servingsPerContainer?: number;
  servingSize?: {
    /** Household measure as it should print: "2/3 cup", "1 bar". */
    household: string;
    /** Metric equivalent of one serving, unrounded. */
    metric?: number;
    unit?: "g" | "mL";
  };
  /** Actual amounts per serving; `calories` included. */
  nutrients: NutrientValues;
  /** PDCAAS (0 to 1). When given, protein gets a % Daily Value (101.9(c)(7)(i), (ii)). */
  proteinPdcaas?: number;
}

export interface PanelLine {
  id: NutrientId;
  /** "Total Fat" */
  name: string;
  /** "8g" */
  amount: string;
  /** Name and amount as on a standard vertical panel: "Total Fat 8g", "Includes 10g Added Sugars". */
  text: string;
  /** "10%", or null where no % Daily Value is printed. */
  percentDailyValue: string | null;
  indent: 0 | 1 | 2;
  declared: Declared;
}

export interface NutritionFactsPanel {
  /** "8 servings per container", "about 3.5 servings per container"; null when not given. */
  servingsPerContainer: string | null;
  /** "2/3 cup (55g)"; null when not given. */
  servingSize: string | null;
  /** "230"; null when calories were not given. */
  calories: string | null;
  /** Every other declared nutrient, in the order of 21 CFR 101.9(c). */
  lines: PanelLine[];
  findings: NutritionFinding[];
}

/**
 * The declared strings for a standard vertical Nutrition Facts panel (21 CFR 101.9(d)), from actual
 * per-serving amounts. Text only: no layout, type sizes or rules of the graphic.
 *
 * @example
 * formatNutritionFacts({ nutrients: { totalFat: 7.8 } }).lines[0]
 * // { text: "Total Fat 8g", percentDailyValue: "10%", ... }
 */
export function formatNutritionFacts(input: NutritionFactsInput, options: PercentOptions = {}): NutritionFactsPanel {
  const findings = checkNutrients(input.nutrients);
  const lines: PanelLine[] = [];
  let calories: string | null = null;
  for (const meta of NUTRIENTS) {
    const actual = input.nutrients[meta.id];
    if (actual === undefined) continue;
    const declared = declare(meta.id, actual, options);
    if (meta.id === "calories") { calories = declared.text; continue; }
    let pct = percentDailyValue(meta.id, actual, options);
    if (meta.id === "protein" && input.proteinPdcaas !== undefined) pct = percentDailyValueProtein(actual, input.proteinPdcaas);
    // 101.9(c)(6)(iii): "Includes 'X' g Added Sugars"
    const text = meta.id === "addedSugars" ? `Includes ${declared.text} Added Sugars` : `${meta.name} ${declared.text}`;
    lines.push({ id: meta.id, name: meta.name, amount: declared.text, text, percentDailyValue: pct === null ? null : `${pct}%`, indent: meta.indent, declared });
  }

  let servingsPerContainer: string | null = null;
  if (input.servingsPerContainer !== undefined) servingsPerContainer = roundServingsPerContainer(input.servingsPerContainer).text;

  let servingSize: string | null = null;
  if (input.servingSize) {
    const { household, metric, unit = "g" } = input.servingSize;
    // 101.9(b)(7): household measure "followed by the equivalent metric quantity in parenthesis"
    servingSize = metric === undefined ? household.trim() : `${household.trim()} (${roundServingMetric(metric)}${unit})`;
  }
  return { servingsPerContainer, servingSize, calories, lines, findings };
}

export interface PrintedValue {
  /** The number printed; for "less than 1 g" pass 1 with `lessThan: true`. */
  amount: number;
  lessThan?: boolean;
  /** The % Daily Value printed beside it, if any. */
  percentDailyValue?: number;
}

/**
 * Check values as printed on an existing panel: is each amount on its rounding increment, and does each
 * % Daily Value follow from the amount beside it? For a listing checker or a preflight tool that reads a
 * label back.
 */
export function checkPrintedPanel(printed: Partial<Record<NutrientId, PrintedValue>>): NutritionFinding[] {
  const out: NutritionFinding[] = [];
  for (const meta of NUTRIENTS) {
    const p = printed[meta.id];
    if (!p) continue;
    const lessThan = p.lessThan ?? false;
    const shown = `${lessThan ? "<" : ""}${fmt(p.amount)}${meta.unit}`;
    if (!isDeclarableAmount(meta.id, p.amount, lessThan)) {
      const rule = declare(meta.id, 0);
      out.push({ ...flag("NF_AMOUNT_NOT_ON_INCREMENT", "error", `${meta.name} ${shown} is not a value the rounding rule can produce. ${NUTRITION_RULES[rule.rule].summary}`), cite: rule.cite, url: rule.url });
      continue;
    }
    const pct = p.percentDailyValue;
    if (pct === undefined || meta.dailyValue === undefined || meta.id === "protein") continue;
    const rdi = meta.dailyValueKind === "RDI";
    if (rdi && roundPercentRDI(pct) !== pct) {
      out.push(flag("NF_PERCENT_DV_NOT_ON_INCREMENT", "error", `${meta.name} ${pct}% is not on the increments for vitamins and minerals (2% steps to 10%, 5% steps to 50%, 10% steps above).`));
      continue;
    }
    // 101.9(d)(7)(ii): from the declared amount, or from the actual amount before rounding
    const round = (x: number) => { const v = (x / meta.dailyValue!) * 100; return rdi ? roundPercentRDI(v) : roundPercentDRV(v); };
    const ok = new Set<number>();
    if (!lessThan) ok.add(round(p.amount));
    let range: [number, number] | null;
    if (rdi) {
      // amounts may carry any number of decimals ((c)(8)(iii)): half a unit of the last printed digit
      const decimals = (fmt(p.amount).split(".")[1] ?? "").length;
      const half = 0.5 * 10 ** -decimals;
      range = [Math.max(0, p.amount - half), p.amount + half];
      if (range[0] / meta.dailyValue < 0.02) ok.add(0); // (c)(8)(iii): under 2% of the RDI a zero is allowed
    } else range = actualRange(meta.id, p.amount, lessThan);
    let within = ok.has(pct);
    if (!within && range) {
      const lo = round(range[0]), hi = round(Math.max(range[0], range[1] - 1e-6));
      within = pct >= lo && pct <= hi;
    }
    if (!within) {
      out.push({ ...flag("NF_PERCENT_DV_INCONSISTENT", "error", `${meta.name} ${shown} cannot give ${pct}% Daily Value (Daily Value ${meta.dailyValue}${meta.unit}); the declared amount gives ${round(p.amount)}%.`),
        ...(rdi ? { cite: NUTRITION_RULES.NF_PERCENT_DV_RDI.cite, url: NUTRITION_RULES.NF_PERCENT_DV_RDI.url } : {}) });
    }
  }
  return out;
}
