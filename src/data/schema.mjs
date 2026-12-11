// Build-time schema for all site content. If any rule fails, `astro build` fails.
// Every fact, pointer, strip and limitation must carry an evidence class, a source and a basis.
import { z } from 'astro/zod';

export const EVIDENCE_CLASSES = /** @type {const} */ (['observed', 'static', 'ci', 'cv', 'limit', 'ref']);

const text = z.string().trim().min(1);
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'expected YYYY-MM-DD');
const commit = z.string().regex(/^[0-9a-f]{7}$/, 'expected a 7-character lowercase commit id');

/** The three things every claim must have. */
export const evidenceSchema = z
  .object({
    class: z.enum(EVIDENCE_CLASSES),
    source: text,
    basis: text,
    // A CI-record claim is only allowed with a permalink to the public run.
    permalink: z.url().startsWith('https://github.com/').optional(),
  })
  .strict()
  .superRefine((e, ctx) => {
    if (e.class === 'ci' && !e.permalink) {
      ctx.addIssue({ code: 'custom', message: 'a "ci" evidence class requires a permalink to the public CI run', path: ['permalink'] });
    }
  });

export const factSchema = evidenceSchema.safeExtend({ id: text, value: text, label: text });

export const pointerSchema = evidenceSchema.safeExtend({ scope: text, text });

export const limitSchema = evidenceSchema.safeExtend({ text }).superRefine((l, ctx) => {
  if (l.class !== 'limit') ctx.addIssue({ code: 'custom', message: 'a limitation must use the "limit" class', path: ['class'] });
});

const partSchema = z.object({ key: text, label: text, count: z.number().int().positive(), group: z.enum(['answerable', 'injection', 'probe', 'development', 'heldout']) }).strict();

/** A proportional strip: parts must add up to the declared total. */
export const stripSchema = evidenceSchema
  .safeExtend({ id: text, title: text, summary: text, total: z.number().int().positive(), parts: z.array(partSchema).min(2) })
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
    limit: limitSchema,
    asOf: z.object({ commit, date: isoDate }).strict(),
  })
  .strict();

export const capabilitySchema = z.object({ n: z.number().int().min(1), heading: text, pointers: z.array(pointerSchema).min(1) }).strict();

export const roleSchema = evidenceSchema.safeExtend({
  id: text, org: text, place: text, title: text, dates: text, summary: text,
});

export const routeSchema = z.object({ id: text, label: text, href: z.string().regex(/^\/[a-z0-9\-\/]*$/), built: z.boolean() }).strict();

export const contactSchema = z
  .object({
    email: z.email(),
    phoneDisplay: text,
    phoneHref: z.string().regex(/^\+\d{10,15}$/),
    linkedin: z.string().regex(/^https:\/\/www\.linkedin\.com\/in\/[A-Za-z0-9\-]+$/),
    github: z.literal('https://github.com/saim-qa'),
  })
  .strict();

// ---- M4 pages ----
const pageMetaSchema = z.object({ title: text, description: text, h1: text, lede: text.optional() }).strict();

/** The only figures the Experience page may publish (all self-reported, class "cv"). */
export const EXPERIENCE_FIGURE_IDS = ['years', 'team', 'rbac', 'devices', 'users'];

const groupSchema = z.object({ heading: text, items: z.array(text).min(1) }).strict();

export const experienceSchema = z
  .object({
    intro: text,
    figures: z.array(factSchema).length(5),
    details: z.array(evidenceSchema.safeExtend({ roleId: text, groups: z.array(groupSchema).min(1) })).length(3),
    skills: evidenceSchema.safeExtend({
      rows: z.array(z.object({ skill: text, roleIds: z.array(text).min(1) }).strict()).min(1),
      alsoNote: text,
      alsoListed: z.array(text).min(1),
    }),
    training: evidenceSchema.safeExtend({ courses: z.array(z.object({ title: text, issuer: text.optional() }).strict()).length(4) }),
    education: evidenceSchema.safeExtend({ entries: z.array(z.object({ degree: text, institution: text, years: text }).strict()).min(1) }),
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

const qualitySchema = z
  .object({
    intro: text,
    checksReference: evidenceSchema,
    checks: z.array(z.object({ id: text, name: text, path: text, purpose: text, limit: text }).strict()).min(1),
    status: limitSchema,
    notYetDone: z.array(text).min(1),
    pathsNote: text,
  })
  .strict();

// ---- Case studies (M5) ----
// A case study is a list of sections. Every claim keeps the site-wide rule: class, source, basis. A group of claims
// may share one evidence record (`shared`) so identical metadata is stated once; an item with its own evidence
// overrides it. Counts that also appear on Home are referenced by id, never retyped.
const claimItem = z.object({ heading: text.optional(), text, evidence: evidenceSchema.optional() }).strict();
const figureItem = z.object({ id: text, value: text, label: text, evidence: evidenceSchema.optional() }).strict();
const ciResult = z.enum(['success', 'failure']);
const caseBlock = z.discriminatedUnion('type', [
  z.object({ type: z.literal('claims'), shared: evidenceSchema.optional(), items: z.array(claimItem).min(1) }).strict(),
  z.object({ type: z.literal('project-facts'), ids: z.array(text).min(1) }).strict(),
  z.object({ type: z.literal('strip'), ref: text }).strict(),
  z.object({ type: z.literal('figures'), shared: evidenceSchema.optional(), items: z.array(figureItem).min(1) }).strict(),
  limitSchema.safeExtend({ type: z.literal('limit') }),
  z.object({
    type: z.literal('pipeline'), title: text, evidence: evidenceSchema,
    steps: z.array(z.object({ n: text, name: text, detail: text, codes: z.string(), tests: text, boundary: text.optional() }).strict()).min(3),
  }).strict(),
  z.object({
    type: z.literal('coverage'), title: text, evidence: evidenceSchema,
    covered: z.object({ heading: text, items: z.array(text).min(1) }).strict(),
    notCovered: z.object({ heading: text, items: z.array(text).min(1) }).strict(),
  }).strict(),
  z.object({
    type: z.literal('groups'), title: text, evidence: evidenceSchema,
    items: z.array(z.object({ name: text, requests: z.array(text).min(1), pmTests: z.number().int().positive() }).strict()).min(2),
  }).strict(),
  z.object({
    type: z.literal('ledger'), title: text, caption: text, evidence: evidenceSchema,
    rows: z.array(z.object({ account: text, entry: z.enum(['DEBIT', 'CREDIT']), paisa: z.string().regex(/^\d{1,3}(,\d{3})*$/) }).strict()).length(2),
  }).strict(),
  z.object({
    type: z.literal('runs'), title: text, checked: isoDate, summary: text, evidence: evidenceSchema,
    runs: z.array(z.object({ n: z.number().int().positive(), commit, result: ciResult }).strict()).min(1),
    featured: z.array(z.object({ n: z.number().int().positive(), commit, date: isoDate, result: ciResult, heading: text, text, evidence: evidenceSchema }).strict()).min(1),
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
    lede: text,
    asOf: z.object({ commit, date: isoDate }).strict(),
    scope: text,
    repo: z.object({ url: z.literal('https://github.com/saim-qa/fintech-transaction-qa'), label: text }).strict().optional(),
    sections: z.array(caseSection).min(5),
    limitations: z.object({ heading: text, intro: text, items: z.array(limitSchema).min(5) }).strict(),
    notClaimed: z.object({ heading: text, intro: text, items: z.array(text).min(5) }).strict(),
  })
  .strict();
const caseCommonSchema = z.object({
  tiers: z.object({ heading: text, intro: text, items: z.array(z.object({ id: text, label: text, text }).strict()).length(3) }).strict(),
  marks: z.array(z.object({ class: z.enum(EVIDENCE_CLASSES), meaning: text }).strict()).min(4),
}).strict();

export const siteSchema = z
  .object({
    profile: z.object({ name: text, location: text, label: text, headline: text, intro: text, description: text, strip: text }).strict(),
    routes: z.array(routeSchema).min(1),
    contact: contactSchema,
    preview: z.object({ label: text, notice: text, basis: text, linkText: text }).strict(),
    key: z.array(z.object({ class: z.enum(EVIDENCE_CLASSES), meaning: text }).strict()).length(5),
    capabilities: z.array(capabilitySchema).length(5),
    projects: z.array(projectSchema).length(2),
    roles: z.array(roleSchema).length(3),
    qualityNote: z.object({ text, routeId: text }).strict(),
    cv: cvSchema,
    experience: experienceSchema,
    quality: qualitySchema,
    caseStudies: z.object({ common: caseCommonSchema, ragQaLab: caseStudySchema, fintechLedger: caseStudySchema }).strict(),
    pages: z.object({
      experience: pageMetaSchema,
      cv: pageMetaSchema.safeExtend({ downloadLabel: text, identity: evidenceSchema, decision: text, limit: limitSchema }),
      contact: pageMetaSchema,
      siteQuality: pageMetaSchema,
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
    if (!routeIds.has(s.qualityNote.routeId)) add('quality-note route is not in the route registry', ['qualityNote', 'routeId']);
    if (s.projects[0]?.id !== 'rag-qa-lab' || s.projects[0]?.tier !== 'flagship') add('the first project must be the RAG QA Lab flagship', ['projects', 0]);
    if (s.projects[1]?.id !== 'fintech-ledger' || s.projects[1]?.tier !== 'supporting') add('the second project must be the FinTech Ledger supporting project', ['projects', 1]);
    s.capabilities.forEach((c, i) => { if (c.n !== i + 1) add('capabilities must be numbered 1..5 in order', ['capabilities', i, 'n']); });
    // Experience page: exactly the five approved figures, all CV-stated; every detail maps to a real role.
    const figIds = s.experience.figures.map((f) => f.id);
    if (JSON.stringify([...figIds].sort()) !== JSON.stringify([...EXPERIENCE_FIGURE_IDS].sort())) add('the Experience page may publish only the five approved figures: ' + EXPERIENCE_FIGURE_IDS.join(', '), ['experience', 'figures']);
    s.experience.figures.forEach((f, i) => { if (f.class !== 'cv') add('Experience figures are self-reported and must use the "cv" class', ['experience', 'figures', i, 'class']); });
    const roleIds = new Set(s.roles.map((r) => r.id));
    s.experience.details.forEach((d, i) => { if (!roleIds.has(d.roleId)) add('experience detail for unknown role "' + d.roleId + '"', ['experience', 'details', i, 'roleId']); });
    if (new Set(s.experience.details.map((d) => d.roleId)).size !== roleIds.size) add('experience details must cover each role exactly once', ['experience', 'details']);
    s.experience.skills.rows.forEach((r, i) => r.roleIds.forEach((id) => { if (!roleIds.has(id)) add('skill "' + r.skill + '" names unknown role "' + id + '"', ['experience', 'skills', 'rows', i]); }));
    // Training: only Neo4j GraphAcademy may be named as an issuer; the other courses are listed by title only.
    s.experience.training.courses.forEach((c, i) => { if (c.issuer !== undefined && c.issuer !== 'Neo4j GraphAcademy') add('only Neo4j GraphAcademy may be named as a course issuer', ['experience', 'training', 'courses', i, 'issuer']); });
    // Site quality: no run was recorded and CI has never run, so checks may only be described by a source reference, never reported.
    if (s.quality.checksReference.class !== 'ref') add('the described checks must use the "ref" (source reference) class until a run record exists', ['quality', 'checksReference', 'class']);
    // The route registry must contain the pages the M4 data describes.
    for (const id of ['experience', 'cv', 'contact', 'site-quality']) if (!routeIds.has(id)) add('route "' + id + '" is missing from the registry', ['routes']);
    // Case studies: each agrees with its project summary, uses only the evidence its project has, and references real ids.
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
        if (b.type === 'claims') b.items.forEach((it, ii) => { if (!it.evidence && !b.shared) add('a claim needs its own evidence or a shared evidence record on its group', [...p, 'items', ii]); });
        if (b.type === 'figures') b.items.forEach((it, ii) => { if (!it.evidence && !b.shared) add('a figure needs its own evidence or a shared evidence record on its group', [...p, 'items', ii]); });
        if (b.type === 'project-facts') b.ids.forEach((fid, ii) => { if (!proj?.facts.some((f) => f.id === fid)) add('project fact "' + fid + '" does not exist', [...p, 'ids', ii]); });
        if (b.type === 'strip' && !proj?.strips.some((x) => x.id === b.ref)) add('strip "' + b.ref + '" does not exist', [...p, 'ref']);
        if (b.type === 'limit' && b.class !== 'limit') add('a limitation must use the "limit" class', [...p, 'class']);
        if (b.type === 'runs') {
          const fails = b.runs.filter((r) => r.result === 'failure').length;
          if (!b.runs.every((r, i, a) => i === 0 || r.n === a[i - 1].n + 1)) add('run numbers must be consecutive', [...p, 'runs']);
          b.featured.forEach((f, fi) => {
            const r = b.runs.find((x) => x.n === f.n);
            if (!r || r.commit !== f.commit || r.result !== f.result) add('a featured run must match its entry in the run list', [...p, 'featured', fi]);
            if (f.evidence.class !== 'ci') add('a featured run is CI evidence and needs the "ci" class and a permalink', [...p, 'featured', fi, 'evidence']);
          });
          if (!b.summary.startsWith(String(b.runs.length - fails) + ' runs succeeded and ' + fails + ' failed')) add('the run summary must state the counts in the run list', [...p, 'summary']);
        }
      }));
      // Evidence classes: RAG QA Lab has no public CI record; only FinTech Ledger may cite CI runs.
      const classes = collectClasses(cs);
      if (key === 'ragQaLab' && classes.has('ci')) add('the RAG QA Lab case study has no CI record and may not use the "ci" class', at());
      if (key === 'ragQaLab' && cs.repo) add('the RAG QA Lab repository is not public and may not be linked', at('repo'));
      if (key === 'fintechLedger' && !cs.repo) add('the FinTech Ledger case study links its public repository', at('repo'));
    }
    // The FinTech request groups must add up to the headline static counts on Home.
    const fin = s.projects[1];
    const groupsBlock = s.caseStudies.fintechLedger.sections.flatMap((x) => x.blocks).find((b) => b.type === 'groups');
    if (groupsBlock && fin) {
      const reqs = groupsBlock.items.reduce((a, g) => a + g.requests.length, 0);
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

/** Every evidence class used anywhere inside a value (used by the case-study rules and the page's mark key). */
export function collectClasses(value, out = new Set()) {
  if (Array.isArray(value)) value.forEach((v) => collectClasses(v, out));
  else if (value && typeof value === 'object') {
    if (typeof value.class === 'string' && EVIDENCE_CLASSES.includes(value.class)) out.add(value.class);
    for (const v of Object.values(value)) collectClasses(v, out);
  }
  return out;
}

// ---- Content bans applied to every string in the site data ----
// Each is a claim or link that is not allowed on the site yet. See README, "Content rules".
export const BANNED_TEXT = [
  { name: '"unseen" applied to the held-out split', re: /unseen/i },
  { name: 'the 817-test claim (needs a saved runner log first)', re: /\b817\b/ },
  { name: 'Python outside a project stack (not a general skill)', re: /\bpython\b/i },
  { name: 'a link to the RAG repository (release review incomplete)', re: /github\.com\/saim-qa\/[A-Za-z0-9_.\-]*rag/i },
  { name: 'unsupported/excluded claim', re: /99\.[78]|500\s?K\+|200\+\s*test cases?|\b95\s?%|15\s+Postman/i },
  { name: 'an "open to opportunities" call to action', re: /open to (work|opportunit)/i },
  { name: 'an accessibility-standard compliance claim', re: /WCAG(?:\s*\d+(?:\.\d+)*)?[^.]{0,60}(complian|conform|\bAA\b)|(complian|conform)[^.]{0,40}WCAG/i },
  { name: 'a CI result claim (the workflow has never run)', re: /\bCI\s+(passing|passed|green|badge)|\bbuild\s+(passing|badge)|passing\s+in\s+CI/i },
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
