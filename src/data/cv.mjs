// The downloadable CV. This is the original CV, published byte-for-byte; it is NOT a website edition.
// Plain module with no imports so scripts that run without `npm ci` (live smoke) can read it.
//
// sha256 / bytes pin the exact file. The build, the privacy check and the live smoke test all compare
// against this value, so a different file under static/cv.pdf (or on the live site) fails loudly.
export const cv = {
  path: '/cv.pdf',
  file: 'cv.pdf',
  sha256: '9d61a19e457fb5ccb06961e4b35f6c5fae770bd2ec4bc52303eb65738b65f729',
  bytes: 229490,
  pages: 3,
};
