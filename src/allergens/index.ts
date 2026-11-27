/**
 * Major food allergen declarations: 21 U.S.C. 343(w) (FALCPA; sesame added by the FASTER Act of 2021),
 * read with FDA's Q&A guidance, Edition 5 (January 2025).
 *
 * @packageDocumentation
 */
export { MAJOR_ALLERGENS, ALLERGEN_NAMES, NEEDS_SPECIFIC_TYPE, FDA_TREE_NUTS, ALLERGEN_TABLE } from "./table.js";
export type { MajorAllergen, TableEntry } from "./table.js";
export { detectAllergens, parseContainsStatement, checkAllergenLabel } from "./check.js";
export type { AllergenCheck, AllergenFinding, AllergenHit, AllergenLabelInput, ContainsStatement } from "./check.js";
export { ALLERGEN_RULES, FDA_ALLERGEN_QA_URL, USC_321_URL, USC_343_URL } from "./rules.js";
export type { AllergenRuleId } from "./rules.js";
