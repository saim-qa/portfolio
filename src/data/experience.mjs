// Experience page content, summarised from the CV and the author's own confirmed testing experience. Only five figures are
// published on this page (see `figures`); the schema rejects any other figure.
// TeamSolve's public product names are used exactly as follows: Knowledge Twin (the product), Twin Connect (the platform)
// and TwinConnect AI Chat (the AI chat feature). Product capabilities are described only as things the author tested,
// never as marketing claims or personal achievements.

export const experience = {
  intro: '5+ years in software QA across AI-driven enterprise SaaS, a government data platform, and web and mobile applications.',
  figures: [
    { id: 'years', value: '5+', label: 'years in software QA' },
    { id: 'team', value: '6', label: 'engineers in the QA team I work with at TeamSolve' },
    { id: 'rbac', value: '15+', label: 'RBAC roles tested at TeamSolve' },
    { id: 'devices', value: '12+', label: 'device and OS configurations the survey app was validated across at PDMA' },
    { id: 'users', value: '10K+', label: 'users of the disaster-risk dashboards fed by the PDMA survey app' },
  ],
  details: [
    {
      roleId: 'teamsolve',
      intro: 'Knowledge Twin is TeamSolve’s product, built on the Twin Connect platform. The TwinConnect AI Chat is its AI chat feature.',
      groups: [
        {
          heading: 'AI and knowledge-management QA',
          items: [
            'Functional and behavioural testing of the TwinConnect AI Chat over maintenance and operational records, checking generated answers for relevance, factual accuracy and consistency against the underlying records.',
            'Tested natural-language queries against operational data, and the AI-generated dashboard observations and alerts.',
            'Tested document-grounded responses in Chat Documents (DocAI): answers supported by the source documents, retrieved content relevant to the question, explicit source citations displayed with answers, and unsupported or invented details logged as hallucination defects.',
            'Designed prompt and scenario test sets: rephrased questions, ambiguous and incomplete inputs, and boundary and out-of-scope requests, comparing expected and actual behaviour.',
            'Validated AI-generated quality-check output against defined expected results for correctness, completeness and relevance, and re-tested after prompt or application changes.',
            'Regression testing of AI-powered features after application, prompt or model changes, comparing responses for repeatability.',
            'End-to-end AI integration flows (document upload and processing, retrieval and the generated response) across the frontend, AI application APIs and backend services, including failure handling and partial results.',
          ],
        },
        {
          heading: 'Enterprise operational workflows',
          items: [
            'Tested work-order workflows, inspections, daily rounds and preventive-maintenance scheduling.',
            'Tested GIS, maps and spatial asset tracking.',
            'Tested sampling, laboratory and compliance workflows, and digital forms with offline and mobile field capture.',
            'Tested audit logs, log books and activity history, Excel and PDF exports, and automated and scheduled reports.',
          ],
        },
        {
          heading: 'Integration and data-quality testing',
          items: [
            'Tested integrations with CMMS, SCADA, laboratory and other systems, and the dashboard integrations.',
            'Defined validation protocols for AI-generated output and AI pipeline data, covering completeness, format and consistency with source records.',
            'Validated data integrity with SQL across service boundaries, reconciling API responses against database state.',
          ],
        },
        {
          heading: 'Security, access control and automation',
          items: [
            'RBAC testing across 15+ roles against permission-boundary cases, extended to AI features so responses do not expose documents or records outside a user’s permissions.',
            'Tested tenant isolation, single sign-on (SSO) and multi-factor authentication (MFA).',
            'Built Playwright UI and Postman/Newman API automation frameworks in JavaScript, covering Workbench work-order workflows, Knowledge Manager, dashboard integrations and the APIs behind AI features, across Chromium, Firefox and WebKit.',
            'Integrated the automated suites into CI/CD pipelines as a pre-release quality gate.',
            'Reduced flaky tests through stable selectors and isolated test data, keeping the suite trusted as a release gate.',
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
      roleId: 'pdma',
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
      roleId: 'alliance',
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
    alsoNote: 'Also listed:',
    alsoListed: ['Cypress', 'Jira', 'TestRail', 'Azure DevOps', 'MongoDB'],
  },
  training: {
    courses: [
      { title: 'Neo4j & LLM Fundamentals', issuer: 'Neo4j GraphAcademy' },
      { title: 'Test Automation with Cypress' },
      { title: 'API Test Automation with Postman' },
      { title: 'Test Case Management with Testworthy' },
    ],
  },
  education: {
    entries: [
      { degree: 'MS, Remote Sensing & Geo Information Science', institution: 'Institute of Space Technology (IST), Islamabad', years: '2020 – 2023' },
      { degree: 'BS, Remote Sensing & GIS', institution: 'Government College University, Faisalabad', years: '2015 – 2019' },
    ],
  },
};
