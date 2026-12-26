#!/usr/bin/env bash
# SSH (порт 22, только ключи) с IP-диапазонов GitHub Actions — через ipset (O(1)).
# Одно правило iptables + хеш-сет gh-runners; атомарная замена iptables-restore.
# Запуск: вручную или еженедельно (cron). Перед изменением снимается бэкап правил.
set -euo pipefail

TS=$(date +%F-%H%M%S)
iptables-save > "/root/iptables-backup-${TS}.v4" 2>/dev/null || true

if ! command -v ipset >/dev/null 2>&1; then
  DEBIAN_FRONTEND=noninteractive apt-get install -y -q ipset >/dev/null
fi

curl -fsS --retry 3 https://api.github.com/meta \
  | python3 -c "import json,sys,ipaddress
for c in json.load(sys.stdin).get('actions', []):
    try:
        if ipaddress.ip_network(c, strict=False).version == 4:
            print(c)
    except ValueError:
        pass" \
  > /tmp/gh-cidrs.txt

if [ ! -s /tmp/gh-cidrs.txt ]; then
  echo "ERROR: empty CIDR list, abort" >&2
  exit 1
fi

# Обновляем ipset через swap (без окна без правил)
ipset destroy gh-runners-new 2>/dev/null || true
ipset create gh-runners-new hash:net maxelem 131072
while read -r cidr; do
  [ -z "$cidr" ] && continue
  ipset add gh-runners-new "$cidr" -exist
done < /tmp/gh-cidrs.txt

if ipset list gh-runners >/dev/null 2>&1; then
  ipset swap gh-runners gh-runners-new
  ipset destroy gh-runners-new 2>/dev/null || true
else
  ipset rename gh-runners-new gh-runners
fi

# Атомарная замена iptables: убираем старые github-actions-ssh правила,
# вставляем одно ipset-правило перед DROP в INPUT.
iptables-save | grep -v 'github-actions-ssh' > /tmp/rules-new.v4
python3 - <<'EOF' > /tmp/rules-final.v4
import sys
lines = open('/tmp/rules-new.v4').read().splitlines()
out, inserted = [], False
for line in lines:
    if line.startswith('-A INPUT') and '-j DROP' in line and not inserted:
        out.append('-A INPUT -p tcp -m tcp --dport 22 -m set --match-set gh-runners src -m comment --comment github-actions-ssh -j ACCEPT')
        inserted = True
    out.append(line)
sys.stdout.write('\n'.join(out) + '\n')
EOF

iptables-restore < /tmp/rules-final.v4
netfilter-persistent save >/dev/null 2>&1 || true
ipset save > /etc/ipset.conf

echo "done: $(wc -l < /tmp/gh-cidrs.txt) CIDRs in ipset gh-runners (backup: /root/iptables-backup-${TS}.v4)"
