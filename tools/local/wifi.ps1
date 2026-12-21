#Requires -Version 7.4
# Limited startup task. Keep the listener tied to the original network even
# when a different network assigns this computer the same IPv4 address.
$ErrorActionPreference = 'Stop'
$config = Get-Content "$env:LOCALAPPDATA/QuestLocal/wifi.json" -Raw | ConvertFrom-Json
$server = $null
try {
    while ($true) {
        $connection = Get-NetConnectionProfile -InterfaceAlias $config.alias -ErrorAction SilentlyContinue
        $onHomeNetwork = $connection -and $connection.InstanceID -eq $config.profile -and
            (Get-NetIPAddress -InterfaceIndex $connection.InterfaceIndex -IPAddress $config.address -PrefixLength $config.prefix -ErrorAction SilentlyContinue)
        if ($onHomeNetwork -and (!$server -or $server.HasExited)) {
            if ($server) { $server.Dispose() }
            $server = Start-Process -FilePath $config.node -WindowStyle Hidden -PassThru -ArgumentList @(
                ('"' + $PSScriptRoot + '\host.mjs"'), $config.address, $config.prefix
            )
        } elseif (!$onHomeNetwork -and $server -and !$server.HasExited) {
            $server.Kill()
        }
        Start-Sleep -Seconds 10
    }
} finally {
    if ($server) {
        if (!$server.HasExited) { $server.Kill() }
        $server.Dispose()
    }
}
