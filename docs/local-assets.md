# First-party fonts and account library

Prepared 2026-11-17; publication pending.

- `css/fonts.css` and `assets/fonts/` preserve the official Google Fonts CSS Unicode ranges for Inter variable 400–900 and Noto Sans KR 400–700. The manifest records source URLs, bytes and SHA-256. Browsers download only the subsets needed by a page. Both font families include their SIL Open Font License files.
- Browsers may keep everything in `/assets/fonts/` for a year without asking again (`vercel.json`). That is safe because a file is named after Google's own address of it, which contains the version. **A changed font needs a new name**; a test compares names, bytes and SHA-256 with `manifest.json`. Before, each page view asked again for every font, and the text changed its font each time. Publish a new font file one release before the stylesheet that asks for it: the rule holds for the address, so a browser that asks too early would keep the "not found" for a year.
- The two `Inter stand-in` rules at the top of `css/fonts.css` are ours. They show Arial (on Android Roboto) at Inter's width until Inter has arrived, so that the page does not move when it does. On a slow phone the glossary moved by 0.27 (layout shift score) before and moves by 0.03 now; the first text is there as early as before. Loading Inter earlier with a preload link was tried and not used: the first text came 0.3 seconds later.
- `vendor/supabase/supabase-2.119.0.js` is the exact reviewed UMD build from the official npm tarball. Its SHA-384 matches `js/config.js` SRI. `source.json` and the MIT license preserve provenance. No private provider key is included.
- `layout/head.html` uses local fonts. Run `npm run sync` after layout changes. The preview server serves `.woff2` as `font/woff2`.
- The intended enforced CSP uses self for scripts, styles and fonts. Supabase connections remain explicitly permitted by the existing account policy. Public learning pages no longer contact Google Fonts or a script CDN for these assets.
- Tests check local URLs, font existence/licenses and exact library SRI. Browser QA must cover Korean text, accounts and animation before the policy is released.

Rollback: revert the bounded asset/head/config/policy commit as a unit. Keep provider settings and member data untouched. Do not replace a failed asset with an unpinned remote script.

The November 17 live check caught an unanchored `supabase` deployment ignore rule matching the public `vendor/supabase` folder. The rule is now `/supabase`, keeping only the root backend folder excluded. The hosting-rule regression check proves private backend/test files stay excluded while the browser SDK and its license/provenance are included.
