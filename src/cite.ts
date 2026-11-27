/**
 * Where a rule comes from.
 *
 * - `statute`: the United States Code (binding).
 * - `regulation`: the Code of Federal Regulations (binding).
 * - `guidance`: an FDA guidance document. Guidance is FDA's current thinking and
 *   is not binding; it is labelled so you can decide how strictly to follow it.
 * - `derived`: follows arithmetically from definitions in the cited paragraph,
 *   but the paragraph does not state it as a rule.
 * - `heuristic`: this library's own sanity check. Not a rule of any agency.
 */
export type Authority = "statute" | "regulation" | "guidance" | "derived" | "heuristic";

export type Severity = "error" | "warning" | "info";

export interface Citation {
  /** Regulation and paragraph, e.g. `21 CFR 101.9(c)(2)`. */
  cite: string;
  /** Link to the cited text (eCFR for regulations). */
  url: string;
  authority: Authority;
}

export interface RuleInfo extends Citation {
  /** One line: what the rule says. */
  summary: string;
}

export interface Finding<Id extends string = string> extends Citation {
  /** Stable rule id; every id is listed in docs/rules.md. */
  id: Id;
  severity: Severity;
  message: string;
}

/** eCFR link to a paragraph of a section in title 21, e.g. `ecfr21("101.9", "(c)(2)")`. */
export const ecfr21 = (section: string, paragraph = ""): string =>
  `https://www.ecfr.gov/current/title-21/section-${section}${paragraph ? `#p-${section}${paragraph}` : ""}`;

/** eCFR link to a paragraph of a section in title 27, e.g. `ecfr27("16.22", "(b)(1)")`. */
export const ecfr27 = (section: string, paragraph = ""): string =>
  `https://www.ecfr.gov/current/title-27/section-${section}${paragraph ? `#p-${section}${paragraph}` : ""}`;

/** Build a finding from a rule table entry. */
export function finding<Id extends string>(
  rules: Record<Id, RuleInfo>,
  id: Id,
  severity: Severity,
  message: string,
): Finding<Id> {
  const r = rules[id];
  return { id, severity, message, cite: r.cite, url: r.url, authority: r.authority };
}
