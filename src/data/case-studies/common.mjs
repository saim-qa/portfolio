// Shared wording for both case-study pages: how to read the evidence marks, and the three kinds of evidence.
// Wording is reviewed copy. Each study picks the marks it actually uses.
export const caseCommon = {
  tiers: {
    heading: 'Three kinds of evidence on this page',
    intro: 'Every statement is marked with where it comes from, because reading code, counting tests and recording a run are different things.',
    items: [
      { id: 'implementation', label: 'Implementation', text: 'What the code is built to do. Read from source files and documentation. Nothing is run.' },
      { id: 'design', label: 'Test design and static counts', text: 'What the tests are written to check, and how many there are. Read or counted from files. Written tests are not executed results.' },
      { id: 'results', label: 'Recorded results', text: 'Numbers from a recorded run, each labelled with the run, its limits and whether anyone else can inspect it.' },
    ],
  },
  marks: [
    { class: 'ref', meaning: 'Read from the code, tests or documentation. Not a count and not a run.' },
    { class: 'static', meaning: 'Counted from files. A count of what is written, not of runs or passes.' },
    { class: 'observed', meaning: 'From a recorded local run. The run is described, and where it cannot be inspected the page says so.' },
    { class: 'ci', meaning: 'Recorded by a public GitHub Actions run, with a link to that run.' },
    { class: 'limit', meaning: 'A known gap, or something not measured.' },
  ],
};

// Bases that apply to a whole kind of claim. The reading guide states each once; lines that use one show only their source.
export const REF_BASIS = 'Read from the code, tests or documentation; not a run.';
export const STATED_BASIS = 'Stated in the project’s own documentation.';
export const CI_BASIS = 'Read from the public run page.';

// A line whose basis is one of these three sentences shows its source only; the sentences are stated once, in the reading guide.
export const STANDARD_BASES = [
  { class: 'ref', basis: REF_BASIS, label: 'Implementation reference' },
  { class: 'ci', basis: CI_BASIS, label: 'Run result' },
  { class: 'limit', basis: STATED_BASIS, label: 'Limitation, stated by the project' },
  { class: 'limit', basis: REF_BASIS, label: 'Limitation, read from the implementation' },
];
export const isStandardBasis = (e) => STANDARD_BASES.some((s) => s.class === e.class && s.basis === e.basis);
