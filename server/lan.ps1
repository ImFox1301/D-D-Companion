param([Parameter(Mandatory=$true)][ipaddress]$Address)
$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot)
New-Item -ItemType Directory -Force -Path .test-data | Out-Null
$rsa = [System.Security.Cryptography.RSA]::Create(2048)
$req = [System.Security.Cryptography.X509Certificates.CertificateRequest]::new(
    "CN=$Address",$rsa,[System.Security.Cryptography.HashAlgorithmName]::SHA256,
    [System.Security.Cryptography.RSASignaturePadding]::Pkcs1)
$san = [System.Security.Cryptography.X509Certificates.SubjectAlternativeNameBuilder]::new()
$san.AddIpAddress($Address)
$req.CertificateExtensions.Add($san.Build())
$eku = [System.Security.Cryptography.OidCollection]::new()
$null = $eku.Add([System.Security.Cryptography.Oid]::new('1.3.6.1.5.5.7.3.1'))
$req.CertificateExtensions.Add([System.Security.Cryptography.X509Certificates.X509EnhancedKeyUsageExtension]::new($eku,$false))
$cert = $req.CreateSelfSigned([DateTimeOffset]::Now.AddMinutes(-5),[DateTimeOffset]::Now.AddHours(5))
$env:LAN_PASSWORD = [Convert]::ToHexString([System.Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
$file = ".test-data/lan-$([guid]::NewGuid()).pfx"
try {
    [IO.File]::WriteAllBytes((Join-Path $PWD $file),$cert.Export([System.Security.Cryptography.X509Certificates.X509ContentType]::Pfx,$env:LAN_PASSWORD))
    $cert.GetCertHashString([System.Security.Cryptography.HashAlgorithmName]::SHA256)
    Write-Host "QR: .test-data/lan.svg"
    node server/lan.mjs $Address $file
} finally {
    Remove-Item Env:LAN_PASSWORD -ErrorAction SilentlyContinue
    if (Test-Path -LiteralPath $file) { Remove-Item -LiteralPath $file }
    $cert.Dispose()
    $rsa.Dispose()
}
