# How selection works

packages/comparison/index.js applies question, topic and completeness predicates over the question list. The result carries original row indices for drilling.

For n questions and m selected subjects, filtering costs at most n times m presence checks. Transposition then changes display order. The saved-set menu applies union, intersection or ordered difference to subject names. Empty subject sets cannot be opened. Run node tests/selection.cjs after changing predicates.
