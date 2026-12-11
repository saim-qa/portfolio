// RAG QA Lab case study. The repository is private, so this page links to no code and cites no file paths.
// Counts that also appear on Home are pulled from the project data by id, so the two cannot drift.
// Each limitation is stated once, in the Limitations section. No execution total is published (no runner log is saved).

export const ragCaseStudy = {
  id: 'rag-qa-lab',
  routeId: 'rag-qa-lab',
  title: 'RAG QA Lab',
  description: 'A QA case study of RAG QA Lab, a BM25 retrieval service with a FastAPI layer: the question set, a recorded retrieval baseline, authorization and injection tests, and the limits of what was tested.',
  h1: 'RAG QA Lab',
  kicker: 'Flagship case study · Independent project · synthetic data',
  summary: {
    project: 'A small retrieval service over 10 synthetic documents for two fictional tenants: BM25 search, tenant- and role-based access control, a FastAPI layer and optional local answers.',
    did: 'Wrote the 56-question evaluation set and a retrieval evaluator, and designed the authorization, injection and answer-path tests.',
    result: 'Useful evidence in the top five for 33 of 36 answerable questions (23 of 36 at rank 1), and no security violations across 14 cross-tenant and role-denied probes.',
  },
  asOf: { commit: 'b3af7d7', date: '2026-12-10' },
  scope: 'The repository is private, so this page links to no code.',
  sections: [
    {
      id: 'question-set',
      heading: 'The question set',
      lead: [
        '56 hand-written questions with expected evidence passages. A probe is a question the system should refuse: it has no answer in the corpus, or the caller may not see it.',
        'Twelve answerable questions form a frozen split, set aside on 2026-12-04 to stop tuning against them. All 36 had been inspected before that, so it is not blind.',
      ],
      blocks: [
        { type: 'project-facts', ids: ['rag-questions', 'rag-split', 'rag-injection'] },
        { type: 'strip', ref: 'dataset-composition' },
      ],
    },
    {
      id: 'retrieval-baseline',
      heading: 'Retrieval baseline',
      lead: [
        'Retrieval is scored without a model: BM25, chunk size 500, overlap 100, top 5, one recorded local run.',
      ],
      blocks: [
        {
          type: 'figures',
          items: [
            { id: 'hit1', value: '23/36', label: 'Hit@1: the top result held useful evidence' },
            { id: 'hit5', value: '33/36', label: 'Hit@5: useful evidence in the top five' },
          ],
        },
        {
          type: 'claims',
          items: [
            { heading: 'The splits disagree', text: 'Hit@1 was 18/24 on development questions and 5/12 on the frozen split, so the levels are not comparable.' },
            { heading: 'The baseline is not the best setting', text: 'A chunk size of 800 scored higher (Hit@1 0.806 against 0.639) among six configurations compared. The 500 setting is a frozen reference, not the best.' },
          ],
        },
      ],
    },
    {
      id: 'authorization',
      heading: 'Authorization: denials look like refusals',
      lead: [
        'The worst multi-tenant failure is one customer seeing another’s data. Callers read only their own tenant’s documents, restricted documents are admin-only, and the role comes from the token alone.',
        'A tenant denial, a role denial and a question with no answer all return the same response, so a refusal never confirms that a hidden document exists.',
      ],
      blocks: [
        {
          type: 'figures',
          items: [
            { id: 'probes', value: '14', label: 'security probes in the baseline run: 6 cross-tenant and 8 role-denied' },
            { id: 'violations', value: '0', label: 'security violations reported for those probes at the retrieval level' },
          ],
        },
      ],
    },
    {
      id: 'request-path',
      heading: 'The request path and malicious content',
      lead: [
        'Every request passes the same ordered checks; one that fails stops there with a fixed error.',
      ],
      blocks: [
        {
          type: 'pipeline',
          title: 'The request path, in the order the code runs it',
          steps: [
            { n: '1', name: 'Host check', detail: 'Only 127.0.0.1 or localhost is accepted.', codes: '400 invalid_host' },
            { n: '2', name: 'Readiness, then authentication', detail: 'A bearer token gives a tenant and a role. Unknown and missing tokens look the same.', codes: '503 not_ready · 401' },
            { n: '3', name: 'Request checks', detail: 'JSON only, 16 KiB limit, strict fields, bounded top_k.', codes: '415 · 413 · 422' },
            { n: '4', name: 'Concurrency limit', detail: 'At most 4 searches or 2 answers at once.', codes: '503 busy' },
            { n: '5', name: 'Retrieval', detail: 'BM25 over only what this caller may read.', codes: '' },
            { n: '5b', name: 'Answer generation', detail: 'Answer endpoint only. Passages are re-checked and the reply is parsed strictly.', codes: '', boundary: 'In the automated tests the model is a fake.' },
            { n: '6', name: 'Response', detail: 'Ids and scores, never passage text. Errors are generic.', codes: '' },
          ],
        },
        {
          type: 'claims',
          items: [
            { heading: 'Injection planted in indexed documents', text: 'Tests plant instruction-like text in indexed content and check it cannot bypass authentication, tenant isolation or role limits. Retrieving it counts as exposure, never as a successful injection.' },
            { heading: 'Exposure is measured', text: 'For the two indirect-injection questions, the tests record whether retrieval exposed the payload and fail if that changes.' },
          ],
        },
      ],
    },
    {
      id: 'answer-path',
      heading: 'The answer path: automated and manual testing',
      lead: [
        'The automated answer-path tests use a fake model, so they check the plumbing around a model, not the model.',
      ],
      blocks: [
        {
          type: 'claims',
          items: [
            { heading: 'Only authorized passages reach the model', text: 'Every prompt holds only passages the caller may read, and a malicious passage cannot widen access or forge a citation.' },
            { heading: 'Strict handling of the reply', text: 'Malformed replies, bad citations, timeouts and an unavailable model each give a fixed, generic outcome. With nothing authorized retrieved, no model is called.' },
          ],
        },
        {
          type: 'note',
          heading: 'Manual testing with a local model',
          text: 'Separately, I have exercised the answer endpoint by hand against a local Ollama model. That testing is not recorded in the repository, so no results are published and nothing is claimed about a real model’s answer quality.',
        },
      ],
    },
    {
      id: 'test-design',
      heading: 'Testing the tests',
      lead: [
        'A wrong answer key or broken evaluator must not produce good-looking numbers.',
      ],
      blocks: [
        {
          type: 'claims',
          items: [
            { heading: 'The answer key', text: 'A harness makes 67 deliberately corrupted copies of the dataset; the validator is expected to reject 65 and miss 2 (documented limitations), and the runner fails if either number changes. The evaluator is checked against 18 hand-calculated scenarios.' },
          ],
        },
      ],
    },
  ],
  limitations: {
    heading: 'Limitations',
    items: [
      { text: 'The automated answer-path tests use a fake model and do not evaluate the correctness, faithfulness or hallucination of a real model’s answers. Manual testing with a local model is not recorded, so none is reported here.' },
      { text: 'A valid citation number shows only that the passage was supplied, not that it supports the answer. A reply with no valid citation can still be returned as answered, with a warning.' },
      { text: 'The baseline is one recorded local run on synthetic questions. The run file is not public, and the numbers are not performance guarantees.' },
      { text: 'The 12-question split is small: one question moves its score by 1/12.' },
      { text: 'The injection tests check retrieval exposure, not whether a model would follow an injected instruction.' },
      { text: 'Authentication is for local development only: static tokens, no TLS, no rate limiting.' },
    ],
  },
};
