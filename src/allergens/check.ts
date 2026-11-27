// Allergen declaration check: 21 U.S.C. 343(w) (FALCPA, with sesame added by the FASTER Act of 2021),
// read with FDA's Q&A guidance, Edition 5 (January 2025). Statute text and guidance were both read in
// full before this was written; each finding says which of the two it rests on.
import { finding, type Finding } from "../cite.js";
import { ALLERGEN_RULES, type AllergenRuleId } from "./rules.js";
import { ALLERGEN_NAMES, ALLERGEN_TABLE, MAJOR_ALLERGENS, NEEDS_SPECIFIC_TYPE, type MajorAllergen, type TableEntry } from "./table.js";

export type AllergenFinding = Finding<AllergenRuleId> & {
  /** The allergen the finding is about, when there is one. */
  allergen: MajorAllergen | null;
  /** The words that triggered it. */
  term: string;
};

export interface AllergenHit {
  allergen: MajorAllergen;
  /** The specific tree nut, fish species or Crustacean shellfish; null when the words don't say. */
  type: string | null;
  /** The words matched, as written. */
  term: string;
  /** Offset of `term` in the text given. */
  index: number;
  /** The ingredient's own name uses the name of the food source: 21 U.S.C. 343(w)(1)(B)(i). */
  namesSource: boolean;
  /** "certain": is or is made from the allergen. "likely": usually; confirm with the recipe. */
  confidence: "certain" | "likely";
  /** Where the synonym comes from: statute, FDA guidance, or this library's own table. */
  basis: string;
  /** A bare group name ("nuts", "fish", "shellfish"). */
  generic: boolean;
  /** An oil: not a major food allergen if highly refined, 21 U.S.C. 321(qq)(2)(A). */
  oil: boolean;
  /** "goat", "duck": milk or egg from another animal (FDA Q&A C.2, C.4), else null. */
  animalSource: string | null;
}

type Raw = { entry: TableEntry; term: string; index: number };

const COMPILED = ALLERGEN_TABLE.map((entry) => ({ entry, re: new RegExp(`(?<![\\p{L}\\p{N}])(?:${entry.pattern})(?![\\p{L}\\p{N}])`, "giu") }));

/** Typographic quotes and dashes to ASCII, so "goat’s milk" reads as "goat's milk". Length is kept. */
const fold = (s: string) => s.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[‐-―−]/g, "-").replace(/ /g, " ");

function scan(text: string): Raw[] {
  const all: Raw[] = [];
  for (const { entry, re } of COMPILED) for (const m of text.matchAll(re)) all.push({ entry, term: m[0], index: m.index });
  // the longest name wins: "black walnut" over "walnut", "cashew nuts" over "nuts"
  all.sort((a, b) => b.term.length - a.term.length || a.index - b.index);
  const taken: Raw[] = [];
  for (const r of all) {
    if (taken.some((t) => r.index < t.index + t.term.length && t.index < r.index + r.term.length)) continue;
    taken.push(r);
  }
  return taken.sort((a, b) => a.index - b.index);
}

const ANIMAL: Partial<Record<MajorAllergen, RegExp>> = {
  // FDA Q&A C.1: cows, goats, sheep, or other ruminants
  milk: /(goat|sheep|ewe|buffalo|yak)(?:'?s)?[\s-]+(?:\p{L}+[\s-]+){0,2}$/iu,
  // FDA Q&A C.3: chickens, ducks, geese, quail, and other fowl
  egg: /(duck|goose|quail|turkey)(?:'?s)?[\s-]+(?:\p{L}+[\s-]+){0,1}$/iu,
};

function toHit(text: string, r: Raw): AllergenHit {
  const allergen = r.entry.allergen!;
  const animal = ANIMAL[allergen]?.exec(text.slice(Math.max(0, r.index - 30), r.index))?.[1]?.toLowerCase() ?? null;
  return {
    allergen, type: r.entry.type ?? null, term: r.term, index: r.index, namesSource: r.entry.namesSource,
    confidence: r.entry.confidence, basis: r.entry.basis, generic: r.entry.generic === true, oil: r.entry.oil === true,
    animalSource: animal === "ewe" ? "sheep" : animal,
  };
}

/**
 * Find the major food allergens an ingredient list brings, with the words that bring each.
 * A match on words: it cannot see inside "natural flavor", "spices" or a supplier's blend.
 *
 * @example detectAllergens("sugar, whey, almonds").map((h) => h.allergen) // ["milk", "treeNuts"]
 */
export function detectAllergens(ingredients: string): AllergenHit[] {
  const text = fold(ingredients);
  return scan(text).filter((r) => r.entry.allergen !== null).map((r) => toHit(text, r));
}

export interface ContainsStatement {
  /** The statement as given. */
  text: string;
  /** It begins with the word "Contains" with a capital C (FDA Q&A D.7). */
  startsWithContains: boolean;
  /** The items after "Contains", split at commas, semicolons, "and", "&". */
  items: string[];
  /** Major allergens the statement names, with the specific type where one is given. */
  declared: AllergenHit[];
  /** Items that name a group without a type: "tree nuts", "nuts", "fish", "shellfish". */
  groupOnly: { allergen: MajorAllergen; item: string }[];
  /** Items that are not major food allergens: "coconut", "oysters". */
  notMajor: string[];
}

/** Read a "Contains" statement: "Contains: Milk, Wheat and Tree Nuts (Almonds)." */
export function parseContainsStatement(statement: string): ContainsStatement {
  const text = fold(statement).trim();
  const lead = /^\s*(?:allerg(?:en|y)s?(?: information| advice)?\s*[:.-]?\s*)?/i.exec(text)![0].length;
  const head = /^contains\b\s*:?\s*/i.exec(text.slice(lead));
  // D.7: "The word 'Contains' with a capital 'C' is the first word"
  const startsWithContains = lead === 0 && /^C(?:ontains|ONTAINS)(?![\p{L}])/u.test(text);
  const body = text.slice(lead + (head ? head[0].length : 0)).replace(/[.\s]+$/, "");
  const items = body.split(/\s*(?:,|;|&|(?<![\p{L}])and(?![\p{L}]))\s*(?![^()]*\))/iu).map((s) => s.trim()).filter(Boolean);
  const declared: AllergenHit[] = [];
  const groupOnly: ContainsStatement["groupOnly"] = [];
  const notMajor: string[] = [];
  for (const item of items) {
    const raw = scan(item);
    const hits = raw.filter((r) => r.entry.allergen !== null).map((r) => toHit(item, r));
    declared.push(...hits);
    // 343(w)(2): "tree nuts (almonds)" names a type; "tree nuts" alone does not
    for (const a of NEEDS_SPECIFIC_TYPE) {
      const mine = hits.filter((h) => h.allergen === a);
      if (mine.length && !mine.some((h) => h.type)) groupOnly.push({ allergen: a, item });
    }
    if (!hits.length && raw.some((r) => r.entry.allergen === null)) notMajor.push(item);
  }
  return { text: statement.trim(), startsWithContains, items, declared, groupOnly, notMajor };
}

const ADVISORY = /may\s+(?:also\s+)?contain|(?:made|produced|processed|manufactured|packed|packaged)\s+(?:in|on)\s|shares?\s+(?:equipment|a\s+facility)|traces?\s+of/i;

/** Split what follows the ingredient list into the "Contains" statement and advisory ("may contain") text. */
function splitStatements(contains: string | undefined, advisory: string | undefined): { contains: string | null; advisory: string | null } {
  const adv: string[] = [], con: string[] = [];
  const parts = (contains ?? "").split(/\r?\n|(?<=\.)\s+|;?\s*(?=(?<![\p{L}])may\s+(?:also\s+)?contain)/iu).map((s) => s.trim()).filter(Boolean);
  for (const p of parts) (ADVISORY.test(p) ? adv : con).push(p);
  if (advisory?.trim()) adv.push(advisory.trim());
  return { contains: con.length ? con.join(" ") : null, advisory: adv.length ? adv.join(" ") : null };
}

export interface AllergenLabelInput {
  /** The ingredient list as printed (with or without "Ingredients:"). */
  ingredients: string;
  /** The "Contains" statement as printed, if the label has one. "May contain" text in it is set aside as advisory. */
  contains?: string;
  /** Advisory text: "May contain peanuts", "Made in a facility that also processes milk". */
  advisory?: string;
}

export interface AllergenCheck {
  /** No finding of severity "error". Not a certificate: see the README's "What this is not". */
  ok: boolean;
  /** Major allergens found in the ingredient list, in the order of 21 U.S.C. 321(qq)(1). */
  present: MajorAllergen[];
  hits: AllergenHit[];
  /** The "Contains" statement as read, or null. */
  contains: ContainsStatement | null;
  /** Advisory text found, or null. */
  advisory: string | null;
  findings: AllergenFinding[];
  /**
   * A "Contains" statement that names what the list brings, tree nuts, fish and shellfish by type.
   * `needsType`: groups whose type the list does not give. `unconfirmed`: terms that only likely bring an allergen.
   */
  suggestion: { text: string | null; needsType: MajorAllergen[]; unconfirmed: string[] };
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const q = (s: string) => `"${s}"`;
/** "walnut" in a Contains statement covers black, California and English walnuts (generic name, cf. Q&A C.6 for fish). */
const sameType = (declared: string, needed: string) => declared === needed || (declared === "walnut" && needed.endsWith("walnut"));
const what = (h: { allergen: MajorAllergen; type: string | null }) => h.type ?? ALLERGEN_NAMES[h.allergen].toLowerCase();

/**
 * Check an ingredient list against its allergen declaration.
 *
 * With a "Contains" statement: it names every major allergen in the list, by type or species for tree
 * nuts, fish and Crustacean shellfish. Without one: every allergen is named in the list itself.
 *
 * @example
 * checkAllergenLabel({ ingredients: "Sugar, whey, soy lecithin", contains: "Contains: Soy" }).findings[0].id
 * // "ALLERGEN_MISSING_FROM_CONTAINS"
 */
export function checkAllergenLabel(input: AllergenLabelInput): AllergenCheck {
  const ingredients = input.ingredients.replace(/^\s*ingredients?\s*:\s*/i, "");
  const hits = detectAllergens(ingredients);
  const split = splitStatements(input.contains, input.advisory);
  const contains = split.contains ? parseContainsStatement(split.contains) : null;
  const advisoryHits = split.advisory ? detectAllergens(split.advisory) : [];
  const present = MAJOR_ALLERGENS.filter((a) => hits.some((h) => h.allergen === a));
  const findings: AllergenFinding[] = [];
  const add = (id: AllergenRuleId, severity: AllergenFinding["severity"], allergen: MajorAllergen | null, term: string, message: string) =>
    findings.push({ ...finding(ALLERGEN_RULES, id, severity, message), allergen, term });
  const inAdvisory = (a: MajorAllergen) => advisoryHits.some((h) => h.allergen === a);
  const seen = new Set<string>();
  const once = (key: string) => (seen.has(key) ? false : (seen.add(key), true));

  if (contains) {
    // FDA Q&A D.7 (guidance): begins with "Contains", capital C
    if (!contains.startsWithContains) {
      add("ALLERGEN_CONTAINS_WORDING", "warning", null, contains.text, `The statement should begin with the word "Contains" with a capital C; this one reads ${q(contains.text)}.`);
    }
    const declared = contains.declared;
    const covered = (h: AllergenHit) => {
      const same = declared.filter((d) => d.allergen === h.allergen);
      if (!same.length) return false;
      if (!NEEDS_SPECIFIC_TYPE.includes(h.allergen)) return true;
      // 343(w)(2): by type or species. An ingredient that doesn't say its type ("fish sauce") is covered by any type named.
      return h.type ? same.some((d) => d.type && sameType(d.type, h.type!)) : same.some((d) => d.type);
    };
    // 21 U.S.C. 343(w)(1)(A): the statement names the source of every major allergen in the food
    for (const h of hits) {
      if (covered(h) || !once(`${h.allergen}:${h.type ?? ""}`)) continue;
      // an oil is the only thing bringing it: exempt if highly refined, 321(qq)(2)(A)
      if (h.oil && !hits.some((x) => x.allergen === h.allergen && !x.oil)) {
        add("ALLERGEN_OIL_CHECK_REFINEMENT", "info", h.allergen, h.term, `${q(h.term)} needs ${what(h)} declared only if the oil is not highly refined. Confirm with the supplier.`);
      } else if (inAdvisory(h.allergen)) {
        add("ALLERGEN_ONLY_IN_ADVISORY", h.confidence === "certain" ? "error" : "warning", h.allergen, h.term,
          `${q(h.term)} is an ingredient that ${h.confidence === "certain" ? "is" : "is likely"} ${what(h)}, but ${what(h)} appears only in the advisory statement. A "may contain" statement does not declare an ingredient.`);
      } else {
        add("ALLERGEN_MISSING_FROM_CONTAINS", h.confidence === "certain" ? "error" : "warning", h.allergen, h.term,
          h.confidence === "certain"
            ? `${q(h.term)} is ${what(h)}, and the "Contains" statement does not name it. A "Contains" statement must name every major allergen in the food.`
            : `${q(h.term)} usually brings ${what(h)}, which the "Contains" statement does not name. Confirm with the recipe and add it if so.`);
      }
    }
    // 21 U.S.C. 343(w)(2): the specific type of nut, species of fish or Crustacean shellfish
    for (const g of contains.groupOnly) {
      add("ALLERGEN_GROUP_NOT_SPECIFIC", "error", g.allergen, g.item,
        `${q(g.item)} names a group. Name the specific ${g.allergen === "treeNuts" ? "tree nut (for example almond, pecan, walnut)" : g.allergen === "fish" ? "species of fish (for example cod, salmon)" : "Crustacean shellfish (for example crab, lobster, shrimp)"}.`);
    }
    // FDA Q&A C.8, D.10 (guidance): reserved for major food allergens
    for (const item of contains.notMajor) {
      add("ALLERGEN_CONTAINS_NOT_MAJOR", "warning", null, item, `${q(item)} is not one of the nine major food allergens. FDA's guidance reserves the "Contains" statement for those.`);
    }
    // FDA Q&A D.8 (guidance): a declared allergen that no ingredient explains
    for (const d of declared) {
      const explained = hits.some((h) => h.allergen === d.allergen && (!d.type || !h.type || sameType(d.type, h.type) || sameType(h.type, d.type)));
      if (explained || !once(`unexplained:${d.allergen}:${d.type ?? ""}`)) continue;
      add("ALLERGEN_CONTAINS_UNEXPLAINED", "info", d.allergen, d.term, `The "Contains" statement names ${what(d)}, and no ingredient in the list explains it. It may come from a flavor, spice or incidental additive, or be a mistake.`);
    }
    // FDA Q&A C.2, C.4 (guidance): "Contains goat milk", "Contains duck egg"
    for (const h of hits) {
      if (!h.animalSource || !once(`animal:${h.allergen}:${h.animalSource}`)) continue;
      const same = declared.filter((d) => d.allergen === h.allergen);
      if (same.length && !same.some((d) => d.animalSource === h.animalSource)) {
        add("ALLERGEN_ANIMAL_SOURCE", "info", h.allergen, h.term, `The list has ${h.animalSource} ${ALLERGEN_NAMES[h.allergen].toLowerCase()}; FDA's guidance says the "Contains" statement should name the animal too ("Contains ${h.animalSource} ${ALLERGEN_NAMES[h.allergen].toLowerCase()}").`);
      }
    }
  } else {
    // 21 U.S.C. 343(w)(1)(B): each allergen named in the list itself. (B)(i): the ingredient's own name
    // uses the source; (B)(ii): the source appears elsewhere in the list (once is enough: FDA Q&A D.5).
    const named = (a: MajorAllergen, type: string | null) =>
      hits.some((h) => h.allergen === a && h.namesSource && (NEEDS_SPECIFIC_TYPE.includes(a) ? !!h.type && (!type || sameType(h.type, type) || sameType(type, h.type)) : true));
    for (const h of hits) {
      if (h.namesSource || named(h.allergen, h.type) || !once(`${h.allergen}:${h.type ?? ""}:${h.generic}`)) continue;
      if (h.oil && !hits.some((x) => x.allergen === h.allergen && !x.oil)) {
        add("ALLERGEN_OIL_CHECK_REFINEMENT", "info", h.allergen, h.term, `${q(h.term)} needs ${what(h)} declared only if the oil is not highly refined. Confirm with the supplier.`);
      } else if (h.generic) {
        add("ALLERGEN_GROUP_NOT_SPECIFIC", "error", h.allergen, h.term, `${q(h.term)} names a group. The list must name the specific ${h.allergen === "treeNuts" ? "tree nut" : h.allergen === "fish" ? "species of fish" : "Crustacean shellfish"}.`);
      } else if (inAdvisory(h.allergen)) {
        add("ALLERGEN_ONLY_IN_ADVISORY", h.confidence === "certain" ? "error" : "warning", h.allergen, h.term,
          `${q(h.term)} ${h.confidence === "certain" ? "is" : "is likely"} ${what(h)}, but ${what(h)} appears only in the advisory statement. A "may contain" statement does not declare an ingredient.`);
      } else {
        const needs = NEEDS_SPECIFIC_TYPE.includes(h.allergen) && !h.type;
        add("ALLERGEN_SOURCE_NOT_NAMED", h.confidence === "certain" ? "error" : "warning", h.allergen, h.term,
          needs
            ? `${q(h.term)} needs the ${h.allergen === "fish" ? "species of fish" : h.allergen === "treeNuts" ? "specific tree nut" : "specific Crustacean shellfish"} named, in parentheses after it or in a "Contains" statement.`
            : h.confidence === "certain"
              ? `${q(h.term)} is ${what(h)}, but ${what(h)} is not named in the list and there is no "Contains" statement. Write ${q(`${h.term} (${what(h)})`)} or add a "Contains" statement.`
              : `${q(h.term)} usually brings ${what(h)}, which is not named. Confirm with the recipe; if so, name it in the list or in a "Contains" statement.`);
      }
    }
  }

  // FDA Q&A D.14 (guidance): declared as an ingredient and also "may contain"
  const declaredSomewhere = (a: MajorAllergen) => contains?.declared.some((d) => d.allergen === a) || hits.some((h) => h.allergen === a && h.namesSource);
  for (const a of MAJOR_ALLERGENS) {
    const adv = advisoryHits.find((h) => h.allergen === a);
    if (adv && declaredSomewhere(a) && !NEEDS_SPECIFIC_TYPE.includes(a)) {
      add("ALLERGEN_DECLARED_AND_ADVISORY", "warning", a, adv.term, `${ALLERGEN_NAMES[a]} is declared as an ingredient and also appears in the advisory statement. FDA's guidance says not to do both.`);
    }
  }

  // a statement that fits the list
  const parts: string[] = [], needsType: MajorAllergen[] = [];
  for (const a of present) {
    const mine = hits.filter((h) => h.allergen === a);
    if (NEEDS_SPECIFIC_TYPE.includes(a)) {
      const types = [...new Set(mine.map((h) => h.type).filter((t): t is string => !!t))];
      if (types.length) parts.push(...types.map(cap)); else needsType.push(a);
    } else {
      const animals = [...new Set(mine.map((h) => h.animalSource).filter((x): x is string => !!x))];
      const plain = a === "soybeans" ? "Soy" : ALLERGEN_NAMES[a];
      parts.push(animals.length && mine.every((h) => h.animalSource) ? animals.map((x) => `${cap(x)} ${plain}`).join(", ") : plain);
    }
  }
  const suggestion = {
    text: parts.length ? `Contains: ${parts.join(", ")}.` : null,
    needsType,
    unconfirmed: [...new Set(hits.filter((h) => h.confidence === "likely").map((h) => h.term))],
  };

  return { ok: !findings.some((f) => f.severity === "error"), present, hits, contains, advisory: split.advisory, findings, suggestion };
}
