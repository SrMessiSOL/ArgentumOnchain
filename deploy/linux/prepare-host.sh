#!/bin/bash
# Run as root on a reviewed, new Ubuntu 24.04 host. No data restore/startup.
set -euo pipefail
test "$(id -u)" = 0 || { echo 'Root required'; exit 1; }
. /etc/os-release
test "$ID" = ubuntu && test "$VERSION_ID" = 24.04 || { echo 'Reviewed target is Ubuntu 24.04 LTS'; exit 1; }
test -x /usr/local/bin/node || { echo 'Install verified, current Node 24 LTS at /usr/local/bin/node first'; exit 1; }
test "$(/usr/local/bin/node -p 'process.versions.node.split(".")[0]')" = 24 || exit 1
bundle=$(cd -- "$(dirname -- "$0")" && pwd)
# Refuse pre-existing service accounts rather than silently alter their privileges.
for role in api game signer gateway; do
  if getent passwd "aochain-$role" >/dev/null; then
    test "$(getent passwd "aochain-$role" | cut -d: -f7)" = /usr/sbin/nologin || exit 1
  else
    useradd --system --user-group --no-create-home --home-dir /nonexistent --shell /usr/sbin/nologin "aochain-$role"
  fi
done
install -d -m 0755 -o root -g root /opt/aochain /opt/aochain/releases /etc/aochain /var/lib/aochain
for role in api game; do
  install -d -m 0700 -o "aochain-$role" -g "aochain-$role" "/var/lib/aochain/$role"
done
install -d -m 0750 -o root -g aochain-signer /var/lib/aochain/signer /var/lib/aochain/signer/custody
for state in journal budget; do
  install -d -m 0700 -o aochain-signer -g aochain-signer "/var/lib/aochain/signer/$state"
done
for state in vault character world market npcs; do
  install -d -m 0700 -o aochain-game -g aochain-game "/var/lib/aochain/game/$state"
done
out=$(mktemp -d)
trap 'rm -f "$out"/*.service; rmdir "$out"' EXIT
/usr/local/bin/node "$bundle/render.cjs" "$out"
systemd-analyze verify "$out"/*.service
for file in "$out"/*.service; do
  target="/etc/systemd/system/$(basename "$file")"
  if test -e "$target"; then cmp -s "$file" "$target" || { echo 'Existing different unit preserved'; exit 1; }; fi
done
for file in "$out"/*.service; do install -m 0644 -o root -g root "$file" /etc/systemd/system/; done
systemctl daemon-reload
echo 'Identities, directories and stopped units prepared. No firewall, database, credentials or startup changed.'
