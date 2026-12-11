// Typed, validated site content (see schema.mjs).
import { contact } from './contact.mjs';
import { routes } from './routes.mjs';
import { cv } from './cv.mjs';
import { experience } from './experience.mjs';
import { pages } from './pages.mjs';
import { ragCaseStudy } from './case-studies/rag-qa-lab.mjs';
import { fintechCaseStudy } from './case-studies/fintech-ledger.mjs';
import { validateSite } from './schema.mjs';

export const site = validateSite({
  profile: {
    name: 'Saim Abdul Qudoos',
    location: 'Lahore, Pakistan',
    label: 'Saim Abdul Qudoos — Lahore, Pakistan',
    headline: 'Senior QA Engineer testing AI-powered products.',
    intro:
      'I test LLM-powered features and the systems around them: AI chat over maintenance records, document-grounded answers, access control and data integrity, with Playwright, Postman/Newman and SQL. Below are two independent projects built on synthetic data.',
    description:
      'Senior QA Engineer testing AI-powered products. 5+ years across AI-driven enterprise SaaS, government data platforms, and web and mobile applications.',
    // Career facts shown beside the headline: ids of the approved Experience figures.
    careerFactIds: ['years', 'rbac', 'users'],
  },
  routes,
  contact,
  projects: [
    {
      id: 'rag-qa-lab',
      routeId: 'rag-qa-lab',
      tier: 'flagship',
      title: 'RAG QA Lab',
      kicker: 'Independent project · synthetic data',
      description:
        'A question-answering service with BM25 retrieval, tenant- and role-based access control and a FastAPI interface, built to demonstrate QA engineering for RAG systems.',
      facts: [
        { id: 'rag-questions', value: '56', label: 'golden questions: 36 answerable and 20 probes' },
        { id: 'rag-split', value: '24 + 12', label: 'development and held-out questions' },
        { id: 'rag-injection', value: '4', label: 'prompt-injection cases: 2 direct and 2 indirect' },
        { id: 'rag-hit5', value: '33/36', label: 'answerable questions with useful evidence in the top five results (one recorded local run)' },
      ],
      homeFactId: 'rag-hit5',
      strips: [
        {
          id: 'dataset-composition',
          title: 'The 56 questions',
          summary: '56 questions: 32 answerable, 4 prompt-injection cases, 6 unanswerable probes, 6 cross-tenant probes, 4 role-denied probes and 4 role-bypass probes.',
          total: 56,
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
          parts: [
            { key: 'development', label: 'Development', count: 24, group: 'development' },
            { key: 'heldout', label: 'Held-out', count: 12, group: 'heldout' },
          ],
        },
      ],
      asOf: { commit: 'b3af7d7', date: '2026-12-10' },
    },
    {
      id: 'fintech-ledger',
      routeId: 'fintech-ledger',
      tier: 'supporting',
      title: 'FinTech Ledger',
      kicker: 'Independent project · simulated banking API',
      description:
        'A simulated banking API (Express, SQLite) for practising API automation: integer-paisa amounts, a double-entry ledger, idempotency keys and SQL reconciliation.',
      facts: [
        { id: 'fin-requests', value: '18', label: 'API requests' },
        { id: 'fin-tests', value: '77', label: 'pm.test blocks' },
        { id: 'fin-runs', value: '13/14', label: 'public CI runs succeeded; run #2 failed on purpose' },
      ],
      homeFactId: 'fin-runs',
      strips: [],
      asOf: { commit: 'eb2a0c9', date: '2026-12-02' },
    },
  ],
  roles: [
    {
      id: 'teamsolve', org: 'TeamSolve Pte Ltd', place: 'Singapore, remote', title: 'Senior Software QA Engineer', dates: 'Dec 2024 – present',
      summary: 'Knowledge Twin on the Twin Connect platform: testing the TwinConnect AI Chat, document-grounded answers, operational workflows, integrations and access control.',
    },
    {
      id: 'pdma', org: 'Provincial Disaster Management Authority (PDMA), Government of Punjab', place: 'Lahore', title: 'Software QA Engineer', dates: 'May 2023 – Dec 2024',
      summary: 'The MHVRA Survey App, a field data-collection platform feeding disaster-risk dashboards.',
    },
    {
      id: 'alliance', org: 'Alliance Tech', place: 'Lahore', title: 'Software QA Engineer', dates: 'Feb 2021 – Apr 2023',
      summary: 'Functional, regression, smoke and UAT cycles across web and mobile releases.',
    },
  ],
  cv,
  experience,
  caseStudies: { ragQaLab: ragCaseStudy, fintechLedger: fintechCaseStudy },
  pages,
});
