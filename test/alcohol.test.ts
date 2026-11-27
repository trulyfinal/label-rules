import { describe, expect, it } from "vitest";
import { charactersPerInch, checkHealthWarning, compareWarningText, GOVERNMENT_WARNING, requiresHealthWarning, warningTypeRequirements } from "../src/alcohol/index.js";

describe("the statement, 27 CFR 16.21", () => {
  it("is the text of the regulation, word for word", () => {
    // typed out again here from the eCFR text, so a slip in the constant fails the test
    const sentence1 = "(1) According to the Surgeon General, women should not drink alcoholic beverages during pregnancy because of the risk of birth defects.";
    const sentence2 = "(2) Consumption of alcoholic beverages impairs your ability to drive a car or operate machinery, and may cause health problems.";
    expect(GOVERNMENT_WARNING).toBe(`GOVERNMENT WARNING: ${sentence1} ${sentence2}`);
    expect(GOVERNMENT_WARNING).toHaveLength(283);
  });

  it("applies from 0.5% alcohol by volume (16.10)", () => {
    expect(requiresHealthWarning(0.49)).toBe(false);
    expect(requiresHealthWarning(0.5)).toBe(true);
    expect(requiresHealthWarning(13.5)).toBe(true);
  });
});

describe("type size and characters per inch, 27 CFR 16.22(a)(4) and (b)", () => {
  it.each([
    [50, 1, 40, "(b)(1)"], [236.9, 1, 40, "(b)(1)"], [237, 1, 40, "(b)(1)"], // "237 milliliters (8 fl. oz.) or less"
    [237.1, 2, 25, "(b)(2)"], [355, 2, 25, "(b)(2)"], [750, 2, 25, "(b)(2)"], [3000, 2, 25, "(b)(2)"], // "more than 237 milliliters ... up to 3 liters"
    [3000.1, 3, 12, "(b)(3)"], [5000, 3, 12, "(b)(3)"], // "more than 3 liters"
  ])("%d mL -> %d mm, %d characters per inch, %s", (ml, mm, cpi, par) => {
    const r = warningTypeRequirements(ml);
    expect(r).toMatchObject({ minTypeSizeMm: mm, maxCharactersPerInch: cpi, cite: `27 CFR 16.22${par}` });
    expect(r.url).toBe(`https://www.ecfr.gov/current/title-27/section-16.22#p-16.22${par}`);
  });
  it("rejects a container size that is not a positive number", () => {
    expect(() => warningTypeRequirements(0)).toThrow(RangeError);
    expect(() => warningTypeRequirements(Number.NaN)).toThrow(RangeError);
  });
  it("counts letters, numbers and marks, not spaces", () => {
    expect(charactersPerInch("GOVERNMENT WARNING: (1)", 1)).toBe(21);
    expect(charactersPerInch("abcde fghij", 0.5)).toBe(20);
  });
});

describe("compareWarningText", () => {
  it("the exact text matches", () => {
    expect(compareWarningText(GOVERNMENT_WARNING)).toEqual({ exact: true, differences: [], matched: 52, total: 52, headingInCapitals: true });
  });
  it("line breaks, extra spaces, curly quotes and hyphenated line breaks do not matter", () => {
    const wrapped = GOVERNMENT_WARNING.replace("pregnancy", "preg-\nnancy").replace(/, /g, ",\n  ").replace("machinery", "machin- ery");
    expect(compareWarningText(wrapped).exact).toBe(true);
  });
  it("a changed word", () => {
    const r = compareWarningText(GOVERNMENT_WARNING.replace("should not drink", "should not consume"));
    expect(r.exact).toBe(false);
    expect(r.differences).toEqual([{ kind: "changed", expected: "drink", found: "consume", position: 15 }]);
  });
  it("a missing word", () => {
    expect(compareWarningText(GOVERNMENT_WARNING.replace("a car or ", "")).differences.map((d) => [d.kind, d.expected])).toEqual([["missing", "a"], ["missing", "car"], ["missing", "or"]]);
  });
  it("an extra word", () => {
    expect(compareWarningText(GOVERNMENT_WARNING.replace("health problems", "serious health problems")).differences).toEqual([{ kind: "extra", expected: "", found: "serious", position: 49 }]);
  });
  it("punctuation counts: a missing comma, a missing colon, missing numerals", () => {
    expect(compareWarningText(GOVERNMENT_WARNING.replace("machinery,", "machinery")).differences).toEqual([{ kind: "missing", expected: ",", found: "", position: 45 }]);
    expect(compareWarningText(GOVERNMENT_WARNING.replace("WARNING:", "WARNING")).differences).toEqual([{ kind: "missing", expected: ":", found: "", position: 2 }]);
    expect(compareWarningText(GOVERNMENT_WARNING.replace("(2) ", "")).differences.map((d) => d.expected)).toEqual(["(", "2", ")"]);
  });
  it("case is ignored unless asked for; the heading is reported separately", () => {
    const upper = GOVERNMENT_WARNING.toUpperCase();
    expect(compareWarningText(upper).exact).toBe(true);
    expect(compareWarningText(upper, { caseSensitive: true }).exact).toBe(false);
    expect(compareWarningText(GOVERNMENT_WARNING.replace("GOVERNMENT WARNING", "Government Warning"))).toMatchObject({ exact: true, headingInCapitals: false });
    expect(compareWarningText("Drink responsibly.").headingInCapitals).toBeNull();
  });
});

describe("checkHealthWarning", () => {
  const ok = { text: GOVERNMENT_WARNING, containerMl: 750, typeSizeMm: 2, charactersPerInch: 25, headingBold: true, remainderBold: false };
  const ids = (over: Partial<typeof ok>) => checkHealthWarning({ ...ok, ...over }).findings.map((f) => f.id);

  it("a compliant warning has no findings", () => {
    const r = checkHealthWarning(ok);
    expect(r).toMatchObject({ ok: true, findings: [] });
    expect(r.requirements).toMatchObject({ minTypeSizeMm: 2, maxCharactersPerInch: 25 });
  });
  it("no warning", () => expect(ids({ text: "" })).toEqual(["ALC_WARNING_MISSING"]));
  it("other text is not the warning", () => expect(ids({ text: "Please drink responsibly." })).toEqual(["ALC_WARNING_MISSING"]));
  it("wording", () => {
    const r = checkHealthWarning({ ...ok, text: GOVERNMENT_WARNING.replace("Surgeon General", "Surgeon-General").replace("impairs", "impair") });
    expect(r.findings.map((f) => f.id)).toEqual(["ALC_WARNING_WORDING"]);
    expect(r.findings[0]!.message).toContain('"-" should not be there; "impair" should be "impairs"');
    expect(r.findings[0]).toMatchObject({ cite: "27 CFR 16.21", url: "https://www.ecfr.gov/current/title-27/section-16.21", severity: "error" });
  });
  it("heading not in capitals", () => expect(ids({ text: GOVERNMENT_WARNING.replace("GOVERNMENT WARNING", "Government Warning") })).toEqual(["ALC_HEADING_NOT_CAPITALS"]));
  it("heading not bold", () => expect(ids({ headingBold: false })).toEqual(["ALC_HEADING_NOT_BOLD"]));
  it("remainder bold", () => expect(ids({ remainderBold: true })).toEqual(["ALC_REMAINDER_BOLD"]));
  it.each([[1.99, ["ALC_TYPE_TOO_SMALL"]], [2, []], [2.01, []]])("750 mL at %d mm", (mm, want) => expect(ids({ typeSizeMm: mm })).toEqual(want));
  it.each([[25, []], [25.1, ["ALC_TOO_MANY_CHARACTERS_PER_INCH"]]])("750 mL at %d characters per inch", (cpi, want) => expect(ids({ charactersPerInch: cpi })).toEqual(want));
  it.each([[187, 1, 40, []], [187, 0.9, 40, ["ALC_TYPE_TOO_SMALL"]], [187, 1, 41, ["ALC_TOO_MANY_CHARACTERS_PER_INCH"]], [4000, 2.9, 12, ["ALC_TYPE_TOO_SMALL"]], [4000, 3, 12.5, ["ALC_TOO_MANY_CHARACTERS_PER_INCH"]]])(
    "%d mL, %d mm, %d cpi", (ml, mm, cpi, want) => expect(ids({ containerMl: ml, typeSizeMm: mm, charactersPerInch: cpi })).toEqual(want));
  it("the type size finding cites the paragraph for the container", () => {
    expect(checkHealthWarning({ ...ok, typeSizeMm: 1.5 }).findings[0]).toMatchObject({ cite: "27 CFR 16.22(b)(2)", url: "https://www.ecfr.gov/current/title-27/section-16.22#p-16.22(b)(2)" });
  });
  it("without a container size only the loosest limits apply", () => {
    expect(checkHealthWarning({ text: GOVERNMENT_WARNING, typeSizeMm: 0.8 }).findings.map((f) => f.id)).toEqual(["ALC_TYPE_TOO_SMALL", "ALC_CONTAINER_SIZE_NEEDED"]);
    expect(checkHealthWarning({ text: GOVERNMENT_WARNING, typeSizeMm: 1.5 }).findings.map((f) => [f.id, f.severity])).toEqual([["ALC_CONTAINER_SIZE_NEEDED", "info"]]);
    expect(checkHealthWarning({ text: GOVERNMENT_WARNING }).findings).toEqual([]);
  });
});
