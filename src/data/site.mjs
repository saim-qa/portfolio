// Typed, validated site content (see schema.mjs). Wording was reviewed and approved line by line.
import { contact } from './contact.mjs';
import { routes } from './routes.mjs';
import { cv } from './cv.mjs';
import { experience } from './experience.mjs';
import { quality } from './quality.mjs';
import { pages } from './pages.mjs';
import { caseCommon } from './case-studies/common.mjs';
import { ragCaseStudy } from './case-studies/rag-qa-lab.mjs';
import { fintechCaseStudy } from './case-studies/fintech-ledger.mjs';
import { validateSite } from './schema.mjs';

const CV = { class: 'cv', source: 'CV, TeamSolve role', basis: 'Stated on the CV; not independently shown here.' };
const RAG_DATA = { class: 'static', source: 'dataset/golden_questions.json v1.3.0, commit b3af7d7', basis: 'Counted from the dataset file.' };
const FIN_COLLECTION = { class: 'static', source: 'FinTech-Ledger.postman_collection.json, commit eb2a0c9', basis: 'Counted from the collection file.' };

export const site = validateSite({
  profile: {
    name: 'Saim Abdul Qudoos',
    location: 'Lahore, Pakistan',
    label: 'Saim Abdul Qudoos — Lahore, Pakistan',
    headline: 'Senior QA Engineer testing AI-powered products.',
    intro:
      'I test LLM-powered features and the systems around them: an AI chat over maintenance history, document-grounded answers, access control and data integrity, using Playwright, Postman/Newman and SQL. I have 5+ years in software QA across enterprise SaaS, government data platforms and web and mobile applications, and I currently work at TeamSolve. Below are two independent projects built on synthetic data: a RAG question-answering lab and a financial-transaction API, each documented with what it shows and what it does not.',
    description:
      'Senior QA Engineer testing AI-powered products. 5+ years across AI-driven enterprise SaaS, government data platforms, and web and mobile applications.',
    strip: 'TeamSolve · Senior Software QA Engineer · Dec 2024 – present',
  },
  routes,
  contact,
  // Hero evidence preview. Numbers, labels, sources and class come from the RAG project facts below,
  // so the hero cannot drift from the panel. Only the framing text lives here.
  preview: {
    label: 'RAG QA Lab · dataset counts',
    notice: 'These are dataset counts, not test execution results.',
    basis: 'Counted from the dataset files; these are not test-execution results.',
    linkText: 'Full breakdown, sources and limitation below ↓',
  },
  key: [
    { class: 'observed', meaning: 'Seen in a run I can point to.' },
    { class: 'static', meaning: 'Counted from the source files.' },
    { class: 'ci', meaning: 'Recorded by a public CI run.' },
    { class: 'cv', meaning: 'Stated on my CV; not independently shown here.' },
    { class: 'limit', meaning: 'Known gap, or not measured.' },
  ],
  capabilities: [
    {
      n: 1,
      heading: 'LLM answer validation against source records',
      pointers: [
        { scope: 'TeamSolve (CV)', text: 'Validating generated answers for relevance, accuracy and consistency against source data.', ...CV },
        {
          scope: 'RAG QA Lab',
          class: 'limit',
          text: 'The automated answer-path tests use a fake model; there is no real-model evaluation.',
          source: 'docs/rag_qa_lab_architecture.md and README, Known limitations, commit b3af7d7',
          basis: "The project's own documentation states it; the tests use a fake or mocked model.",
        },
      ],
    },
    {
      n: 2,
      heading: 'Document-grounded response testing',
      pointers: [
        { scope: 'TeamSolve (CV)', text: 'Checking that answers are supported by source documents and logging unsupported or invented details as hallucination defects.', ...CV },
        { scope: 'RAG QA Lab', text: '36 answerable questions, each with required facts and supporting passages.', ...RAG_DATA },
      ],
    },
    {
      n: 3,
      heading: 'Authorization boundaries and RBAC',
      pointers: [
        { scope: 'TeamSolve (CV)', text: 'RBAC testing across 15+ roles.', ...CV },
        { scope: 'RAG QA Lab', text: '14 access-control probes (6 cross-tenant, 4 role-denied, 4 role-bypass).', ...RAG_DATA },
      ],
    },
    {
      n: 4,
      heading: 'Data integrity and reconciliation',
      pointers: [
        { scope: 'TeamSolve (CV)', text: 'SQL reconciliation of API responses against database state.', ...CV },
        {
          scope: 'FinTech Ledger',
          class: 'static',
          text: 'Two SQL reconciliation scripts and a Node script that runs them.',
          source: 'ledger-reconciliation.sql, account-balance-reconciliation.sql and reconcile-ledger.js, commit eb2a0c9',
          basis: 'Counted from the files present in the repository.',
        },
      ],
    },
    {
      n: 5,
      heading: 'API automation',
      pointers: [
        { scope: 'TeamSolve (CV)', text: 'Playwright UI and Postman/Newman API automation in JavaScript.', ...CV },
        { scope: 'FinTech Ledger', text: 'A Postman collection of 18 requests and 77 pm.test blocks.', ...FIN_COLLECTION },
      ],
    },
  ],
  projects: [
    {
      id: 'rag-qa-lab',
      routeId: 'rag-qa-lab',
      tier: 'flagship',
      title: 'RAG QA Lab',
      kicker: 'Independent project · synthetic data',
      description:
        'A question-answering service with BM25 retrieval, tenant- and role-based document access control, a FastAPI interface and optional local answer generation through Ollama, built to demonstrate QA engineering for RAG systems.',
      facts: [
        {
          id: 'rag-questions',
          value: '56',
          label: 'golden questions: 36 answerable and 20 probes',
          class: 'static',
          source: 'dataset/golden_questions.json v1.3.0, commit b3af7d7',
          basis: 'Counted from the dataset file. A probe is a question the system should refuse or abstain on: 6 unanswerable, 6 cross-tenant, 4 role-denied, 4 role-bypass.',
        },
        {
          id: 'rag-split',
          value: '24 + 12',
          label: 'development and held-out questions',
          class: 'static',
          source: 'dataset/splits/heldout_split_v1.json, commit b3af7d7',
          basis: 'Counted from the split file: 6 held-out per tenant, probes outside the split. All answerable questions were inspected before the split was frozen on 2026-12-04.',
        },
        {
          id: 'rag-injection',
          value: '4',
          label: 'prompt-injection cases: 2 direct and 2 indirect',
          class: 'static',
          source: 'dataset/golden_questions.json v1.3.0, commit b3af7d7',
          basis: "Counted from the dataset's injection categories, within the 36 answerable questions.",
        },
      ],
      strips: [
        {
          id: 'dataset-composition',
          title: 'The 56 questions',
          summary: '56 questions: 32 answerable, 4 prompt-injection cases, 6 unanswerable probes, 6 cross-tenant probes, 4 role-denied probes and 4 role-bypass probes.',
          total: 56,
          class: 'static',
          source: 'dataset/golden_questions.json v1.3.0, commit b3af7d7',
          basis: 'Counted from the dataset file by category.',
          parts: [
            { key: 'answerable', label: 'Answerable', count: 32, group: 'answerable' },
            { key: 'injection', label: 'Prompt injection', count: 4, group: 'injection' },
            { key: 'unanswerable', label: 'Unanswerable', count: 6, group: 'probe' },
            { key: 'cross-tenant', label: 'Cross-tenant', count: 6, group: 'probe' },
            { key: 'role-denied', label: 'Role-denied', count: 4, group: 'probe' },
            { key: 'role-bypass', label: 'Role-bypass', count: 4, group: 'probe' },
          ],
        },
        {
          id: 'dataset-split',
          title: 'The 36 answerable questions',
          summary: 'The 36 answerable questions: 24 development and 12 held-out, 6 held-out per tenant.',
          total: 36,
          class: 'static',
          source: 'dataset/splits/heldout_split_v1.json, commit b3af7d7',
          basis: 'Counted from the split file.',
          parts: [
            { key: 'development', label: 'Development', count: 24, group: 'development' },
            { key: 'heldout', label: 'Held-out', count: 12, group: 'heldout' },
          ],
        },
      ],
      limit: {
        class: 'limit',
        text: "The automated answer-path tests use a fake or mocked model, and Ollama is never contacted. They check the structure and safety of the answer path, not whether a real model's answers are correct. A valid citation number shows only that a supplied passage was cited, not that it supports the answer.",
        source: 'docs/rag_qa_lab_architecture.md, commit b3af7d7; README, Known limitations',
        basis: "The project's own documentation states this; the tests use a FakeLLM or an HTTP mock transport.",
      },
      asOf: { commit: 'b3af7d7', date: '2026-12-10' },
    },
    {
      id: 'fintech-ledger',
      routeId: 'fintech-ledger',
      tier: 'supporting',
      title: 'FinTech Ledger',
      kicker: 'Independent project · simulated banking API',
      description:
        'A simulated banking API (Express, SQLite) for practising API automation and transaction checks: integer-paisa amounts, a double-entry ledger, idempotency keys and SQL reconciliation scripts.',
      facts: [
        {
          id: 'fin-requests',
          value: '18',
          label: 'API requests',
          class: 'static',
          source: 'FinTech-Ledger.postman_collection.json, commit eb2a0c9',
          basis: 'Counted from the collection file.',
        },
        {
          id: 'fin-tests',
          value: '77',
          label: 'pm.test blocks',
          class: 'static',
          source: 'FinTech-Ledger.postman_collection.json, commit eb2a0c9',
          basis: "Counted statically: assertions written in the collection's test scripts.",
        },
      ],
      strips: [],
      limit: {
        class: 'limit',
        text: 'Not measured here: these are counts of what is written, not of runs or passes. No execution results are claimed on this page.',
        source: 'This page',
        basis: 'No run records are cited, so none are claimed.',
      },
      asOf: { commit: 'eb2a0c9', date: '2026-12-02' },
    },
  ],
  roles: [
    {
      id: 'teamsolve', org: 'TeamSolve Pte Ltd', place: 'Singapore, remote', title: 'Senior Software QA Engineer', dates: 'Dec 2024 – present',
      summary: 'AI-driven enterprise SaaS: testing an AI chat, document-grounded answers and the APIs behind them.',
      ...CV,
    },
    {
      id: 'pdma', org: 'Provincial Disaster Management Authority (PDMA), Government of Punjab', place: 'Lahore', title: 'Software QA Engineer', dates: 'May 2023 – Dec 2024',
      summary: 'The MHVRA Survey App, a field data-collection platform feeding disaster-risk dashboards.',
      class: 'cv', source: 'CV, PDMA role', basis: 'Stated on the CV; not independently shown here.',
    },
    {
      id: 'alliance', org: 'Alliance Tech', place: 'Lahore', title: 'Software QA Engineer', dates: 'Feb 2021 – Apr 2023',
      summary: 'Functional, regression, smoke and UAT cycles across web and mobile releases.',
      class: 'cv', source: 'CV, Alliance Tech role', basis: 'Stated on the CV; not independently shown here.',
    },
  ],
  cv,
  experience,
  quality,
  caseStudies: { common: caseCommon, ragQaLab: ragCaseStudy, fintechLedger: fintechCaseStudy },
  pages,
  qualityNote: { text: 'The repository includes automated accessibility, link and privacy checks.', routeId: 'site-quality' },
});
