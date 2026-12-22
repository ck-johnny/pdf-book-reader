# Offline support TODO

See [PDF3 in the regression guide](DEVELOPMENT.md#regression-checks) and the [service worker](public/sw.js).

- [ ] **Preserve other apps’ caches during activation.**

  The activation handler deletes every cache on the origin except `pdf-book-reader-v1`. Another app served under a different path on the same origin can lose its offline files.

  In an isolated worker test, return `sibling-app-v9` from `caches.keys()`, invoke the registered `activate` handler and await its `waitUntil` promise. The handler currently calls `caches.delete("sibling-app-v9")`. Use disposable data only.

  Add a regression test with an obsolete cache owned by this app, the current cache and the sibling cache. Only the obsolete cache should be removed. Verify that the sibling’s contents survive. Repeat a previously cached GET offline and confirm it returns the saved response.
