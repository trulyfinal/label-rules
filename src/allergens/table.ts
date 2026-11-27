// The nine major food allergens (21 U.S.C. 321(qq)(1), sesame added by the FASTER Act of 2021) and the
// ingredient names that bring them.
//
// What is from a primary source and what is not:
// - The nine allergens, and the examples of fish, Crustacean shellfish and tree nuts: 21 U.S.C. 321(qq)(1).
// - The twelve tree nuts, the meaning of "milk", "eggs", "wheat", the soy synonyms and the fish categories:
//   FDA's Q&A guidance, Edition 5 (January 2025), questions B.9, B.10, C.1-C.11. Guidance, not binding.
// - Everything marked `basis: LIBRARY` (cheese, tofu, tahini, most fish species names, ...) is this
//   library's own synonym table. It is not an FDA list and it is not complete.

export type MajorAllergen = "milk" | "egg" | "fish" | "crustaceanShellfish" | "treeNuts" | "wheat" | "peanuts" | "soybeans" | "sesame";

/** The order of 21 U.S.C. 321(qq)(1). */
export const MAJOR_ALLERGENS: readonly MajorAllergen[] = ["milk", "egg", "fish", "crustaceanShellfish", "treeNuts", "wheat", "peanuts", "soybeans", "sesame"];

/** Names as 21 U.S.C. 321(qq)(1) gives them. */
export const ALLERGEN_NAMES: Readonly<Record<MajorAllergen, string>> = {
  milk: "Milk", egg: "Egg", fish: "Fish", crustaceanShellfish: "Crustacean shellfish", treeNuts: "Tree nuts",
  wheat: "Wheat", peanuts: "Peanuts", soybeans: "Soybeans", sesame: "Sesame",
};

/** Allergens that must be declared by specific type or species: 21 U.S.C. 343(w)(2). */
export const NEEDS_SPECIFIC_TYPE: readonly MajorAllergen[] = ["treeNuts", "fish", "crustaceanShellfish"];

/**
 * Tree nuts FDA considers major food allergens.
 * GUIDANCE: FDA Q&A Edition 5 (Jan. 2025), C.7, Table 1. C.8: only these are major food allergens.
 * Coconut and the other nuts of earlier lists are not in Table 1.
 */
export const FDA_TREE_NUTS: readonly string[] = [
  "almond", "black walnut", "Brazil nut", "California walnut", "cashew", "hazelnut", "heartnut",
  "macadamia nut", "pecan", "pine nut", "pistachio", "walnut",
];

export const LIBRARY = "library synonym table (not an FDA list)";
const QQ = "21 U.S.C. 321(qq)(1)";
const QA = (q: string) => `FDA Q&A Edition 5, ${q} (guidance)`;

export interface TableEntry {
  /** Regular expression source, matched case-insensitively on whole words. */
  pattern: string;
  /** null: a food people mistake for a major allergen (coconut, molluscs). */
  allergen: MajorAllergen | null;
  /** The specific tree nut, fish or Crustacean shellfish. */
  type?: string;
  /** The ingredient's own name uses the name of the food source (343(w)(1)(B)(i)). */
  namesSource: boolean;
  /** "certain": is or is made from the allergen. "likely": usually is; confirm with the recipe. */
  confidence: "certain" | "likely";
  basis: string;
  /** A bare group name: "nuts", "fish", "shellfish". */
  generic?: true;
  /** An oil, which is not a major allergen when highly refined (321(qq)(2)(A)). */
  oil?: true;
}

const e = (pattern: string, allergen: MajorAllergen | null, namesSource: boolean, confidence: "certain" | "likely", basis: string, extra: Partial<TableEntry> = {}): TableEntry =>
  ({ pattern, allergen, namesSource, confidence, basis, ...extra });

/** Words before "milk", "butter", "cream", "cheese" that make it a plant food, not dairy. */
const PLANT = "coconut|almond|oat|rice|soy|soya|cashew|hemp|pea|hazelnut|macadamia|pistachio|walnut|peanut|nut|seed|cocoa|cacao|shea|apple|sunflower|sesame|mango|flax|plant[- ]based|vegan|non[- ]?dairy|dairy[- ]free";
const notPlant = (s: string) => `(?<!(?<![\\p{L}])(?:${PLANT})[\\s-]{1,2})(?:${s})`;
/** Grain and other flours that are not wheat. */
const OTHER_FLOUR = "rice|corn|almond|coconut|oat|potato|tapioca|cassava|chickpea|soy|soya|rye|barley|buckwheat|sorghum|millet|quinoa|teff|bean|pea|nut|seed|banana|wheat|spelt|durum|einkorn|emmer|khorasan|triticale";

const treeNut = (type: string, pattern: string, basis = QA("C.7 Table 1")) => [
  e(`(?:${pattern})(?! oil)`, "treeNuts", true, "certain", basis, { type }),
  e(`(?:${pattern}) oil`, "treeNuts", false, "likely", `${LIBRARY}; oils: 21 U.S.C. 321(qq)(2)(A)`, { type, oil: true }),
];
const fish = (type: string, pattern: string, basis = `${LIBRARY}; any species of fish: ${QA("B.10")}`) =>
  e(`(?:${pattern})(?! oil| liver oil)`, "fish", true, "certain", basis, { type });
const crustacean = (type: string, pattern: string, basis = `${LIBRARY}; Crustacean shellfish: ${QQ}`) =>
  e(pattern, "crustaceanShellfish", true, "certain", basis, { type });

/** "cod:cod(?:fish)?" -> ["cod", "cod(?:fish)?"]: the name, then its pattern. */
const pair = (s: string): [string, string] => [s.slice(0, s.indexOf(":")), s.slice(s.indexOf(":") + 1)];

export const ALLERGEN_TABLE: readonly TableEntry[] = [
  // ---- milk: "milk from domesticated cows, goats, sheep, or other ruminants" (Q&A C.1)
  e(notPlant("milk(?! thistle)|buttermilk|milkfat"), "milk", true, "certain", QQ),
  e("whey|caseinates?", "milk", false, "certain", QA("D.5, D.6")),
  e("casein|lactalbumin|lactoglobulin", "milk", false, "certain", `milk protein; ${LIBRARY}`),
  e("lactose|ghee", "milk", false, "likely", QA("B.7")),
  e(notPlant("butter(?! beans?| lettuce)|cheese|cream(?! of tartar| of coconut| soda)|yogh?urt|curds?|kefir"), "milk", false, "likely", LIBRARY),
  // ---- egg: "eggs from domesticated chickens, ducks, geese, quail, and other fowl" (Q&A C.3)
  e("eggs?", "egg", true, "certain", QQ),
  e("ovalbumin", "egg", false, "certain", QA("C.4")),
  e("albumen|albumin|mayonnaise|meringue|lysozyme", "egg", false, "likely", LIBRARY),
  // ---- wheat: "any species in the genus Triticum" (Q&A C.9)
  e("wheat", "wheat", true, "certain", QQ),
  e("durum|semolina|spelt|einkorn|emmer|khorasan|triticale", "wheat", false, "certain", QA("C.9")),
  e(`farro|kamut|bulgur|couscous|seitan|farina|graham flour|(?<!(?<![\\p{L}])(?:${OTHER_FLOUR})\\s)flour`, "wheat", false, "likely", LIBRARY),
  // ---- soybeans: "soybean", "soy" and "soya" are synonyms (Q&A C.11)
  e("soy(?:a|beans?)?(?! oil)(?!bean oil)", "soybeans", true, "certain", `${QQ}; ${QA("C.11")}`),
  e("soy(?:a|bean)? oil", "soybeans", false, "likely", "21 U.S.C. 321(qq)(2)(A)", { oil: true }),
  e("edamame|tofu|tempeh|miso|natto", "soybeans", false, "likely", LIBRARY),
  // ---- peanuts
  e("peanuts?(?! oil)", "peanuts", true, "certain", QQ),
  e("peanut oil|arachis oil", "peanuts", false, "likely", "21 U.S.C. 321(qq)(2)(A)", { oil: true }),
  e("groundnuts?", "peanuts", false, "likely", LIBRARY),
  // ---- sesame (FASTER Act of 2021)
  e("sesame(?: seeds?)?(?! oil)", "sesame", true, "certain", QQ),
  e("sesame oil", "sesame", false, "likely", "21 U.S.C. 321(qq)(2)(A)", { oil: true }),
  e("tahini|tahina", "sesame", false, "certain", `sesame seed paste; ${LIBRARY}`),
  e("benne(?: seeds?)?|gomasio|halvah?", "sesame", false, "likely", LIBRARY),
  // ---- tree nuts: the twelve of Table 1 (Q&A C.7); singular or plural (C.10)
  ...treeNut("almond", "almonds?"),
  ...treeNut("black walnut", "black walnuts?"),
  ...treeNut("Brazil nut", "brazil nuts?"),
  ...treeNut("California walnut", "california walnuts?"),
  ...treeNut("cashew", "cashews?(?: nuts?)?"),
  ...treeNut("hazelnut", "hazelnuts?|filberts?"),
  ...treeNut("heartnut", "heartnuts?|japanese walnuts?"),
  ...treeNut("macadamia nut", "macadamias?(?: nuts?)?|bush nuts?"),
  ...treeNut("pecan", "pecans?"),
  ...treeNut("pine nut", "pine nuts?|pi[nñ]on nuts?"),
  ...treeNut("pine nut", "pignolis?|pignolias?", LIBRARY),
  ...treeNut("pistachio", "pistachios?(?: nuts?)?"),
  ...treeNut("walnut", "(?:english |persian )?walnuts?"),
  e("marzipan|frangipane", "treeNuts", false, "likely", LIBRARY, { type: "almond" }),
  e("gianduj?a", "treeNuts", false, "likely", LIBRARY, { type: "hazelnut" }),
  e("pralines?|nougat", "treeNuts", false, "likely", LIBRARY),
  e("tree ?nuts?|mixed nuts|(?<!(?:pecan|almond|walnut|hazel|cashew|pistachio|macadamia|brazil|pine|bush|kola|cola|pili|palm|lichee|lychee|hickory|ginkgo|beech|tiger|soy|corn)\\s)nuts", "treeNuts", false, "certain", QQ, { generic: true }),
  // ---- fish: jawless, bony and cartilaginous fish (Q&A B.10)
  ...(["bass:(?:sea )?bass", "flounder:flounders?", "cod:cod(?:fish)?"] as const).map((s) => fish(...pair(s), `${QQ}; ${QA("B.10")}`)),
  ...(["trout:trout", "salmon:salmon", "tilapia:tilapia", "mackerel:mackerels?", "tuna:tuna", "grouper:groupers?", "hagfish:hagfish", "lamprey:lampreys?", "shark:sharks?", "skate:skates?", "ray:(?<!x-)(?:sting)?rays?"] as const)
    .map((s) => fish(...pair(s), QA("B.10"))),
  ...(["haddock:haddock", "pollock:pollock|pollack"] as const).map((s) => fish(...pair(s), QA("D.4"))),
  ...(["anchovy:anchov(?:y|ies)", "catfish:catfish", "hake:hake", "halibut:halibut", "herring:herrings?", "mahi mahi:mahi[- ]?mahi", "perch:perch", "pike:pike",
    "sardine:sardines?", "snapper:snappers?", "sole:sole", "swordfish:swordfish", "whitefish:whitefish", "carp:carp", "pilchard:pilchards?", "sprat:sprats?", "eel:eels?"] as const)
    .map((s) => fish(...pair(s))),
  e("fish(?: sauce| gelatin| stock| paste| broth| protein| extract)?(?! oil)|surimi", "fish", false, "certain", QQ),
  e("fish oil|cod liver oil", "fish", false, "likely", "21 U.S.C. 321(qq)(2)(A)", { oil: true }),
  e("worcestershire(?: sauce)?", "fish", false, "likely", LIBRARY),
  // ---- Crustacean shellfish; molluscan shellfish are not major allergens (Q&A B.9)
  ...(["crab:crabs?(?!\\s?apples?)", "lobster:lobsters?", "shrimp:shrimps?"] as const).map((s) => crustacean(...pair(s), QQ)),
  ...(["prawn:prawns?", "crawfish:crawfish", "crayfish:crayfish", "krill:krill", "langoustine:langoustines?", "scampi:scampi"] as const).map((s) => crustacean(...pair(s))),
  e("crustacean shellfish|crustaceans?|shellfish", "crustaceanShellfish", false, "certain", QQ, { generic: true }),
  // ---- not major food allergens
  e("molluscan shellfish|mollus[ck]s?|oysters?|clams?|mussels?|scallops?", null, false, "certain", QA("B.9")),
  e("squid|octopus|snails?|abalone", null, false, "certain", `molluscs; ${LIBRARY}`),
  e("coconuts?", null, false, "certain", `not in Table 1: ${QA("C.7, C.8")}`),
  e("(?:water )?chestnuts?|beech ?nuts?|butternuts?|chinquapins?|ginkgo(?: nuts?)?|hickory(?: nuts?)?|lichee nuts?|lychee nuts?|kola nuts?|cola nuts?|palm nuts?|pili nuts?|shea(?: nuts?)?", null, false, "certain", `not in Table 1: ${QA("C.7, C.8")}`),
];
