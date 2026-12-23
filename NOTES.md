# NOTES

- Source: arXiv 2612.32148, submitted 19 Dec 2026, listed on Hugging Face Daily Papers. The paper trains retrievers and generators on synthetic tuples and reports results on PubMedQA, BioASQ and TechQA. Those are the authors' numbers and were not retested here.
- This fixture is an independent simplification. It does not generate synthetic data, train models, or use the paper's encoder or LLM validator. It reuses only the unique-support acceptance rule as a check on retrieved passages.
- The conflict rule (a neighbour gives a different answer, so hold for a human) is an addition for support drafts, not a claim from the paper.
- Local result: 9/9 instances and 7/7 drafts pass. The answerability baseline accepted 8/9 instances; 4 of those were not uniquely supported or had a conflicting neighbour. Unique support accepted 4/9.
- Mutation check: 7/7 mutants detected.
