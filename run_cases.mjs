import fs from 'node:fs';
import { answerability, uniqueSupport, draftGate, neighbours } from './unique_support.mjs';
const C = JSON.parse(fs.readFileSync(new URL('./cases.json', import.meta.url)));
const k = Number(process.env.K || 3);
let pass = 0, baseWrong = 0, baseAccepted = 0;
const rows = [];
for (const inst of C.instances) {
  const a = answerability(C.corpus, inst);
  const u = uniqueSupport(C.corpus, inst, { k: inst.k ?? k });
  const ok = a === inst.expect_answerability && u.decision === inst.expect_unique;
  if (ok) pass++;
  if (a) baseAccepted++;
  if (a && inst.expect_unique !== 'ACCEPT_UNIQUE') baseWrong++;
  const line = `${ok ? 'PASS' : 'FAIL'} ${inst.id} ${inst.desc} | answerability=${a ? 'accept' : 'reject'} | unique=${u.decision} neighbours=[${u.neighbours.join(',')}] same=[${u.sameAnswer.join(',')}] conflict=[${u.conflicting.join(',')}]`;
  console.log(line); rows.push({ id: inst.id, ok, answerability: a, unique: u.decision });
}
let dpass = 0;
for (const d of C.drafts) {
  const g = draftGate(C.corpus, d, { k });
  const ok = g.status === d.expect;
  if (ok) dpass++;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${d.id} ${d.desc} | gate=${g.status}${g.why ? ' (' + g.why + ')' : ''}`);
  rows.push({ id: d.id, ok, gate: g.status });
}
console.log(`instances ${pass}/${C.instances.length} passed; drafts ${dpass}/${C.drafts.length} passed`);
console.log(`answerability baseline accepted ${baseAccepted}/${C.instances.length}; of those, ${baseWrong} were not uniquely supported or conflicted`);
fs.writeFileSync(new URL('./results.json', import.meta.url), JSON.stringify({ k, rows, pass, dpass, baseAccepted, baseWrong }, null, 1));
process.exit(pass === C.instances.length && dpass === C.drafts.length ? 0 : 1);
