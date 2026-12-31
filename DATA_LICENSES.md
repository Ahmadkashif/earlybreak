# Data and licences

No data set is in the repository or in the product.

| What | Where | Terms | Used for |
|---|---|---|---|
| Concrete Compressive Strength, I-Cheng Yeh, UCI Machine Learning Repository | https://doi.org/10.24432/C5PK67 | CC BY 4.0. Cite: I-C. Yeh, "Modeling of strength of high-performance concrete using artificial neural networks", Cement and Concrete Research 28(12), 1998 | The test on real mixes, `bench/split.py` and `bench/uci.ts`. Download it yourself to run the test. The starting figures for a new mix in `src/engine/forecast.ts` were chosen on the part that was not held back |
| Strength of concrete from building sites in Florida, R. Antunes, CivilEng 2022, 3(1), 51-65 | https://www.mdpi.com/2673-4109/3/1/4 | CC BY 4.0 | How much pours and cylinders of one mix differ, for the made-up labs in `bench/labs.ts` |
| Acceptance of concrete, ACI 318-19 section 26.12.3.1, as explained by the American Concrete Institute | https://www.concrete.org/frequentlyaskedquestions.aspx?faqid=13 | Copyright of the institute. We copy no text | `rules/acceptance.json` is our own short table of the limits |
| County Business Patterns 2023, US Census Bureau | https://www.census.gov/programs-surveys/cbp.html | Public domain | Lab counts in `docs/MARKET.md` |

The labs in `bench/labs.ts` are made up by that program.

## Shipped with the product
| What | Licence |
|---|---|
| Geologica typeface | SIL Open Font License 1.1, `public/fonts/OFL.txt` |
| Packages | See `package-lock.json` |

The sample lab, its projects, people, mixes and breaks are made up in `src/product/seed.ts`. Drawings and logo were made for this product.
