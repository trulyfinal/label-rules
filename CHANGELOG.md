# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project follows
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

A change to what a rule returns is a breaking change, unless it corrects the library to match the cited
text; corrections are listed under **Fixed** with the citation.

## [Unreleased]

## [0.1.0] - 2026-11-27

### Added

- `label-rules/nutrition`: rounding for every nutrient of 21 CFR 101.9(c) (calories, fats, cholesterol,
  sodium, fluoride, carbohydrate, fiber, sugars, added sugars, sugar alcohol, protein, vitamins and
  minerals), "less than" statements, DRVs and RDIs for adults and children 4 years and older, % Daily
  Value with its rounding, protein % Daily Value from a PDCAAS, servings per container and metric serving
  rounding, the simplified-format eligibility test, checks on a set of values (`checkNutrients`), a
  read-back check for printed panels (`checkPrintedPanel`), and the declared strings of a standard
  vertical panel (`formatNutritionFacts`).
- `label-rules/allergens`: detection of the nine major food allergens in an ingredient list, parsing of a
  "Contains" statement, and `checkAllergenLabel` (21 U.S.C. 343(w); FDA Q&A guidance, Edition 5, January
  2025).
- `label-rules/alcohol`: the health warning statement of 27 CFR 16.21, type size and characters per inch
  by container size (16.22), a word-by-word comparator, and `checkHealthWarning`.
- `docs/rules.md`: every rule id with its citation.

[Unreleased]: https://github.com/trulyfinal/label-rules/commits/main
[0.1.0]: https://github.com/trulyfinal/label-rules/commits/main
