import { ecfr21, type RuleInfo } from "../cite.js";

/** FDA, "Nutrition and Supplement Facts Labels: Questions and Answers Related to the Compliance Date, Added Sugars, and Declaration of Quantitative Amounts of Vitamins and Minerals" (revised December 2019). Guidance, not binding. */
export const FDA_NFL_QA_URL = "https://www.fda.gov/media/117402/download";
/** FDA, "A Food Labeling Guide", Appendix H: Rounding the Values According to FDA Rounding Rules. Guidance, not binding. */
export const FDA_FOOD_LABELING_GUIDE_URL = "https://www.fda.gov/media/81606/download";

const reg = (paragraph: string, summary: string): RuleInfo => ({
  cite: `21 CFR 101.9${paragraph}`,
  url: ecfr21("101.9", paragraph),
  authority: "regulation",
  summary,
});

export const NUTRITION_RULES = {
  // ---- rounding of declared amounts
  NF_ROUND_CALORIES: reg("(c)(1)", "Calories: nearest 5 up to and including 50, nearest 10 above 50; under 5 may be expressed as zero."),
  NF_ROUND_FAT: reg("(c)(2)", "Total, saturated, trans, polyunsaturated and monounsaturated fat: under 0.5 g is zero; nearest 0.5 g below 5 g; nearest 1 g above."),
  NF_ROUND_CHOLESTEROL: reg("(c)(3)", "Cholesterol: nearest 5 mg; under 2 mg may be zero; 2 to 5 mg may be stated as \"less than 5 milligrams\"."),
  NF_ROUND_SODIUM: reg("(c)(4)", "Sodium: zero under 5 mg; nearest 5 mg from 5 to 140 mg; nearest 10 mg above 140 mg."),
  NF_ROUND_FLUORIDE: reg("(c)(5)", "Fluoride (voluntary): zero under 0.1 mg; nearest 0.1 mg up to and including 0.8 mg; nearest 0.2 mg above 0.8 mg."),
  NF_ROUND_GRAMS: reg("(c)(6)", "Total carbohydrate, dietary/soluble/insoluble fiber, total sugars, added sugars, sugar alcohol ((c)(6)) and protein ((c)(7)): nearest gram; under 1 g may be \"less than 1 gram\"; under 0.5 g may be zero."),
  NF_ROUND_VITAMIN_MINERAL: reg("(c)(8)(iii)", "Vitamin and mineral amounts use the units and levels of significance of the RDI table in (c)(8)(iv); zeros after the decimal point may be dropped and more decimal places may be used when needed to express lower amounts."),
  NF_ROUND_VITAMIN_MINERAL_GUIDANCE: {
    cite: "FDA guidance, Nutrition and Supplement Facts Labels Q&A (Dec. 2019), section VI, question 1",
    url: FDA_NFL_QA_URL,
    authority: "guidance",
    summary: "FDA's recommended increments for vitamin and mineral amounts, by size of the RDI: nearest 0.01 (RDI under 5), 0.1 (5 to under 50), 1 (50 to under 250), 5 (250 to under 500), 10 (500 or more).",
  },
  NF_ROUND_HALF_UP: {
    cite: "FDA, A Food Labeling Guide, Appendix H",
    url: FDA_FOOD_LABELING_GUIDE_URL,
    authority: "guidance",
    summary: "A value exactly halfway between two increments rounds up.",
  },
  // ---- % Daily Value
  NF_PERCENT_DV_DRV: reg("(d)(7)(ii)", "% Daily Value for nutrients with a DRV ((c)(9), and protein in (c)(7)(iii)): nearest whole percent, from the declared amount or the actual amount before rounding."),
  NF_PERCENT_DV_RDI: reg("(c)(8)(iii)", "% Daily Value for vitamins and minerals: nearest 2% up to and including 10%, nearest 5% above 10% up to and including 50%, nearest 10% above 50%; under 2% of the RDI may be declared as zero."),
  NF_PERCENT_DV_PROTEIN: reg("(c)(7)(ii)", "Protein % Daily Value uses the corrected amount: grams of protein times the PDCAAS (capped at 1.00), as a percent of the 50 g DRV, to the nearest whole percent."),
  // ---- serving
  NF_SERVINGS_PER_CONTAINER: reg("(b)(8)(i)", "Servings per container: nearest whole number, except between 2 and 5 servings, which round to the nearest 0.5; rounding is shown with \"about\"."),
  NF_SERVING_METRIC: reg("(b)(7)(ii)", "Metric equivalent of the serving: nearest whole g or mL; nearest 0.5 between 2 and 5; 0.1 increments under 2."),
  // ---- simplified format
  NF_SIMPLIFIED_FORMAT: reg("(f)", "The simplified format may be used when eight or more of the fifteen listed nutrients are present in insignificant amounts; (f)(1) defines insignificant."),
  // ---- findings
  NF_MANDATORY_NUTRIENT_MISSING: reg("(c)", "Calories, total fat, saturated fat, trans fat, cholesterol, sodium, total carbohydrate, dietary fiber, total sugars, added sugars, protein, vitamin D, calcium, iron and potassium are declared unless a specific exception in (c), (f) or (j) applies."),
  NF_POLY_MONO_TOGETHER: reg("(c)(2)(iii)", "When polyunsaturated fat is declared, monounsaturated fat is required, and the reverse ((c)(2)(iv))."),
  NF_ADDED_SUGARS_EXCEED_TOTAL_SUGARS: { ...reg("(c)(6)(iii)", "Added sugars are declared as included in total sugars (\"Includes X g Added Sugars\"), so they cannot exceed total sugars."), authority: "derived" },
  NF_FAT_PARTS_EXCEED_TOTAL_FAT: { ...reg("(c)(2)", "Saturated, trans, polyunsaturated and monounsaturated fat are fractions of total fat, so their sum cannot exceed it."), authority: "derived" },
  NF_CARBOHYDRATE_PARTS_EXCEED_TOTAL: { ...reg("(c)(6)", "Dietary fiber, total sugars and sugar alcohol are parts of total carbohydrate, so their sum cannot exceed it."), authority: "derived" },
  NF_FIBER_PARTS_EXCEED_DIETARY_FIBER: { ...reg("(c)(6)(i)", "Soluble and insoluble fiber are parts of dietary fiber, so their sum cannot exceed it."), authority: "derived" },
  NF_CALORIES_MACRO_MISMATCH: {
    ...reg("(c)(1)(i)", "Heuristic, not a rule: declared calories are compared with the 4-4-9 general factors of (c)(1)(i)(B) and (C), with a tolerance chosen by this library."),
    authority: "heuristic",
  },
  NF_AMOUNT_NOT_ON_INCREMENT: reg("(c)", "A printed amount must be a value the rounding rule for that nutrient can produce."),
  NF_PERCENT_DV_NOT_ON_INCREMENT: reg("(c)(8)(iii)", "A printed vitamin or mineral % Daily Value must be on the 2% / 5% / 10% increments."),
  NF_PERCENT_DV_INCONSISTENT: reg("(d)(7)(ii)", "A printed % Daily Value must follow from the declared amount or from an actual amount that rounds to it."),
} as const satisfies Record<string, RuleInfo>;

export type NutritionRuleId = keyof typeof NUTRITION_RULES;
