# Spain preparation validation — 2026-12-08

Baseline: 4c8d14c. Checks run in a separate clean worktree on Windows with Node 24.21.0. No production service, realm data, authority, signing journal or external admission setting was changed. A Spanish VM does not exist yet.

## Completed checks

- Frozen baseline API, game and frontend dependency installations.
- API TypeScript build and dist asset copy; game TypeScript build and dist asset copy.
- Baseline frontend Next 16.3.8 production build and TypeScript passed, with expected ranking fetch warnings while the backend is stopped. This baseline build does not validate the later security refresh.
- After backend security refresh: API/game TypeScript passed; two expired-mint proof/reconciliation scripts passed; five receipt finality tests passed; six API test files covering request body limits, RPC deadlines/throttling/capacity, transaction tampering and chain budgets passed (27 tests).
- Real SDK offline custody lifecycle, durable signed receipt replay and encrypted journal/budget recovery passed, including a separate run with native addon loading disabled. No live chain submission was made.
- Gateway/proxy and actual socket dispatch during delayed inventory writes passed under `--no-addons` (10 runner results; 7 gateway cases plus the proxy, HTTP request and inventory dispatch scripts). A 100-socket admission fixture is not a 100-player gameplay benchmark.
- Hosted startup policy rejected 20 unsafe configurations plus checkout environment injection; restricted systemd unit generation tests and Node syntax checks passed.
- SDK startup test verifies native addon loading is rejected (`ERR_DLOPEN_DISABLED`) and loading the current Solana/Metaplex SDK entry points plus two mocked HTTP JSON-RPC reads do not load stream-json. This does not prove full application reachability.
- Private environment policy fixtures reject shared/mismatched credentials, privileged or remote DB identities, public listeners, API custody paths and unpaused settlement. Migration payload fixtures reject corrupted/missing/unlisted files, traversal, hardlinks and case-colliding names while preserving fixture contents. These checks run with `node deploy/linux/test-preparation.cjs`, without a cloud server or realm secrets.
- Refreshed frontend Next 16.4.5 production build and TypeScript passed; all 59 static-generation steps completed. Ranking fallback warnings remain expected because no backend was running for this build. This build did not deploy the site or enable the realm.

## Dependency refresh

Updated Next/eslint-config-next to 16.4.5 and API Zod to 4.6.6; pinned patched applicable branches of ws, body-parser, qs, follow-redirects, cross-spawn, terser and Babel through pnpm overrides. Dependency lockfiles are part of the change. Do not use `pnpm audit --fix` blindly across SDK major versions.

Production audit results from the npm advisory endpoint:

| Component | Before | After |
| --- | --- | --- |
| API | 5 high, 4 moderate | 1 high, 3 moderate |
| Game | 4 high | 0 findings |
| Frontend | 3 critical, 6 high, 10 moderate, 1 low | 3 moderate |

Remaining API high is bigint-buffer: registry did not publish the scanner-suggested 1.1.6. Existing native builds stay disabled and the proposed backend units additionally enforce Node `--no-addons`; reviewed offline SDK behavior passes with that flag. Remaining moderate findings are legacy stream-json through jayson. Solana's current entry point imports jayson's browser client, not its Node streaming parser; overriding stream-json to its ESM 3.x branch would require compatibility work. These are documented review items and must be assessed against the actual Linux artifact before release, not claimed as fixed dependency versions.

Peer warnings remain for historical SDK TypeScript ranges and optional ws addons. Builds passed; native addons are disabled in the proposed services. Package audit results are point-in-time checks, not an independent application audit.

## Unfinished evidence

- The signer-reader SQL test requires a dedicated disposable native PostgreSQL cluster; direct invocation refused without that fixture. No privilege isolation pass is claimed from that attempt.
- No Linux Bash/systemd execution, filesystem access test, native PostgreSQL restore/concurrency, Linux backup automation or live Spanish networking/wallet lifecycle has run.
- Latest source encrypted archive metadata observed: 2026-12-04, approximately 97 MB. Current restore and downloaded off-host verification have not been repeated. Custody/journal/budget/provisioning directories and the PostgreSQL data directory exist; existence is not a recovery test.
- Historical checkout comparison (line-ending normalized): 138 files match clean GitHub, 20 differ, eight are local-only temporary compiler configurations. Preserve that checkout; do not replace the clean baseline with its older files. Local inventory stays outside Git.

Public admission on the Spanish host remains blocked by the migration procedure until target-host evidence passes.
