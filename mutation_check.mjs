// Mutation check: each mutant weakens one rule. A mutant is DETECTED if run_cases fails on it.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
const src = fs.readFileSync(new URL('./unique_support.mjs', import.meta.url), 'utf8');
const mutants = {
  'neighbour checks removed (answerability only)': [["else if (sameAnswer.length) decision = 'REJECT_NOT_UNIQUE';", "else if (false) decision = 'REJECT_NOT_UNIQUE';"], ["else if (checkConflict && conflicting.length) decision = 'HUMAN_REVIEW_CONFLICT';", "else if (false) decision = 'HUMAN_REVIEW_CONFLICT';"]],
  'same-answer neighbour ignored': ["else if (sameAnswer.length) decision = 'REJECT_NOT_UNIQUE';", "else if (false) decision = 'REJECT_NOT_UNIQUE';"],
  'conflict treated as fine': ["else if (checkConflict && conflicting.length) decision = 'HUMAN_REVIEW_CONFLICT';", "else if (false) decision = 'HUMAN_REVIEW_CONFLICT';"],
  'unsupported positive accepted': ["if (!supportsAnswer) decision = 'REJECT_UNSUPPORTED';", "if (false) decision = 'REJECT_UNSUPPORTED';"],
  'neighbours include the positive itself': ["return corpus\n    .filter(p => p.id !== positiveId)", "return corpus\n    .filter(p => true)"],
  'cited-passage conflict ignored': ["if (r.decision === 'ACCEPT_UNIQUE' && citedConflict.length === 0)", "if (r.decision === 'ACCEPT_UNIQUE')"],
  'claim ignored (any mention of the value counts)': ["const s = (passage.supports || {})[claim];", "const s = (passage.supports || {})[claim] ?? Object.values(passage.supports || {}).find(v => v === '30 days');"],
};
let detected = 0;
for (const [name, spec] of Object.entries(mutants)) {
  const reps = Array.isArray(spec[0]) ? spec : [spec];
  if (reps.some(([a]) => !src.includes(a))) { console.log('MUTANT-SETUP-ERROR', name); continue; }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'us-mut-'));
  for (const f of ['run_cases.mjs', 'cases.json']) fs.copyFileSync(new URL('./' + f, import.meta.url), path.join(dir, f));
  let m = src; for (const [a, b] of reps) m = m.replace(a, b);
  fs.writeFileSync(path.join(dir, 'unique_support.mjs'), m);
  let code = 0, out = '';
  try { out = execFileSync('node', ['run_cases.mjs'], { cwd: dir, encoding: 'utf8' }); } catch (e) { code = e.status; out = e.stdout || ''; }
  const failing = out.split('\n').filter(l => l.startsWith('FAIL')).map(l => l.split(' ')[1]).join(',');
  if (code !== 0) detected++;
  console.log(`${code !== 0 ? 'DETECTED' : 'MISSED'} ${name}: exit=${code} failing=${failing}`);
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log(`mutation detection ${detected}/${Object.keys(mutants).length}`);
process.exit(detected === Object.keys(mutants).length ? 0 : 1);
