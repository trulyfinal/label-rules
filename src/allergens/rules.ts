import type { RuleInfo } from "../cite.js";

/** 21 U.S.C. 343 (FD&C Act section 403); paragraph (w) is the allergen labeling requirement. */
export const USC_343_URL = "https://www.law.cornell.edu/uscode/text/21/343";
/** 21 U.S.C. 321 (FD&C Act section 201); paragraph (qq) defines "major food allergen". */
export const USC_321_URL = "https://www.law.cornell.edu/uscode/text/21/321";
/**
 * FDA, "Questions and Answers Regarding Food Allergens, Including the Food Allergen Labeling Requirements
 * of the Federal Food, Drug, and Cosmetic Act (Edition 5): Guidance for Industry", January 2025.
 * Guidance: "Contains Nonbinding Recommendations".
 */
export const FDA_ALLERGEN_QA_URL = "https://www.fda.gov/media/117410/download";

const statute = (cite: string, url: string, summary: string): RuleInfo => ({ cite, url, authority: "statute", summary });
const guidance = (question: string, summary: string): RuleInfo => ({
  cite: `FDA guidance, Food Allergen Labeling Q&A (Edition 5, Jan. 2025), ${question}`,
  url: FDA_ALLERGEN_QA_URL,
  authority: "guidance",
  summary,
});

export const ALLERGEN_RULES = {
  ALLERGEN_MISSING_FROM_CONTAINS: statute("21 U.S.C. 343(w)(1)(A)", USC_343_URL,
    "A \"Contains\" statement names the food source of every major food allergen in the food (FDA reads (w)(1) this way: Q&A D.1, D.6)."),
  ALLERGEN_SOURCE_NOT_NAMED: statute("21 U.S.C. 343(w)(1)(B)", USC_343_URL,
    "Without a \"Contains\" statement, an ingredient that is or contains a major food allergen is followed in parentheses by the name of its food source, unless the ingredient's own name uses it or the source is named elsewhere in the list."),
  ALLERGEN_GROUP_NOT_SPECIFIC: statute("21 U.S.C. 343(w)(2)", USC_343_URL,
    "For tree nuts, fish and Crustacean shellfish the food source is the specific type of nut or the species; the group name alone does not declare it."),
  ALLERGEN_ONLY_IN_ADVISORY: statute("21 U.S.C. 343(w)(1)", USC_343_URL,
    "An allergen that is an ingredient is declared in the ingredient list or a \"Contains\" statement; a \"may contain\" statement does not declare it (343(w) does not address advisory statements: Q&A D.12)."),
  ALLERGEN_OIL_CHECK_REFINEMENT: statute("21 U.S.C. 321(qq)(2)(A)", USC_321_URL,
    "A highly refined oil derived from a major food allergen is not itself a major food allergen; an oil that is not highly refined is (Q&A D.9)."),
  ALLERGEN_CONTAINS_WORDING: guidance("D.7",
    "The word \"Contains\" with a capital C is the first word of a \"Contains\" statement."),
  ALLERGEN_CONTAINS_NOT_MAJOR: guidance("C.8, D.10",
    "The \"Contains\" statement is reserved for major food allergens: tree nuts outside FDA's Table 1 (coconut among them), molluscan shellfish (B.9) and other foods are not listed in it."),
  ALLERGEN_CONTAINS_UNEXPLAINED: guidance("D.8",
    "A \"Contains\" item that no ingredient explains may be an incidental additive that must be declared, or a mistake; allergens present only by cross-contact are not declared there."),
  ALLERGEN_DECLARED_AND_ADVISORY: guidance("D.14",
    "An allergen declared as an ingredient should not also appear in an advisory (\"may contain\") statement."),
  ALLERGEN_ANIMAL_SOURCE: guidance("C.2, C.4",
    "Milk from ruminants other than cows and eggs from birds other than chickens should be declared with the animal, e.g. \"Contains goat milk\", \"Contains duck egg\"."),
} as const satisfies Record<string, RuleInfo>;

export type AllergenRuleId = keyof typeof ALLERGEN_RULES;
