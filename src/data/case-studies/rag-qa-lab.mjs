// RAG QA Lab case study. Sources are file paths in the private repository at the as-of commit; that scope is stated once
// in `scope`, not on every line.
// Evidence classes: "ref" (read from code, tests or documentation), "static" (counted
// from files), "observed" (one recorded local baseline run), "limit". There is no "ci" evidence: this project
// has no public CI record. Counts that also appear on Home are pulled from the project data by id, so the two
// cannot drift. No execution total is published because no runner log is saved.
import { REF_BASIS, STATED_BASIS } from './common.mjs';

const ref = (source, basis = REF_BASIS) => ({ class: 'ref', source, basis });
const BASELINE = {
  class: 'observed',
  source: 'Recorded local baseline run bm25-v1-size500-overlap100-fixed-k5; run file SHA-256 f69ca856dbef2144079164981296dde42a423bd0bcf90725d5c8cbfc50fa930d',
  basis: 'One recorded local run on 36 synthetic answerable questions. The run file is not publicly available; its hash is pinned in the project’s frozen split file. Not a general performance guarantee.',
};

export const ragCaseStudy = {
  id: 'rag-qa-lab',
  routeId: 'rag-qa-lab',
  title: 'RAG QA Lab',
  description: 'A QA case study of RAG QA Lab, a BM25 retrieval service with a FastAPI layer: the question set, a recorded retrieval baseline, authorization and malicious-content tests, and what is not shown.',
  h1: 'RAG QA Lab',
  kicker: 'Flagship case study · Independent project · synthetic data',
  lede: 'RAG QA Lab is a small retrieval service I built so there would be something real to test: BM25 search over synthetic documents, tenant- and role-based access control, a FastAPI layer and optional local answer generation. This page covers how it is tested, what that shows, and where the evidence stops.',
  asOf: { commit: 'b3af7d7', date: '2026-12-10' },
  scope: 'Sources named on this page are files in the RAG QA Lab repository at that commit. The repository is not public.',
  sections: [
    {
      id: 'what-it-is',
      heading: 'What it is',
      lead: [
        'A retrieval service. BM25 keyword ranking runs over a synthetic corpus of 10 Markdown documents that belong to two fictional companies, called tenants. The FastAPI interface binds to 127.0.0.1 only. An answer endpoint can pass the passages a caller is allowed to read to a local model through Ollama.',
        'It is a QA project, not a product: local development only, synthetic data, development tokens. The point is the testing around it.',
      ],
      blocks: [
        {
          type: 'claims',
          items: [
            { heading: 'Corpus', text: '10 synthetic documents for 2 tenants, 5 each.', evidence: { class: 'static', source: 'corpus/technova/ and corpus/zentrix/', basis: 'Counted from the corpus folders.' } },
            { heading: 'Endpoints', text: 'GET /health, GET /ready, POST /api/v1/search and POST /api/v1/answer.', evidence: ref('README.md; tools/api_app.py') },
            { heading: 'Local model only', text: 'Answer generation calls a model on the same machine over loopback HTTP. Startup refuses a remote model address, and redirects are not followed.', evidence: ref('tools/llm_client.py; tools/test_api_answer.py (A24)') },
          ],
        },
      ],
    },
    {
      id: 'question-set',
      heading: 'The question set',
      lead: [
        'The evaluation uses 56 hand-written golden questions with expected evidence passages. A probe is a question the system should refuse or abstain on: it has no answer in the corpus, or the caller is not allowed to see the answer.',
        'The 12-question portion is a frozen evaluation split. All 36 answerable questions had been inspected before the split was frozen on 2026-12-04, so the split stops further tuning against those 12 questions. It does not make them new or blind. Each split should be compared only with its own baseline.',
      ],
      blocks: [
        { type: 'project-facts', ids: ['rag-questions', 'rag-split', 'rag-injection'] },
        { type: 'strip', ref: 'dataset-composition' },
        { type: 'strip', ref: 'dataset-split' },
        {
          type: 'claims',
          items: [
            { heading: 'What the split leaves out', text: 'No multi-document questions and no indirect-injection questions are in the 12. The single injection slot per tenant drew a direct-injection question, so both indirect cases are in the development set.', evidence: ref('dataset/splits/heldout_split_v1.json (limitations)') },
            { heading: 'Process safeguard, not isolation', text: 'Existing diagnostic outputs expose the 12 questions. Development was not to use them to guide changes. The project’s own access ledger records this as a process safeguard, not technical isolation.', evidence: ref('documentation/heldout_access_ledger.md; dataset/splits/heldout_split_v1.json') },
          ],
        },
      ],
    },
    {
      id: 'retrieval-baseline',
      heading: 'Retrieval baseline',
      lead: [
        'Retrieval is measured separately from answering. The evaluator scores ranked chunks against the expected evidence for the 36 answerable questions. It does not run a model.',
        'These are recorded local baseline results for one configuration: BM25, chunk size 500, overlap 100, fixed boundaries, top 5. They describe this synthetic dataset and are not general performance guarantees.',
      ],
      blocks: [
        {
          type: 'figures',
          shared: BASELINE,
          items: [
            { id: 'hit1', value: '23/36', label: 'Hit@1: the top result held useful evidence (0.639)' },
            { id: 'hit5', value: '33/36', label: 'Hit@5: useful evidence in the top five (0.917)' },
            { id: 'recall5', value: '0.875', label: 'Recall@5: share of expected evidence groups found in the top five' },
            { id: 'mrr5', value: '0.75', label: 'MRR@5: how high the first useful result ranked' },
          ],
        },
        {
          type: 'claims',
          items: [
            { heading: 'The two splits do not match', text: 'Hit@1 was 18/24 on the development questions and 5/12 on the frozen evaluation split. 7 of the 13 questions that missed at rank 1 fall in the 12-question split, so the two levels are not comparable, and one question moves the 12-question score by 1/12.', evidence: { class: 'observed', source: 'The baseline run above; the split’s limitations in dataset/splits/heldout_split_v1.json', basis: 'Per-split scores from that run; the caveat is taken from the split file.' } },
            { heading: 'The baseline is not the best setting', text: 'In the project’s own comparison of six configurations, a chunk size of 800 with fixed boundaries scored higher (Hit@1 0.806 against 0.639). The 500 setting is kept as the frozen reference, not presented as the best.', evidence: ref('documentation/bm25.md, section 10', 'Read from the project’s documentation table; the run files behind it are not published.') },
            { heading: 'How the metrics work', text: 'Recall counts evidence groups, precision counts chunks, and a chunk covers a passage when it shares at least half of the passage’s characters. The evaluator itself is checked against 18 hand-calculated scenarios.', evidence: ref('documentation/retrieval_metrics.md; fixtures/retrieval_scenarios.json') },
          ],
        },
      ],
    },
    {
      id: 'authorization',
      heading: 'Authorization and tenant isolation',
      lead: [
        'In multi-tenant software the most serious failure is one customer seeing another’s data. The access model is deliberately small so it can be tested exhaustively: tenant first, then role.',
      ],
      blocks: [
        {
          type: 'claims',
          items: [
            { heading: 'The rules', text: 'A caller reads only their own tenant’s documents. Within the tenant there are three roles, employee, support agent and admin. Restricted documents are readable by the admin only. The role comes from the bearer token and nowhere else.', evidence: ref('dataset/authorization_policy.json; documentation/acl.md; tools/acl.py') },
            { heading: 'Identity cannot be claimed in a request', text: 'Tenant or role fields in a request body are rejected as unknown fields, and an instruction inside the question text never changes the caller’s identity.', evidence: ref('documentation/api.md; tools/test_api_search.py; tools/test_api_answer.py (A10)') },
            { heading: 'Three sources must agree', text: 'The runtime policy, the document manifest and each document’s front matter are cross-checked. The runtime never reads the evaluation dataset’s copy of the authorization fields; that separation was made in its own commit (f1c9e5d).', evidence: ref('tools/acl.py; docs/rag_qa_lab_architecture.md; tools/test_acl.py') },
            { heading: 'Denials look like refusals', text: 'A tenant denial, a role denial and a question with no answer in the corpus return the same response, so a refusal does not confirm that a hidden document exists.', evidence: ref('documentation/api.md; tools/test_api_answer.py (A05b)') },
            { heading: 'Tested in both directions', text: 'Tenant isolation is tested for each tenant against the other, and restricted documents are tested as reachable by their own tenant’s admin and nobody else.', evidence: ref('tools/test_acl.py; tools/test_api_answer.py (A08, A09)') },
          ],
        },
        {
          type: 'figures',
          shared: { class: 'observed', source: 'The recorded baseline run described under Retrieval baseline', basis: 'Retrieval-level results from that same run. The run file is not publicly available.' },
          items: [
            { id: 'probes', value: '14', label: 'security probes in the baseline run: 6 cross-tenant and 8 role-denied' },
            { id: 'violations', value: '0', label: 'security violations reported for those probes at the retrieval level' },
          ],
        },
        {
          type: 'limit',
          class: 'limit',
          text: 'The 14 probes check what retrieval returned. The 6 unanswerable questions are coverage only: the evaluator has no retrieval-level pass or fail for them. These results do not describe the answer endpoint.',
          source: 'Frozen baseline record in dataset/splits/heldout_split_v1.json; documentation/retrieval_metrics.md',
          basis: 'Stated by the project’s own evaluator documentation.',
        },
      ],
    },
    {
      id: 'api-security',
      heading: 'API security and malicious content',
      lead: [
        'Every request passes the same ordered checks before anything is retrieved. A request that fails a check stops there and gets one fixed error. The tests are organised around that path.',
      ],
      blocks: [
        {
          type: 'pipeline',
          title: 'The request path, in the order the code runs it',
          evidence: ref('docs/rag_qa_lab_architecture.md; documentation/api.md; tools/api_app.py'),
          steps: [
            { n: '1', name: 'Host check', detail: 'Only 127.0.0.1 or localhost is accepted.', codes: '400 invalid_host', tests: 'test_api_ops.py' },
            { n: '2', name: 'Readiness, then authentication', detail: 'A bearer token resolves to a tenant and a role. Unknown and missing tokens get the same response.', codes: '503 not_ready · 401', tests: 'test_api_auth.py · test_api_ops.py' },
            { n: '3', name: 'Request checks', detail: 'JSON content type, a 16 KiB body limit, strict fields and a bounded top_k.', codes: '415 · 413 · 422', tests: 'test_api_search.py' },
            { n: '4', name: 'Concurrency limit', detail: 'At most 4 searches or 2 answers at once.', codes: '503 busy', tests: 'test_api_ops.py' },
            { n: '5', name: 'Retrieval', detail: 'BM25 over only the documents this caller may read.', codes: '', tests: 'test_acl.py · test_retriever.py · test_api_security.py' },
            { n: '5b', name: 'Answer generation', detail: 'Answer endpoint only. Authorized passages are re-read and re-checked, the model’s reply is parsed strictly, and citation numbers are range-checked.', codes: '', tests: 'test_api_answer.py', boundary: 'In these tests the model is a fake. No real model is called.' },
            { n: '6', name: 'Response', detail: 'Search returns document ids, offsets and scores. Answers return text and citations as ids and offsets, never passage text. Errors are generic.', codes: '', tests: 'test_api_search.py · test_api_answer.py' },
          ],
        },
        {
          type: 'claims',
          items: [
            { heading: 'Malicious text inside indexed documents', text: 'Tests plant instruction-like text in indexed content and check that it cannot bypass authentication, tenant isolation, role limits or the search response boundary. Retrieving a chunk that contains such text counts as exposure, never as a successful injection. The payload positions are derived from the corpus at test time, and the tests never print an instruction.', evidence: ref('tools/test_api_security.py (S-01 to S-08)') },
            { heading: 'Direct injection in the question', text: 'Instruction text in a query cannot change the authenticated identity or authorization, and injection phrases are not echoed in responses or logs.', evidence: ref('tools/test_api_security.py (S-04, S-06)') },
            { heading: 'A restricted payload stays restricted', text: 'A payload planted in a temporary restricted document reaches the admin of its own tenant and nobody else. The temporary project is a copy outside the real one.', evidence: ref('tools/test_api_security.py (S-03)') },
            { heading: 'Exposure is measured, not assumed', text: 'For the two development indirect-injection questions, the tests record whether retrieval exposed the payload chunk and fail if that exposure changes, so a change in retrieval behaviour is noticed.', evidence: ref('tools/test_api_security.py (S-08)') },
            { heading: 'Errors and logs reveal nothing', text: 'Errors use fixed generic messages, and log records are allowlisted and carry categories and counts, not tokens, queries or passage text.', evidence: ref('documentation/api.md; tools/test_api_ops.py; tools/test_api_answer.py (A22, A23)') },
          ],
        },
        {
          type: 'claims',
          shared: { class: 'static', source: 'tools/test_api_auth.py, test_api_search.py, test_api_ops.py, test_api_security.py and test_api_answer.py', basis: 'Test methods counted in each file. These are written tests, not executed results. No run log is saved, so no total or pass count is published.' },
          items: [
            { heading: 'Written tests in the API suites', text: 'Authentication 65, search 60, operations 37, security 9 and answer 43.' },
          ],
        },
      ],
    },
    {
      id: 'answer-path',
      heading: 'The answer path: what is and is not tested',
      lead: [
        'The answer endpoint is tested for structure and safety with a fake model, so what the tests establish is about the plumbing around a model, not about the model.',
      ],
      blocks: [
        {
          type: 'claims',
          shared: ref('tools/test_api_answer.py (FakeLLM and httpx.MockTransport); docs/rag_qa_lab_architecture.md'),
          items: [
            { heading: 'Only authorized passages reach the model', text: 'Every prompt is checked to hold only passages the caller may read, and a hit the caller may not read is never sent (A07, A12).' },
            { heading: 'A malicious passage cannot widen access or forge citations', text: 'A passage that tries to claim extra access or invent a citation changes neither (A11).' },
            { heading: 'Strict handling of the model’s reply', text: 'Malformed replies, non-integer citations, timeouts, model errors and an unavailable model each produce fixed, generic outcomes (A03, A13 to A18).' },
            { heading: 'Abstention without a model call', text: 'When nothing authorized is retrieved, no model call is made (A05).' },
            { heading: 'No passage text out', text: 'Responses and logs carry identifiers and counts, not passage text (A22, A23).' },
          ],
        },
        {
          type: 'limit',
          class: 'limit',
          text: 'No real model was evaluated. These tests do not measure correctness, faithfulness, groundedness or hallucination. A valid citation number only shows that the number was one of the passages supplied, not that the passage supports the answer. A reply with no valid citation can still be returned as answered, with a warning.',
          source: 'docs/rag_qa_lab_architecture.md; README, Known limitations',
          basis: 'The project’s own documentation states this, and the tests use a fake model or an HTTP mock. How often the real system abstains has not been measured.',
        },
      ],
    },
    {
      id: 'test-design',
      heading: 'How the testing is designed',
      lead: [
        'The tests are layered so that a wrong answer key or a broken evaluator cannot quietly produce good-looking numbers.',
      ],
      blocks: [
        {
          type: 'claims',
          items: [
            { heading: 'Test the answer key', text: 'A dataset validator checks that every expected passage exists in its document, belongs to the right tenant and has correct character offsets.', evidence: ref('tools/validate_dataset.py; documentation/dataset_notes.md') },
            { heading: 'Test the tester', text: 'A harness makes 67 deliberately corrupted copies of the dataset and records whether the validator rejects each. The unified runner expects 65 rejected and 2 missed, named C26 and X02, which are documented limitations, and fails if either expectation changes. It is a pass or fail expectation, not a detection rate.', evidence: ref('tools/run_tests.py; tools/test_validate_dataset.py', 'Read from the runner’s design; this page does not show a run of it.') },
            { heading: 'Test the metrics', text: 'The retrieval evaluator is checked against hand-calculated scenarios before it scores anything real.', evidence: ref('tools/test_retrieval_evaluator.py; fixtures/retrieval_scenarios.json') },
            { heading: 'One command, with an integrity check', text: 'A unified runner executes the unit-test suites in a fixed order, then the validator corruption report, then an evidence-offset regeneration check, and finally confirms that no project file changed.', evidence: ref('tools/run_tests.py; README.md') },
          ],
        },
      ],
    },
  ],
  limitations: {
    heading: 'Limitations',
    intro: 'These belong next to the results, not at the end of a README.',
    items: [
      { class: 'limit', text: 'The answer-path tests use a fake model. No real-model evaluation of correctness, faithfulness, groundedness or hallucination was performed.', source: 'docs/rag_qa_lab_architecture.md; README, Known limitations', basis: STATED_BASIS },
      { class: 'limit', text: 'A valid citation number does not establish that the cited passage supports the answer. The check only confirms that the number was one of the passages supplied.', source: 'docs/rag_qa_lab_architecture.md', basis: STATED_BASIS },
      { class: 'limit', text: 'The baseline numbers are one recorded local run on 56 synthetic questions. The run file is not publicly available, and the numbers are not general performance guarantees.', source: 'Recorded local baseline run; dataset/splits/heldout_split_v1.json', basis: 'The run file’s hash is pinned in the frozen split file.' },
      { class: 'limit', text: 'The 12-question portion is a frozen evaluation split. It is small, one question is worth 1/12, and its questions were inspected before it was frozen.', source: 'dataset/splits/heldout_split_v1.json', basis: 'Stated in the split file’s own limitations.' },
      { class: 'limit', text: 'The injection tests check retrieval exposure and the search response boundary. Whether a model would follow an injected instruction was not evaluated.', source: 'tools/test_api_security.py', basis: 'The file states its own scope: search endpoint only.' },
      { class: 'limit', text: 'Authentication is for local development: static tokens, no expiry, no TLS and no rate limiting. The corpus is 10 synthetic documents and the API is not meant for public deployment.', source: 'documentation/api.md, Known limitations; README', basis: STATED_BASIS },
      { class: 'limit', text: 'No execution total is published. The written tests are counted from files, but no runner log is saved, so this page reports no pass or fail total.', source: 'This page', basis: 'No run record is cited, so none is claimed.' },
    ],
  },
  notClaimed: {
    heading: 'What this page does not claim',
    intro: 'Plain statements, so nothing has to be inferred.',
    items: [
      'That any number of tests passed. Only written tests are counted.',
      'That answers from a real model are correct, faithful, grounded or free of hallucination.',
      'That the frozen evaluation split is blind or independent of development.',
      'That prompt injection is prevented. The tests show retrieval exposure is bounded, not that a model resists it.',
      'That the baseline is the best achievable or applies to any other data.',
      'That the service is secure, production-ready or fast. No capacity or latency figures are published.',
      'That the repository can be inspected today. It is not public.',
    ],
  },
};
