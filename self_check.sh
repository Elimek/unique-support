#!/bin/sh
# Runs the case suite, the mutation check and the baseline comparison. Exit 0 only if cases and mutations pass.
cd "$(dirname "$0")" || exit 2
echo "self_check start $(date '+%F %T %Z')"
node run_cases.mjs; a=$?; echo "run_cases exit=$a"
node mutation_check.mjs; b=$?; echo "mutation_check exit=$b"
node baseline_compare.mjs; c=$?; echo "baseline_compare exit=$c"
if [ $a -eq 0 ] && [ $b -eq 0 ] && [ $c -eq 0 ]; then echo "self_check PASS"; rc=0; else echo "self_check FAIL"; rc=1; fi
echo "self_check end $(date '+%F %T %Z') exit=$rc"
exit $rc
