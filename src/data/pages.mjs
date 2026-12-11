// Titles, descriptions and headline copy for the M4 pages. Wording is reviewed copy; keep it factual.
export const pages = {
  experience: {
    title: 'Experience',
    description: 'Roles, skills by role, training and education of Saim Abdul Qudoos, Senior QA Engineer testing AI-powered products. Stated on the CV and self-reported.',
    h1: 'Experience',
  },
  cv: {
    title: 'CV',
    description: 'Download the CV of Saim Abdul Qudoos, Senior QA Engineer, as a PDF.',
    h1: 'CV',
    lede: 'My full CV, published as a PDF exactly as I wrote it.',
    decision: 'This is my original CV, published unchanged. Its wording, product references, figures and document metadata have been preserved.',
    downloadLabel: 'Download the CV (PDF)',
    identity: {
      class: 'ref',
      source: 'static/cv.pdf, and the SHA-256 shown above',
      basis: 'The build, the privacy check and the live smoke check all compare the served file with this hash.',
    },
    limit: {
      class: 'limit',
      text: 'The original may contain self-reported figures beyond the five shown on the Experience page. None of them is independently shown on this site.',
      source: 'This page; cv.pdf',
      basis: 'The file is served byte-for-byte; this site does not check what it claims.',
    },
  },
  contact: {
    title: 'Contact',
    description: 'Email, phone, LinkedIn and GitHub for Saim Abdul Qudoos, Senior QA Engineer in Lahore, Pakistan.',
    h1: 'Contact',
  },
  siteQuality: {
    title: 'Site quality',
    description: 'How this site is checked: what each automated check asserts, what it cannot show, and what has not been run yet.',
    h1: 'Site quality',
  },
  notFound: {
    title: 'Page not found',
    description: 'This address does not exist on this site.',
    h1: 'Page not found',
    lede: 'There is no page at this address. It may have moved, or the address may be mistyped.',
    homeLabel: 'Back to Home',
    othersLabel: 'Or go to',
  },
};
