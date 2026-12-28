# WayHome Marketing website

Static site for wayhomemarketing.com, hosted on GitHub Pages.

## Before launch

- **Forms:** open `js/site.js` and paste your form service URL (for example a Formspree form URL) into `ENDPOINT`. While it's empty, forms open the visitor's email app addressed to contact@wayhomemarketing.com.
- **Legal name:** if you operate through an LLC, add its legal name to the footer and to the privacy policy and terms.
- **Social links:** footer and Contact Us icons point to WayHome LinkedIn, YouTube, and a temporary Instagram homepage link while account verification finishes. Merrick Calmer's personal LinkedIn is on the About page only.
- **Legal review:** the privacy policy, terms of use, cookie policy and accessibility statement are plain-English drafts and haven't been reviewed by a lawyer.

## Pages

- `index.html`: home page
- `blog.html`: blog and site search
- `blog-*.html`: articles
- `privacy.html`, `terms.html`, `cookies.html`, `accessibility.html`: legal pages
- `404.html`: page shown for missing addresses

## Security notes

- Every page sets a Content Security Policy that allows scripts only from this site.
- No third-party scripts, fonts, trackers or analytics are loaded.
- `.well-known/security.txt` tells security researchers how to report a problem.
