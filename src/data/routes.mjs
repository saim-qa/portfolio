// Route registry. `built: false` destinations render as non-interactive text, never as links.
// Flip `built` to true in the same change that adds the page; scripts/site-data.test.mjs
// fails if the flag and src/pages disagree.
export const routes = [
  { id: 'experience', label: 'Experience', href: '/experience/', built: true },
  { id: 'rag-qa-lab', label: 'RAG QA Lab', href: '/projects/rag-qa-lab/', built: true },
  { id: 'fintech-ledger', label: 'FinTech Ledger', href: '/projects/fintech-ledger/', built: true },
  { id: 'cv', label: 'CV', href: '/cv/', built: true },
  { id: 'contact', label: 'Contact', href: '/contact/', built: true },
  { id: 'site-quality', label: 'Site quality', href: '/site-quality/', built: true },
];
