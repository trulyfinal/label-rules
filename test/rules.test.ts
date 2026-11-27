import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { checkAllergenLabel, checkHealthWarning, checkNutrients, checkPrintedPanel, declare, GOVERNMENT_WARNING, NUTRIENTS, RULES } from "../src/index.js";
import { ALCOHOL_RULES } from "../src/alcohol/index.js";
import { ALLERGEN_RULES } from "../src/allergens/index.js";
import { NUTRITION_RULES } from "../src/nutrition/index.js";

const doc = readFileSync(new URL("../docs/rules.md", import.meta.url), "utf8");

describe("the rule table", () => {
  it("has no id in two modules", () => {
    expect(Object.keys(RULES)).toHaveLength(Object.keys(NUTRITION_RULES).length + Object.keys(ALLERGEN_RULES).length + Object.keys(ALCOHOL_RULES).length);
  });

  it.each(Object.entries(RULES))("%s has a citation, a link and a place in docs/rules.md", (id, rule) => {
    expect(rule.cite.length).toBeGreaterThan(5);
    expect(rule.summary.length).toBeGreaterThan(10);
    expect(rule.url).toMatch(/^https:\/\/(www\.ecfr\.gov\/current\/title-(21|27)\/section-|www\.law\.cornell\.edu\/uscode\/text\/21\/|www\.fda\.gov\/media\/\d+\/download)/);
    if (rule.authority === "regulation") expect(rule.url).toContain("ecfr.gov");
    expect(doc).toContain(`\`${id}\``);
    expect(doc).toContain(rule.cite);
  });

  it("docs/rules.md lists no id the library does not have", () => {
    const listed = [...doc.matchAll(/^\| `([A-Z_]+)` \|/gm)].map((m) => m[1]!);
    expect(listed.sort()).toEqual(Object.keys(RULES).sort());
  });

  it("eCFR links point at the cited paragraph", () => {
    expect(RULES.NF_ROUND_FAT!.url).toBe("https://www.ecfr.gov/current/title-21/section-101.9#p-101.9(c)(2)");
    expect(RULES.ALC_HEADING_NOT_BOLD!.url).toBe("https://www.ecfr.gov/current/title-27/section-16.22#p-16.22(a)(2)");
  });
});

describe("everything that flags something carries cite, url and authority", () => {
  const findings = [
    ...checkNutrients({ calories: 900, totalFat: 1, saturatedFat: 2, totalCarbohydrate: 1, totalSugars: 3, addedSugars: 4, dietaryFiber: 1, solubleFiber: 2, polyunsaturatedFat: 1, protein: 0 }),
    ...checkPrintedPanel({ calories: { amount: 7 }, iron: { amount: 8, percentDailyValue: 44 }, totalFat: { amount: 8, percentDailyValue: 30 } }),
    ...checkAllergenLabel({ ingredients: "whey, almonds, goat milk, soybean oil, cheese", contains: "contains nuts, coconut, wheat, milk", advisory: "may contain egg and wheat" }).findings,
    ...checkAllergenLabel({ ingredients: "whey, nuts, fish sauce, peanut oil, tahini", advisory: "may contain sesame" }).findings,
    ...checkHealthWarning({ text: GOVERNMENT_WARNING.toLowerCase().replace("car", "truck"), containerMl: 750, typeSizeMm: 1, charactersPerInch: 30, headingBold: false, remainderBold: true }).findings,
    ...checkHealthWarning({ text: "", typeSizeMm: 2 }).findings,
  ];

  it("covers every finding id except the rounding rules", () => {
    const emitted = new Set(findings.map((f) => f.id));
    const expected = Object.keys(RULES).filter((id) => !/^NF_(ROUND|PERCENT_DV_(DRV|RDI|PROTEIN)|SERVING|SIMPLIFIED)/.test(id));
    expect([...emitted].sort()).toEqual(expected.sort());
  });

  it.each(findings.map((f) => [f.id, f] as const))("%s", (_id, f) => {
    expect(RULES[f.id]).toBeDefined();
    expect(f.cite).toMatch(/\d/);
    expect(f.url).toMatch(/^https:\/\//);
    expect(["statute", "regulation", "guidance", "derived", "heuristic"]).toContain(f.authority);
    expect(f.message.length).toBeGreaterThan(10);
  });

  it("every declared amount carries its rule", () => {
    for (const n of NUTRIENTS) {
      const d = declare(n.id, 3.3);
      expect(RULES[d.rule], n.id).toBeDefined();
      expect(d.cite, n.id).toMatch(/^21 CFR 101\.9\(c\)/);
      expect(d.url, n.id).toContain("https://www.ecfr.gov/current/title-21/section-101.9#p-101.9(c)");
    }
  });
});
