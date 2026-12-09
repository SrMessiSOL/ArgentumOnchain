# Private Linux host preparation

Read [the migration procedure](../../docs/SPAIN-HOST-MIGRATION.md) before use. These files do not buy a VM, install runtimes, move existing data or open player access.

`.github/workflows/spain-preparation.yml` runs this branch's preparation checks on standard public-repository Ubuntu CI with a disposable PostgreSQL container, read-only repository token and no production secrets or deployment. [The expanded Linux run passed](https://github.com/SrMessiSOL/ArgentumOnchain/actions/runs/48200405578). A synthetic logical dump/encryption/restore test preserves pending-operation records and locks; it is not restoration of the real realm. CI is temporary test infrastructure, not free persistent game hosting.

From a clean source checkout:

```sh
node deploy/linux/test-preparation.cjs
node deploy/linux/render.cjs /tmp/aochain-reviewed-units
```

On the reviewed new Ubuntu 24.04 target, after independently installing verified Node 24 LTS at `/usr/local/bin/node`:

```sh
sudo bash deploy/linux/prepare-host.sh
```

This creates four service identities and stopped systemd units. It refuses conflicting unit files. Read the script first; it does not modify SSH/firewall or install PostgreSQL/Caddy. Release code must be Linux-built, immutable and available through `/opt/aochain/current`. All four units use `--no-addons` to prevent loading native third-party bindings. This is compatible with the offline custody lifecycle tested here; measure its CPU impact on the destination.

Copy the three environment examples into `/etc/aochain` under their respective names (without `.example`), replace placeholders locally and set root ownership/mode 0600. Set gateway JSON root:aochain-gateway mode 0640. Do not copy example values into a running realm. Keep the gateway disabled and settlement paused. Do not copy authority files into the API directory. Migrate existing custody and all journals according to the procedure.

After the private restore and controlled service startup, with gateway still closed:

```sh
sudo /usr/local/bin/node deploy/linux/verify-host.cjs
```

This read-only check verifies configured native-addon denial, root-only regular environment files, credential separation and matching game/signer credentials, distinct API/signer database roles, paused settlement, denied custody access for API/game/gateway, IPv4 loopback listeners and API/game health. It does not verify the actual database grants, signed transaction recovery, encrypted backup restoration, wallet lifecycle, actual loaded code hashes or public routing. Those are separate gates. It prints no environment values or credential files.

For an already decrypted, **privately staged and authenticated** migration payload containing `realm.dump` and `manifest.json`:

```sh
node deploy/linux/verify-migration.cjs /private/staging/payload
```

This tool checks every listed file hash and rejects missing/unlisted files, path traversal, symlinks, hardlinks and duplicate case-folded names. It neither decrypts nor extracts archives, restores SQL, checks the completeness of the custody inventory, nor authenticates the manifest by itself. Verify the encrypted container and safe archive extraction first; the manifest is trusted only as part of that authenticated container. Keep staging outside checkout with restricted permissions. Never use the hash check alone to approve a realm migration.

Use `migration-baseline.sql` against the stopped-source export and isolated restored database to compare aggregate state. Keep results inside the protected/encrypted migration package. Never initialize a new realm or reset pending operations to make a check pass.
