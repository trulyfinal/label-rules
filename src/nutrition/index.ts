/**
 * Nutrition Facts rules of 21 CFR 101.9: rounding, "less than" statements, % Daily Value, serving
 * declarations, and the declared strings of a standard vertical panel.
 *
 * Daily Values are those for adults and children 4 years and older.
 *
 * @packageDocumentation
 */
export { DRV, RDI, NUTRIENTS, nutrient, VITAMIN_MINERAL_GUIDANCE_INCREMENT } from "./data.js";
export type { Nutrient, NutrientId, RoundingKind, VitaminMineralId } from "./data.js";
export { roundToIncrement, roundCalories, roundFat, roundSodium, roundFluoride, declare, isDeclarableAmount, actualRange } from "./round.js";
export type { Declared, DeclareOptions } from "./round.js";
export {
  roundPercentDRV, roundPercentRDI, percentDailyValue, percentDailyValueProtein, roundServingsPerContainer,
  roundServingMetric, caloriesFromMacros, isInsignificant, simplifiedFormat, SIMPLIFIED_FORMAT_NUTRIENTS,
} from "./dv.js";
export type { Macros, PercentOptions } from "./dv.js";
export { checkNutrients, formatNutritionFacts, checkPrintedPanel, CALORIES_HEURISTIC_TOLERANCE } from "./panel.js";
export type { NutrientValues, NutritionFactsInput, NutritionFactsPanel, NutritionFinding, PanelLine, PrintedValue } from "./panel.js";
export { NUTRITION_RULES, FDA_NFL_QA_URL, FDA_FOOD_LABELING_GUIDE_URL } from "./rules.js";
export type { NutritionRuleId } from "./rules.js";
