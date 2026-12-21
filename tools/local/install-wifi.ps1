#Requires -Version 7.4
#Requires -RunAsAdministrator
param([string]$InterfaceAlias = 'Wi-Fi', [switch]$Remove)
$ErrorActionPreference = 'Stop'
$root = Join-Path $env:LOCALAPPDATA QuestLocal
$task = 'Quest Wi-Fi'
$rule = 'Quest-Home-HTTPS'
if ($Remove) {
    if (Get-NetFirewallRule -Name $rule -ErrorAction SilentlyContinue) { Remove-NetFirewallRule -Name $rule }
    if (Get-ScheduledTask -TaskName $task -ErrorAction SilentlyContinue) {
        Stop-ScheduledTask -TaskName $task
        Unregister-ScheduledTask -TaskName $task -Confirm:$false
    }
    return
}
$profile = Get-NetConnectionProfile -InterfaceAlias $InterfaceAlias
$ip = @(Get-NetIPAddress -InterfaceAlias $InterfaceAlias -AddressFamily IPv4 -AddressState Preferred)
if ($ip.Count -ne 1) { throw 'Select an interface with one home IPv4 address.' }
$address = $ip[0].IPAddress
$prefix = $ip[0].PrefixLength
if (!(($address -match '^10\.' -and $prefix -ge 8) -or
      ($address -match '^192\.168\.' -and $prefix -ge 16) -or
      ($address -match '^172\.(1[6-9]|2\d|3[01])\.' -and $prefix -ge 12))) {
    throw 'Expected a private home subnet.'
}
if (!(Test-Path "$root/active.json")) { throw 'Deploy the loopback site first.' }
if (!(Test-Path "$root/Quest-WiFi.crt")) { & "$PSScriptRoot/certificate.ps1" $address }
$node = (Get-Command node.exe).Source
& $node -e "const c=new (require('node:crypto').X509Certificate)(require('fs').readFileSync(process.argv[1])); if(!c.checkIP(process.argv[2]) || Date.parse(c.validTo)<=Date.now()) process.exit(1)" "$root/wifi.pem" $address
if ($LASTEXITCODE) { throw 'Rotate the Wi-Fi certificate. See docs/deployment.md.' }
@{ alias=$InterfaceAlias; profile=$profile.InstanceID; address=$address; prefix=$prefix; node=$node } |
    ConvertTo-Json | Set-Content "$root/wifi.json"
$action = New-ScheduledTaskAction -Execute "$PSHOME\pwsh.exe" -Argument ('-NoProfile -NonInteractive -File "' + $PSScriptRoot + '\wifi.ps1"')
$user = [Security.Principal.WindowsIdentity]::GetCurrent().Name
$principal = New-ScheduledTaskPrincipal -UserId $user -LogonType S4U -RunLevel Limited
$settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -ExecutionTimeLimit ([TimeSpan]::Zero) -RestartCount 5 -RestartInterval (New-TimeSpan -Minutes 1) -StartWhenAvailable
if (Get-ScheduledTask -TaskName $task -ErrorAction SilentlyContinue) { Stop-ScheduledTask -TaskName $task }
Register-ScheduledTask -TaskName $task -Action $action -Principal $principal -Trigger (New-ScheduledTaskTrigger -AtStartup) -Settings $settings -Force | Out-Null
if (Get-NetFirewallRule -Name $rule -ErrorAction SilentlyContinue) { Remove-NetFirewallRule -Name $rule }
New-NetFirewallRule -Name $rule -DisplayName $task -Direction Inbound -Action Allow -Protocol TCP -LocalPort 8443 -Program $node -InterfaceAlias $InterfaceAlias -LocalAddress $address -RemoteAddress "$address/$prefix" -EdgeTraversalPolicy Block | Out-Null
Start-ScheduledTask -TaskName $task
& $node "$PSScriptRoot/check-wifi.mjs"
if ($LASTEXITCODE) { throw 'The Wi-Fi task did not serve the current release with the expected certificate.' }
Get-FileHash "$root/Quest-WiFi.crt"
