# Localizing a complete task

The English routes own the reference behavior. The other routes resolve the same page components. The product has one client state model for each task. The server reads JSON during the static export. The root layout shares navigation vocabulary and each task receives only its interactive namespaces.

## Add a language

1. Add one entry to `src/lib/locale-registry.json`. Use a unique URL segment, a canonical language tag, an Intl locale, the native name and writing direction. Set each route to `missing`, `draft`, `reviewed` or `live`. A code is an internal key and need not match the URL segment. Keep the unprefixed default. No redirect or persistent preference is required.
2. Add `src/messages/<code>/` with the English JSON shape. Translate whole messages and retain their named substitutions. Keep protocol field names, observed values, diagnostic IDs, machine export columns and timestamps intact. Check word order, narrow screens, number and plural forms. Mark destinations that still lead to English. Use the current English commercial data. Treat the English policy as authoritative.
3. Review the task end to end. Verify initial HTML, localized labels, keyboard navigation, errors, mobile controls and equivalent results with isolated input. Verify that switching never forwards reports, IPs or tokens or authorizes storage or network actions. The checker runs 58 checks. The display also groups accessibility results. The 55 reference articles have an independent inventory.
4. Change only the reviewed task entries to `live` in the release candidate. Validate the catalog, export, hreflang, sitemap and browser checks. Only live entries generate URLs. Deploy through normal protected Web CI. Roll back the Web diff if necessary. There is no API or storage migration.

## Content queue

`content-readiness.json` tracks the remaining English destinations by existing URL. When staging a new language, omitted content states count as missing. Start with one reusable detail template and its method, limits, live test, evidence and Markdown. Work through the registry before opening localized discovery. Then translate developer documentation, playground and guides, preserving examples and tokens. Review legal and commercial material separately. A fallback link is never a translated equivalent.

A language switch keeps only recognized task navigation. History in memory works without storage. Saving is an explicit choice for the current page. Only current and future scans may enter the existing sanitized store. Manual IP lookup, report sharing and optional population comparison have separate disclosures and actions.
