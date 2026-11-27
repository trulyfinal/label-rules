import { describe, expect, it } from "vitest";
import {
  actualRange, caloriesFromMacros, checkNutrients, checkPrintedPanel, declare, DRV, formatNutritionFacts, isDeclarableAmount,
  isInsignificant, NUTRIENTS, percentDailyValue, percentDailyValueProtein, RDI, roundCalories, roundFat, roundFluoride,
  roundPercentDRV, roundPercentRDI, roundServingMetric, roundServingsPerContainer, roundSodium, simplifiedFormat,
  VITAMIN_MINERAL_GUIDANCE_INCREMENT, type NutrientId,
} from "../src/nutrition/index.js";

// Each table: just below, at and just above every threshold of the rule.

describe("calories, 21 CFR 101.9(c)(1)", () => {
  it.each([
    [0, 0], [4.99, 0], // "amounts less than 5 calories may be expressed as zero"
    [5, 5], [7.49, 5], [7.5, 10], // nearest 5 "up to and including 50"
    [47.49, 45], [47.5, 50], [49.9, 50], [50, 50],
    [50.01, 50], [54.99, 50], [55, 60], [64.99, 60], [65, 70], // nearest 10 "above 50"
    [232, 230], [1004, 1000],
  ])("%d -> %d", (x, want) => expect(roundCalories(x)).toBe(want));
});

describe("fat, 21 CFR 101.9(c)(2)", () => {
  it.each([
    [0, 0], [0.49, 0], // "less than 0.5 gram ... expressed as zero"
    [0.5, 0.5], [0.74, 0.5], [0.75, 1], [1.05, 1], [1.24, 1], [1.25, 1.5], // nearest 0.5 g below 5 g
    [4.74, 4.5], [4.75, 5], [4.99, 5],
    [5, 5], [5.49, 5], [5.5, 6], [7.8, 8], [12.5, 13], // nearest gram above 5 g
  ])("%d g -> %d g", (x, want) => expect(roundFat(x)).toBe(want));

  it.each(["totalFat", "saturatedFat", "transFat", "polyunsaturatedFat", "monounsaturatedFat"] as const)("%s uses the fat rule and cites its own paragraph", (id) => {
    const d = declare(id, 4.74);
    expect(d.text).toBe("4.5g");
    expect(d.cite).toMatch(/^21 CFR 101\.9\(c\)\(2\)/);
    expect(d.url).toContain("#p-101.9(c)(2)");
  });
});

describe("cholesterol, 21 CFR 101.9(c)(3)", () => {
  it.each([
    [0, "0mg"], [1.99, "0mg"], // "less than 2 milligrams ... may state the cholesterol content as zero"
    [2, "<5mg"], [3, "<5mg"], [4.99, "<5mg"], // "2 to 5 milligrams ... 'less than 5 milligrams'"
    [5, "5mg"], [7.49, "5mg"], [7.5, "10mg"], [12.49, "10mg"], [32.5, "35mg"], // nearest 5 mg
  ])("%d mg -> %s", (x, want) => expect(declare("cholesterol", x).text).toBe(want));
});

describe("sodium, 21 CFR 101.9(c)(4)", () => {
  it.each([
    [0, 0], [4.99, 0], // zero "when the serving contains less than 5 milligrams"
    [5, 5], [7.49, 5], [7.5, 10], [137.49, 135], [137.5, 140], [140, 140], // nearest 5 mg, "5 to 140 milligrams"
    [140.01, 140], [144.99, 140], [145, 150], [158, 160], [1004.9, 1000], // nearest 10 mg, "greater than 140"
  ])("%d mg -> %d mg", (x, want) => expect(roundSodium(x)).toBe(want));
});

describe("fluoride, 21 CFR 101.9(c)(5)", () => {
  it.each([
    [0, 0], [0.09, 0], // zero under 0.1 mg
    [0.1, 0.1], [0.14, 0.1], [0.15, 0.2], [0.74, 0.7], [0.8, 0.8], // nearest 0.1 mg, "less than or equal to 0.8"
    [0.81, 0.8], [0.89, 0.8], [0.9, 1], [1.09, 1], [1.1, 1.2], // nearest 0.2 mg, "more than 0.8"
  ])("%d mg -> %d mg", (x, want) => expect(roundFluoride(x)).toBe(want));
});

describe("grams, 21 CFR 101.9(c)(6) and (c)(7)", () => {
  const ids = ["totalCarbohydrate", "dietaryFiber", "solubleFiber", "insolubleFiber", "totalSugars", "addedSugars", "sugarAlcohol", "protein"] as const;
  const cases: [number, string][] = [
    [0, "0g"], [0.49, "0g"], // "less than 0.5 gram, the content may be expressed as zero"
    [0.5, "<1g"], [0.99, "<1g"], // "less than 1 gram"
    [1, "1g"], [1.49, "1g"], [1.5, "2g"], [36.6, "37g"], // nearest gram
  ];
  for (const id of ids) it.each(cases)(`${id} %d g -> %s`, (x, want) => expect(declare(id, x).text).toBe(want));

  it("without the optional 'less than 1 gram' statement, rounds to the nearest gram", () => {
    expect(declare("protein", 0.5, { lessThan: false }).text).toBe("1g");
    expect(declare("protein", 0.99, { lessThan: false }).text).toBe("1g");
    expect(declare("protein", 0.49, { lessThan: false }).text).toBe("0g");
  });

  it("cites (c)(7) for protein and (c)(6)(iii) for added sugars", () => {
    expect(declare("protein", 3).cite).toBe("21 CFR 101.9(c)(7)");
    expect(declare("addedSugars", 3).cite).toBe("21 CFR 101.9(c)(6)(iii)");
  });
});

describe("vitamin and mineral amounts, 21 CFR 101.9(c)(8)(iii)", () => {
  it.each([
    ["potassium", 235, "235mg"], // the sample label in 101.9(d)(12) prints "Potassium 235mg"
    ["calcium", 263.4, "263mg"], ["iron", 8.4, "8mg"], ["vitaminD", 2, "2mcg"],
    ["riboflavin", 0.26, "0.3mg"], ["vitaminB12", 0.25, "0.3mcg"], // RDI table gives tenths: 1.3, 2.4
    ["zinc", 0.3, "0.3mg"], // the regulation's own example: zinc "in tenths of a milligram" for lower amounts
    ["copper", 0.02, "0.02mg"], // 2.2% of 0.9 mg: needs hundredths to be expressed
    ["vitaminD", 0.3, "0.3mcg"], // 1.5% of the RDI: the amount may be declared (a zero is also allowed, below)
    ["iron", 0.6, "0.6mg"], // below the table's whole milligrams: "additional levels of significance"
    ["iron", 0.96, "1mg"], ["iron", 1.4, "1mg"], // whole milligrams can express these
    ["copper", 0.004, "0.004mg"], // three extra places at most
  ] as const)("%s %d -> %s (regulation)", (id, x, want) => {
    const d = declare(id, x);
    expect(d.text).toBe(want);
    expect(d.authority).toBe("regulation");
  });

  it.each([
    ["vitaminD", 0.3, "0mcg"], ["iron", 0.3, "0mg"], ["iron", 0.4, "0.4mg"], ["calcium", 25, "0mg"], ["calcium", 26, "26mg"],
  ] as const)("%s %d -> %s with belowTwoPercent: zero (c)(8)(iii) \"may be declared by a zero\"", (id, x, want) => {
    expect(declare(id, x, { belowTwoPercent: "zero" }).text).toBe(want);
  });

  it.each([
    ["potassium", 235, "240mg"], ["calcium", 263, "260mg"], ["iron", 8.44, "8.4mg"], ["vitaminD", 2.04, "2mcg"],
    ["vitaminB12", 0.264, "0.26mcg"], ["magnesium", 43, "45mg"], ["folate", 62, "60mcg"], ["vitaminC", 9.5, "10mg"],
  ] as const)("%s %d -> %s (FDA guidance increments)", (id, x, want) => {
    const d = declare(id, x, { vitaminMineralIncrement: "guidance" });
    expect(d.text).toBe(want);
    expect(d.authority).toBe("guidance");
  });

  it("the guidance increments follow the RDI bands FDA describes", () => {
    for (const [id, step] of Object.entries(VITAMIN_MINERAL_GUIDANCE_INCREMENT)) {
      const rdi = RDI[id as keyof typeof RDI];
      const band = rdi < 5 ? 0.01 : rdi < 50 ? 0.1 : rdi < 250 ? 1 : rdi < 500 ? 5 : 10;
      expect(step, id).toBe(band);
    }
  });
});

describe("Daily Values, 21 CFR 101.9(c)(8)(iv) and (c)(9)", () => {
  it("DRVs for adults and children 4 years and older", () => {
    expect(DRV).toEqual({ totalFat: 78, saturatedFat: 20, cholesterol: 300, totalCarbohydrate: 275, sodium: 2300, dietaryFiber: 28, protein: 50, addedSugars: 50 });
  });
  it("RDIs for adults and children 4 years and older", () => {
    expect(RDI).toEqual({
      vitaminD: 20, calcium: 1300, iron: 18, potassium: 4700, vitaminA: 900, vitaminC: 90, vitaminE: 15, vitaminK: 120, thiamin: 1.2,
      riboflavin: 1.3, niacin: 16, vitaminB6: 1.7, folate: 400, vitaminB12: 2.4, biotin: 30, pantothenicAcid: 5, phosphorus: 1250,
      iodine: 150, magnesium: 420, zinc: 11, selenium: 55, copper: 0.9, manganese: 2.3, chromium: 35, molybdenum: 45, chloride: 2300, choline: 550,
    });
  });
  it("vitamins and minerals are listed in the order of the RDI table", () => {
    expect(NUTRIENTS.filter((n) => n.dailyValueKind === "RDI").map((n) => n.id)).toEqual(Object.keys(RDI));
  });
});

describe("% Daily Value", () => {
  it.each([[0.49, 0], [0.5, 1], [10.26, 10], [13.45, 13], [13.5, 14], [99.5, 100]])("DRV %d%% -> %d%% (nearest whole percent, (d)(7)(ii))", (p, want) => expect(roundPercentDRV(p)).toBe(want));

  it.each([
    [0, 0], [0.99, 0], [1, 2], [2.99, 2], [3, 4], [9, 10], [10, 10], // nearest 2% "up to and including the 10-percent level"
    [10.01, 10], [12.49, 10], [12.5, 15], [44.4, 45], [50, 50], // nearest 5% "above 10 percent and up to and including the 50-percent level"
    [50.01, 50], [54.99, 50], [55, 60], [104, 100], [105, 110], // nearest 10% "above the 50-percent level"
  ])("RDI %d%% -> %d%% ((c)(8)(iii))", (p, want) => expect(roundPercentRDI(p)).toBe(want));

  it("under 2% of the RDI may be declared as zero", () => {
    expect(roundPercentRDI(1.9, { belowTwoPercent: "zero" })).toBe(0);
    expect(roundPercentRDI(2, { belowTwoPercent: "zero" })).toBe(2);
  });

  it("has no percent for nutrients without a Daily Value", () => {
    for (const id of ["calories", "transFat", "totalSugars", "polyunsaturatedFat", "fluoride", "sugarAlcohol", "protein"] as const) expect(percentDailyValue(id, 5)).toBeNull();
  });

  it("an amount declared as zero gives 0%", () => {
    expect(percentDailyValue("totalFat", 0.4)).toBe(0);
    expect(percentDailyValue("sodium", 4.9)).toBe(0);
  });

  it("can be calculated from the declared or the actual amount ((d)(7)(ii))", () => {
    // 1.24 g saturated fat is declared as 1 g: 6.2% -> 6 from the actual amount, 5% from the declared amount
    expect(percentDailyValue("saturatedFat", 1.24)).toBe(6);
    expect(percentDailyValue("saturatedFat", 1.24, { basis: "declared" })).toBe(5);
  });

  it("protein uses the corrected amount ((c)(7)(ii))", () => {
    expect(percentDailyValueProtein(10, 1)).toBe(20);
    expect(percentDailyValueProtein(10, 0.5)).toBe(10);
    expect(percentDailyValueProtein(10, 1.2)).toBe(20); // a score above 1.00 is set at 1.00
  });
});

describe("the standard vertical sample label of 21 CFR 101.9(d)(12)", () => {
  // Values as printed on the sample label in the regulation (graphic ER27MY16.001).
  const panel = formatNutritionFacts({
    servingsPerContainer: 8,
    servingSize: { household: "2/3 cup", metric: 55, unit: "g" },
    nutrients: {
      calories: 230, totalFat: 8, saturatedFat: 1, transFat: 0, cholesterol: 0, sodium: 160, totalCarbohydrate: 37, dietaryFiber: 4,
      totalSugars: 12, addedSugars: 10, protein: 3, vitaminD: 2, calcium: 260, iron: 8, potassium: 235,
    },
  });

  it("reproduces every line and percent", () => {
    expect(panel.servingsPerContainer).toBe("8 servings per container");
    expect(panel.servingSize).toBe("2/3 cup (55g)");
    expect(panel.calories).toBe("230");
    expect(panel.lines.map((l) => [l.text, l.percentDailyValue])).toEqual([
      ["Total Fat 8g", "10%"],
      ["Saturated Fat 1g", "5%"],
      ["Trans Fat 0g", null],
      ["Cholesterol 0mg", "0%"],
      ["Sodium 160mg", "7%"],
      ["Total Carbohydrate 37g", "13%"],
      ["Dietary Fiber 4g", "14%"],
      ["Total Sugars 12g", null],
      ["Includes 10g Added Sugars", "20%"],
      ["Protein 3g", null],
      ["Vitamin D 2mcg", "10%"],
      ["Calcium 260mg", "20%"],
      ["Iron 8mg", "45%"],
      ["Potassium 235mg", "6%"],
    ]);
    expect(panel.findings).toEqual([]);
  });

  it("rounds unrounded lab values to the same panel", () => {
    const lab = formatNutritionFacts({
      nutrients: { calories: 232, totalFat: 7.8, saturatedFat: 1.05, transFat: 0.2, cholesterol: 0, sodium: 158, totalCarbohydrate: 36.6, dietaryFiber: 3.8, totalSugars: 12.2, addedSugars: 9.8, protein: 3.1 },
    });
    expect(lab.calories).toBe("230");
    expect(lab.lines.map((l) => l.text)).toEqual(panel.lines.slice(0, 10).map((l) => l.text));
  });

  it("the printed values pass the read-back check", () => {
    const printed = Object.fromEntries(panel.lines.map((l) => [l.id, { amount: l.declared.amount, ...(l.percentDailyValue ? { percentDailyValue: parseInt(l.percentDailyValue) } : {}) }]));
    expect(checkPrintedPanel({ ...printed, calories: { amount: 230 } })).toEqual([]);
  });
});

describe("servings, 21 CFR 101.9(b)(7)(ii) and (b)(8)(i)", () => {
  it.each([
    [8, "8 servings per container"], [1, "1 serving per container"], [1.7, "about 2 servings per container"],
    [2, "2 servings per container"], [2.2, "about 2 servings per container"], [2.25, "about 2.5 servings per container"],
    [3.5, "3.5 servings per container"], [3.4, "about 3.5 servings per container"], [5, "5 servings per container"], // "between 2 and 5 servings ... nearest 0.5"
    [5.2, "about 5 servings per container"], [5.5, "about 6 servings per container"], [7.6, "about 8 servings per container"],
  ])("%d -> %s", (x, want) => expect(roundServingsPerContainer(x).text).toBe(want));

  it.each([
    [0.34, 0.3], [1.96, 2], [1.94, 1.9], // "less than 2 g (mL) ... in 0.1-g (mL) increments"
    [2, 2], [2.24, 2], [2.25, 2.5], [4.7, 4.5], [4.75, 5], // "between 2 and 5 g (mL) ... nearest 0.5"
    [5, 5], [5.49, 5], [5.5, 6], [54.6, 55], // nearest whole number
  ])("metric %d -> %d", (x, want) => expect(roundServingMetric(x)).toBe(want));
});

describe("simplified format, 21 CFR 101.9(f)", () => {
  it.each([
    ["calories", 4.9, true], ["calories", 5, false], ["totalFat", 0.49, true], ["totalFat", 0.5, false], ["cholesterol", 1.9, true], ["cholesterol", 2, false],
    ["sodium", 4.9, true], ["sodium", 5, false], ["totalSugars", 0.49, true], ["totalSugars", 0.5, false],
    // (f)(1): "for total carbohydrate, dietary fiber, and protein ... 'less than 1 gram'"
    ["totalCarbohydrate", 0.99, true], ["totalCarbohydrate", 1, false], ["dietaryFiber", 0.99, true], ["protein", 0.99, true], ["protein", 1, false],
    ["calcium", 25, true], ["calcium", 26, false], // 2% of 1300 mg
  ] as const)("%s %d insignificant: %s", (id, x, want) => expect(isInsignificant(id, x)).toBe(want));

  it("needs eight or more of the fifteen", () => {
    const soda: Partial<Record<NutrientId, number>> = { calories: 150, totalFat: 0, saturatedFat: 0, transFat: 0, cholesterol: 0, sodium: 35, totalCarbohydrate: 41, dietaryFiber: 0, totalSugars: 41, addedSugars: 41, protein: 0, vitaminD: 0, calcium: 0, iron: 0, potassium: 0 };
    expect(simplifiedFormat(soda)).toMatchObject({ eligible: true });
    expect(simplifiedFormat(soda).insignificant).toHaveLength(10);
    expect(simplifiedFormat({ calories: 0, totalFat: 0, sodium: 0, protein: 0, cholesterol: 0, transFat: 0, saturatedFat: 0 }).eligible).toBe(false);
  });
});

describe("checkNutrients", () => {
  const base: Partial<Record<NutrientId, number>> = { calories: 232, totalFat: 7.8, saturatedFat: 1.05, transFat: 0.2, cholesterol: 0, sodium: 158, totalCarbohydrate: 36.6, dietaryFiber: 3.8, totalSugars: 12.2, addedSugars: 9.8, protein: 3.1, vitaminD: 2, calcium: 260, iron: 8, potassium: 235 };
  const ids = (v: Partial<Record<NutrientId, number>>) => checkNutrients(v).map((f) => f.id);

  it("a consistent set has no findings", () => expect(checkNutrients(base)).toEqual([]));
  it("flags a missing mandatory nutrient", () => {
    const { sodium: _s, iron: _i, ...rest } = base;
    const f = checkNutrients(rest);
    expect(f.map((x) => [x.id, x.severity])).toEqual([["NF_MANDATORY_NUTRIENT_MISSING", "error"], ["NF_MANDATORY_NUTRIENT_MISSING", "warning"]]);
  });
  it("polyunsaturated without monounsaturated", () => expect(ids({ ...base, polyunsaturatedFat: 2 })).toEqual(["NF_POLY_MONO_TOGETHER"]));
  it("added sugars above total sugars", () => expect(ids({ ...base, addedSugars: 13 })).toEqual(["NF_ADDED_SUGARS_EXCEED_TOTAL_SUGARS"]));
  it("fat types above total fat", () => expect(ids({ ...base, saturatedFat: 8 })).toEqual(["NF_FAT_PARTS_EXCEED_TOTAL_FAT"]));
  it("carbohydrate parts above total carbohydrate", () => expect(ids({ ...base, totalSugars: 34, addedSugars: 0 })).toEqual(["NF_CARBOHYDRATE_PARTS_EXCEED_TOTAL"]));
  it("fiber parts above dietary fiber", () => expect(ids({ ...base, solubleFiber: 3, insolubleFiber: 2 })).toEqual(["NF_FIBER_PARTS_EXCEED_DIETARY_FIBER"]));
  it("calories far from 4-4-9 is a heuristic warning, not a rule", () => {
    const [f] = checkNutrients({ ...base, calories: 400 });
    expect(f).toMatchObject({ id: "NF_CALORIES_MACRO_MISMATCH", severity: "warning", authority: "heuristic" });
    expect(f!.message).toMatch(/^Heuristic/);
  });
  it("4-4-9 from actual amounts", () => {
    expect(caloriesFromMacros({ fat: 8, carbohydrate: 37, protein: 3 })).toEqual({ general: 232, lowerBound: 232 });
    expect(caloriesFromMacros({ fat: 8, carbohydrate: 37, protein: 3, fiber: 4, sugarAlcohol: 3 })).toEqual({ general: 232, lowerBound: 204 });
  });
  it("rejects negative and non-finite input", () => {
    expect(() => roundFat(-1)).toThrow(RangeError);
    expect(() => roundCalories(Number.NaN)).toThrow(RangeError);
    expect(() => checkNutrients({ sodium: -5 })).toThrow(RangeError);
  });
});

describe("reading a printed panel back", () => {
  it.each([
    ["calories", 55, false], ["calories", 60, true], ["calories", 45, true], ["calories", 3, false], ["calories", 0, true],
    ["totalFat", 0.5, true], ["totalFat", 5.5, false], ["totalFat", 0.3, false], ["totalFat", 4.5, true],
    ["sodium", 142, false], ["sodium", 145, false], ["sodium", 150, true], ["sodium", 135, true],
    ["cholesterol", 3, false], ["cholesterol", 5, true], ["cholesterol", 12, false],
    ["protein", 2.5, false], ["protein", 3, true], ["potassium", 235, true],
  ] as const)("%s %d declarable: %s", (id, v, want) => expect(isDeclarableAmount(id, v)).toBe(want));

  it("'less than' exists only for cholesterol 5 mg and 1 g", () => {
    expect(isDeclarableAmount("cholesterol", 5, true)).toBe(true);
    expect(isDeclarableAmount("protein", 1, true)).toBe(true);
    expect(isDeclarableAmount("sodium", 5, true)).toBe(false);
    expect(isDeclarableAmount("protein", 2, true)).toBe(false);
  });

  it("actual amounts behind a declared one", () => {
    expect(actualRange("totalFat", 8)).toEqual([7.5, 8.5]);
    expect(actualRange("calories", 50)).toEqual([47.5, 55]);
    expect(actualRange("sodium", 0)).toEqual([0, 5]);
    expect(actualRange("cholesterol", 5, true)).toEqual([2, 5]);
    expect(actualRange("calories", 55)).toBeNull();
  });

  it("flags amounts off the increment and percents that cannot follow", () => {
    const f = checkPrintedPanel({
      calories: { amount: 235 },
      totalFat: { amount: 8, percentDailyValue: 12 }, // 7.5 to 8.5 g is 10% or 11%
      sodium: { amount: 160, percentDailyValue: 7 },
      iron: { amount: 8, percentDailyValue: 44 }, // not on the 5% steps
      calcium: { amount: 260, percentDailyValue: 25 },
      saturatedFat: { amount: 1, percentDailyValue: 6 }, // 1.24 g actual gives 6%: allowed
    });
    expect(f.map((x) => [x.id, x.message.split(" ")[0]])).toEqual([
      ["NF_AMOUNT_NOT_ON_INCREMENT", "Calories"], ["NF_PERCENT_DV_INCONSISTENT", "Total"],
      ["NF_PERCENT_DV_INCONSISTENT", "Calcium"], ["NF_PERCENT_DV_NOT_ON_INCREMENT", "Iron"],
    ]);
    expect(f[0]!.cite).toBe("21 CFR 101.9(c)(1)");
  });
});
