param()
$ErrorActionPreference='Stop'
$root=Split-Path $PSScriptRoot -Parent
Set-Location $root
$sdkVersion='1.0.2903.40'
$sdk=Join-Path $root '.cache/webview2'
$out=Join-Path $root 'release/lite'
New-Item -ItemType Directory -Force -Path $sdk,$out | Out-Null
$archive=Join-Path $sdk 'sdk.zip'
Invoke-WebRequest "https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/$sdkVersion/microsoft.web.webview2.$sdkVersion.nupkg" -OutFile $archive
Expand-Archive $archive -DestinationPath $sdk -Force
Copy-Item "$sdk/lib/net462/Microsoft.Web.WebView2.Core.dll" $out
Copy-Item "$sdk/lib/net462/Microsoft.Web.WebView2.WinForms.dll" $out
Copy-Item "$sdk/runtimes/win-x64/native/WebView2Loader.dll" $out
Copy-Item "$sdk/LICENSE.txt" (Join-Path $out 'WebView2-LICENSE.txt')
Copy-Item 'src' $out -Recurse -Force
$compiler=Join-Path $env:WINDIR 'Microsoft.NET/Framework64/v4.0.30319/csc.exe'
$program=Join-Path $root 'desktop-lite/Program.cs'
$manifest=Join-Path $root 'desktop-lite/app.manifest'
if(!(Test-Path -LiteralPath $program)){throw "Missing program source: $program"}
if(!(Test-Path -LiteralPath $manifest)){throw "Missing application manifest: $manifest"}
& $compiler /nologo /target:winexe /platform:x64 /optimize+ "/out:$out/Fattet L3bet.exe" "/win32manifest:$manifest" /reference:System.dll /reference:System.Core.dll /reference:System.Drawing.dll /reference:System.Windows.Forms.dll "/reference:$out/Microsoft.Web.WebView2.Core.dll" "/reference:$out/Microsoft.Web.WebView2.WinForms.dll" "$program"
if($LASTEXITCODE -ne 0){throw 'Lite native compilation failed'}
@'
<?xml version="1.0" encoding="utf-8"?>
<configuration><startup><supportedRuntime version="v4.0" sku=".NETFramework,Version=v4.8" /></startup></configuration>
'@ | Set-Content (Join-Path $out 'Fattet L3bet.exe.config') -Encoding UTF8
@'
[InternetShortcut]
URL=https://developer.microsoft.com/en-us/microsoft-edge/webview2/#download-section
'@ | Set-Content (Join-Path $out 'WebView2-Download.url') -Encoding ASCII
Copy-Item 'desktop-lite/START-HERE.txt' $out
$version=(Get-Content package.json -Raw | ConvertFrom-Json).version
$zip=Join-Path $root "release/Fattet-L3bet-Windows-Lite-$version.zip"
Compress-Archive "$out/*" $zip -Force
$size=(Get-Item $zip).Length
if($size -gt 8MB){throw "Lite package unexpectedly large: $size bytes"}
Write-Output "Lite package: $size bytes"
Get-FileHash $zip -Algorithm SHA256
