// Build-time schema for all site content. If any rule fails, `astro build` fails.
// The schema protects accuracy, not presentation: counts must agree with each other, routes must exist,
// the Experience page may publish only the five approved figures, and banned claims cannot appear.
import { z } from 'astro/zod';

const text = z.string().trim().min(1);
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'expected YYYY-MM-DD');
const commit = z.string().regex(/^[0-9a-f]{7}$/, 'expected a 7-character lowercase commit id');
// Links to public CI runs only ever point at GitHub.
const githubUrl = z.url().startsWith('https://github.com/');

export const factSchema = z.object({ id: text, value: text, label: text }).strict();

export const limitSchema = z.object({ text }).strict();

const partSchema = z.object({ key: text, label: text, count: z.number().int().positive(), group: z.enum(['answerable', 'injection', 'probe', 'development', 'heldout']) }).strict();

/** A proportional strip: parts must add up to the declared total. */
export const stripSchema = z
  .object({ id: text, title: text, summary: text, total: z.number().int().positive(), parts: z.array(partSchema).min(2) })
  .strict()
  .superRefine((s, ctx) => {
    const sum = s.parts.reduce((a, p) => a + p.count, 0);
    if (sum !== s.total) ctx.addIssue({ code: 'custom', message: `strip "${s.id}" parts add up to ${sum}, not ${s.total}`, path: ['parts'] });
  });

export const projectSchema = z
  .object({
    id: z.enum(['rag-qa-lab', 'fintech-ledger']),
    routeId: text,
    tier: z.enum(['flagship', 'supporting']),
    title: text,
    kicker: text,
    description: text,
    facts: z.array(factSchema).min(1),
    strips: z.array(stripSchema).default([]),
    homeFactId: text,
    asOf: z.object({ commit, date: isoDate }).strict(),
  })
  .strict();

export const roleSchema = z
  .object({ id: text, org: text, place: text, title: text, dates: text, summary: text })
  .strict();

export const routeSchema = z.object({ id: text, label: text, href: z.string().regex(/^\/[a-z0-9\-\/]*$/), navHref: z.string().regex(/^\/[a-z0-9\-\/.]+$/).optional(), built: z.boolean() }).strict();

export const contactSchema = z
  .object({
    email: z.email(),
    phoneDisplay: text,
    phoneHref: z.string().regex(/^\+\d{10,15}$/),
    linkedin: z.string().regex(/^https:\/\/www\.linkedin\.com\/in\/[A-Za-z0-9\-]+$/),
    github: z.literal('https://github.com/saim-qa'),
  })
  .strict();

// ---- inner pages ----
const pageMetaSchema = z.object({ title: text, description: text, h1: text, lede: text.optional() }).strict();

/** The only figures the Experience page may publish (all stated on the CV). */
export const EXPERIENCE_FIGURE_IDS = ['years', 'team', 'rbac', 'devices', 'users'];

const groupSchema = z.object({ heading: text, items: z.array(text).min(1) }).strict();

export const experienceSchema = z
  .object({
    intro: text,
    figures: z.array(factSchema).length(5),
    details: z.array(z.object({ roleId: text, intro: text.optional(), groups: z.array(groupSchema).min(1) }).strict()).length(3),
    skills: z
      .object({
        rows: z.array(z.object({ skill: text, roleIds: z.array(text).min(1) }).strict()).min(1),
        alsoNote: text,
        alsoListed: z.array(text).min(1),
      })
      .strict(),
    training: z.object({ courses: z.array(z.object({ title: text, issuer: text.optional() }).strict()).length(4) }).strict(),
    education: z.object({ entries: z.array(z.object({ degree: text, institution: text, years: text }).strict()).min(1) }).strict(),
  })
  .strict();

/** The published CV is the original, pinned by SHA-256 so the wrong file cannot ship unnoticed. */
export const cvSchema = z
  .object({
    path: z.literal('/cv.pdf'),
    file: z.literal('cv.pdf'),
    sha256: z.string().regex(/^[0-9a-f]{64}$/, 'expected a lowercase 64-character SHA-256'),
    bytes: z.number().int().positive(),
    pages: z.number().int().positive(),
  })
  .strict();

// ---- Case studies ----
// A case study is a list of sections made of a few block types. Counts that also appear on Home are referenced by id,
// never retyped, so the two cannot drift.
const claimItem = z.object({ heading: text.optional(), text }).strict();
const figureItem = z.object({ id: text, value: text, label: text }).strict();
const ciResult = z.enum(['success', 'failure']);
const caseBlock = z.discriminatedUnion('type', [
  z.object({ type: z.literal('claims'), items: z.array(claimItem).min(1) }).strict(),
  z.object({ type: z.literal('project-facts'), ids: z.array(text).min(1) }).strict(),
  z.object({ type: z.literal('strip'), ref: text }).strict(),
  z.object({ type: z.literal('figures'), items: z.array(figureItem).min(1) }).strict(),
  z.object({ type: z.literal('note'), heading: text, text }).strict(),
  z.object({
    type: z.literal('pipeline'), title: text,
    steps: z.array(z.object({ n: text, name: text, detail: text, codes: z.string(), boundary: text.optional() }).strict()).min(3),
  }).strict(),
  z.object({
    type: z.literal('coverage'), title: text,
    covered: z.object({ heading: text, items: z.array(text).min(1) }).strict(),
    notCovered: z.object({ heading: text, items: z.array(text).min(1) }).strict(),
  }).strict(),
  z.object({
    type: z.literal('groups'), title: text,
    items: z.array(z.object({ name: text, requests: z.number().int().positive(), pmTests: z.number().int().positive() }).strict()).min(2),
  }).strict(),
  z.object({
    type: z.literal('ledger'), title: text, caption: text,
    rows: z.array(z.object({ account: text, entry: z.enum(['DEBIT', 'CREDIT']), paisa: z.string().regex(/^\d{1,3}(,\d{3})*$/) }).strict()).length(2),
  }).strict(),
  z.object({
    type: z.literal('runs'), title: text, checked: isoDate, summary: text, permalink: githubUrl,
    runs: z.array(z.object({ n: z.number().int().positive(), commit, result: ciResult }).strict()).min(1),
    featured: z.array(z.object({ n: z.number().int().positive(), commit, date: isoDate, result: ciResult, heading: text, text, permalink: githubUrl }).strict()).min(1),
  }).strict(),
]);
const caseSection = z.object({ id: z.string().regex(/^[a-z][a-z0-9-]*$/), heading: text, lead: z.array(text).min(1), blocks: z.array(caseBlock).min(1) }).strict();
const caseStudySchema = z
  .object({
    id: z.enum(['rag-qa-lab', 'fintech-ledger']),
    routeId: text,
    title: text,
    description: text,
    h1: text,
    kicker: text,
    summary: z.object({ project: text, did: text, result: text }).strict(),
    asOf: z.object({ commit, date: isoDate }).strict(),
    scope: text.optional(),
    repo: z.object({ url: z.literal('https://github.com/saim-qa/fintech-transaction-qa'), label: text }).strict().optional(),
    sections: z.array(caseSection).min(4),
    limitations: z.object({ heading: text, items: z.array(limitSchema).min(3) }).strict(),
  })
  .strict();

export const siteSchema = z
  .object({
    profile: z.object({ name: text, location: text, label: text, headline: text, intro: text, description: text, careerFactIds: z.array(text).length(3) }).strict(),
    routes: z.array(routeSchema).min(1),
    contact: contactSchema,
    projects: z.array(projectSchema).length(2),
    roles: z.array(roleSchema).length(3),
    cv: cvSchema,
    experience: experienceSchema,
    caseStudies: z.object({ ragQaLab: caseStudySchema, fintechLedger: caseStudySchema }).strict(),
    pages: z.object({
      experience: pageMetaSchema,
      cv: pageMetaSchema.safeExtend({ downloadLabel: text }),
      contact: pageMetaSchema,
      notFound: pageMetaSchema.safeExtend({ homeLabel: text, othersLabel: text }),
    }).strict(),
  })
  .strict()
  .superRefine((s, ctx) => {
    const add = (message, path) => ctx.addIssue({ code: 'custom', message, path });
    const routeIds = new Set(s.routes.map((r) => r.id));
    if (routeIds.size !== s.routes.length) add('duplicate route ids', ['routes']);
    s.projects.forEach((p, i) => {
      if (!routeIds.has(p.routeId)) add(`project route "${p.routeId}" is not in the route registry`, ['projects', i, 'routeId']);
    });
    s.projects.forEach((p, i) => { if (!p.facts.some((f) => f.id === p.homeFactId)) add(`home fact "${p.homeFactId}" is not one of the project's facts`, ['projects', i, 'homeFactId']); });
    if (s.projects[0]?.id !== 'rag-qa-lab' || s.projects[0]?.tier !== 'flagship') add('the first project must be the RAG QA Lab flagship', ['projects', 0]);
    if (s.projects[1]?.id !== 'fintech-ledger' || s.projects[1]?.tier !== 'supporting') add('the second project must be the FinTech Ledger supporting project', ['projects', 1]);
    // Experience page: exactly the five approved figures; every detail maps to a real role.
    const figIds = s.experience.figures.map((f) => f.id);
    if (JSON.stringify([...figIds].sort()) !== JSON.stringify([...EXPERIENCE_FIGURE_IDS].sort())) add('the Experience page may publish only the five approved figures: ' + EXPERIENCE_FIGURE_IDS.join(', '), ['experience', 'figures']);
    s.profile.careerFactIds.forEach((id, i) => { if (!figIds.includes(id)) add('career fact "' + id + '" is not one of the approved Experience figures', ['profile', 'careerFactIds', i]); });
    const roleIds = new Set(s.roles.map((r) => r.id));
    s.experience.details.forEach((d, i) => { if (!roleIds.has(d.roleId)) add('experience detail for unknown role "' + d.roleId + '"', ['experience', 'details', i, 'roleId']); });
    if (new Set(s.experience.details.map((d) => d.roleId)).size !== roleIds.size) add('experience details must cover each role exactly once', ['experience', 'details']);
    s.experience.skills.rows.forEach((r, i) => r.roleIds.forEach((id) => { if (!roleIds.has(id)) add('skill "' + r.skill + '" names unknown role "' + id + '"', ['experience', 'skills', 'rows', i]); }));
    // Training: only Neo4j GraphAcademy may be named as an issuer; the other courses are listed by title only.
    s.experience.training.courses.forEach((c, i) => { if (c.issuer !== undefined && c.issuer !== 'Neo4j GraphAcademy') add('only Neo4j GraphAcademy may be named as a course issuer', ['experience', 'training', 'courses', i, 'issuer']); });
    // The route registry must contain the pages the data describes.
    for (const id of ['experience', 'cv', 'contact']) if (!routeIds.has(id)) add('route "' + id + '" is missing from the registry', ['routes']);
    // Case studies: each agrees with its project summary and references real ids.
    const studies = [['ragQaLab', 'rag-qa-lab', 0], ['fintechLedger', 'fintech-ledger', 1]];
    for (const [key, id, idx] of studies) {
      const cs = s.caseStudies[key];
      const proj = s.projects[idx];
      const at = (...p) => ['caseStudies', key, ...p];
      if (cs.id !== id || cs.routeId !== id) add('case study "' + key + '" must be for ' + id, at('id'));
      if (!routeIds.has(cs.routeId)) add('case-study route is not in the route registry', at('routeId'));
      if (proj && (cs.asOf.commit !== proj.asOf.commit || cs.asOf.date !== proj.asOf.date)) add('case-study as-of commit and date must match the project summary on Home', at('asOf'));
      const ids = cs.sections.map((x) => x.id);
      if (new Set(ids).size !== ids.length) add('duplicate section ids', at('sections'));
      cs.sections.forEach((sec, si) => sec.blocks.forEach((b, bi) => {
        const p = at('sections', si, 'blocks', bi);
        if (b.type === 'project-facts') b.ids.forEach((fid, ii) => { if (!proj?.facts.some((f) => f.id === fid)) add('project fact "' + fid + '" does not exist', [...p, 'ids', ii]); });
        if (b.type === 'strip' && !proj?.strips.some((x) => x.id === b.ref)) add('strip "' + b.ref + '" does not exist', [...p, 'ref']);
        if (b.type === 'runs') {
          const fails = b.runs.filter((r) => r.result === 'failure').length;
          if (!b.runs.every((r, i, a) => i === 0 || r.n === a[i - 1].n + 1)) add('run numbers must be consecutive', [...p, 'runs']);
          b.featured.forEach((f, fi) => {
            const r = b.runs.find((x) => x.n === f.n);
            if (!r || r.commit !== f.commit || r.result !== f.result) add('a featured run must match its entry in the run list', [...p, 'featured', fi]);
          });
          const rf = proj?.facts.find((f) => f.id === 'fin-runs');
          if (rf && rf.value !== (b.runs.length - fails) + '/' + b.runs.length) add('the home run fact "' + rf.value + '" must match the run list', [...p, 'runs']);
          if (!b.summary.startsWith(String(b.runs.length - fails) + ' runs succeeded and ' + fails + ' failed')) add('the run summary must state the counts in the run list', [...p, 'summary']);
        }
      }));
      // Only FinTech Ledger has a public CI record; RAG QA Lab's repository is private and has none.
      const hasRuns = cs.sections.some((sec) => sec.blocks.some((b) => b.type === 'runs'));
      if (key === 'ragQaLab' && hasRuns) add('the RAG QA Lab case study has no public CI record and may not show CI runs', at());
      if (key === 'ragQaLab' && cs.repo) add('the RAG QA Lab repository is not public and may not be linked', at('repo'));
      if (key === 'fintechLedger' && !cs.repo) add('the FinTech Ledger case study links its public repository', at('repo'));
    }
    // The FinTech request groups must add up to the headline static counts.
    const fin = s.projects[1];
    const groupsBlock = s.caseStudies.fintechLedger.sections.flatMap((x) => x.blocks).find((b) => b.type === 'groups');
    if (groupsBlock && fin) {
      const reqs = groupsBlock.items.reduce((a, g) => a + g.requests, 0);
      const tests = groupsBlock.items.reduce((a, g) => a + g.pmTests, 0);
      if (String(reqs) !== fin.facts.find((f) => f.id === 'fin-requests')?.value) add('request groups add up to ' + reqs + ', not the headline request count', ['caseStudies', 'fintechLedger', 'sections']);
      if (String(tests) !== fin.facts.find((f) => f.id === 'fin-tests')?.value) add('pm.test counts add up to ' + tests + ', not the headline pm.test count', ['caseStudies', 'fintechLedger', 'sections']);
    }
    // A strip's total must agree with the headline fact it illustrates.
    const rag = s.projects[0];
    const total = rag?.strips.find((x) => x.id === 'dataset-composition')?.total;
    const q = rag?.facts.find((f) => f.id === 'rag-questions');
    if (total !== undefined && q && !q.value.startsWith(String(total))) add('headline question count does not match the composition strip total', ['projects', 0, 'facts']);
  });

// ---- Content bans applied to every string in the site data ----
// Each is a claim or link that is not allowed on the site. See README, "Content rules".
export const BANNED_TEXT = [
  { name: '"unseen" applied to the held-out split', re: /unseen/i },
  { name: 'the 817-test claim (needs a saved runner log first)', re: /\b817\b/ },
  { name: 'Python outside a project stack (not a general skill)', re: /\bpython\b/i },
  { name: 'a link to the RAG repository (it is private)', re: /github\.com\/saim-qa\/[A-Za-z0-9_.\-]*rag/i },
  { name: 'unsupported/excluded claim', re: /99\.[78]|500\s?K\+|200\+\s*test cases?|\b95\s?%|15\s+Postman/i },
  { name: 'an "open to opportunities" call to action', re: /open to (work|opportunit)/i },
  { name: 'an accessibility-standard compliance claim', re: /WCAG(?:\s*\d+(?:\.\d+)*)?[^.]{0,60}(complian|conform|\bAA\b)|(complian|conform)[^.]{0,40}WCAG/i },
  { name: 'a CI result claim (CI results are shown only as links to public runs)', re: /\bCI\s+(passing|passed|green|badge)|\bbuild\s+(passing|badge)|passing\s+in\s+CI/i },
];

export function collectStrings(value, out = [], path = '') {
  if (typeof value === 'string') out.push({ path, value });
  else if (Array.isArray(value)) value.forEach((v, i) => collectStrings(v, out, `${path}[${i}]`));
  else if (value && typeof value === 'object') for (const [k, v] of Object.entries(value)) collectStrings(v, out, path ? `${path}.${k}` : k);
  return out;
}

/** @typedef {z.infer<typeof siteSchema>} Site */
/** @typedef {z.infer<typeof factSchema>} Fact */
/** @typedef {z.infer<typeof stripSchema>} StripData */

/**
 * Validates and returns the data, or throws an Error listing every problem.
 * @param {unknown} data
 * @returns {Site}
 */
export function validateSite(data) {
  const problems = [];
  const parsed = siteSchema.safeParse(data);
  if (!parsed.success) {
    for (const i of parsed.error.issues) problems.push(`${i.path.join('.') || '(root)'}: ${i.message}`);
  }
  for (const { path, value } of collectStrings(data)) {
    for (const b of BANNED_TEXT) if (b.re.test(value)) problems.push(`${path}: contains ${b.name}`);
  }
  if (problems.length) throw new Error(`Site data is invalid (${problems.length} problem${problems.length === 1 ? '' : 's'}):\n - ${problems.join('\n - ')}`);
  return /** @type {Site} */ (parsed.data);
}
