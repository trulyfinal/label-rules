/**
 * The alcoholic beverage health warning statement: 27 CFR part 16, which implements the Alcoholic
 * Beverage Labeling Act of 1988 (27 U.S.C. 215). Text and type rules were checked against the eCFR
 * (title 27 current as of 2026-11-24).
 *
 * @packageDocumentation
 */
import { ecfr27, finding, type Finding, type RuleInfo } from "../cite.js";

/**
 * The statement, word for word.
 * 27 CFR 16.21 (the same words as 27 U.S.C. 215(a)).
 */
export const GOVERNMENT_WARNING =
  "GOVERNMENT WARNING: (1) According to the Surgeon General, women should not drink alcoholic beverages during pregnancy because of the risk of birth defects. (2) Consumption of alcoholic beverages impairs your ability to drive a car or operate machinery, and may cause health problems.";

/** 27 CFR 16.22(a)(2): the first two words, in capital letters and bold type. */
export const GOVERNMENT_WARNING_HEADING = "GOVERNMENT WARNING";

const reg = (section: string, paragraph: string, summary: string): RuleInfo => ({
  cite: `27 CFR ${section}${paragraph}`, url: ecfr27(section, paragraph), authority: "regulation", summary,
});

export const ALCOHOL_RULES = {
  ALC_WARNING_MISSING: reg("16.21", "", "The container bears the health warning statement, separate and apart from all other information."),
  ALC_WARNING_WORDING: reg("16.21", "", "The statement reads exactly as 27 CFR 16.21 gives it."),
  ALC_HEADING_NOT_CAPITALS: reg("16.22", "(a)(2)", "\"GOVERNMENT WARNING\" appears in capital letters."),
  ALC_HEADING_NOT_BOLD: reg("16.22", "(a)(2)", "\"GOVERNMENT WARNING\" appears in bold type."),
  ALC_REMAINDER_BOLD: reg("16.22", "(a)(2)", "The remainder of the warning statement may not appear in bold type."),
  ALC_TYPE_TOO_SMALL: reg("16.22", "(b)", "Minimum type size: 1 mm for containers of 237 mL or less; 2 mm for more than 237 mL up to 3 L; 3 mm for more than 3 L."),
  ALC_TOO_MANY_CHARACTERS_PER_INCH: reg("16.22", "(a)(4)", "Maximum characters (letters, numbers, marks) per inch: 40 at a required type size of 1 mm, 25 at 2 mm, 12 at 3 mm."),
  ALC_CONTAINER_SIZE_NEEDED: reg("16.22", "(b)", "The minimum type size and the character limit depend on the size of the container."),
} as const satisfies Record<string, RuleInfo>;

export type AlcoholRuleId = keyof typeof ALCOHOL_RULES;
export type AlcoholFinding = Finding<AlcoholRuleId>;

/**
 * Does the product need the statement?
 * 27 CFR 16.10: an alcoholic beverage "contains not less than one-half of one percent (.5%) of alcohol by
 * volume and is intended for human consumption". 16.20: no such beverage is bottled or imported for sale
 * in the United States without the statement. (Exports are exempt: 16.31.)
 */
export function requiresHealthWarning(alcoholByVolumePercent: number): boolean {
  if (!Number.isFinite(alcoholByVolumePercent) || alcoholByVolumePercent < 0) throw new RangeError("alcoholByVolumePercent must be a finite number >= 0");
  return alcoholByVolumePercent >= 0.5;
}

export interface WarningTypeRequirements {
  /** 27 CFR 16.22(b): "script, type, or printing not smaller than" this, in millimeters. */
  minTypeSizeMm: 1 | 2 | 3;
  /** 27 CFR 16.22(a)(4): maximum characters (letters, numbers, marks) per inch. */
  maxCharactersPerInch: 40 | 25 | 12;
  /** The container band, as the regulation words it. */
  band: string;
  cite: string;
  url: string;
}

/**
 * Minimum type size and maximum characters per inch for a container of this size.
 *
 * 27 CFR 16.22(b)(1): 237 mL (8 fl. oz.) or less -> not smaller than 1 mm.
 * 27 CFR 16.22(b)(2): more than 237 mL up to 3 L (101 fl. oz.) -> not smaller than 2 mm.
 * 27 CFR 16.22(b)(3): more than 3 L -> not smaller than 3 mm.
 * 27 CFR 16.22(a)(4): at a minimum required type size of 1 / 2 / 3 mm, at most 40 / 25 / 12 characters per inch.
 *
 * @example warningTypeRequirements(750) // { minTypeSizeMm: 2, maxCharactersPerInch: 25, ... }
 */
export function warningTypeRequirements(containerMl: number): WarningTypeRequirements {
  if (!Number.isFinite(containerMl) || containerMl <= 0) throw new RangeError("containerMl must be a finite number > 0");
  const make = (minTypeSizeMm: 1 | 2 | 3, maxCharactersPerInch: 40 | 25 | 12, n: 1 | 2 | 3, band: string): WarningTypeRequirements =>
    ({ minTypeSizeMm, maxCharactersPerInch, band, cite: `27 CFR 16.22(b)(${n})`, url: ecfr27("16.22", `(b)(${n})`) });
  if (containerMl <= 237) return make(1, 40, 1, "237 milliliters (8 fl. oz.) or less"); // 16.22(b)(1), (a)(4)
  if (containerMl <= 3000) return make(2, 25, 2, "more than 237 milliliters (8 fl. oz.) up to 3 liters (101 fl. oz.)"); // 16.22(b)(2), (a)(4)
  return make(3, 12, 3, "more than 3 liters (101 fl. oz.)"); // 16.22(b)(3), (a)(4)
}

/**
 * Characters per inch of a line of the warning.
 * 27 CFR 16.22(a)(4) counts "characters (i.e., letters, numbers, marks)"; spaces are not counted.
 */
export function charactersPerInch(line: string, widthInches: number): number {
  if (!Number.isFinite(widthInches) || widthInches <= 0) throw new RangeError("widthInches must be a finite number > 0");
  return line.replace(/\s/g, "").length / widthInches;
}

const FOLD: Record<string, string> = { "‘": "'", "’": "'", "“": '"', "”": '"', "‐": "-", "‑": "-", "‒": "-", "–": "-", "—": "-", "−": "-", " ": " " };
const fold = (s: string) => Array.from(s, (c) => FOLD[c] ?? c).join("");
/** Words and single marks: "WARNING:" -> "WARNING", ":". */
const tokenize = (s: string): string[] => [...fold(s).matchAll(/[\p{L}\p{N}]+|[^\s\p{L}\p{N}]/gu)].map((m) => m[0]);

const EXPECTED = tokenize(GOVERNMENT_WARNING);

export interface WordDifference {
  /** "missing": required word not printed. "extra": printed word not in the statement. "changed": a different word in its place. */
  kind: "missing" | "extra" | "changed";
  /** The word or mark 27 CFR 16.21 has here ("" for an extra word). */
  expected: string;
  /** The word or mark printed ("" for a missing word). */
  found: string;
  /** Position among the words and marks of the required statement (0-based) where the difference sits. */
  position: number;
}

export interface WarningComparison {
  /** Every word and mark matches 27 CFR 16.21, in order. */
  exact: boolean;
  differences: WordDifference[];
  /** How many of the statement's words and marks were found in order. */
  matched: number;
  /** Words and marks in the required statement. */
  total: number;
  /** "GOVERNMENT WARNING" is printed in capitals; null when those two words are not in the text. */
  headingInCapitals: boolean | null;
}

/**
 * Compare a printed warning with 27 CFR 16.21 and report exactly which words and marks differ.
 *
 * Line breaks, runs of spaces and typographic quotes are ignored, and a word hyphenated across a line
 * ("preg- nancy") is rejoined. Letter case is ignored unless `caseSensitive` is set, because part 16
 * requires capitals only for "GOVERNMENT WARNING" (reported as `headingInCapitals`).
 *
 * @example
 * compareWarningText(text.replace("should not drink", "should not consume")).differences
 * // [{ kind: "changed", expected: "drink", found: "consume", position: 14 }]
 */
export function compareWarningText(printed: string, options: { caseSensitive?: boolean } = {}): WarningComparison {
  const norm = (s: string) => (options.caseSensitive ? s : s.toLowerCase());
  const a = EXPECTED.map(norm);
  const known = new Set(a);
  const raw = tokenize(printed);
  const have: string[] = [];
  for (let i = 0; i < raw.length; i++) {
    // a word broken over two lines with a hyphen is one word
    if (raw[i] === "-" && have.length && i + 1 < raw.length && known.has(norm(have[have.length - 1]! + raw[i + 1]!))) {
      have[have.length - 1] += raw[++i]!;
      continue;
    }
    have.push(raw[i]!);
  }
  const b = have.map(norm);
  // longest common subsequence; the statement is about 60 words and marks
  const dp = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) dp[i]![j] = a[i] === b[j] ? dp[i + 1]![j + 1]! + 1 : Math.max(dp[i + 1]![j]!, dp[i]![j + 1]!);
  }
  const differences: WordDifference[] = [];
  let i = 0, j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) { i++; j++; }
    else if (i < a.length && j < b.length && dp[i + 1]![j + 1]! === dp[i]![j]!) { differences.push({ kind: "changed", expected: EXPECTED[i]!, found: have[j]!, position: i }); i++; j++; }
    else if (j < b.length && (i >= a.length || dp[i]![j + 1]! >= dp[i + 1]![j]!)) { differences.push({ kind: "extra", expected: "", found: have[j]!, position: i }); j++; }
    else { differences.push({ kind: "missing", expected: EXPECTED[i]!, found: "", position: i }); i++; }
  }
  const heading = /government\s+warning/i.exec(fold(printed));
  return {
    exact: differences.length === 0,
    differences,
    matched: dp[0]![0]!,
    total: a.length,
    headingInCapitals: heading ? /^GOVERNMENT\s+WARNING$/.test(heading[0]) : null,
  };
}

export interface WarningInput {
  /** The warning as printed on the label. */
  text: string;
  /** Net contents of the container in milliliters. */
  containerMl?: number;
  /** Type size of the warning in millimeters, as you measure it. Part 16 does not say how type is measured. */
  typeSizeMm?: number;
  /** The densest line of the warning, in characters per inch (see {@link charactersPerInch}). */
  charactersPerInch?: number;
  /** Is "GOVERNMENT WARNING" in bold type? */
  headingBold?: boolean;
  /** Is any of the rest of the statement in bold type? */
  remainderBold?: boolean;
  /** Compare letter case too (default false). */
  caseSensitive?: boolean;
}

export interface WarningCheck {
  /** No finding of severity "error" among the things that were given. Not TTB approval. */
  ok: boolean;
  comparison: WarningComparison;
  requirements: WarningTypeRequirements | null;
  findings: AlcoholFinding[];
}

const say = (d: WordDifference) =>
  d.kind === "missing" ? `"${d.expected}" is missing` : d.kind === "extra" ? `"${d.found}" should not be there` : `"${d.found}" should be "${d.expected}"`;

/**
 * Check a health warning statement: wording (16.21), capitals and bold (16.22(a)(2)), type size for the
 * container (16.22(b)) and characters per inch (16.22(a)(4)). Only what you pass is checked.
 *
 * Not checked, because text cannot show it: that the statement is readily legible, on a contrasting
 * background, not compressed (16.22(a)(1), (a)(3)), separate and apart from other information (16.21),
 * and firmly affixed (16.22(c)).
 */
export function checkHealthWarning(input: WarningInput): WarningCheck {
  const findings: AlcoholFinding[] = [];
  const add = (id: AlcoholRuleId, severity: AlcoholFinding["severity"], message: string, at?: { cite: string; url: string }) =>
    findings.push({ ...finding(ALCOHOL_RULES, id, severity, message), ...(at ?? {}) });
  const comparison = compareWarningText(input.text, { caseSensitive: input.caseSensitive ?? false });

  // 27 CFR 16.21: the statement, word for word
  if (!input.text.trim() || comparison.matched < 0.5 * comparison.total) {
    add("ALC_WARNING_MISSING", "error", input.text.trim() ? "The text is too far from the required statement to be the health warning." : "No health warning statement.");
  } else if (!comparison.exact) {
    const d = comparison.differences;
    add("ALC_WARNING_WORDING", "error", `The wording differs from 27 CFR 16.21: ${d.slice(0, 5).map(say).join("; ")}${d.length > 5 ? `; and ${d.length - 5} more` : ""}.`);
  }
  // 27 CFR 16.22(a)(2): capitals and bold for the first two words, and only for them
  if (comparison.headingInCapitals === false) add("ALC_HEADING_NOT_CAPITALS", "error", '"GOVERNMENT WARNING" must appear in capital letters.');
  if (input.headingBold === false) add("ALC_HEADING_NOT_BOLD", "error", '"GOVERNMENT WARNING" must appear in bold type.');
  if (input.remainderBold === true) add("ALC_REMAINDER_BOLD", "error", 'Only "GOVERNMENT WARNING" may be bold; the remainder of the statement may not appear in bold type.');

  const requirements = input.containerMl === undefined ? null : warningTypeRequirements(input.containerMl);
  if (requirements) {
    // 27 CFR 16.22(b): minimum type size for the container
    if (input.typeSizeMm !== undefined && input.typeSizeMm < requirements.minTypeSizeMm) {
      add("ALC_TYPE_TOO_SMALL", "error", `Type of ${input.typeSizeMm} mm is smaller than the ${requirements.minTypeSizeMm} mm minimum for containers of ${requirements.band}.`, { cite: requirements.cite, url: requirements.url });
    }
    // 27 CFR 16.22(a)(4): maximum characters per inch at that required size
    if (input.charactersPerInch !== undefined && input.charactersPerInch > requirements.maxCharactersPerInch) {
      add("ALC_TOO_MANY_CHARACTERS_PER_INCH", "error", `${Math.round(input.charactersPerInch * 10) / 10} characters per inch exceeds the maximum of ${requirements.maxCharactersPerInch} where the required type size is ${requirements.minTypeSizeMm} mm.`);
    }
  } else if (input.typeSizeMm !== undefined || input.charactersPerInch !== undefined) {
    // without the container size only the loosest limits can be applied: 1 mm and 40 characters per inch
    if (input.typeSizeMm !== undefined && input.typeSizeMm < 1) add("ALC_TYPE_TOO_SMALL", "error", `Type of ${input.typeSizeMm} mm is smaller than the 1 mm minimum that applies to the smallest containers.`, { cite: "27 CFR 16.22(b)(1)", url: ecfr27("16.22", "(b)(1)") });
    if (input.charactersPerInch !== undefined && input.charactersPerInch > 40) add("ALC_TOO_MANY_CHARACTERS_PER_INCH", "error", `${Math.round(input.charactersPerInch * 10) / 10} characters per inch exceeds 40, the highest maximum for any container.`);
    add("ALC_CONTAINER_SIZE_NEEDED", "info", "Pass containerMl to check the type size and characters per inch against the limits for this container.");
  }
  return { ok: !findings.some((f) => f.severity === "error"), comparison, requirements, findings };
}
