param(
    [Parameter(Mandatory = $true)][string]$JavaHome,
    [Parameter(Mandatory = $true)][string]$AndroidSdk
)

$ErrorActionPreference = 'Stop'
$studyApp = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).ProviderPath
$env:JAVA_HOME = (Resolve-Path -LiteralPath $JavaHome).ProviderPath
$env:ANDROID_HOME = (Resolve-Path -LiteralPath $AndroidSdk).ProviderPath
$env:ANDROID_SDK_ROOT = $env:ANDROID_HOME
$studyKeytool = Join-Path $env:JAVA_HOME 'bin/keytool.exe'
$studyVerifier = Join-Path $env:ANDROID_HOME 'build-tools/36.0.0/apksigner.bat'
$studySigning = Join-Path $env:LOCALAPPDATA 'JianghuStudy/signing'
$env:STUDY_ANDROID_KEYSTORE = Join-Path $studySigning 'release.p12'
$studyPasswordFile = Join-Path $studySigning 'store-password.txt'

if (!(Test-Path -LiteralPath $studyKeytool) -or !(Test-Path -LiteralPath $studyVerifier)) {
    throw 'Build requires JDK 21 and Android SDK Build-Tools 36.0.0.'
}
New-Item -Path $studySigning -ItemType Directory -Force | Out-Null
if (!(Test-Path -LiteralPath $studyPasswordFile)) {
    if (Test-Path -LiteralPath $env:STUDY_ANDROID_KEYSTORE) { throw 'Existing keystore password is missing.' }
    $studySecret = [Security.Cryptography.RandomNumberGenerator]::GetBytes(32)
    [IO.File]::WriteAllText($studyPasswordFile, [Convert]::ToHexString($studySecret))
}
$env:STUDY_ANDROID_STORE_PASSWORD = [IO.File]::ReadAllText($studyPasswordFile).Trim()
try {
    if (!(Test-Path -LiteralPath $env:STUDY_ANDROID_KEYSTORE)) {
        & $studyKeytool -genkeypair -alias jianghu-study -keyalg RSA -keysize 2048 -validity 10000 -storetype PKCS12 -keystore $env:STUDY_ANDROID_KEYSTORE -storepass:env STUDY_ANDROID_STORE_PASSWORD -dname 'CN=Jianghu Study Local Release' -noprompt
        if ($LASTEXITCODE -ne 0) { throw 'Could not generate release keystore.' }
    }
    Push-Location $studyApp
    try {
        npm run android:sync
        if ($LASTEXITCODE -ne 0) { throw 'Android assets could not be built and synced.' }
        Push-Location (Join-Path $studyApp 'android')
        try {
            & .\gradlew.bat assembleRelease
            if ($LASTEXITCODE -ne 0) { throw 'Gradle release build failed.' }
        } finally { Pop-Location }
        $studyApk = Join-Path $studyApp 'android/app/build/outputs/apk/release/app-release.apk'
        & $studyVerifier verify --print-certs $studyApk
        if ($LASTEXITCODE -ne 0) { throw 'APK signature verification failed.' }
        $studyRelease = Join-Path $studyApp 'release'
        New-Item -Path $studyRelease -ItemType Directory -Force | Out-Null
        $studyVersion = (Get-Content -LiteralPath (Join-Path $studyApp 'package.json') -Raw | ConvertFrom-Json).version
        $studyOutput = Join-Path $studyRelease "JianghuStudy-$studyVersion.apk"
        Copy-Item -LiteralPath $studyApk -Destination $studyOutput -Force
        Get-FileHash -LiteralPath $studyOutput -Algorithm SHA256
    } finally { Pop-Location }
} finally {
    Remove-Item Env:STUDY_ANDROID_STORE_PASSWORD -ErrorAction SilentlyContinue
    Remove-Item Env:STUDY_ANDROID_KEYSTORE -ErrorAction SilentlyContinue
}
