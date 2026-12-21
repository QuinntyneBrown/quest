# L2-036 AC2 and AC3. Exercise the installed host using Windows trust.
$ErrorActionPreference = 'Stop'
if ('127.0.0.4' -notin [Net.Dns]::GetHostAddresses('quest.local').IPAddressToString) { throw 'Wrong loopback address' }
$task = Get-ScheduledTask -TaskName 'Quest Local'
if ($task.State -ne 'Running' -or 'MSFT_TaskBootTrigger' -notin $task.Triggers.CimClass.CimClassName) { throw 'Missing startup task' }
$response = Invoke-WebRequest https://quest.local/routes/pyramid-30/ride -UseBasicParsing
if ($response.Content -notmatch '<qs-root' -or !$response.Headers['Content-Security-Policy']) { throw 'Missing shell or CSP' }
$version = (Get-Content "$PSScriptRoot/../../VERSION" -Raw).Trim()
if ($response.Headers['X-Quest-Version'] -ne $version) { throw 'Release mismatch' }
try {
    Invoke-WebRequest https://quest.local/missing.js -UseBasicParsing
    throw 'Missing assets must return 404'
} catch {
    if ($_.Exception.Response.StatusCode -ne 404) { throw }
}
"Quest v$version is running"
