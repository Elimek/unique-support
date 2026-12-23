// unique-support: a zero-dependency check inspired by arXiv 2612.32148 (ANCHOR).
// Paper rule: accept a (question, answer, positive passage) only if the positive passage
// supports the answer AND none of its nearest neighbours (confounders) supports the same answer.
// CS extension used here: if a neighbour supports a DIFFERENT answer to the same question,
// the draft is not answered automatically; it goes to a human.
// Support is decided by explicit fact tags on each synthetic passage (claim / supports),
// not by a model. No network, no model calls.

const STOP = new Set('a an the is are was were be to of for in on at by with and or do does can i my me you your it its this that what how long when will we our from as if'.split(' '));

export function tokens(s) {
  return new Set(String(s).toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff$]+/g, ' ').split(/\s+/).filter(t => t && !STOP.has(t)));
}

export function similarity(a, b) {
  const A = tokens(a), B = tokens(b);
  let inter = 0;
  for (const t of A) if (B.has(t)) inter++;
  const uni = A.size + B.size - inter;
  return uni ? inter / uni : 0;
}

// Neighbours of the positive passage: top-k other passages by lexical Jaccard similarity.
// The paper uses a dense encoder; this fixture uses lexical similarity as a stand-in.
export function neighbours(corpus, positiveId, k = 3) {
  const pos = corpus.find(p => p.id === positiveId);
  if (!pos) throw new Error('positive passage not found: ' + positiveId);
  return corpus
    .filter(p => p.id !== positiveId)
    .map(p => ({ id: p.id, sim: similarity(pos.text, p.text) }))
    .sort((a, b) => b.sim - a.sim || a.id.localeCompare(b.id))
    .slice(0, k)
    .map(x => x.id);
}

// What answer does a passage give to this question's claim? null = says nothing about it.
export function answerOf(passage, claim) {
  const s = (passage.supports || {})[claim];
  return s === undefined ? null : s;
}

export function answerability(corpus, inst) {
  const pos = corpus.find(p => p.id === inst.positive);
  return answerOf(pos, inst.claim) === inst.answer;
}

export function uniqueSupport(corpus, inst, opts = {}) {
  const k = opts.k ?? 3;
  const checkConflict = opts.conflictCheck ?? true;
  const pos = corpus.find(p => p.id === inst.positive);
  const nb = neighbours(corpus, inst.positive, k);
  const posAns = answerOf(pos, inst.claim);
  const supportsAnswer = posAns === inst.answer;
  const sameAnswer = nb.filter(id => answerOf(corpus.find(p => p.id === id), inst.claim) === inst.answer);
  const conflicting = nb.filter(id => {
    const a = answerOf(corpus.find(p => p.id === id), inst.claim);
    return a !== null && a !== inst.answer;
  });
  const unique = supportsAnswer && sameAnswer.length === 0;
  let decision;
  if (!supportsAnswer) decision = 'REJECT_UNSUPPORTED';
  else if (sameAnswer.length) decision = 'REJECT_NOT_UNIQUE';
  else if (checkConflict && conflicting.length) decision = 'HUMAN_REVIEW_CONFLICT';
  else decision = 'ACCEPT_UNIQUE';
  return { decision, supportsAnswer, neighbours: nb, sameAnswer, conflicting, unique };
}

// Gate for a customer-service draft: only ACCEPT_UNIQUE may stay a draft for human sending.
// Everything else is held for a human, with the reason.
export function draftGate(corpus, draft, opts = {}) {
  const r = uniqueSupport(corpus, draft, opts);
  const cited = draft.cited || [];
  const citedConflict = cited.filter(id => {
    const a = answerOf(corpus.find(p => p.id === id) || {}, draft.claim);
    return a !== null && a !== draft.answer;
  });
  if (r.decision === 'ACCEPT_UNIQUE' && citedConflict.length === 0) return { status: 'DRAFT_OK_FOR_HUMAN_REVIEW', reason: r };
  if (citedConflict.length) return { status: 'HOLD_FOR_HUMAN', why: 'draft cites a passage that says something else', citedConflict, reason: r };
  return { status: 'HOLD_FOR_HUMAN', why: r.decision, reason: r };
}
