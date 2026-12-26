# Регистрация задачи Windows «buyer-cabinet-backup-pull»: каждый час.
# Запуск: powershell -NoProfile -ExecutionPolicy Bypass -File register-scheduled-task.ps1
# Задача выполняется от имени текущего пользователя (нужен его SSH-ключ id_ed25519).

$Script = "D:\DeepSeekHarness\buyer-cabinet\deploy\pc\pull-backups.ps1"
$Action = "powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$Script`""

schtasks /Create /F /TN "buyer-cabinet-backup-pull" /SC HOURLY /ST 00:00 /TR $Action
schtasks /Query /TN "buyer-cabinet-backup-pull"
Write-Host ""
Write-Host "Задача создана. Проверка: schtasks /Run /TN `"buyer-cabinet-backup-pull`""
