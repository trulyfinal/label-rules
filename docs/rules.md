# Rules

Every rule id this library can emit, with its citation. A result that flags something carries the same `cite`, `url` and `authority`.

Authority:

- **statute**: United States Code. Binding.
- **regulation**: Code of Federal Regulations. Binding.
- **guidance**: an FDA guidance document. FDA’s current thinking; not binding.
- **derived**: follows arithmetically from definitions in the cited paragraph; the paragraph does not state it as a rule.
- **heuristic**: this library’s own sanity check. Not a rule of any agency.

Regulation text was read on the eCFR: title 21 current as of 2026-11-25, title 27 current as of 2026-11-24. Statute text was read at the Legal Information Institute (law.cornell.edu). The table is generated from the code; a test fails if it and the code disagree.

## Nutrition Facts (`label-rules/nutrition`)

Ids beginning `NF_ROUND_`, `NF_PERCENT_DV_DRV`, `NF_PERCENT_DV_RDI`, `NF_PERCENT_DV_PROTEIN`, `NF_SERVING` and `NF_SIMPLIFIED` are the rules behind returned values (`declare().rule`). The others are finding ids.

| Rule id | Citation | Authority | What it says |
| --- | --- | --- | --- |
| `NF_ROUND_CALORIES` | [21 CFR 101.9(c)(1)](https://www.ecfr.gov/current/title-21/section-101.9#p-101.9(c)(1)) | regulation | Calories: nearest 5 up to and including 50, nearest 10 above 50; under 5 may be expressed as zero. |
| `NF_ROUND_FAT` | [21 CFR 101.9(c)(2)](https://www.ecfr.gov/current/title-21/section-101.9#p-101.9(c)(2)) | regulation | Total, saturated, trans, polyunsaturated and monounsaturated fat: under 0.5 g is zero; nearest 0.5 g below 5 g; nearest 1 g above. |
| `NF_ROUND_CHOLESTEROL` | [21 CFR 101.9(c)(3)](https://www.ecfr.gov/current/title-21/section-101.9#p-101.9(c)(3)) | regulation | Cholesterol: nearest 5 mg; under 2 mg may be zero; 2 to 5 mg may be stated as "less than 5 milligrams". |
| `NF_ROUND_SODIUM` | [21 CFR 101.9(c)(4)](https://www.ecfr.gov/current/title-21/section-101.9#p-101.9(c)(4)) | regulation | Sodium: zero under 5 mg; nearest 5 mg from 5 to 140 mg; nearest 10 mg above 140 mg. |
| `NF_ROUND_FLUORIDE` | [21 CFR 101.9(c)(5)](https://www.ecfr.gov/current/title-21/section-101.9#p-101.9(c)(5)) | regulation | Fluoride (voluntary): zero under 0.1 mg; nearest 0.1 mg up to and including 0.8 mg; nearest 0.2 mg above 0.8 mg. |
| `NF_ROUND_GRAMS` | [21 CFR 101.9(c)(6)](https://www.ecfr.gov/current/title-21/section-101.9#p-101.9(c)(6)) | regulation | Total carbohydrate, dietary/soluble/insoluble fiber, total sugars, added sugars, sugar alcohol ((c)(6)) and protein ((c)(7)): nearest gram; under 1 g may be "less than 1 gram"; under 0.5 g may be zero. |
| `NF_ROUND_VITAMIN_MINERAL` | [21 CFR 101.9(c)(8)(iii)](https://www.ecfr.gov/current/title-21/section-101.9#p-101.9(c)(8)(iii)) | regulation | Vitamin and mineral amounts use the units and levels of significance of the RDI table in (c)(8)(iv); zeros after the decimal point may be dropped and more decimal places may be used when needed to express lower amounts. |
| `NF_ROUND_VITAMIN_MINERAL_GUIDANCE` | [FDA guidance, Nutrition and Supplement Facts Labels Q&A (Dec. 2019), section VI, question 1](https://www.fda.gov/media/117402/download) | guidance | FDA's recommended increments for vitamin and mineral amounts, by size of the RDI: nearest 0.01 (RDI under 5), 0.1 (5 to under 50), 1 (50 to under 250), 5 (250 to under 500), 10 (500 or more). |
| `NF_ROUND_HALF_UP` | [FDA, A Food Labeling Guide, Appendix H](https://www.fda.gov/media/81606/download) | guidance | A value exactly halfway between two increments rounds up. |
| `NF_PERCENT_DV_DRV` | [21 CFR 101.9(d)(7)(ii)](https://www.ecfr.gov/current/title-21/section-101.9#p-101.9(d)(7)(ii)) | regulation | % Daily Value for nutrients with a DRV ((c)(9), and protein in (c)(7)(iii)): nearest whole percent, from the declared amount or the actual amount before rounding. |
| `NF_PERCENT_DV_RDI` | [21 CFR 101.9(c)(8)(iii)](https://www.ecfr.gov/current/title-21/section-101.9#p-101.9(c)(8)(iii)) | regulation | % Daily Value for vitamins and minerals: nearest 2% up to and including 10%, nearest 5% above 10% up to and including 50%, nearest 10% above 50%; under 2% of the RDI may be declared as zero. |
| `NF_PERCENT_DV_PROTEIN` | [21 CFR 101.9(c)(7)(ii)](https://www.ecfr.gov/current/title-21/section-101.9#p-101.9(c)(7)(ii)) | regulation | Protein % Daily Value uses the corrected amount: grams of protein times the PDCAAS (capped at 1.00), as a percent of the 50 g DRV, to the nearest whole percent. |
| `NF_SERVINGS_PER_CONTAINER` | [21 CFR 101.9(b)(8)(i)](https://www.ecfr.gov/current/title-21/section-101.9#p-101.9(b)(8)(i)) | regulation | Servings per container: nearest whole number, except between 2 and 5 servings, which round to the nearest 0.5; rounding is shown with "about". |
| `NF_SERVING_METRIC` | [21 CFR 101.9(b)(7)(ii)](https://www.ecfr.gov/current/title-21/section-101.9#p-101.9(b)(7)(ii)) | regulation | Metric equivalent of the serving: nearest whole g or mL; nearest 0.5 between 2 and 5; 0.1 increments under 2. |
| `NF_SIMPLIFIED_FORMAT` | [21 CFR 101.9(f)](https://www.ecfr.gov/current/title-21/section-101.9#p-101.9(f)) | regulation | The simplified format may be used when eight or more of the fifteen listed nutrients are present in insignificant amounts; (f)(1) defines insignificant. |
| `NF_MANDATORY_NUTRIENT_MISSING` | [21 CFR 101.9(c)](https://www.ecfr.gov/current/title-21/section-101.9#p-101.9(c)) | regulation | Calories, total fat, saturated fat, trans fat, cholesterol, sodium, total carbohydrate, dietary fiber, total sugars, added sugars, protein, vitamin D, calcium, iron and potassium are declared unless a specific exception in (c), (f) or (j) applies. |
| `NF_POLY_MONO_TOGETHER` | [21 CFR 101.9(c)(2)(iii)](https://www.ecfr.gov/current/title-21/section-101.9#p-101.9(c)(2)(iii)) | regulation | When polyunsaturated fat is declared, monounsaturated fat is required, and the reverse ((c)(2)(iv)). |
| `NF_ADDED_SUGARS_EXCEED_TOTAL_SUGARS` | [21 CFR 101.9(c)(6)(iii)](https://www.ecfr.gov/current/title-21/section-101.9#p-101.9(c)(6)(iii)) | derived | Added sugars are declared as included in total sugars ("Includes X g Added Sugars"), so they cannot exceed total sugars. |
| `NF_FAT_PARTS_EXCEED_TOTAL_FAT` | [21 CFR 101.9(c)(2)](https://www.ecfr.gov/current/title-21/section-101.9#p-101.9(c)(2)) | derived | Saturated, trans, polyunsaturated and monounsaturated fat are fractions of total fat, so their sum cannot exceed it. |
| `NF_CARBOHYDRATE_PARTS_EXCEED_TOTAL` | [21 CFR 101.9(c)(6)](https://www.ecfr.gov/current/title-21/section-101.9#p-101.9(c)(6)) | derived | Dietary fiber, total sugars and sugar alcohol are parts of total carbohydrate, so their sum cannot exceed it. |
| `NF_FIBER_PARTS_EXCEED_DIETARY_FIBER` | [21 CFR 101.9(c)(6)(i)](https://www.ecfr.gov/current/title-21/section-101.9#p-101.9(c)(6)(i)) | derived | Soluble and insoluble fiber are parts of dietary fiber, so their sum cannot exceed it. |
| `NF_CALORIES_MACRO_MISMATCH` | [21 CFR 101.9(c)(1)(i)](https://www.ecfr.gov/current/title-21/section-101.9#p-101.9(c)(1)(i)) | heuristic | Heuristic, not a rule: declared calories are compared with the 4-4-9 general factors of (c)(1)(i)(B) and (C), with a tolerance chosen by this library. |
| `NF_AMOUNT_NOT_ON_INCREMENT` | [21 CFR 101.9(c)](https://www.ecfr.gov/current/title-21/section-101.9#p-101.9(c)) | regulation | A printed amount must be a value the rounding rule for that nutrient can produce. |
| `NF_PERCENT_DV_NOT_ON_INCREMENT` | [21 CFR 101.9(c)(8)(iii)](https://www.ecfr.gov/current/title-21/section-101.9#p-101.9(c)(8)(iii)) | regulation | A printed vitamin or mineral % Daily Value must be on the 2% / 5% / 10% increments. |
| `NF_PERCENT_DV_INCONSISTENT` | [21 CFR 101.9(d)(7)(ii)](https://www.ecfr.gov/current/title-21/section-101.9#p-101.9(d)(7)(ii)) | regulation | A printed % Daily Value must follow from the declared amount or from an actual amount that rounds to it. |

## Allergens (`label-rules/allergens`)

| Rule id | Citation | Authority | What it says |
| --- | --- | --- | --- |
| `ALLERGEN_MISSING_FROM_CONTAINS` | [21 U.S.C. 343(w)(1)(A)](https://www.law.cornell.edu/uscode/text/21/343) | statute | A "Contains" statement names the food source of every major food allergen in the food (FDA reads (w)(1) this way: Q&A D.1, D.6). |
| `ALLERGEN_SOURCE_NOT_NAMED` | [21 U.S.C. 343(w)(1)(B)](https://www.law.cornell.edu/uscode/text/21/343) | statute | Without a "Contains" statement, an ingredient that is or contains a major food allergen is followed in parentheses by the name of its food source, unless the ingredient's own name uses it or the source is named elsewhere in the list. |
| `ALLERGEN_GROUP_NOT_SPECIFIC` | [21 U.S.C. 343(w)(2)](https://www.law.cornell.edu/uscode/text/21/343) | statute | For tree nuts, fish and Crustacean shellfish the food source is the specific type of nut or the species; the group name alone does not declare it. |
| `ALLERGEN_ONLY_IN_ADVISORY` | [21 U.S.C. 343(w)(1)](https://www.law.cornell.edu/uscode/text/21/343) | statute | An allergen that is an ingredient is declared in the ingredient list or a "Contains" statement; a "may contain" statement does not declare it (343(w) does not address advisory statements: Q&A D.12). |
| `ALLERGEN_OIL_CHECK_REFINEMENT` | [21 U.S.C. 321(qq)(2)(A)](https://www.law.cornell.edu/uscode/text/21/321) | statute | A highly refined oil derived from a major food allergen is not itself a major food allergen; an oil that is not highly refined is (Q&A D.9). |
| `ALLERGEN_CONTAINS_WORDING` | [FDA guidance, Food Allergen Labeling Q&A (Edition 5, Jan. 2025), D.7](https://www.fda.gov/media/117410/download) | guidance | The word "Contains" with a capital C is the first word of a "Contains" statement. |
| `ALLERGEN_CONTAINS_NOT_MAJOR` | [FDA guidance, Food Allergen Labeling Q&A (Edition 5, Jan. 2025), C.8, D.10](https://www.fda.gov/media/117410/download) | guidance | The "Contains" statement is reserved for major food allergens: tree nuts outside FDA's Table 1 (coconut among them), molluscan shellfish (B.9) and other foods are not listed in it. |
| `ALLERGEN_CONTAINS_UNEXPLAINED` | [FDA guidance, Food Allergen Labeling Q&A (Edition 5, Jan. 2025), D.8](https://www.fda.gov/media/117410/download) | guidance | A "Contains" item that no ingredient explains may be an incidental additive that must be declared, or a mistake; allergens present only by cross-contact are not declared there. |
| `ALLERGEN_DECLARED_AND_ADVISORY` | [FDA guidance, Food Allergen Labeling Q&A (Edition 5, Jan. 2025), D.14](https://www.fda.gov/media/117410/download) | guidance | An allergen declared as an ingredient should not also appear in an advisory ("may contain") statement. |
| `ALLERGEN_ANIMAL_SOURCE` | [FDA guidance, Food Allergen Labeling Q&A (Edition 5, Jan. 2025), C.2, C.4](https://www.fda.gov/media/117410/download) | guidance | Milk from ruminants other than cows and eggs from birds other than chickens should be declared with the animal, e.g. "Contains goat milk", "Contains duck egg". |

## Alcohol health warning (`label-rules/alcohol`)

| Rule id | Citation | Authority | What it says |
| --- | --- | --- | --- |
| `ALC_WARNING_MISSING` | [27 CFR 16.21](https://www.ecfr.gov/current/title-27/section-16.21) | regulation | The container bears the health warning statement, separate and apart from all other information. |
| `ALC_WARNING_WORDING` | [27 CFR 16.21](https://www.ecfr.gov/current/title-27/section-16.21) | regulation | The statement reads exactly as 27 CFR 16.21 gives it. |
| `ALC_HEADING_NOT_CAPITALS` | [27 CFR 16.22(a)(2)](https://www.ecfr.gov/current/title-27/section-16.22#p-16.22(a)(2)) | regulation | "GOVERNMENT WARNING" appears in capital letters. |
| `ALC_HEADING_NOT_BOLD` | [27 CFR 16.22(a)(2)](https://www.ecfr.gov/current/title-27/section-16.22#p-16.22(a)(2)) | regulation | "GOVERNMENT WARNING" appears in bold type. |
| `ALC_REMAINDER_BOLD` | [27 CFR 16.22(a)(2)](https://www.ecfr.gov/current/title-27/section-16.22#p-16.22(a)(2)) | regulation | The remainder of the warning statement may not appear in bold type. |
| `ALC_TYPE_TOO_SMALL` | [27 CFR 16.22(b)](https://www.ecfr.gov/current/title-27/section-16.22#p-16.22(b)) | regulation | Minimum type size: 1 mm for containers of 237 mL or less; 2 mm for more than 237 mL up to 3 L; 3 mm for more than 3 L. |
| `ALC_TOO_MANY_CHARACTERS_PER_INCH` | [27 CFR 16.22(a)(4)](https://www.ecfr.gov/current/title-27/section-16.22#p-16.22(a)(4)) | regulation | Maximum characters (letters, numbers, marks) per inch: 40 at a required type size of 1 mm, 25 at 2 mm, 12 at 3 mm. |
| `ALC_CONTAINER_SIZE_NEEDED` | [27 CFR 16.22(b)](https://www.ecfr.gov/current/title-27/section-16.22#p-16.22(b)) | regulation | The minimum type size and the character limit depend on the size of the container. |
