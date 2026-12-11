// Route registry. `built: false` destinations render as non-interactive text, never as links.
// Flip `built` to true in the same change that adds the page; scripts/site-data.test.mjs
// fails if the flag and src/pages disagree.
export const routes = [
  { id: 'experience', label: 'Experience', href: '/experience/', built: true },
  { id: 'rag-qa-lab', label: 'RAG QA Lab', href: '/projects/rag-qa-lab/', built: true },
  { id: 'fintech-ledger', label: 'FinTech Ledger', href: '/projects/fintech-ledger/', built: true },
  // The nav item goes straight to the PDF; /cv/ stays as a minimal page. The PDF is not a page, so it is not a route of its own.
  { id: 'cv', label: 'CV', href: '/cv/', navHref: '/cv.pdf', built: true },
  { id: 'contact', label: 'Contact', href: '/contact/', built: true },
];
