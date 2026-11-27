/**
 * label-rules: US packaged-food and beverage label rules as code.
 *
 * Import a module on its own for the smallest bundle:
 * `label-rules/nutrition`, `label-rules/allergens`, `label-rules/alcohol`.
 *
 * @packageDocumentation
 */
import type { RuleInfo } from "./cite.js";
import { ALCOHOL_RULES } from "./alcohol/index.js";
import { ALLERGEN_RULES } from "./allergens/rules.js";
import { NUTRITION_RULES } from "./nutrition/rules.js";

export type { Authority, Citation, Finding, RuleInfo, Severity } from "./cite.js";
export * from "./nutrition/index.js";
export * from "./allergens/index.js";
export * from "./alcohol/index.js";

/** Every rule id this library can emit, with its citation. docs/rules.md is this table in prose. */
export const RULES: Readonly<Record<string, RuleInfo>> = { ...NUTRITION_RULES, ...ALLERGEN_RULES, ...ALCOHOL_RULES };
