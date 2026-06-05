// ─── Personal ────────────────────────────────────────────────────
export const personal = {
  name: "Saim Abdul Qudoos",
  tagline: "Senior QA Engineer",
  subtitles: [
    "Automation Specialist",
    "API Testing Expert",
    "CI/CD Advocate",
    "Enterprise QA Lead",
  ],
  location: "Lahore, Pakistan",
  phone: "+92 333 1645419",
  email: "aqsaim.ist@gmail.com",
  linkedin: "https://www.linkedin.com/in/saim-abdul-qudoos-696340250",
  github: "https://github.com/saimabdulqudoos",
  cvPath: "/cv.pdf",
} as const;

// ─── Summary ─────────────────────────────────────────────────────
export const summary =
  "Senior QA Engineer with 5+ years of experience delivering enterprise SaaS, AI-driven platforms, and large-scale government systems. Strong expertise in test automation, API validation, RBAC/security testing, and CI/CD integration.";

// ─── Stats ───────────────────────────────────────────────────────
export const stats = [
  {
    value: 35,
    suffix: "%",
    label: "Defect Reduction",
    detail: "Production releases",
  },
  {
    value: 70,
    suffix: "%",
    label: "Faster Regression",
    detail: "8h → 2.5h via automation",
  },
  {
    value: 82,
    suffix: "%",
    label: "Automation Coverage",
    detail: "End-to-end test suite",
  },
  {
    value: 99.8,
    suffix: "%",
    label: "Data Integrity",
    detail: "Across 500K+ records",
  },
  {
    value: 90,
    suffix: "+",
    label: "Days Zero Bugs",
    detail: "Critical production bugs",
  },
  {
    value: 5,
    suffix: "+",
    label: "Years Experience",
    detail: "Enterprise QA engineering",
  },
] as const;

export type Stat = (typeof stats)[number];

// ─── Experience ──────────────────────────────────────────────────
export const experience = [
  {
    title: "Senior Software QA Engineer",
    company: "TeamSolve Pte Ltd",
    location: "Singapore (Remote)",
    period: "Dec 2024 – Present",
    current: true,
    bullets: [
      "Lead QA for AI-driven SaaS platforms — reduced production defects by 35%",
      "Steering Committee member shaping QA standards and technical roadmap",
      "Designed Cypress & Postman automation frameworks, cutting regression from 8h → 2.5h (70%)",
      "Led RBAC testing across 15+ roles, identifying 50+ security vulnerabilities pre-release",
      "Established AI data validation protocols ensuring 99.8% integrity across 500K+ records",
      "CI/CD pipeline integration enabling 90+ days of zero critical production bugs",
      "Mentored junior engineers, scaling automation coverage from 55% → 82%",
    ],
  },
  {
    title: "Software QA Engineer",
    company: "Provincial Disaster Management Authority (PDMA)",
    location: "Lahore, Pakistan",
    period: "May 2023 – Dec 2024",
    current: false,
    bullets: [
      "Led end-to-end testing of MHVRA Survey App across 12+ device configurations",
      "Designed and executed 200+ test cases for dashboards serving 10,000+ users",
      "Automated data validation workflows reducing discrepancies from 8% to 0.5%",
      "Resolved 120+ critical defects collaborating with cross-functional teams",
      "Achieved 99.7% uptime during peak disaster response operations",
      "Built QA documentation that reduced engineer onboarding time by 50%",
    ],
  },
  {
    title: "Software QA Engineer",
    company: "Alliance Tech",
    location: "Lahore, Pakistan",
    period: "Feb 2021 – Apr 2023",
    current: false,
    bullets: [
      "Executed functional testing across 8+ web and mobile applications",
      "Identified and verified 300+ defects with a 95% fix confirmation rate",
      "Conducted OWASP-aligned security testing — uncovered 25+ critical vulnerabilities",
      "Performed load and performance testing, improving response times by 35%",
      "Built Selenium automation foundation achieving 40% regression coverage",
      "Partnered with UX teams to improve measured user satisfaction by 28%",
    ],
  },
] as const;

export type Experience = (typeof experience)[number];

// ─── Skills ──────────────────────────────────────────────────────
export const skills = [
  {
    category: "Testing Types",
    icon: "CheckCircle2",
    items: [
      "Manual Testing",
      "Test Automation",
      "API Testing",
      "Performance Testing",
      "Security Testing",
      "AI Validation",
    ],
  },
  {
    category: "Automation Tools",
    icon: "Zap",
    items: ["Cypress", "Selenium WebDriver", "Postman", "Newman"],
  },
  {
    category: "CI/CD & DevOps",
    icon: "GitBranch",
    items: ["Git", "GitHub", "GitLab", "Jenkins", "Azure DevOps"],
  },
  {
    category: "Test Management",
    icon: "ClipboardList",
    items: ["Jira", "TestRail", "BrowserStack", "Sauce Labs", "JMeter"],
  },
  {
    category: "Databases",
    icon: "Database",
    items: ["MySQL", "PostgreSQL", "MongoDB"],
  },
  {
    category: "Specialisations",
    icon: "Shield",
    items: [
      "RBAC Testing",
      "Data Integrity Validation",
      "Test Strategy",
      "Agile / Scrum",
    ],
  },
] as const;

export type SkillGroup = (typeof skills)[number];

// ─── Certifications ──────────────────────────────────────────────
export const certifications = [
  {
    name: "Test Automation with Cypress",
    issuer: "Cypress.io",
    year: "2023",
    description:
      "Mastered CSS locators, Page Object Model, dynamic elements, async operations, custom commands, and API functional testing.",
  },
  {
    name: "API Test Automation with Postman",
    issuer: "Postman",
    year: "2022",
    description:
      "Advanced API testing: complex queries, automated test scripting, environment management, functional, integration & performance validation.",
  },
  {
    name: "Neo4j & LLM Fundamentals",
    issuer: "Graph Academy",
    year: "2024",
    description:
      "RAG techniques with Neo4j vector and full-text indexes. Langchain chains, agents, and tools for AI-driven data retrieval.",
  },
  {
    name: "Test Case Management",
    issuer: "Testworthy",
    year: "2022",
    description:
      "Comprehensive test plan design, requirement traceability, risk assessment, and structured QA documentation for enterprise projects.",
  },
] as const;

export type Certification = (typeof certifications)[number];

// ─── Education ───────────────────────────────────────────────────
export const education = [
  {
    degree: "MS, Remote Sensing & Geo Information Science",
    institution: "Institute of Space Technology (IST)",
    location: "Islamabad, Pakistan",
    period: "2020 – 2023",
  },
  {
    degree: "BS, Remote Sensing & GIS",
    institution: "Government College University",
    location: "Faisalabad, Pakistan",
    period: "2015 – 2019",
  },
] as const;

export type Education = (typeof education)[number];
