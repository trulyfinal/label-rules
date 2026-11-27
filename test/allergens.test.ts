import { describe, expect, it } from "vitest";
import { checkAllergenLabel, detectAllergens, FDA_TREE_NUTS, MAJOR_ALLERGENS, parseContainsStatement } from "../src/allergens/index.js";

const found = (s: string) => detectAllergens(s).map((h) => (h.type ? `${h.allergen}:${h.type}` : h.allergen));
const ids = (ingredients: string, contains?: string, advisory?: string) =>
  checkAllergenLabel({ ingredients, ...(contains === undefined ? {} : { contains }), ...(advisory === undefined ? {} : { advisory }) }).findings.map((f) => f.id);

describe("the nine major food allergens, 21 U.S.C. 321(qq)(1)", () => {
  it("in the order of the statute, with sesame", () => {
    expect(MAJOR_ALLERGENS).toEqual(["milk", "egg", "fish", "crustaceanShellfish", "treeNuts", "wheat", "peanuts", "soybeans", "sesame"]);
  });

  it.each([
    ["milk", ["milk"]], ["egg", ["egg"]], ["wheat flour", ["wheat"]], ["peanuts", ["peanuts"]], ["soybeans", ["soybeans"]], ["sesame seeds", ["sesame"]],
    // the statute's own examples: "fish (e.g., bass, flounder, or cod)", "(e.g., crab, lobster, or shrimp)", "(e.g., almonds, pecans, or walnuts)"
    ["bass, flounder, cod", ["fish:bass", "fish:flounder", "fish:cod"]],
    ["crab, lobster, shrimp", ["crustaceanShellfish:crab", "crustaceanShellfish:lobster", "crustaceanShellfish:shrimp"]],
    ["almonds, pecans, walnuts", ["treeNuts:almond", "treeNuts:pecan", "treeNuts:walnut"]],
  ])("%s", (list, want) => expect(found(list)).toEqual(want));
});

describe("FDA guidance, Q&A Edition 5 (January 2025)", () => {
  it("Table 1 has twelve tree nuts and no coconut", () => {
    expect(FDA_TREE_NUTS).toHaveLength(12);
    expect(FDA_TREE_NUTS).not.toContain("coconut");
  });

  it.each([
    ["almond", "almond"], ["black walnuts", "black walnut"], ["Brazil nuts", "Brazil nut"], ["California walnut", "California walnut"], ["cashews", "cashew"],
    ["filberts", "hazelnut"], ["hazelnut", "hazelnut"], ["heartnut", "heartnut"], ["Japanese walnut", "heartnut"], ["macadamia nuts", "macadamia nut"],
    ["bush nut", "macadamia nut"], ["pecans", "pecan"], ["pine nuts", "pine nut"], ["pinon nuts", "pine nut"], ["pistachios", "pistachio"],
    ["English walnuts", "walnut"], ["walnut", "walnut"],
  ])("C.7 Table 1: %s is %s", (term, type) => expect(found(term)).toEqual([`treeNuts:${type}`]));

  it.each(["coconut", "coconut milk", "chestnuts", "shea butter", "pili nuts", "kola nut", "oysters", "clams", "mussels", "scallops"])(
    "C.8, B.9: %s is not a major food allergen", (term) => expect(found(term)).toEqual([]));

  it.each(["whey", "sodium caseinate", "nonfat dry milk", "goat milk"])("C.1, D.5, D.6: %s is milk", (term) => expect(found(term)).toEqual(["milk"]));
  it.each(["duck egg", "egg yolks", "ovalbumin"])("C.3, C.4, D.6: %s is egg", (term) => expect(found(term)).toEqual(["egg"]));
  it.each(["durum", "spelt", "semolina", "einkorn", "emmer", "khorasan", "triticale"])("C.9: %s is wheat", (term) => expect(found(term)).toEqual(["wheat"]));
  it.each(["soy", "soya", "soybean", "soy lecithin"])("C.11: %s is soybeans", (term) => expect(found(term)).toEqual(["soybeans"]));
  it.each(["trout", "salmon", "tilapia", "mackerel", "tuna", "grouper", "hagfish", "lampreys", "shark", "skates"])("B.10: %s is fish", (term) => expect(found(term)[0]).toMatch(/^fish:/));

  it("records the animal for milk and eggs from other animals (C.2, C.4)", () => {
    expect(detectAllergens("goat's milk cheese")[0]).toMatchObject({ allergen: "milk", animalSource: "goat" });
    expect(detectAllergens("duck egg")[0]).toMatchObject({ allergen: "egg", animalSource: "duck" });
    expect(detectAllergens("milk")[0]!.animalSource).toBeNull();
  });
});

describe("words that only look like an allergen", () => {
  it.each([
    "oat milk", "almond-free", "cocoa butter", "peanut-free", "cream of tartar", "eggplant", "nutmeg", "buckwheat", "butternut squash", "water chestnuts",
    "rice flour", "corn flour", "milk thistle", "crab apple",
  ])("%s", (term) => {
    const hits = found(term).filter((h) => !["treeNuts:almond", "peanuts"].includes(h));
    expect(hits).toEqual([]);
  });
  it("peanut butter is peanuts, not milk", () => expect(found("peanut butter")).toEqual(["peanuts"]));
  it("almond milk is almond, not milk", () => expect(found("almond milk")).toEqual(["treeNuts:almond"]));
  it("the longest name wins", () => {
    expect(found("black walnuts, cashew nuts, pine nuts")).toEqual(["treeNuts:black walnut", "treeNuts:cashew", "treeNuts:pine nut"]);
  });
  it("marks library synonyms as likely and says where they come from", () => {
    const [h] = detectAllergens("cheddar cheese");
    expect(h).toMatchObject({ allergen: "milk", confidence: "likely", namesSource: false });
    expect(h!.basis).toMatch(/not an FDA list/);
  });
});

describe("parseContainsStatement", () => {
  it("splits the items and keeps a parenthesis together", () => {
    const c = parseContainsStatement("Contains: Milk, Wheat and Tree Nuts (Almonds, Cashews).");
    expect(c.items).toEqual(["Milk", "Wheat", "Tree Nuts (Almonds, Cashews)"]);
    expect(c.startsWithContains).toBe(true);
    expect(c.groupOnly).toEqual([]);
    expect(c.declared.map((d) => d.type ?? d.allergen)).toEqual(["milk", "wheat", "treeNuts", "almond", "cashew"]);
  });
  it.each([["Contains milk", true], ["CONTAINS: MILK", true], ["contains: milk", false], ["Allergens: milk", false], ["Allergy information: Contains milk", false]])(
    "D.7 capital C first: %s -> %s", (s, want) => expect(parseContainsStatement(s).startsWithContains).toBe(want));
  it.each([["Contains: nuts", "treeNuts"], ["Contains: Tree Nuts", "treeNuts"], ["Contains fish", "fish"], ["Contains: shellfish", "crustaceanShellfish"], ["Contains: Crustacean Shellfish", "crustaceanShellfish"]])(
    "343(w)(2): %s names only the group", (s, a) => expect(parseContainsStatement(s).groupOnly.map((g) => g.allergen)).toEqual([a]));
  it("coconut and molluscs are not major allergens", () => {
    expect(parseContainsStatement("Contains: Coconut, Oysters, Milk").notMajor).toEqual(["Coconut", "Oysters"]);
  });
});

describe("checkAllergenLabel with a Contains statement, 21 U.S.C. 343(w)(1)(A)", () => {
  it("a complete statement passes", () => {
    const r = checkAllergenLabel({ ingredients: "Ingredients: Enriched wheat flour, sugar, butter (milk), eggs, almonds, soy lecithin", contains: "Contains: Wheat, Milk, Egg, Almonds, Soy." });
    expect(r.findings).toEqual([]);
    expect(r.ok).toBe(true);
    expect(r.present).toEqual(["milk", "egg", "treeNuts", "wheat", "soybeans"]);
  });

  it("FDA's example (Q&A D.6): sodium caseinate, whey, egg yolks, natural peanut flavor -> milk, egg, peanuts", () => {
    const list = "sodium caseinate, whey, egg yolks, natural peanut flavor";
    expect(ids(list, "Contains milk, egg, peanuts")).toEqual([]);
    const r = checkAllergenLabel({ ingredients: list, contains: "Contains egg, peanuts" });
    expect(r.findings).toHaveLength(1);
    expect(r.findings[0]).toMatchObject({ id: "ALLERGEN_MISSING_FROM_CONTAINS", severity: "error", allergen: "milk", cite: "21 U.S.C. 343(w)(1)(A)", authority: "statute" });
    expect(r.ok).toBe(false);
  });

  it("FDA's example (Q&A D.4): each species is declared", () => {
    expect(ids("gelatin (cod, haddock, pollock)", "Contains cod, haddock, pollock")).toEqual([]);
    expect(ids("gelatin (cod, haddock, pollock)", "Contains cod")).toEqual(["ALLERGEN_MISSING_FROM_CONTAINS", "ALLERGEN_MISSING_FROM_CONTAINS"]);
  });

  it("missing sesame", () => {
    const r = checkAllergenLabel({ ingredients: "Chickpeas, tahini, olive oil, lemon juice, salt", contains: "Contains: none" });
    expect(r.findings.map((f) => [f.id, f.allergen])).toEqual([["ALLERGEN_MISSING_FROM_CONTAINS", "sesame"]]);
  });

  it("'Contains: nuts' does not name the nut", () => {
    const r = checkAllergenLabel({ ingredients: "Oats, almonds, honey", contains: "Contains: nuts" });
    expect(r.findings.map((f) => f.id)).toEqual(["ALLERGEN_MISSING_FROM_CONTAINS", "ALLERGEN_GROUP_NOT_SPECIFIC"]);
    expect(r.findings[1]).toMatchObject({ cite: "21 U.S.C. 343(w)(2)", severity: "error" });
    expect(r.suggestion.text).toBe("Contains: Almond.");
  });

  it("'Tree Nuts (Almonds)' names the nut", () => expect(ids("Oats, almonds, honey", "Contains: Tree Nuts (Almonds)")).toEqual([]));
  it("'walnut' covers black walnuts", () => expect(ids("black walnuts, sugar", "Contains: Walnuts")).toEqual([]));
  it("a different nut does not cover it", () => expect(ids("pecans, sugar", "Contains: Walnuts")).toEqual(["ALLERGEN_MISSING_FROM_CONTAINS", "ALLERGEN_CONTAINS_UNEXPLAINED"]));
  it("'Contains: fish' needs the species", () => expect(ids("anchovies, salt", "Contains: Fish")).toEqual(["ALLERGEN_MISSING_FROM_CONTAINS", "ALLERGEN_GROUP_NOT_SPECIFIC"]));

  it("an allergen only in 'may contain' is not declared", () => {
    const r = checkAllergenLabel({ ingredients: "Sugar, cocoa butter, whey, vanilla", contains: "Contains: Soy. May contain milk and tree nuts." });
    expect(r.findings.map((f) => [f.id, f.severity, f.allergen])).toEqual([["ALLERGEN_ONLY_IN_ADVISORY", "error", "milk"], ["ALLERGEN_CONTAINS_UNEXPLAINED", "info", "soybeans"]]);
    expect(r.advisory).toBe("May contain milk and tree nuts.");
  });

  it("declared and also 'may contain' (guidance D.14)", () => {
    const r = checkAllergenLabel({ ingredients: "Sugar, milk, cocoa", contains: "Contains: Milk", advisory: "May contain milk" });
    expect(r.findings.map((f) => [f.id, f.authority])).toEqual([["ALLERGEN_DECLARED_AND_ADVISORY", "guidance"]]);
    expect(r.ok).toBe(true);
  });

  it("coconut in the statement (guidance C.8, D.10)", () => {
    const r = checkAllergenLabel({ ingredients: "Coconut, sugar, milk", contains: "Contains: Milk, Coconut" });
    expect(r.findings.map((f) => [f.id, f.severity, f.authority])).toEqual([["ALLERGEN_CONTAINS_NOT_MAJOR", "warning", "guidance"]]);
  });

  it("a likely source is a warning, not an error", () => {
    const r = checkAllergenLabel({ ingredients: "Potatoes, cheddar cheese, salt", contains: "Contains: Soy" });
    expect(r.findings[0]).toMatchObject({ id: "ALLERGEN_MISSING_FROM_CONTAINS", severity: "warning", allergen: "milk" });
    expect(r.suggestion.unconfirmed).toEqual(["cheese"]);
  });

  it("an oil alone asks about refinement (321(qq)(2)(A))", () => {
    const r = checkAllergenLabel({ ingredients: "Potatoes, soybean oil, salt", contains: "Contains: Milk" });
    expect(r.findings.map((f) => [f.id, f.severity])).toEqual([["ALLERGEN_OIL_CHECK_REFINEMENT", "info"], ["ALLERGEN_CONTAINS_UNEXPLAINED", "info"]]);
  });

  it("goat milk should be named with the animal (guidance C.2)", () => {
    expect(ids("goat milk, salt, enzymes", "Contains: Milk")).toEqual(["ALLERGEN_ANIMAL_SOURCE"]);
    expect(ids("goat milk, salt, enzymes", "Contains: Goat Milk")).toEqual([]);
  });

  it("lower-case 'contains' (guidance D.7)", () => expect(ids("milk", "contains milk")).toEqual(["ALLERGEN_CONTAINS_WORDING"]));
});

describe("checkAllergenLabel without a Contains statement, 21 U.S.C. 343(w)(1)(B)", () => {
  it("FDA's example (Q&A D.5): 'nonfat dry milk' names milk for sodium caseinate too", () => {
    expect(ids("sodium caseinate, nonfat dry milk, sugar")).toEqual([]);
  });
  it("the source in parentheses satisfies it", () => expect(ids("whey (milk), ovalbumin (egg), semolina (wheat)")).toEqual([]));
  it("whey alone does not name milk", () => {
    const r = checkAllergenLabel({ ingredients: "Sugar, whey, cocoa" });
    expect(r.findings).toHaveLength(1);
    expect(r.findings[0]).toMatchObject({ id: "ALLERGEN_SOURCE_NOT_NAMED", severity: "error", allergen: "milk", term: "whey", cite: "21 U.S.C. 343(w)(1)(B)" });
    expect(r.suggestion.text).toBe("Contains: Milk.");
  });
  it("'fish sauce' needs the species; 'fish sauce (anchovy)' has it", () => {
    expect(ids("water, fish sauce, sugar")).toEqual(["ALLERGEN_SOURCE_NOT_NAMED"]);
    expect(ids("water, fish sauce (anchovy), sugar")).toEqual([]);
  });
  it("'nuts' in the list names only the group", () => expect(ids("dates, nuts, cocoa")).toEqual(["ALLERGEN_GROUP_NOT_SPECIFIC"]));
  it("an allergen only in 'may contain'", () => {
    expect(ids("sugar, tahini, cocoa", undefined, "May contain sesame")).toEqual(["ALLERGEN_ONLY_IN_ADVISORY"]);
  });
  it("names in the list need nothing more", () => {
    const r = checkAllergenLabel({ ingredients: "wheat flour, milk, eggs, peanuts, soy sauce, sesame seeds, almonds, cod, shrimp" });
    expect(r.findings).toEqual([]);
    expect(r.present).toEqual([...MAJOR_ALLERGENS]);
    expect(r.suggestion.text).toBe("Contains: Milk, Egg, Cod, Shrimp, Almond, Wheat, Peanuts, Soy, Sesame.");
  });
  it("no allergens, no suggestion", () => {
    const r = checkAllergenLabel({ ingredients: "water, sugar, citric acid" });
    expect(r).toMatchObject({ ok: true, present: [], findings: [], suggestion: { text: null } });
  });
});

describe("every fish FDA Q&A B.10 names is detected as fish", () => {
  it.each(["hagfish", "lamprey", "trout", "flounder", "bass", "salmon", "tilapia", "cod", "mackerel", "tuna", "grouper", "shark", "ray", "stingray", "skate"])("%s", (name) => {
    const r = checkAllergenLabel({ ingredients: `water, ${name}, salt` });
    expect(JSON.stringify(r)).toContain("fish");
  });
  it("does not read X-ray or array as a fish", () => {
    expect(JSON.stringify(checkAllergenLabel({ ingredients: "X-ray inspected rice, an array of spices" }))).not.toContain('"fish"');
  });
});
