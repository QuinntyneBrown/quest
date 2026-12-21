#Requires -Version 7.4
using namespace System.Security.Cryptography
using namespace System.Security.Cryptography.X509Certificates
param([Parameter(Mandatory)][ipaddress]$Address)
$ErrorActionPreference = 'Stop'
$root = Join-Path $env:LOCALAPPDATA QuestLocal
if (Test-Path "$root/Quest-WiFi.crt") { throw 'Remove the previous Wi-Fi certificate before rotating trust.' }
$start = [DateTimeOffset]::UtcNow.AddMinutes(-10)
$issuerKey = [RSA]::Create(3072)
$serverKey = [RSA]::Create(2048)
try {
    $issuer = [CertificateRequest]::new("CN=Quest Wi-Fi $Address", $issuerKey, [HashAlgorithmName]::SHA256, [RSASignaturePadding]::Pkcs1)
    $issuer.CertificateExtensions.Add([X509BasicConstraintsExtension]::new($true,$true,0,$true))
    $issuer.CertificateExtensions.Add([X509KeyUsageExtension]::new([X509KeyUsageFlags]::KeyCertSign,$true))
    $ca = $issuer.CreateSelfSigned($start, $start.AddDays(366))
    $server = [CertificateRequest]::new("CN=$Address", $serverKey, [HashAlgorithmName]::SHA256, [RSASignaturePadding]::Pkcs1)
    $san = [SubjectAlternativeNameBuilder]::new()
    $san.AddIpAddress($Address)
    $server.CertificateExtensions.Add($san.Build())
    $server.CertificateExtensions.Add([X509BasicConstraintsExtension]::new($false,$false,0,$true))
    $usage = [OidCollection]::new()
    [void]$usage.Add([Oid]::new('1.3.6.1.5.5.7.3.1'))
    $server.CertificateExtensions.Add([X509EnhancedKeyUsageExtension]::new($usage,$false))
    $leaf = $server.Create($ca, $start, $start.AddDays(365), [RandomNumberGenerator]::GetBytes(16))
    $keyFile = New-Item -ItemType File -Path "$root/wifi.key"
    $acl = Get-Acl -LiteralPath $keyFile.FullName
    $acl.SetAccessRuleProtection($true, $false)
    $acl.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new(
        [Security.Principal.WindowsIdentity]::GetCurrent().User, 'FullControl', 'Allow'))
    Set-Acl -LiteralPath $keyFile.FullName -AclObject $acl
    [IO.File]::WriteAllText($keyFile.FullName, $serverKey.ExportPkcs8PrivateKeyPem())
    [IO.File]::WriteAllText("$root/wifi.pem", $leaf.ExportCertificatePem())
    [IO.File]::WriteAllBytes("$root/Quest-WiFi.crt", $ca.RawData)
} finally {
    if ($leaf) { $leaf.Dispose() }
    if ($ca) { $ca.Dispose() }
    $issuerKey.Dispose()
    $serverKey.Dispose()
}
