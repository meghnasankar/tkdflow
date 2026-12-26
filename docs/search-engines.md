# What search engines and shared links show

Titles and descriptions are in `layout/pages.json`; `node scripts/sync-layout.mjs` writes them, the canonical address, the data block and `sitemap.xml`. `tests/search-engines.test.mjs` checks the rules below.

## Titles and descriptions

- Say what the page offers, in the words people type, the most telling words first. No hype. All different.
- A title has 30 to 60 characters and the name TKDflow, a description 120 to 155. (Search engines set no limit; they cut what does not fit on the screen.)
- A lesson: the number as a figure beside the Korean one (“Taegeuk 1 (Il Jang)”, as `js/lib/form-name.js` writes it on every page), the word its style uses (poomsae, ITF pattern (tul), ATA form) and the belt from `data/forms.json`. No number of poses: the picture of the link shows the count of the form (“30 movements” for Koryo, whose lesson has 52 poses), and there is no room to explain two numbers. The script adds “Typical belt: …”, for every form with its stripe, and with the grade where the whole stays within 155 characters.
- The page of a belt: “Taekwondo green belt (WT): what to learn”, or the color with its stripe and the form. The words of the description are the moves that are new in the form (`told()` in `scripts/build-belt-pages.mjs`), so that no two are alike.
- A text version: “picture chart and text”, and nothing that promises the 3D lesson, so that the two do not compete.
- `name` is the short name that the site’s own search shows (`data/search-index.json`). Without it the title is used, without “— TKDflow”. It says the same as the h1 of the page.
- The site’s own search also reads the descriptions. If a new description drops a word that people search for, add it to `ALSO_ASKED` in `scripts/build-search-index.mjs`. The questions of beginners and parents, each with the place that must come first, are the list `ASKED` in `tests/site-search.test.mjs`: add a new question there too.
- The title of the events page names two years. Change it together with the calendar.

## The data block

`structuredData()` in `scripts/sync-layout.mjs` makes one JSON-LD block per page at most, from what the page itself says:

- the start page: the site’s name and who publishes it (`WebSite` with an `Organization`);
- every listed page below a section of the header or below About: the way to it (`BreadcrumbList`). The last step is the page’s h1 without its spans. The page of a belt has the step “Belts in order” before it. A page that is itself a section has no trail, because a trail needs two steps.

Add another type only if a large search engine uses it today and every fact is on the page. Looked at in December 2026 and left out: events (each needs a page of its own), questions and answers (the page has many, written by us), courses, videos (they are on other sites), ratings, and a profile page for the founder (the owner decides).

The site’s policy allows no inline scripts. A `script` element with the type `application/ld+json` is a data block: by the HTML standard the browser stops at the unknown type, before it asks the policy. Any other inline script still fails the tests.

## What is not listed

Pages with `"noindex": true` and `"sitemap": false`: the site’s search, sign-in, profile, my learning, my questions, the old forum address and “Page not found”. They must not be blocked in `robots.txt`: a search engine that may not open a page cannot read that it does not want to be listed. All other pages are in the sitemap. It has no dates: the shared header and footer change every file, so the date of a file says nothing about its content.

An address with filters, a pose or a topic has the page itself as its canonical address.
