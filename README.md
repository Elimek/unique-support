# unique-support

Offline fixture that checks whether a retrieved passage is the only nearby passage that supports an answer. It follows the acceptance rule in [arXiv 2612.32148](https://arxiv.org/abs/2612.32148), "ANCHOR Your Data: Grounded Synthetic Supervision with Unique Support for End-to-End Retrieval-Augmented Generation". It uses the Node.js standard library only and has no dependencies.

The problem: a support knowledge base often holds several passages that look alike, such as a current policy, an archived older version and a holiday notice. A check that only asks "does the cited passage support this answer?" passes even when a neighbouring passage gives a different answer, or when the same answer is repeated elsewhere and the citation is arbitrary.

What the fixture does:

- Finds the nearest neighbours of the cited passage. The paper uses a dense encoder; this fixture uses lexical Jaccard similarity as a stand-in.
- Accepts an instance only if the cited passage supports the answer and no neighbour supports the same answer (the paper's unique-support rule).
- Adds one rule for support drafts: if a neighbour supports a different answer to the same question, the draft is held for a human instead of being treated as uniquely supported.
- Holds a draft that cites a passage which gives a different answer.

Each synthetic passage carries explicit fact tags saying which question it answers and with what value. The fixture does not decide support with a model.

## Run

Needs Node.js 20 or newer.

```bash
sh self_check.sh
```

This runs `run_cases.mjs` (9 synthetic instances and 7 synthetic drafts), `mutation_check.mjs` (breaks one rule at a time and checks that the suite fails) and `baseline_compare.mjs` (answerability versus unique support at neighbour counts 1, 2, 3 and 5).

All passages, orders and amounts are synthetic.
