# Private Linux host preparation

Read [the migration procedure](../../docs/SPAIN-HOST-MIGRATION.md) before use. These files do not buy a VM, install runtimes, move existing data or open player access.

From a clean source checkout:

```sh
node deploy/linux/render.test.cjs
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

This read-only check verifies configured native-addon denial, root-only environment files, denied custody access for API/game/gateway, IPv4 loopback listeners and API/game health. It does not verify the database grants, signed transaction recovery, encrypted backup restoration, wallet lifecycle, actual loaded code hashes or public routing. Those are separate gates. It prints no environment values or credential files.

Use `migration-baseline.sql` against the stopped-source export and isolated restored database to compare aggregate state. Keep results inside the protected/encrypted migration package. Never initialize a new realm or reset pending operations to make a check pass.
