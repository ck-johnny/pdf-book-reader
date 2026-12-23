# pdf-book-reader regression guide

## Scope and ownership

The [React reader](src/main.tsx) uses PDF.js for rendering, IndexedDB for books and position, and browser preferences for fit and width. The [worker](public/sw.js) caches successful same-origin requests. Its cache is separate from the book database.

## Regression checks

Use [the change workflow](AGENTS.md) before editing. Start with the affected IDs and trace adjacent consumers. These scenarios cover priority risks. Follow the linked requirements for the full behavior.

| ID | Behavior to preserve | Regression check | Evidence |
| --- | --- | --- | --- |
| PDF1 | Reimporting the same file retains its display name, position and sizing. | Import two synthetic PDFs, rename one, advance it and reimport it. Confirm the other record and page are unchanged. Test a non-PDF selection. | [Library and reader](src/main.tsx) |
| PDF2 | Missing or malformed preferences restore fit width and an 820 pixel fallback. | Open with invalid preferences, resize and reopen. Check page restoration and treatment of denied storage without destroying the book database. | [Preference handling](src/main.tsx) |
| PDF3 | A previously cached successful GET can still be read during network failure. | Load an asset, disconnect and repeat the request. Check a failed uncached request and an update alongside an unrelated cache. | [Offline tests](tests/worker.test.mjs) and [worker](public/sw.js) |

## Verification

See the [offline support record](TODO.md).

PDF3 on 2026-12-23, working tree based on `009300d`: the build and all three worker tests passed. In headless Chromium on one loopback origin shared with german2b1 and mark6-gen, a fresh install and an update from the previous worker kept sibling caches and their contents. The library page then opened with the server stopped. The previous worker failed the same sibling check. The deployed site, other browsers and PDF import and rendering were not checked.

Source baseline at `de5b7b4`. Two worker tests passed in isolation. Browser rendering and installed use were unverified at that point. Record subsequent results by ID with revision, environment, commands, observed outcomes and remaining gaps. Recheck affected behavior after changes.

Run `node --test tests/worker.test.mjs`, `npm run build` and `npm run preview`. Check actual PDF import, page rendering, reload, removal and offline behavior in a disposable browser profile. These are source-derived scenarios.

## Decisions

File identity currently combines name, size and modification time. Investigate collisions before changing it. Other apps share the `ck-johnny.github.io` origin, so worker activation deletes only obsolete caches named `pdf-book-reader-v<number>`. Keep that naming when bumping the version. Keep IDs stable. Explain intentional changes, replacements and compatibility effects with the affected requirement.
