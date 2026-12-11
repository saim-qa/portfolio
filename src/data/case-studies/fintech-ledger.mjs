// FinTech Ledger case study. Evidence classes: "ref" (read from code or documentation), "static" (counted from the
// Postman collection), "ci" (public GitHub Actions runs, each with a permalink), "limit". The 18 requests and 77
// pm.test blocks are static counts of what is written in the collection, never executed totals. The CI record
// shows that steps succeeded; it does not publish an executed assertion count.
import { REF_BASIS, STATED_BASIS, CI_BASIS } from './common.mjs';

const REPO_URL = 'https://github.com/saim-qa/fintech-transaction-qa';
const RUNS_URL = `${REPO_URL}/actions`;
const ref = (source, basis = REF_BASIS) => ({ class: 'ref', source, basis });
const COLLECTION = 'FinTech-Ledger.postman_collection.json';

export const fintechCaseStudy = {
  id: 'fintech-ledger',
  routeId: 'fintech-ledger',
  title: 'FinTech Ledger',
  description: 'A QA case study of FinTech Ledger, a simulated banking API: integer-paisa amounts, a double-entry ledger, idempotency, SQL reconciliation, a Postman collection run with Newman, and the public GitHub Actions record.',
  h1: 'FinTech Ledger',
  kicker: 'Supporting case study · Independent project · simulated banking API',
  lede: 'FinTech Ledger is a small simulated banking API I built to practise the checks that matter when money moves: whole-number amounts, balanced ledger entries, idempotent retries and SQL reconciliation, automated with Postman and Newman and run in GitHub Actions. This page separates what is implemented, what the collection is written to assert, and what the public CI record does and does not show.',
  asOf: { commit: 'eb2a0c9', date: '2026-12-02' },
  scope: 'Sources named on this page are files in the public FinTech Ledger repository at that commit, unless a source names a GitHub Actions run.',
  repo: { url: REPO_URL, label: 'Public repository on GitHub' },
  sections: [
    {
      id: 'what-it-is',
      heading: 'What it is',
      lead: [
        'An Express API over a SQLite database with three seeded accounts: two customers and a bank counterparty. It supports deposits, withdrawals and transfers between customer accounts, plus reading balances.',
        'It is an educational simulation: no authentication, no real banking integration, no transaction-history endpoint.',
      ],
      blocks: [
        {
          type: 'claims',
          shared: ref('README.md; server.js; package.json'),
          items: [
            { heading: 'Endpoints', text: 'List accounts, read one account, deposit, withdraw and transfer.' },
            { heading: 'Stack', text: 'Express 5, SQLite through better-sqlite3, Postman and Newman for automation, GitHub Actions for CI.' },
          ],
        },
      ],
    },
    {
      id: 'money-model',
      heading: 'Integer paisa and the double-entry ledger',
      lead: [
        'Amounts are stored as whole paisa, never as fractional rupees, to avoid floating-point rounding. Every financial operation writes a transaction and two ledger entries, one debit and one credit, inside a single database transaction.',
      ],
      blocks: [
        {
          type: 'ledger',
          title: 'A transfer of PKR 10,000 from Ali to Sara',
          rows: [
            { account: 'Ali (1001)', entry: 'DEBIT', paisa: '1,000,000' },
            { account: 'Sara (1002)', entry: 'CREDIT', paisa: '1,000,000' },
          ],
          caption: 'Illustrative example from the project’s README. The collection’s transfer request uses the same amount.',
          evidence: ref('README.md; ' + COLLECTION + ' (request 12)'),
        },
        {
          type: 'claims',
          items: [
            { heading: 'Whole numbers only', text: 'Each money endpoint rejects an amount that is not a positive integer. Zero, negative and decimal withdrawals are separate requests in the collection.', evidence: ref('server.js; ' + COLLECTION + ' (requests 9 to 11)') },
            { heading: 'The database enforces it too', text: 'Amounts are INTEGER columns, and a ledger entry must be a DEBIT or CREDIT with an amount above zero.', evidence: ref('database.js') },
            { heading: 'Atomic writes', text: 'The transaction row, both ledger entries and the balance updates are written inside one database transaction, so a failure is meant to roll back rather than leave half-updated records.', evidence: ref('server.js (db.transaction); README.md', 'Read from the code. The collection does not force a mid-transaction failure, so rollback is described here, not demonstrated by the automated suite.') },
          ],
        },
      ],
    },
    {
      id: 'idempotency',
      heading: 'Idempotency',
      lead: [
        'A retried request must not move money twice. Every deposit, withdrawal and transfer needs an Idempotency-Key header.',
      ],
      blocks: [
        {
          type: 'claims',
          items: [
            { heading: 'Implemented', text: 'A missing key is rejected, keys are limited to 200 characters, and a unique index on the key backs the check. The same key with a different request returns 409 conflict. The same key with the same request returns the stored result with an Idempotency-Replayed header.', evidence: ref('server.js; database.js') },
          ],
        },
        {
          type: 'coverage',
          title: 'What the collection tests, and what it does not',
          covered: {
            heading: 'Covered by the collection',
            items: [
              'The same key reused with a different payload on a deposit, a withdrawal and a transfer (requests 16 to 18).',
              'Each asserts a 409 status, the conflict error text, no success message and no balance in the response.',
            ],
          },
          notCovered: {
            heading: 'Not covered by the collection',
            items: [
              'Replay of the same key with the same payload. The README says this was verified manually; no record of that check is in the repository.',
              'Concurrent requests that share a key.',
            ],
          },
          evidence: ref(COLLECTION + ' (requests 4, 5, 12 and 16 to 18); README.md', 'Read from the request bodies, headers and test scripts in the collection. The idempotency requests reuse the keys of requests 4, 5 and 12 with a different amount.'),
        },
      ],
    },
    {
      id: 'api-automation',
      heading: 'API automation',
      lead: [
        'The Postman collection holds 18 requests, positive and negative, with test scripts that assert status codes, response fields and business rules. Newman runs it from the command line.',
        'The counts below are static counts of what is written in the collection. They are not executed totals.',
      ],
      blocks: [
        { type: 'project-facts', ids: ['fin-requests', 'fin-tests'] },
        {
          type: 'groups',
          title: 'The 18 requests by purpose',
          items: [
            { name: 'Reading accounts', requests: ['Get All Accounts', 'Get Single Account – Valid ID', 'Get Single Account – Invalid ID'], pmTests: 14 },
            { name: 'Successful deposit and withdrawal', requests: ['Deposit Money', 'Withdraw Money'], pmTests: 10 },
            { name: 'Failed withdrawal leaves the balance alone', requests: ['Get Balance – Before Failed Withdrawal', 'Withdraw Money – Insufficient Funds', 'Verify Balance – After Failed Withdrawal'], pmTests: 11 },
            { name: 'Invalid amounts', requests: ['Withdraw Money – Zero Amount', 'Withdraw Money – Negative Amount', 'Withdraw Money – Decimal Amount'], pmTests: 12 },
            { name: 'Transfers', requests: ['Transfer Money – Positive Test', 'Transfer Money – Insufficient Funds', 'Transfer Money – Invalid Receiver', 'Transfer Money – Same Account'], pmTests: 18 },
            { name: 'Idempotency conflicts', requests: ['Deposit – Idempotency Test', 'Withdrawal – Idempotency Test', 'Transfer – Idempotency Test'], pmTests: 12 },
          ],
          evidence: { class: 'static', source: COLLECTION, basis: 'Requests and pm.test blocks counted per request from the collection file. The groups are my own grouping of the 18 requests.' },
        },
      ],
    },
    {
      id: 'reconciliation',
      heading: 'Reconciliation',
      lead: [
        'API responses alone cannot show that the stored financial records agree with each other, so two SQL scripts check the database directly.',
      ],
      blocks: [
        {
          type: 'claims',
          items: [
            { heading: 'Transaction-level', text: 'Checks each transaction against its ledger entries: the expected number of entries, the right debit and credit accounts, and matching amounts, including opening-balance transactions.', evidence: ref('ledger-reconciliation.sql') },
            { heading: 'Account-level', text: 'Calculates each customer balance as total credits minus total debits and compares it with the stored balance. The bank counterparty account is excluded.', evidence: ref('account-balance-reconciliation.sql') },
            { heading: 'One command', text: 'A Node script runs both scripts and sets a failing exit code when a check does not hold, so CI can fail on it.', evidence: ref('reconcile-ledger.js; package.json (reconcile)') },
            { heading: 'A deliberate one-paisa error', text: 'The README says a one-paisa discrepancy was introduced into one customer account on purpose and that account-level reconciliation reported it while the transaction-level check did not.', evidence: ref('README.md, Failure Detection', 'Stated in the README. No recorded run of this exercise is cited, so treat it as the author’s account, not as a result shown here.') },
          ],
        },
      ],
    },
    {
      id: 'ci-record',
      heading: 'The public CI record',
      lead: [
        'The workflow checks out the repository, installs dependencies, seeds an isolated test database, starts the API, runs the Newman collection, runs reconciliation and uploads the HTML report as an artifact. It runs on pushes to the main branch, pull requests to it, and manual starts.',
      ],
      blocks: [
        { type: 'claims', items: [{ heading: 'Workflow', text: 'One job on Ubuntu, running against a freshly seeded test database and never the local one.', evidence: ref('.github/workflows/newman-tests.yml; seed-test-db.js') }] },
        {
          type: 'runs',
          title: 'The 14 workflow runs',
          checked: '2026-12-11',
          summary: '13 runs succeeded and 1 failed. The failure was deliberate.',
          runs: [
            { n: 1, commit: 'a442a6c', result: 'success' },
            { n: 2, commit: 'f309613', result: 'failure' },
            { n: 3, commit: 'aff704b', result: 'success' },
            { n: 4, commit: '8fd6121', result: 'success' },
            { n: 5, commit: '21da045', result: 'success' },
            { n: 6, commit: 'fd40b2e', result: 'success' },
            { n: 7, commit: 'e344be1', result: 'success' },
            { n: 8, commit: '0916685', result: 'success' },
            { n: 9, commit: '4476688', result: 'success' },
            { n: 10, commit: '3603d6a', result: 'success' },
            { n: 11, commit: '4e30b74', result: 'success' },
            { n: 12, commit: 'd4a7630', result: 'success' },
            { n: 13, commit: '8560ac5', result: 'success' },
            { n: 14, commit: 'eb2a0c9', result: 'success' },
          ],
          evidence: { class: 'ci', source: 'The repository’s public Actions page, read on 2026-12-11', basis: 'Run numbers, commits and results read from the public run list. Later pushes will add runs.', permalink: RUNS_URL },
          featured: [
            { n: 14, commit: 'eb2a0c9', date: '2026-12-02', result: 'success', heading: 'Run #14: the latest run, on the commit this page describes', text: 'Every step succeeded, including the Newman step and the reconciliation step, and the HTML report was uploaded as an artifact.', evidence: { class: 'ci', source: 'GitHub Actions run #14', basis: CI_BASIS, permalink: `${REPO_URL}/actions/runs/46875401162` } },
            { n: 2, commit: 'f309613', date: '2026-12-01', result: 'failure', heading: 'Run #2: a deliberate failure', text: 'One expected account count in the collection was changed from 3 to 4 to confirm that CI would catch a failing assertion. The Newman step failed, as intended.', evidence: { class: 'ci', source: 'GitHub Actions run #2', basis: 'Failed step read from the public run page; the changed line is visible in the commit diff.', permalink: `${REPO_URL}/actions/runs/46721441282` } },
            { n: 3, commit: 'aff704b', date: '2026-12-01', result: 'success', heading: 'Run #3: the count restored, the run succeeded', text: 'The next commit restored the correct count and the run succeeded.', evidence: { class: 'ci', source: 'GitHub Actions run #3', basis: CI_BASIS, permalink: `${REPO_URL}/actions/runs/46722430092` } },
          ],
        },
        {
          type: 'limit',
          class: 'limit',
          text: 'A successful run shows that the Newman step and the reconciliation step finished without failing. It does not publish how many assertions were executed: the HTML report is an artifact that needs a GitHub sign-in to download, so no executed assertion total is claimed here.',
          source: 'GitHub Actions run #14; .github/workflows/newman-tests.yml',
          basis: 'Read from the public step list and the workflow file.',
        },
      ],
    },
  ],
  limitations: {
    heading: 'Limitations',
    intro: 'What the project does not cover, and what the numbers above do not mean.',
    items: [
      { class: 'limit', text: 'The 18 requests and 77 pm.test blocks are static counts of what is written. No executed assertion total is published.', source: COLLECTION, basis: 'Counted from the file. No run log or report is cited for an executed total.' },
      { class: 'limit', text: 'Same-payload replay of an idempotent request is not covered by the collection. Concurrent requests sharing a key are not tested either.', source: COLLECTION + '; server.js', basis: REF_BASIS },
      { class: 'limit', text: 'Rollback of a failed multi-step write is implemented but not exercised: the collection never forces a failure part-way through a transaction.', source: COLLECTION + '; server.js', basis: REF_BASIS },
      { class: 'limit', text: 'The most recent code change, which tightened empty-body and missing-account validation, has no dedicated request in the collection. The run on that commit succeeded, which shows the existing checks were unaffected, not that the change is tested.', source: 'Commit eb2a0c9; ' + COLLECTION, basis: 'The collection was last changed before that commit.' },
      { class: 'limit', text: 'There is no authentication, no transaction-history endpoint and no concurrency, load or security testing. The data set is three seeded accounts.', source: 'README.md, Limitations', basis: STATED_BASIS },
      { class: 'limit', text: 'Reconciliation checks that stored records agree with each other on a small seeded database. It does not prove a ledger is correct in general.', source: 'ledger-reconciliation.sql; account-balance-reconciliation.sql', basis: REF_BASIS },
    ],
  },
  notClaimed: {
    heading: 'What this page does not claim',
    intro: 'Plain statements, so nothing has to be inferred.',
    items: [
      'That the 77 pm.test blocks were all executed, or that a particular number of assertions ran in CI.',
      'That idempotent replay is automated or verified in CI.',
      'That the project was tested for concurrency, load or security.',
      'That the ledger is correct beyond the seeded data and the scripted checks.',
      'That this is production-grade payment software. It is a simulation.',
      'That the CI record is a current status. It is the run list as read on 2026-12-11.',
    ],
  },
};
