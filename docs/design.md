# Design notes

## Intent

- Observation comes first: the player is an invisible, limited god, not a manager. There is no win state and no end.
- Creatures decide for themselves (partners, quarrels, rescues, inventions). The player influences whole lands only.
- The emotional thread is one family followed across generations.
- Genetics is real but light: visible when interesting, explained on demand, never a lesson.
- One decision is one day. A real product might allow one decision per calendar day with everyone sharing one world; the prototype lets you click ahead, and bots stand in for other players.

## What playtests taught us

| Observation                                                 | Consequence                                                                            |
| ----------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Invented names were not remembered                          | familiar Polish first names                                                            |
| Short lives prevented attachment                            | lives of about 30 days, first hero is a young adult                                    |
| A tragedy mattered only when it hit someone known           | news centres on the hero and the closest family                                        |
| Constant death notices led to indifference                  | dialogs report only the closest deaths; the rest stays in the chronicle or is not told |
| "What happened to my family?" beat "how is the population?" | hero card, family tree, choice of heir                                                 |
| Always voting sun was optimal and dull                      | excess harms both sides, matters of the day were added                                 |
| "Food for 1 day" was unclear                                | show the direction ("famine in about 5 days") and what can be done                     |
| A dilemma before learning the weather was confusing         | first matters appear from day 3                                                        |

## Writing rules (Polish texts)

1. Every status must say what it threatens and what the player can do about it.
2. Say the cause: how someone died, why the crowd won, why a green child was born.
3. Plain, warm, natural spoken Polish. Short sentences. Avoid officialese, counting jargon and literal translations.
4. Address the player directly, but avoid gendered past-tense forms where possible.
5. Never joke about death. Sadness is fine, gore is not.
6. Decline names correctly: `gen` (genitive), `acc` (accusative), `ins` (instrumental), `v_(g, masculine, feminine)` for verbs, `plural`, `dni`, `groszki` for counts. New names must work with all of them.
7. Don't invent facts for drama: a sentence may only state what the simulation did.
8. Creatures are "Groszek/Groszki", lands are "łąka/pustynia". The game is called "Osada Groszków" and is declined normally ("w Osadzie Groszków"). "Peahood" is the working and technical name (repository, package, docs) and never appears in the UI.
9. Straight quotes.

## Dialog policy

The daily dialog opens only when something concerns the hero's circle or the whole settlement. `quiet` items go to the chronicle only. Keep that ratio: more dialogs means people stop reading.

## Look

Friendly flat vector, drawn in code, so any gene combination renders. Phone first (390 px), touch targets of at least 44 px, works in light and dark, respects reduced motion.
