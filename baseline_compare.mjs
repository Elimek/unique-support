// Baseline comparison: "answerability" (positive passage supports the answer) vs unique support.
import fs from 'node:fs';
import { answerability, uniqueSupport } from './unique_support.mjs';
const C = JSON.parse(fs.readFileSync(new URL('./cases.json', import.meta.url)));
for (const k of [1, 2, 3, 5]) {
  let base = 0, uniq = 0, baseBad = 0;
  for (const inst of C.instances) {
    const a = answerability(C.corpus, inst);
    const u = uniqueSupport(C.corpus, inst, { k: inst.k ?? k });
    if (a) base++;
    if (u.decision === 'ACCEPT_UNIQUE') uniq++;
    if (a && u.decision !== 'ACCEPT_UNIQUE') baseBad++;
  }
  console.log(`k=${k}: answerability accepts ${base}/${C.instances.length}, unique-support accepts ${uniq}/${C.instances.length}, answerability accepted but not uniquely supported or conflicting: ${baseBad}`);
}
