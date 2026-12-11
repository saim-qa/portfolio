// Experience page content. Every item is summarised from the CV (class "cv"; evidence stated once per role); nothing here is independently
// shown by a repository. Only five figures are published on this page (see `figures`); the schema
// rejects any other figure. Employer product names are generalised in this text.
const TS = { class: 'cv', source: 'CV, TeamSolve role', basis: 'Summarised and condensed from the CV’s description of this role; not independently shown here.' };
const PDMA = { class: 'cv', source: 'CV, PDMA role', basis: 'Summarised and condensed from the CV’s description of this role; not independently shown here.' };
const ALL = { class: 'cv', source: 'CV, Alliance Tech role', basis: 'Summarised and condensed from the CV’s description of this role; not independently shown here.' };

export const experience = {
  intro: 'Three roles across AI-driven enterprise SaaS, a government data platform, and web and mobile applications. This page summarises and condenses the responsibilities and skills described on my CV. The figures are self-reported and have not been independently verified.',
  figures: [
    { id: 'years', value: '5+', label: 'years in software QA', class: 'cv', source: 'CV, Professional summary and role dates', basis: 'Self-reported; consistent with continuous role dates from Feb 2021 to the present.' },
    { id: 'team', value: '6', label: 'engineers in the QA team I work with at TeamSolve', class: 'cv', source: 'CV, TeamSolve role', basis: 'Self-reported team size. It describes the team I work with, not a management role.' },
    { id: 'rbac', value: '15+', label: 'RBAC roles tested at TeamSolve', class: 'cv', source: 'CV, TeamSolve role', basis: 'Self-reported; the CV does not state the period or scope.' },
    { id: 'devices', value: '12+', label: 'device and OS configurations the survey app was validated across at PDMA', class: 'cv', source: 'CV, PDMA role', basis: 'Self-reported; the CV does not list the configurations.' },
    { id: 'users', value: '10K+', label: 'users of the disaster-risk dashboards fed by the PDMA survey app', class: 'cv', source: 'CV, PDMA role', basis: 'Self-reported; the CV does not state where the user figure comes from.' },
  ],
  details: [
    {
      roleId: 'teamsolve', ...TS,
      groups: [
        {
          heading: 'AI feature quality',
          items: [
            'Functional and behavioural testing of an AI chat over maintenance and operational records, checking generated answers for relevance, factual accuracy and consistency against the underlying records.',
            'Testing document-grounded responses: answers supported by the source documents, retrieved content relevant to the question, and unsupported or invented details logged as hallucination defects.',
            'Designing prompt and scenario test sets: rephrased questions, ambiguous and incomplete inputs, and boundary and out-of-scope requests, comparing expected and actual behaviour.',
            'Validating AI-generated quality-check output against defined expected results for correctness, completeness and relevance, and re-testing after prompt or application changes.',
            'Regression testing of AI-powered features after application, prompt or model changes, comparing responses for repeatability.',
            'End-to-end AI integration flows (document upload and processing, retrieval and the generated response) across the frontend, AI application APIs and backend services, including failure handling and partial results.',
          ],
        },
        {
          heading: 'Automation and delivery',
          items: [
            'Built Playwright UI and Postman/Newman API automation frameworks in JavaScript, covering work-order workflows, a knowledge-management module, dashboard integrations and the APIs behind AI features, across Chromium, Firefox and WebKit.',
            'Integrated the automated suites into CI/CD pipelines as a pre-release quality gate.',
            'Reduced flaky tests through stable selectors and isolated test data, keeping the suite trusted as a release gate.',
          ],
        },
        {
          heading: 'Data and access control',
          items: [
            'Defined validation protocols for AI-generated output and AI pipeline data, covering completeness, format and consistency with source records.',
            'Validated data integrity with SQL across service boundaries, reconciling API responses against database state.',
            'RBAC testing across 15+ roles against permission-boundary cases, extended to AI features so responses do not expose documents or records outside a user’s permissions.',
          ],
        },
        {
          heading: 'Ownership and collaboration',
          items: [
            'Work with a QA team of 6 engineers and own quality strategy for AI-driven SaaS platforms, applying risk-based coverage to AI features and core enterprise workflows.',
            'Mentor engineers on framework patterns and enforce code review standards.',
            'Represent QA on the engineering steering committee, defining testing standards and release quality gates for AI-powered and conventional features.',
          ],
        },
      ],
    },
    {
      roleId: 'pdma', ...PDMA,
      groups: [
        {
          heading: 'Scope and responsibilities',
          items: [
            'Owned end-to-end QA for the MHVRA Survey App, a field data-collection platform feeding disaster-risk dashboards used by 10K+ users, validated across 12+ device and OS configurations.',
            'Automated validation of survey-to-dashboard data flows.',
            'Validated structured survey submissions for completeness and consistency: required fields, value ranges, formats, and missing or malformed entries.',
            'Tested synchronisation of field submissions into the central database, verifying that records arrived complete, unaltered and without duplication across devices and network conditions.',
            'Reconciled source survey records against dashboard totals and reports, tracing mismatches to the processing or reporting layer.',
            'Triaged critical defects to closure with engineering and field teams.',
            'Built the authority’s first QA documentation set: test plans, coverage matrices and defect workflows.',
          ],
        },
      ],
    },
    {
      roleId: 'alliance', ...ALL,
      groups: [
        {
          heading: 'Scope and responsibilities',
          items: [
            'Executed functional, regression, smoke and UAT cycles across web and mobile releases.',
            'Wrote test cases from requirements using boundary value analysis and equivalence partitioning, maintaining traceability to acceptance criteria.',
            'Established Selenium-based automation from zero across web and mobile applications.',
            'Logged and verified defects, working directly with developers on reproduction and root-cause analysis.',
            'Performed OWASP-aligned security testing and JMeter load testing, identifying vulnerabilities and performance bottlenecks before release.',
            'Partnered with developers and product to reproduce, prioritise and verify defects through release.',
          ],
        },
      ],
    },
  ],
  skills: {
    class: 'cv',
    source: 'CV, Professional experience and Technical skills',
    basis: 'A skill is shown against a role only where the CV ties it to that role.',
    rows: [
      { skill: 'Playwright and JavaScript, across Chromium, Firefox and WebKit', roleIds: ['teamsolve'] },
      { skill: 'Postman and Newman API automation', roleIds: ['teamsolve'] },
      { skill: 'SQL validation of API responses against database state', roleIds: ['teamsolve'] },
      { skill: 'RBAC and access-control testing', roleIds: ['teamsolve'] },
      { skill: 'CI/CD quality gates', roleIds: ['teamsolve'] },
      { skill: 'Data reconciliation', roleIds: ['teamsolve', 'pdma'] },
      { skill: 'Defect triage and verification', roleIds: ['pdma', 'alliance'] },
      { skill: 'Selenium automation', roleIds: ['alliance'] },
      { skill: 'JMeter load testing and OWASP-aligned security testing', roleIds: ['alliance'] },
      { skill: 'Boundary value analysis and equivalence partitioning', roleIds: ['alliance'] },
    ],
    alsoNote: 'Also listed in the CV’s skills section, not tied to a role here:',
    alsoListed: ['Cypress', 'Jira', 'TestRail', 'Azure DevOps', 'MongoDB'],
  },
  training: {
    class: 'cv',
    source: 'CV, Training & Certifications',
    basis: 'Course titles as listed on the CV. No dates, scores or credentials are claimed here.',
    courses: [
      { title: 'Neo4j & LLM Fundamentals', issuer: 'Neo4j GraphAcademy' },
      { title: 'Test Automation with Cypress' },
      { title: 'API Test Automation with Postman' },
      { title: 'Test Case Management with Testworthy' },
    ],
  },
  education: {
    class: 'cv',
    source: 'CV, Education',
    basis: 'Stated on the CV; not independently shown here.',
    entries: [
      { degree: 'MS, Remote Sensing & Geo Information Science', institution: 'Institute of Space Technology (IST), Islamabad', years: '2020 – 2023' },
      { degree: 'BS, Remote Sensing & GIS', institution: 'Government College University, Faisalabad', years: '2015 – 2019' },
    ],
  },
};
