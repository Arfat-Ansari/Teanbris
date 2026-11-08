/**
 * Teanbris Studio - Master E2E Test Suite Runner
 * Executes all 4 tiers across all 21 features with comprehensive reporting.
 *
 * Usage:
 *   node tests/e2e/run-all-e2e.js
 *   node tests/e2e/run-all-e2e.js --tier=1
 *   node tests/e2e/run-all-e2e.js --milestone=Baseline
 *   node tests/e2e/run-all-e2e.js --milestone=M1
 *   node tests/e2e/run-all-e2e.js --grep=modalities
 */

const suiteTier1 = require('./test-tier1-features');
const suiteTier2 = require('./test-tier2-boundaries');
const suiteTier3 = require('./test-tier3-interactions');
const suiteTier4 = require('./test-tier4-scenarios');

async function runAll() {
  const args = process.argv.slice(2);
  const tierArg = args.find(a => a.startsWith('--tier='))?.split('=')[1];
  const milestoneArg = args.find(a => a.startsWith('--milestone='))?.split('=')[1];
  const grepArg = args.find(a => a.startsWith('--grep='))?.split('=')[1];
  const jsonArg = args.includes('--json');

  const filterOptions = {
    tierFilter: tierArg,
    milestoneFilter: milestoneArg,
    grep: grepArg
  };

  const allSuites = [
    { tier: 1, suite: suiteTier1 },
    { tier: 2, suite: suiteTier2 },
    { tier: 3, suite: suiteTier3 },
    { tier: 4, suite: suiteTier4 }
  ];

  const suitesToRun = tierArg
    ? allSuites.filter(s => s.tier === Number(tierArg))
    : allSuites;

  console.log(`\n======================================================================`);
  console.log(`TEANBRIS STUDIO END-TO-END AUTOMATED TEST SUITE`);
  console.log(`Target System: http://localhost:3000 (serve-dev.js)`);
  if (milestoneArg) console.log(`Milestone Filter: ${milestoneArg}`);
  if (tierArg) console.log(`Tier Filter: Tier ${tierArg}`);
  if (grepArg) console.log(`Grep Filter: "${grepArg}"`);
  console.log(`======================================================================`);

  const results = [];
  const overallStart = Date.now();

  for (const item of suitesToRun) {
    const res = await item.suite.run(filterOptions);
    results.push(res);
  }

  const overallDuration = ((Date.now() - overallStart) / 1000).toFixed(2);
  const totalPassed = results.reduce((acc, r) => acc + r.passed, 0);
  const totalPending = results.reduce((acc, r) => acc + r.pending, 0);
  const totalFailed = results.reduce((acc, r) => acc + r.failed, 0);
  const grandTotal = results.reduce((acc, r) => acc + r.total, 0);

  console.log(`\n======================================================================`);
  console.log(`FINAL E2E EXECUTION REPORT`);
  console.log(`======================================================================`);
  console.log(`┌────────────────────────────────────────────────────────┬─────────┬─────────┬─────────┬─────────┐`);
  console.log(`│ Suite / Tier                                           │ Passed  │ Pending │ Failed  │ Total   │`);
  console.log(`├────────────────────────────────────────────────────────┼─────────┼─────────┼─────────┼─────────┤`);
  for (const r of results) {
    const name = r.suite.padEnd(54).slice(0, 54);
    const p = String(r.passed).padStart(7);
    const pend = String(r.pending).padStart(7);
    const f = String(r.failed).padStart(7);
    const t = String(r.total).padStart(7);
    console.log(`│ ${name} │ ${p} │ ${pend} │ ${f} │ ${t} │`);
  }
  console.log(`├────────────────────────────────────────────────────────┼─────────┼─────────┼─────────┼─────────┤`);
  const grandP = String(totalPassed).padStart(7);
  const grandPend = String(totalPending).padStart(7);
  const grandF = String(totalFailed).padStart(7);
  const grandT = String(grandTotal).padStart(7);
  console.log(`│ TOTAL                                                  │ ${grandP} │ ${grandPend} │ ${grandF} │ ${grandT} │`);
  console.log(`└────────────────────────────────────────────────────────┴─────────┴─────────┴─────────┴─────────┘`);
  console.log(`Execution Time: ${overallDuration}s`);
  console.log(`Readiness Status: ${totalFailed === 0 ? 'READY FOR PROGRESSIVE VERIFICATION' : 'FAILURES DETECTED'}`);
  console.log(`======================================================================\n`);

  if (jsonArg) {
    console.log(JSON.stringify({
      timestamp: new Date().toISOString(),
      duration: overallDuration,
      summary: {
        passed: totalPassed,
        pending: totalPending,
        failed: totalFailed,
        total: grandTotal
      },
      tiers: results
    }, null, 2));
  }

  // Return exit code 1 if unexpected failures occur (pending milestone tests do not fail the runner)
  if (totalFailed > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

if (require.main === module) {
  runAll().catch(err => {
    console.error('Fatal Test Runner Error:', err);
    process.exit(1);
  });
}

module.exports = { runAll };
