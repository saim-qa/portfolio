// FinTech Ledger case study. The 18 requests and 77 pm.test blocks are static counts of what is written in the collection,
// never executed totals. The public CI record shows that steps succeeded; it does not publish an executed assertion count.

const REPO_URL = 'https://github.com/saim-qa/fintech-transaction-qa';
const RUNS_URL = `${REPO_URL}/actions`;

export const fintechCaseStudy = {
  id: 'fintech-ledger',
  routeId: 'fintech-ledger',
  title: 'FinTech Ledger',
  description: 'A QA case study of FinTech Ledger, a simulated banking API: integer-paisa amounts, a double-entry ledger, idempotency, SQL reconciliation, a Postman collection run with Newman, and the public GitHub Actions record.',
  h1: 'FinTech Ledger',
  kicker: 'Supporting case study · Independent project · simulated banking API',
  summary: {
    project: 'A small simulated banking API (Express, SQLite) with three seeded accounts: deposits, withdrawals and transfers, integer-paisa amounts and a double-entry ledger.',
    did: 'Wrote an 18-request Postman collection run with Newman (77 pm.test blocks), two SQL reconciliation scripts, and a GitHub Actions workflow that runs both.',
    result: '13 of 14 public CI runs succeeded. Run #2 failed on purpose, after one expected count was changed, to confirm that CI catches a failing assertion.',
  },
  asOf: { commit: 'eb2a0c9', date: '2026-12-02' },
  repo: { url: REPO_URL, label: 'Public repository on GitHub' },
  sections: [
    {
      id: 'money-model',
      heading: 'Integer paisa and the double-entry ledger',
      lead: [
        'Amounts are stored as whole paisa, never fractional rupees, to avoid floating-point rounding. Every operation writes a transaction and two ledger entries, one debit and one credit, in a single database transaction.',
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
        },
        {
          type: 'claims',
          items: [
            { heading: 'Whole numbers only', text: 'Each money endpoint rejects an amount that is not a positive integer, and the database enforces it too with INTEGER columns and a check that an entry is a DEBIT or CREDIT above zero.' },
                      ],
        },
      ],
    },
    {
      id: 'idempotency',
      heading: 'Idempotency',
      lead: [
        'A retried request must not move money twice. Every deposit, withdrawal and transfer needs an Idempotency-Key header. The same key with a different request returns 409; with the same request it returns the stored result.',
      ],
      blocks: [
        {
          type: 'coverage',
          title: 'What the collection tests, and what it does not',
          covered: {
            heading: 'Covered by the collection',
            items: [
              'The same key reused with a different payload on a deposit, a withdrawal and a transfer (requests 16 to 18). Each asserts a 409 status, the conflict error text and no balance in the response.',
            ],
          },
          notCovered: {
            heading: 'Not covered by the collection',
            items: [
              'Replay of the same key with the same payload. The README says this was verified manually; no record of that check is in the repository.',
              'Concurrent requests that share a key.',
            ],
          },
        },
      ],
    },
    {
      id: 'api-automation',
      heading: 'API automation',
      lead: [
        'The Postman collection holds 18 positive and negative requests whose scripts assert status codes, fields and business rules. Newman runs it.',
      ],
      blocks: [
        { type: 'project-facts', ids: ['fin-requests', 'fin-tests'] },
        {
          type: 'groups',
          title: 'The 18 requests by purpose',
          items: [
            { name: 'Reading accounts', requests: 3, pmTests: 14 },
            { name: 'Successful deposit and withdrawal', requests: 2, pmTests: 10 },
            { name: 'Failed withdrawal leaves the balance alone', requests: 3, pmTests: 11 },
            { name: 'Invalid amounts (zero, negative, decimal)', requests: 3, pmTests: 12 },
            { name: 'Transfers', requests: 4, pmTests: 18 },
            { name: 'Idempotency conflicts', requests: 3, pmTests: 12 },
          ],
        },
      ],
    },
    {
      id: 'reconciliation',
      heading: 'Reconciliation',
      lead: [
        'API responses cannot show that stored records agree with each other, so two SQL scripts check the database directly. A Node script runs both and fails CI when a check does not hold.',
      ],
      blocks: [
        {
          type: 'claims',
          items: [
            { heading: 'Transaction-level', text: 'Checks each transaction against its ledger entries: the expected number of entries, the right debit and credit accounts, and matching amounts.' },
            { heading: 'Account-level', text: 'Calculates each customer balance as total credits minus total debits and compares it with the stored balance. The bank counterparty is excluded.' },
            { heading: 'A deliberate one-paisa error', text: 'The README says a one-paisa discrepancy was introduced into one customer account on purpose, and that account-level reconciliation reported it while the transaction-level check did not.' },
          ],
        },
      ],
    },
    {
      id: 'ci-record',
      heading: 'The public CI record',
      lead: [
        'The workflow seeds an isolated test database, starts the API, runs Newman and reconciliation, and uploads the HTML report. It runs on pushes to main, pull requests and manual starts.',
      ],
      blocks: [
        {
          type: 'runs',
          title: 'Workflow runs',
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
          permalink: RUNS_URL,
          featured: [
            { n: 14, commit: 'eb2a0c9', date: '2026-12-02', result: 'success', heading: 'Run #14: the latest run, on the commit this page describes', text: 'Every step succeeded, including Newman and reconciliation.', permalink: `${REPO_URL}/actions/runs/46875401162` },
            { n: 2, commit: 'f309613', date: '2026-12-01', result: 'failure', heading: 'Run #2: a deliberate failure', text: 'One expected account count in the collection was changed from 3 to 4 to confirm that CI would catch a failing assertion. The Newman step failed, as intended.', permalink: `${REPO_URL}/actions/runs/46721441282` },
            { n: 3, commit: 'aff704b', date: '2026-12-01', result: 'success', heading: 'Run #3: the count restored, the run succeeded', text: 'The next commit restored the correct count and the run succeeded.', permalink: `${REPO_URL}/actions/runs/46722430092` },
          ],
        },
      ],
    },
  ],
  limitations: {
    heading: 'Limitations',
    items: [
      { text: 'The 18 requests and 77 pm.test blocks are static counts of what is written. A successful run shows that the Newman and reconciliation steps finished without failing; no executed assertion total is published, because the HTML report needs a GitHub sign-in to download.' },
      { text: 'Rollback of a failed multi-step write is implemented but not exercised: the collection never forces a failure part-way through a transaction.' },
      { text: 'The most recent code change, which tightened empty-body and missing-account validation, has no dedicated request in the collection. The run on that commit succeeded, which shows the existing checks were unaffected, not that the change is tested.' },
      { text: 'There is no authentication, no transaction-history endpoint and no concurrency, load or security testing. The data set is three seeded accounts.' },
      { text: 'Reconciliation checks that stored records agree with each other on a small seeded database. It does not prove a ledger is correct in general.' },
    ],
  },
};
