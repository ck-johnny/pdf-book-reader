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

See the [open offline issues and reproduction steps](TODO.md).

Source baseline at `de5b7b4`. Two worker tests passed in isolation. Browser rendering and installed use remain unverified. Record subsequent results by ID with revision, environment, commands, observed outcomes and remaining gaps. Recheck affected behavior after changes.

Run `node --test tests/worker.test.mjs`, `npm run build` and `npm run preview`. Check actual PDF import, page rendering, reload, removal and offline behavior in a disposable browser profile. These are source-derived scenarios.

## Decisions

File identity currently combines name, size and modification time. Investigate collisions before changing it. Worker activation currently removes unrelated cache names on the same origin. Treat this as a risk, not a requirement. Keep IDs stable. Explain intentional changes, replacements and compatibility effects with the affected requirement.
