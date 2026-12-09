# Spain preparation validation — 2026-12-08

Baseline: 4c8d14c. Initial checks ran in a separate clean worktree on Windows with Node 24.21.0. Follow-up checks ran on a standard GitHub-hosted Ubuntu 24.04 runner with Node 24.23.0 and disposable native PostgreSQL 16. No production service, realm data, authority, signing journal or external admission setting was changed. A Spanish VM does not exist yet.

## Linux CI follow-up

[Run 48200405578](https://github.com/SrMessiSOL/ArgentumOnchain/actions/runs/48200405578), source commit `e9a39b372b880787022f555a95de0f724003e048`, completed successfully. An earlier backend-only run at 4afa618 also passed. The repository is public and these use the standard free runner, a read-only repository token and no production environment or secrets. No paid host or large runner was provisioned.

The expanded run passed locked Linux dependency installs, API/game/frontend production builds, offline migration and credential policies, native PostgreSQL signer role isolation, transaction/finality/request-budget fixtures, gateway/proxy/socket dispatch, Bash syntax, actual stopped-unit installation/systemd verification, and Linux cross-service custody-file denial using a disposable empty file. No application services were started by the host installer. This does not exercise a running systemd service's full namespace/sandbox or actual custody.

The native logical migration fixture created two fresh databases inside an isolated PostgreSQL container, seeded synthetic pending mint/stake/SPL operations, dumped the source with pg_dump, exercised authenticated encryption/tamper rejection in memory, restored with pg_restore and compared all seeded state. Recorded bytes/signatures and character locks were preserved. Database triggers rejected an unguarded unlock and the pending-operation index rejected a duplicate mint. The fixture databases were removed afterward. Synthetic bytes are not real wallet signatures and no chain operation was submitted.

[Run 48214687081](https://github.com/SrMessiSOL/ArgentumOnchain/actions/runs/48214687081), commit `c51a070814ba62a03920d770e71d4d1ae7f9b7e1`, also passed the full workflow with the new API SQL role policy. A genuine separate fixture login exercised API SELECT/INSERT/UPDATE/DELETE and default grants, while CREATE/TEMP/ALTER/DROP/TRUNCATE, role creation, owner SET ROLE, private role-catalog reads and superuser escalation were denied. The bootstrap role remains NOLOGIN after the test. No source database role was changed.

## Real local backup follow-up

An authenticated local encrypted snapshot dated 2026-12-04 passed file hashes, immutable custody-key comparison, isolated native PostgreSQL WAL recovery and read-only aggregate queries; the restore fixture was stopped. Private receipts/counts remain in protected local operational storage or operator workspace, not Git. This supersedes the earlier lack of current local restore evidence, but does not establish fresh-source equivalence, cloud retrieval or actual Linux realm migration.

The private portable-export command was not executed because Windows reported its elevation request cancelled. A prepared script is not an exported realm. The cloud worker still reports `rateLimitExceeded`; no fresh successful matching cloud roundtrip is claimed. Additional cloud configuration inspection did not complete.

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

- The initial direct signer-reader invocation refused without its dedicated fixture, and Windows elevation for a local fixture was cancelled. The later successful Linux CI run supplies native SQL isolation evidence without accessing Windows realm files.
- No actual-realm dump restore, live native PostgreSQL gameplay concurrency, running-service sandbox test, destination Linux backup automation or Spanish networking/wallet lifecycle has run. Generic CI evidence does not approve an untested destination host.
- Latest source encrypted archive metadata observed: 2026-12-04, approximately 97 MB. Local restore has now passed as described above. Downloaded off-host verification and fresh-source equivalence remain unverified; existence of current custody/journal/budget/provisioning/data directories alone is not a recovery test.
- Historical checkout comparison (line-ending normalized): 138 files match clean GitHub, 20 differ, eight are local-only temporary compiler configurations. Preserve that checkout; do not replace the clean baseline with its older files. Local inventory stays outside Git.

Public admission on the Spanish host remains blocked by the migration procedure until target-host evidence passes.
