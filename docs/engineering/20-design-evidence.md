# Comparison and what-if design review

This review sampled established tools with published user feedback, usability studies or documented public use. A product rating is evidence about that product, not a test of this museum. No score below measures scholarly accuracy.

| Reference | Evidence and design observation | How Compare uses it |
|---|---|---|
| [Power BI parameters](https://learn.microsoft.com/power-bi/desktop-what-if) | [G2](https://www.g2.com/products/microsoft-microsoft-power-bi/reviews) reported 4.5/5 from 1,677 reviews at review time. Its parameters bound a change to a defined domain. | Only listed year shifts and six route switches enter solve. A handwritten fragment cannot add an intervention. |
| [Tableau dashboard actions](https://help.tableau.com/current/pro/desktop/en-us/actions.htm) | [G2](https://www.g2.com/products/tableau/reviews) reported 4.4/5 from 4,242 reviews. One selection can filter or highlight a related view. | The grid, matrix, mapped entries and readings share the question selection. Marks open the source drawer. A route conflict highlights affected stops. |
| [En-ROADS](https://docs.climateinteractive.org/projects/en-roads/en/latest/guide/tutorial.html) | Side-by-side baseline and scenario inspection, replay and sharing. A [mixed-methods study](https://www.nature.com/articles/s44168-026-00348-4) examined facilitated sessions with decision-makers. It does not establish transfer to historical inference. | Undo, redo, individual change removal, baseline reset and a shareable recipe support reversible experiments. The model reports conflicts, never probability. |
| [Our World in Data](https://ourworldindata.org/easier-to-reuse-our-data) | The published implementation describes selected-data downloads and associated metadata. | Download all matches including results beyond the visible page. The export includes the selection link and per-case JSON addresses. |
| [OECD Better Life Index](https://www.oecd.org/en/data/tools/well-being-data-monitor.html) | User choices determine the comparison. The index describes its weighting methodology. | Visitors control subject order and topic. This project does not rank traditions or compute a composite similarity score. |
| [Best Buy and other interfaces in Baymard testing](https://baymard.com/research-articles/user-friendly-comparison-tools) | Observed comparison tasks support sticky headings, grouping and isolating differences. | Group by topic and keep headers visible. Changes only hides unaffected itinerary rows. Distinct wording alone cannot establish a difference in belief. |

## Checks and limits

Run tests/interactions.cjs with TEST_URL pointing to the Worker. The test covers reversible edits and persistence of filters, including download of every matching entry. The tests verify behavior. Assess reading comprehension and accessibility separately with visitors. The comparison patterns above are editorial design references only.
