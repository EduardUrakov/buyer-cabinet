# Пул бэкапов «Кабинет покупателя» с VPS на личный ПК.
# Запускается планировщиком Windows каждый час (см. register-scheduled-task.ps1).
# Скачивает только те дампы, которых ещё нет локально; пишет лог.
param(
  [string]$Remote  = "root@89.22.228.223",
  [string]$RemoteDir = "/opt/buyer-cabinet/backups",
  [string]$LocalDir  = "D:\buyer-cabinet-backups",
  [string]$SshKey   = "$env:USERPROFILE\.ssh\id_ed25519"
)

$ErrorActionPreference = "Continue"
New-Item -ItemType Directory -Force -Path $LocalDir | Out-Null
$log = Join-Path $LocalDir "pull.log"

function Log($msg) {
  $line = "[{0}] {1}" -f (Get-Date -Format "yyyy-MM-dd HH:mm:ss zzz"), $msg
  Add-Content -Path $log -Value $line -Encoding UTF8
}

try {
  $list = ssh -i $SshKey -o BatchMode=yes -o ConnectTimeout=15 $Remote `
    "ls -l --time-style=+%s '$RemoteDir'/db-*.dump.gz 2>/dev/null || true"
  if ($LASTEXITCODE -ne 0) { Log "SSH list failed (exit $LASTEXITCODE)"; exit 1 }

  $remoteFiles = @{}
  foreach ($line in $list) {
    $parts = $line -split '\s+'
    # формат: perms links user group size EPOCH /path
    if ($parts.Count -ge 7) {
      $name = Split-Path $parts[-1] -Leaf
      if ($name -like 'db-*.dump.gz') { $remoteFiles[$name] = [long]$parts[5] }
    }
  }

  $localFiles = @{}
  Get-ChildItem -Path $LocalDir -Filter "db-*.dump.gz" -ErrorAction SilentlyContinue | ForEach-Object {
    $localFiles[$_.Name] = $_.Length
  }

  $pulled = 0; $skipped = 0
  foreach ($name in ($remoteFiles.Keys | Sort-Object)) {
    $local = Join-Path $LocalDir $name
    if (Test-Path $local) { $skipped++; continue }
    $remotePath = "$RemoteDir/$name"
    scp -i $SshKey -o BatchMode=yes -o ConnectTimeout=15 "${Remote}:${remotePath}" $local
    if ($LASTEXITCODE -eq 0 -and (Test-Path $local)) {
      $pulled++
      Log "pulled $name ($((Get-Item $local).Length) bytes)"
    } else {
      Log "ERROR pulling $name (scp exit $LASTEXITCODE)"
    }
  }
  Log "done: remote=$($remoteFiles.Count), pulled=$pulled, skipped=$skipped"
} catch {
  Log "ERROR: $($_.Exception.Message)"
  exit 1
}
