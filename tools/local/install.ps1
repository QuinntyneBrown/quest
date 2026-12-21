# Run once from an elevated Windows PowerShell as the rider.
#Requires -RunAsAdministrator
$ErrorActionPreference = 'Stop'
$root = Join-Path $env:LOCALAPPDATA QuestLocal
$hostsFile = "$env:windir\System32\drivers\etc\hosts"
$entry = Get-Content $hostsFile | ForEach-Object { ($_ -split '#')[0] } | Where-Object { $_ -match '\squest\.local(\s|$)' }
if ($entry -and $entry -notmatch '^127\.0\.0\.4\s') { throw 'quest.local is already assigned' }
if (!$entry) { Add-Content $hostsFile "`r`n127.0.0.4 quest.local # Quest" -Encoding Ascii }
New-Item -ItemType Directory -Force $root | Out-Null
if (!(Test-Path "$root\quest.pfx")) {
    $cert = New-SelfSignedCertificate -DnsName quest.local -CertStoreLocation Cert:\CurrentUser\My -KeyExportPolicy Exportable -NotAfter (Get-Date).AddYears(2) -TextExtension @('2.5.29.19={critical}{text}ca=0')
    $pass = [Guid]::NewGuid().ToString()
    Set-Content "$root\password" $pass -Encoding Ascii
    Export-PfxCertificate -Cert $cert -FilePath "$root\quest.pfx" -Password (ConvertTo-SecureString $pass -AsPlainText -Force) | Out-Null
    Export-Certificate -Cert $cert -FilePath "$root\quest.cer" | Out-Null
}
Import-Certificate -FilePath "$root\quest.cer" -CertStoreLocation Cert:\LocalMachine\Root | Out-Null
$action = New-ScheduledTaskAction -Execute (Get-Command node.exe).Source -Argument ('"' + $PSScriptRoot + '\host.mjs"')
$user = [Security.Principal.WindowsIdentity]::GetCurrent().Name
$principal = New-ScheduledTaskPrincipal -UserId $user -LogonType S4U -RunLevel Limited
$settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -ExecutionTimeLimit ([TimeSpan]::Zero) -RestartCount 5 -RestartInterval (New-TimeSpan -Minutes 1) -StartWhenAvailable
Register-ScheduledTask -TaskName 'Quest Local' -Action $action -Principal $principal -Trigger (New-ScheduledTaskTrigger -AtStartup) -Settings $settings -Force | Out-Null
Start-ScheduledTask -TaskName 'Quest Local'
