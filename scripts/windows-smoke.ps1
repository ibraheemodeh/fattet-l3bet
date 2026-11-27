param([Parameter(Mandatory=$true)][string]$AppDirectory,[string]$OutputDirectory='test-output/windows',[switch]$Expanded,[switch]$AllGames)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName UIAutomationClient
Add-Type -AssemblyName UIAutomationTypes
Add-Type -AssemblyName System.Drawing
Add-Type @'
using System;
using System.Runtime.InteropServices;
public static class NativeWindow {
 [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
 [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hWnd);
}
'@
[NativeWindow]::SetProcessDPIAware() | Out-Null
$OutputDirectory=[IO.Path]::GetFullPath($OutputDirectory)
New-Item -ItemType Directory -Force -Path $OutputDirectory | Out-Null
$exe=Join-Path $AppDirectory 'Fattet L3bet.exe'
if(!(Test-Path $exe)){throw 'Packaged EXE is missing'}
$checks=[Collections.Generic.List[string]]::new()
$script:root=$null
$process=$null
function Read-Elements {
 return $script:root.FindAll([Windows.Automation.TreeScope]::Descendants,[Windows.Automation.Condition]::TrueCondition)
}
function Wait-Button([string]$Pattern) {
 $deadline=[DateTime]::UtcNow.AddSeconds(30)
 do {
  $all=Read-Elements
  foreach($el in $all){
   if($el.Current.ControlType -eq [Windows.Automation.ControlType]::Button -and $el.Current.Name -match $Pattern -and $el.Current.IsEnabled){return $el}
  }
  Start-Sleep -Milliseconds 250
 }while([DateTime]::UtcNow -lt $deadline)
 throw "Button did not appear: $Pattern"
}
function Invoke-Button([string]$Pattern) {
 $button=Wait-Button $Pattern
 $invoke=$button.GetCurrentPattern([Windows.Automation.InvokePattern]::Pattern)
 $invoke.Invoke()
 # InvokePattern queues the click; allow the renderer to commit its new tree.
 Start-Sleep -Milliseconds 400
}
function Save-Evidence([string]$Name) {
 $all=Read-Elements
 $names=@($all | ForEach-Object { [ordered]@{name=$_.Current.Name;type=$_.Current.ControlType.ProgrammaticName;enabled=$_.Current.IsEnabled} })
 $names | ConvertTo-Json -Depth 4 | Set-Content (Join-Path $OutputDirectory "$Name-ui.json") -Encoding utf8
 $rect=$script:root.Current.BoundingRectangle
 if($rect.Width -gt 0 -and $rect.Height -gt 0){
  $bitmap=[Drawing.Bitmap]::new([int]$rect.Width,[int]$rect.Height)
  $graphics=[Drawing.Graphics]::FromImage($bitmap)
  try{
   $graphics.CopyFromScreen([int]$rect.Left,[int]$rect.Top,0,0,$bitmap.Size)
   $bitmap.Save((Join-Path $OutputDirectory "$Name.png"),[Drawing.Imaging.ImageFormat]::Png)
  }finally{$graphics.Dispose();$bitmap.Dispose()}
 }
}
try {
 $process=Start-Process -FilePath $exe -ArgumentList '--force-renderer-accessibility' -PassThru
 $deadline=[DateTime]::UtcNow.AddSeconds(40)
 do {
  $process.Refresh()
  if($process.HasExited){throw "App exited at launch: $($process.ExitCode)"}
  if($process.MainWindowHandle -ne [IntPtr]::Zero){break}
  Start-Sleep -Milliseconds 250
 }while([DateTime]::UtcNow -lt $deadline)
 if($process.MainWindowHandle -eq [IntPtr]::Zero){throw 'No native window appeared'}
 [NativeWindow]::SetForegroundWindow($process.MainWindowHandle) | Out-Null
 $script:root=[Windows.Automation.AutomationElement]::FromHandle($process.MainWindowHandle)
 $checks.Add('Native EXE launched and created a window')
 Wait-Button 'العب طرنيب' | Out-Null
 $checks.Add('Arabic home screen rendered and exposed working controls')
 Save-Evidence '01-home'
 $transform=$script:root.GetCurrentPattern([Windows.Automation.TransformPattern]::Pattern)
 $original=$script:root.Current.BoundingRectangle
 $transform.Resize(780,640)
 Start-Sleep -Milliseconds 500
 Save-Evidence '01-home-compact'
 $transform.Resize($original.Width,$original.Height)
 Start-Sleep -Milliseconds 500
 Invoke-Button 'العب طرنيب'
 Wait-Button '^باس$' | Out-Null
 $checks.Add('Tarneeb opened and human bid controls appeared')
 Save-Evidence '02-tarneeb-bidding'
 Invoke-Button '^باس$'
 $checks.Add('Human pass button invoked through native Windows UI Automation')
 Invoke-Button '^قواعد اللعبة$'
 Wait-Button 'فهمت، كمّل' | Out-Null
 $checks.Add('Rules dialog opened from running packaged game')
 Invoke-Button 'فهمت، كمّل'
 Save-Evidence '03-tarneeb-playing'
 if($Expanded){
  foreach($gameName in @('طرنيب سوري ٤١','٤٠٠')){
   Invoke-Button 'الألعاب'
   Invoke-Button $gameName
   Invoke-Button '^ابدأ الجديدة$'
   Wait-Button '^3$' | Out-Null
   Save-Evidence $(if($gameName -eq '٤٠٠'){'05-400'}else{'04-syrian'})
   Invoke-Button '^3$'
   $checks.Add("Expanded game opened and accepted an individual bid: $gameName")
  }
  Invoke-Button 'الألعاب'
  Invoke-Button 'بصرة'
  Invoke-Button '^ابدأ الجديدة$'
  Invoke-Button '^(?:[2-9]|10|J|Q|K|A) (?:بستوني|كبة|ديناري|سنك)$'
  Invoke-Button '^(?:خذ [0-9]+ أوراق|ضع الورقة على الطاولة)$'
  $checks.Add('Basra opened, previewed a human card and confirmed the move')
  Save-Evidence '06-basra'
  Invoke-Button 'الألعاب'
  Invoke-Button 'سوليتير العنكبوت'
  Invoke-Button '^ابدأ الجديدة$'
  Invoke-Button 'وزّع صفًا'
  Wait-Button 'وزّع صفًا · 4' | Out-Null
  Invoke-Button 'تراجع'
  Wait-Button 'وزّع صفًا · 5' | Out-Null
  $checks.Add('Spider opened, dealt ten cards and undid the deal')
  Save-Evidence '07-spider'
  Invoke-Button 'جرّب تحدي 10 دقائق'
  Invoke-Button '^تأكيد وبدء لعبة جديدة
  Invoke-Button 'جرّب تحدي 4 دقائق'
  Invoke-Button '^تأكيد وبدء لعبة جديدة$'
  Wait-Button 'إنهاء وتسليم النتيجة' | Out-Null
  Save-Evidence '08-solitaire-time-trial'
  Invoke-Button 'إنهاء وتسليم النتيجة'
  Invoke-Button 'تأكيد إنهاء التدريب'
  $checks.Add('Solitaire timed practice opened and submitted through native Windows UI')
  Invoke-Button '^الألعاب$'
  Invoke-Button '^العب كاسحة الألغام$'
  # A finished Solitaire trial may launch Mines directly, with no restart prompt.
  $restartAvailable=$false
  foreach($el in (Read-Elements)){
   if($el.Current.ControlType -eq [Windows.Automation.ControlType]::Button -and $el.Current.Name -match '^ابدأ الجديدة$' -and $el.Current.IsEnabled){$restartAvailable=$true;break}
  }
  if($restartAvailable){Invoke-Button '^ابدأ الجديدة$'}
  Invoke-Button 'جرّب شبكة جواكر'
  Invoke-Button 'تدريب ٥ دقائق'
  Invoke-Button '^تأكيد وبدء لعبة جديدة$'
  Wait-Button 'إنهاء التدريب' | Out-Null
  Save-Evidence '09-mines-five-minute-practice'
  Invoke-Button '^إنهاء التدريب$'
  Invoke-Button '^تأكيد إنهاء التدريب$'
  $checks.Add('Mines five-minute practice opened and submitted through native Windows UI')
 }
 if($AllGames){
  $catalogPath=Join-Path $OutputDirectory 'catalog.json'
  & node -e "require('node:fs').writeFileSync(process.argv[1],JSON.stringify(require('./src/catalog.js').map(g=>({id:g.id,name:g.name}))),'utf8')" $catalogPath
  if($LASTEXITCODE -ne 0){throw 'Could not export the catalog'}
  $games=Get-Content -Raw -Encoding UTF8 $catalogPath | ConvertFrom-Json
  if($games.Count -ne 50){throw 'Expected exactly 50 games in the packaged catalog test'}
  foreach($g in $games){
   Write-Output ("Testing catalog game: "+$g.id)
   Invoke-Button '^الألعاب$'
   if($g.id -eq 'tarneeb'){Save-Evidence '08-library'}
   Invoke-Button ('^العب '+[regex]::Escape($g.name)+'$')
   # A completed previous game can launch directly without a restart prompt.
   $restartAvailable=$false
   foreach($el in (Read-Elements)){
    if($el.Current.ControlType -eq [Windows.Automation.ControlType]::Button -and $el.Current.Name -match '^ابدأ الجديدة$' -and $el.Current.IsEnabled){$restartAvailable=$true;break}
   }
   if($restartAvailable){Invoke-Button '^ابدأ الجديدة$'}
   Wait-Button '^قواعد اللعبة$' | Out-Null
   Invoke-Button '^قواعد اللعبة$'
   Invoke-Button '^فهمت، كمّل$'
   $checks.Add("Catalog game opened and rules dialog responded: $($g.id)")
   if($g.id -in @('kout6','baloot','hand','oono','bank','jackaroo','dama','shesh','ludo')){Save-Evidence ('game-'+$g.id)}
  }
 }
 $result=[ordered]@{status='passed';platform=[Environment]::OSVersion.VersionString;executable=$exe;checks=$checks;testedAt=[DateTime]::UtcNow.ToString('o');scope='Native Windows launch, rendered home, bidding and rules dialog. Expanded mode also tests Syrian/400 bids, Basra card confirmation, Spider deal/undo. AllGames checks every catalog entry and its rules dialog when requested. Rules covered separately by Node/DOM tests.'}
 $result | ConvertTo-Json -Depth 6 | Tee-Object -FilePath (Join-Path $OutputDirectory 'result.json')
} catch {
 if($script:root){try{Save-Evidence 'failure'; Get-Content (Join-Path $OutputDirectory 'failure-ui.json') | Write-Output}catch{}}
 [ordered]@{status='failed';checks=$checks;error=$_.Exception.Message} | ConvertTo-Json -Depth 6 | Set-Content (Join-Path $OutputDirectory 'result.json') -Encoding utf8
 throw
} finally {
 if($process -and !$process.HasExited){Stop-Process -Id $process.Id -Force -ErrorAction SilentlyContinue}
}


  Wait-Button '^إنهاء التدريب
  Invoke-Button 'جرّب تحدي 4 دقائق'
  Invoke-Button '^تأكيد وبدء لعبة جديدة$'
  Wait-Button 'إنهاء وتسليم النتيجة' | Out-Null
  Save-Evidence '08-solitaire-time-trial'
  Invoke-Button 'إنهاء وتسليم النتيجة'
  Invoke-Button 'تأكيد إنهاء التدريب'
  $checks.Add('Solitaire timed practice opened and submitted through native Windows UI')
  Invoke-Button '^الألعاب$'
  Invoke-Button '^العب كاسحة الألغام$'
  # A finished Solitaire trial may launch Mines directly, with no restart prompt.
  $restartAvailable=$false
  foreach($el in (Read-Elements)){
   if($el.Current.ControlType -eq [Windows.Automation.ControlType]::Button -and $el.Current.Name -match '^ابدأ الجديدة$' -and $el.Current.IsEnabled){$restartAvailable=$true;break}
  }
  if($restartAvailable){Invoke-Button '^ابدأ الجديدة$'}
  Invoke-Button 'جرّب شبكة جواكر'
  Invoke-Button 'تدريب ٥ دقائق'
  Invoke-Button '^تأكيد وبدء لعبة جديدة$'
  Wait-Button 'إنهاء التدريب' | Out-Null
  Save-Evidence '09-mines-five-minute-practice'
  Invoke-Button '^إنهاء التدريب$'
  Invoke-Button '^تأكيد إنهاء التدريب$'
  $checks.Add('Mines five-minute practice opened and submitted through native Windows UI')
 }
 if($AllGames){
  $catalogPath=Join-Path $OutputDirectory 'catalog.json'
  & node -e "require('node:fs').writeFileSync(process.argv[1],JSON.stringify(require('./src/catalog.js').map(g=>({id:g.id,name:g.name}))),'utf8')" $catalogPath
  if($LASTEXITCODE -ne 0){throw 'Could not export the catalog'}
  $games=Get-Content -Raw -Encoding UTF8 $catalogPath | ConvertFrom-Json
  if($games.Count -ne 50){throw 'Expected exactly 50 games in the packaged catalog test'}
  foreach($g in $games){
   Write-Output ("Testing catalog game: "+$g.id)
   Invoke-Button '^الألعاب$'
   if($g.id -eq 'tarneeb'){Save-Evidence '08-library'}
   Invoke-Button ('^العب '+[regex]::Escape($g.name)+'$')
   # A completed previous game can launch directly without a restart prompt.
   $restartAvailable=$false
   foreach($el in (Read-Elements)){
    if($el.Current.ControlType -eq [Windows.Automation.ControlType]::Button -and $el.Current.Name -match '^ابدأ الجديدة$' -and $el.Current.IsEnabled){$restartAvailable=$true;break}
   }
   if($restartAvailable){Invoke-Button '^ابدأ الجديدة$'}
   Wait-Button '^قواعد اللعبة$' | Out-Null
   Invoke-Button '^قواعد اللعبة$'
   Invoke-Button '^فهمت، كمّل$'
   $checks.Add("Catalog game opened and rules dialog responded: $($g.id)")
   if($g.id -in @('kout6','baloot','hand','oono','bank','jackaroo','dama','shesh','ludo')){Save-Evidence ('game-'+$g.id)}
  }
 }
 $result=[ordered]@{status='passed';platform=[Environment]::OSVersion.VersionString;executable=$exe;checks=$checks;testedAt=[DateTime]::UtcNow.ToString('o');scope='Native Windows launch, rendered home, bidding and rules dialog. Expanded mode also tests Syrian/400 bids, Basra card confirmation, Spider deal/undo. AllGames checks every catalog entry and its rules dialog when requested. Rules covered separately by Node/DOM tests.'}
 $result | ConvertTo-Json -Depth 6 | Tee-Object -FilePath (Join-Path $OutputDirectory 'result.json')
} catch {
 if($script:root){try{Save-Evidence 'failure'; Get-Content (Join-Path $OutputDirectory 'failure-ui.json') | Write-Output}catch{}}
 [ordered]@{status='failed';checks=$checks;error=$_.Exception.Message} | ConvertTo-Json -Depth 6 | Set-Content (Join-Path $OutputDirectory 'result.json') -Encoding utf8
 throw
} finally {
 if($process -and !$process.HasExited){Stop-Process -Id $process.Id -Force -ErrorAction SilentlyContinue}
}

 | Out-Null
  Save-Evidence '07-spider-ten-minute-practice'
  Invoke-Button '^إنهاء التدريب
  Invoke-Button 'جرّب تحدي 4 دقائق'
  Invoke-Button '^تأكيد وبدء لعبة جديدة$'
  Wait-Button 'إنهاء وتسليم النتيجة' | Out-Null
  Save-Evidence '08-solitaire-time-trial'
  Invoke-Button 'إنهاء وتسليم النتيجة'
  Invoke-Button 'تأكيد إنهاء التدريب'
  $checks.Add('Solitaire timed practice opened and submitted through native Windows UI')
  Invoke-Button '^الألعاب$'
  Invoke-Button '^العب كاسحة الألغام$'
  # A finished Solitaire trial may launch Mines directly, with no restart prompt.
  $restartAvailable=$false
  foreach($el in (Read-Elements)){
   if($el.Current.ControlType -eq [Windows.Automation.ControlType]::Button -and $el.Current.Name -match '^ابدأ الجديدة$' -and $el.Current.IsEnabled){$restartAvailable=$true;break}
  }
  if($restartAvailable){Invoke-Button '^ابدأ الجديدة$'}
  Invoke-Button 'جرّب شبكة جواكر'
  Invoke-Button 'تدريب ٥ دقائق'
  Invoke-Button '^تأكيد وبدء لعبة جديدة$'
  Wait-Button 'إنهاء التدريب' | Out-Null
  Save-Evidence '09-mines-five-minute-practice'
  Invoke-Button '^إنهاء التدريب$'
  Invoke-Button '^تأكيد إنهاء التدريب$'
  $checks.Add('Mines five-minute practice opened and submitted through native Windows UI')
 }
 if($AllGames){
  $catalogPath=Join-Path $OutputDirectory 'catalog.json'
  & node -e "require('node:fs').writeFileSync(process.argv[1],JSON.stringify(require('./src/catalog.js').map(g=>({id:g.id,name:g.name}))),'utf8')" $catalogPath
  if($LASTEXITCODE -ne 0){throw 'Could not export the catalog'}
  $games=Get-Content -Raw -Encoding UTF8 $catalogPath | ConvertFrom-Json
  if($games.Count -ne 50){throw 'Expected exactly 50 games in the packaged catalog test'}
  foreach($g in $games){
   Write-Output ("Testing catalog game: "+$g.id)
   Invoke-Button '^الألعاب$'
   if($g.id -eq 'tarneeb'){Save-Evidence '08-library'}
   Invoke-Button ('^العب '+[regex]::Escape($g.name)+'$')
   # A completed previous game can launch directly without a restart prompt.
   $restartAvailable=$false
   foreach($el in (Read-Elements)){
    if($el.Current.ControlType -eq [Windows.Automation.ControlType]::Button -and $el.Current.Name -match '^ابدأ الجديدة$' -and $el.Current.IsEnabled){$restartAvailable=$true;break}
   }
   if($restartAvailable){Invoke-Button '^ابدأ الجديدة$'}
   Wait-Button '^قواعد اللعبة$' | Out-Null
   Invoke-Button '^قواعد اللعبة$'
   Invoke-Button '^فهمت، كمّل$'
   $checks.Add("Catalog game opened and rules dialog responded: $($g.id)")
   if($g.id -in @('kout6','baloot','hand','oono','bank','jackaroo','dama','shesh','ludo')){Save-Evidence ('game-'+$g.id)}
  }
 }
 $result=[ordered]@{status='passed';platform=[Environment]::OSVersion.VersionString;executable=$exe;checks=$checks;testedAt=[DateTime]::UtcNow.ToString('o');scope='Native Windows launch, rendered home, bidding and rules dialog. Expanded mode also tests Syrian/400 bids, Basra card confirmation, Spider deal/undo. AllGames checks every catalog entry and its rules dialog when requested. Rules covered separately by Node/DOM tests.'}
 $result | ConvertTo-Json -Depth 6 | Tee-Object -FilePath (Join-Path $OutputDirectory 'result.json')
} catch {
 if($script:root){try{Save-Evidence 'failure'; Get-Content (Join-Path $OutputDirectory 'failure-ui.json') | Write-Output}catch{}}
 [ordered]@{status='failed';checks=$checks;error=$_.Exception.Message} | ConvertTo-Json -Depth 6 | Set-Content (Join-Path $OutputDirectory 'result.json') -Encoding utf8
 throw
} finally {
 if($process -and !$process.HasExited){Stop-Process -Id $process.Id -Force -ErrorAction SilentlyContinue}
}


  Invoke-Button '^تأكيد إنهاء التدريب
  Invoke-Button 'جرّب تحدي 4 دقائق'
  Invoke-Button '^تأكيد وبدء لعبة جديدة$'
  Wait-Button 'إنهاء وتسليم النتيجة' | Out-Null
  Save-Evidence '08-solitaire-time-trial'
  Invoke-Button 'إنهاء وتسليم النتيجة'
  Invoke-Button 'تأكيد إنهاء التدريب'
  $checks.Add('Solitaire timed practice opened and submitted through native Windows UI')
  Invoke-Button '^الألعاب$'
  Invoke-Button '^العب كاسحة الألغام$'
  # A finished Solitaire trial may launch Mines directly, with no restart prompt.
  $restartAvailable=$false
  foreach($el in (Read-Elements)){
   if($el.Current.ControlType -eq [Windows.Automation.ControlType]::Button -and $el.Current.Name -match '^ابدأ الجديدة$' -and $el.Current.IsEnabled){$restartAvailable=$true;break}
  }
  if($restartAvailable){Invoke-Button '^ابدأ الجديدة$'}
  Invoke-Button 'جرّب شبكة جواكر'
  Invoke-Button 'تدريب ٥ دقائق'
  Invoke-Button '^تأكيد وبدء لعبة جديدة$'
  Wait-Button 'إنهاء التدريب' | Out-Null
  Save-Evidence '09-mines-five-minute-practice'
  Invoke-Button '^إنهاء التدريب$'
  Invoke-Button '^تأكيد إنهاء التدريب$'
  $checks.Add('Mines five-minute practice opened and submitted through native Windows UI')
 }
 if($AllGames){
  $catalogPath=Join-Path $OutputDirectory 'catalog.json'
  & node -e "require('node:fs').writeFileSync(process.argv[1],JSON.stringify(require('./src/catalog.js').map(g=>({id:g.id,name:g.name}))),'utf8')" $catalogPath
  if($LASTEXITCODE -ne 0){throw 'Could not export the catalog'}
  $games=Get-Content -Raw -Encoding UTF8 $catalogPath | ConvertFrom-Json
  if($games.Count -ne 50){throw 'Expected exactly 50 games in the packaged catalog test'}
  foreach($g in $games){
   Write-Output ("Testing catalog game: "+$g.id)
   Invoke-Button '^الألعاب$'
   if($g.id -eq 'tarneeb'){Save-Evidence '08-library'}
   Invoke-Button ('^العب '+[regex]::Escape($g.name)+'$')
   # A completed previous game can launch directly without a restart prompt.
   $restartAvailable=$false
   foreach($el in (Read-Elements)){
    if($el.Current.ControlType -eq [Windows.Automation.ControlType]::Button -and $el.Current.Name -match '^ابدأ الجديدة$' -and $el.Current.IsEnabled){$restartAvailable=$true;break}
   }
   if($restartAvailable){Invoke-Button '^ابدأ الجديدة$'}
   Wait-Button '^قواعد اللعبة$' | Out-Null
   Invoke-Button '^قواعد اللعبة$'
   Invoke-Button '^فهمت، كمّل$'
   $checks.Add("Catalog game opened and rules dialog responded: $($g.id)")
   if($g.id -in @('kout6','baloot','hand','oono','bank','jackaroo','dama','shesh','ludo')){Save-Evidence ('game-'+$g.id)}
  }
 }
 $result=[ordered]@{status='passed';platform=[Environment]::OSVersion.VersionString;executable=$exe;checks=$checks;testedAt=[DateTime]::UtcNow.ToString('o');scope='Native Windows launch, rendered home, bidding and rules dialog. Expanded mode also tests Syrian/400 bids, Basra card confirmation, Spider deal/undo. AllGames checks every catalog entry and its rules dialog when requested. Rules covered separately by Node/DOM tests.'}
 $result | ConvertTo-Json -Depth 6 | Tee-Object -FilePath (Join-Path $OutputDirectory 'result.json')
} catch {
 if($script:root){try{Save-Evidence 'failure'; Get-Content (Join-Path $OutputDirectory 'failure-ui.json') | Write-Output}catch{}}
 [ordered]@{status='failed';checks=$checks;error=$_.Exception.Message} | ConvertTo-Json -Depth 6 | Set-Content (Join-Path $OutputDirectory 'result.json') -Encoding utf8
 throw
} finally {
 if($process -and !$process.HasExited){Stop-Process -Id $process.Id -Force -ErrorAction SilentlyContinue}
}


  $checks.Add('Spider ten-minute local practice opened and submitted through native Windows UI')
  Invoke-Button '^الألعاب
  Invoke-Button 'جرّب تحدي 4 دقائق'
  Invoke-Button '^تأكيد وبدء لعبة جديدة$'
  Wait-Button 'إنهاء وتسليم النتيجة' | Out-Null
  Save-Evidence '08-solitaire-time-trial'
  Invoke-Button 'إنهاء وتسليم النتيجة'
  Invoke-Button 'تأكيد إنهاء التدريب'
  $checks.Add('Solitaire timed practice opened and submitted through native Windows UI')
  Invoke-Button '^الألعاب$'
  Invoke-Button '^العب كاسحة الألغام$'
  # A finished Solitaire trial may launch Mines directly, with no restart prompt.
  $restartAvailable=$false
  foreach($el in (Read-Elements)){
   if($el.Current.ControlType -eq [Windows.Automation.ControlType]::Button -and $el.Current.Name -match '^ابدأ الجديدة$' -and $el.Current.IsEnabled){$restartAvailable=$true;break}
  }
  if($restartAvailable){Invoke-Button '^ابدأ الجديدة$'}
  Invoke-Button 'جرّب شبكة جواكر'
  Invoke-Button 'تدريب ٥ دقائق'
  Invoke-Button '^تأكيد وبدء لعبة جديدة$'
  Wait-Button 'إنهاء التدريب' | Out-Null
  Save-Evidence '09-mines-five-minute-practice'
  Invoke-Button '^إنهاء التدريب$'
  Invoke-Button '^تأكيد إنهاء التدريب$'
  $checks.Add('Mines five-minute practice opened and submitted through native Windows UI')
 }
 if($AllGames){
  $catalogPath=Join-Path $OutputDirectory 'catalog.json'
  & node -e "require('node:fs').writeFileSync(process.argv[1],JSON.stringify(require('./src/catalog.js').map(g=>({id:g.id,name:g.name}))),'utf8')" $catalogPath
  if($LASTEXITCODE -ne 0){throw 'Could not export the catalog'}
  $games=Get-Content -Raw -Encoding UTF8 $catalogPath | ConvertFrom-Json
  if($games.Count -ne 50){throw 'Expected exactly 50 games in the packaged catalog test'}
  foreach($g in $games){
   Write-Output ("Testing catalog game: "+$g.id)
   Invoke-Button '^الألعاب$'
   if($g.id -eq 'tarneeb'){Save-Evidence '08-library'}
   Invoke-Button ('^العب '+[regex]::Escape($g.name)+'$')
   # A completed previous game can launch directly without a restart prompt.
   $restartAvailable=$false
   foreach($el in (Read-Elements)){
    if($el.Current.ControlType -eq [Windows.Automation.ControlType]::Button -and $el.Current.Name -match '^ابدأ الجديدة$' -and $el.Current.IsEnabled){$restartAvailable=$true;break}
   }
   if($restartAvailable){Invoke-Button '^ابدأ الجديدة$'}
   Wait-Button '^قواعد اللعبة$' | Out-Null
   Invoke-Button '^قواعد اللعبة$'
   Invoke-Button '^فهمت، كمّل$'
   $checks.Add("Catalog game opened and rules dialog responded: $($g.id)")
   if($g.id -in @('kout6','baloot','hand','oono','bank','jackaroo','dama','shesh','ludo')){Save-Evidence ('game-'+$g.id)}
  }
 }
 $result=[ordered]@{status='passed';platform=[Environment]::OSVersion.VersionString;executable=$exe;checks=$checks;testedAt=[DateTime]::UtcNow.ToString('o');scope='Native Windows launch, rendered home, bidding and rules dialog. Expanded mode also tests Syrian/400 bids, Basra card confirmation, Spider deal/undo. AllGames checks every catalog entry and its rules dialog when requested. Rules covered separately by Node/DOM tests.'}
 $result | ConvertTo-Json -Depth 6 | Tee-Object -FilePath (Join-Path $OutputDirectory 'result.json')
} catch {
 if($script:root){try{Save-Evidence 'failure'; Get-Content (Join-Path $OutputDirectory 'failure-ui.json') | Write-Output}catch{}}
 [ordered]@{status='failed';checks=$checks;error=$_.Exception.Message} | ConvertTo-Json -Depth 6 | Set-Content (Join-Path $OutputDirectory 'result.json') -Encoding utf8
 throw
} finally {
 if($process -and !$process.HasExited){Stop-Process -Id $process.Id -Force -ErrorAction SilentlyContinue}
}


  Invoke-Button '^العب سوليتير
  Invoke-Button 'جرّب تحدي 4 دقائق'
  Invoke-Button '^تأكيد وبدء لعبة جديدة$'
  Wait-Button 'إنهاء وتسليم النتيجة' | Out-Null
  Save-Evidence '08-solitaire-time-trial'
  Invoke-Button 'إنهاء وتسليم النتيجة'
  Invoke-Button 'تأكيد إنهاء التدريب'
  $checks.Add('Solitaire timed practice opened and submitted through native Windows UI')
  Invoke-Button '^الألعاب$'
  Invoke-Button '^العب كاسحة الألغام$'
  # A finished Solitaire trial may launch Mines directly, with no restart prompt.
  $restartAvailable=$false
  foreach($el in (Read-Elements)){
   if($el.Current.ControlType -eq [Windows.Automation.ControlType]::Button -and $el.Current.Name -match '^ابدأ الجديدة$' -and $el.Current.IsEnabled){$restartAvailable=$true;break}
  }
  if($restartAvailable){Invoke-Button '^ابدأ الجديدة$'}
  Invoke-Button 'جرّب شبكة جواكر'
  Invoke-Button 'تدريب ٥ دقائق'
  Invoke-Button '^تأكيد وبدء لعبة جديدة$'
  Wait-Button 'إنهاء التدريب' | Out-Null
  Save-Evidence '09-mines-five-minute-practice'
  Invoke-Button '^إنهاء التدريب$'
  Invoke-Button '^تأكيد إنهاء التدريب$'
  $checks.Add('Mines five-minute practice opened and submitted through native Windows UI')
 }
 if($AllGames){
  $catalogPath=Join-Path $OutputDirectory 'catalog.json'
  & node -e "require('node:fs').writeFileSync(process.argv[1],JSON.stringify(require('./src/catalog.js').map(g=>({id:g.id,name:g.name}))),'utf8')" $catalogPath
  if($LASTEXITCODE -ne 0){throw 'Could not export the catalog'}
  $games=Get-Content -Raw -Encoding UTF8 $catalogPath | ConvertFrom-Json
  if($games.Count -ne 50){throw 'Expected exactly 50 games in the packaged catalog test'}
  foreach($g in $games){
   Write-Output ("Testing catalog game: "+$g.id)
   Invoke-Button '^الألعاب$'
   if($g.id -eq 'tarneeb'){Save-Evidence '08-library'}
   Invoke-Button ('^العب '+[regex]::Escape($g.name)+'$')
   # A completed previous game can launch directly without a restart prompt.
   $restartAvailable=$false
   foreach($el in (Read-Elements)){
    if($el.Current.ControlType -eq [Windows.Automation.ControlType]::Button -and $el.Current.Name -match '^ابدأ الجديدة$' -and $el.Current.IsEnabled){$restartAvailable=$true;break}
   }
   if($restartAvailable){Invoke-Button '^ابدأ الجديدة$'}
   Wait-Button '^قواعد اللعبة$' | Out-Null
   Invoke-Button '^قواعد اللعبة$'
   Invoke-Button '^فهمت، كمّل$'
   $checks.Add("Catalog game opened and rules dialog responded: $($g.id)")
   if($g.id -in @('kout6','baloot','hand','oono','bank','jackaroo','dama','shesh','ludo')){Save-Evidence ('game-'+$g.id)}
  }
 }
 $result=[ordered]@{status='passed';platform=[Environment]::OSVersion.VersionString;executable=$exe;checks=$checks;testedAt=[DateTime]::UtcNow.ToString('o');scope='Native Windows launch, rendered home, bidding and rules dialog. Expanded mode also tests Syrian/400 bids, Basra card confirmation, Spider deal/undo. AllGames checks every catalog entry and its rules dialog when requested. Rules covered separately by Node/DOM tests.'}
 $result | ConvertTo-Json -Depth 6 | Tee-Object -FilePath (Join-Path $OutputDirectory 'result.json')
} catch {
 if($script:root){try{Save-Evidence 'failure'; Get-Content (Join-Path $OutputDirectory 'failure-ui.json') | Write-Output}catch{}}
 [ordered]@{status='failed';checks=$checks;error=$_.Exception.Message} | ConvertTo-Json -Depth 6 | Set-Content (Join-Path $OutputDirectory 'result.json') -Encoding utf8
 throw
} finally {
 if($process -and !$process.HasExited){Stop-Process -Id $process.Id -Force -ErrorAction SilentlyContinue}
}


  # A completed Spider practice launches the next game without a restart prompt.
  $restartAvailable=$false
  foreach($el in (Read-Elements)){
   if($el.Current.ControlType -eq [Windows.Automation.ControlType]::Button -and $el.Current.Name -match '^ابدأ الجديدة
  Invoke-Button 'جرّب تحدي 4 دقائق'
  Invoke-Button '^تأكيد وبدء لعبة جديدة$'
  Wait-Button 'إنهاء وتسليم النتيجة' | Out-Null
  Save-Evidence '08-solitaire-time-trial'
  Invoke-Button 'إنهاء وتسليم النتيجة'
  Invoke-Button 'تأكيد إنهاء التدريب'
  $checks.Add('Solitaire timed practice opened and submitted through native Windows UI')
  Invoke-Button '^الألعاب$'
  Invoke-Button '^العب كاسحة الألغام$'
  # A finished Solitaire trial may launch Mines directly, with no restart prompt.
  $restartAvailable=$false
  foreach($el in (Read-Elements)){
   if($el.Current.ControlType -eq [Windows.Automation.ControlType]::Button -and $el.Current.Name -match '^ابدأ الجديدة$' -and $el.Current.IsEnabled){$restartAvailable=$true;break}
  }
  if($restartAvailable){Invoke-Button '^ابدأ الجديدة$'}
  Invoke-Button 'جرّب شبكة جواكر'
  Invoke-Button 'تدريب ٥ دقائق'
  Invoke-Button '^تأكيد وبدء لعبة جديدة$'
  Wait-Button 'إنهاء التدريب' | Out-Null
  Save-Evidence '09-mines-five-minute-practice'
  Invoke-Button '^إنهاء التدريب$'
  Invoke-Button '^تأكيد إنهاء التدريب$'
  $checks.Add('Mines five-minute practice opened and submitted through native Windows UI')
 }
 if($AllGames){
  $catalogPath=Join-Path $OutputDirectory 'catalog.json'
  & node -e "require('node:fs').writeFileSync(process.argv[1],JSON.stringify(require('./src/catalog.js').map(g=>({id:g.id,name:g.name}))),'utf8')" $catalogPath
  if($LASTEXITCODE -ne 0){throw 'Could not export the catalog'}
  $games=Get-Content -Raw -Encoding UTF8 $catalogPath | ConvertFrom-Json
  if($games.Count -ne 50){throw 'Expected exactly 50 games in the packaged catalog test'}
  foreach($g in $games){
   Write-Output ("Testing catalog game: "+$g.id)
   Invoke-Button '^الألعاب$'
   if($g.id -eq 'tarneeb'){Save-Evidence '08-library'}
   Invoke-Button ('^العب '+[regex]::Escape($g.name)+'$')
   # A completed previous game can launch directly without a restart prompt.
   $restartAvailable=$false
   foreach($el in (Read-Elements)){
    if($el.Current.ControlType -eq [Windows.Automation.ControlType]::Button -and $el.Current.Name -match '^ابدأ الجديدة$' -and $el.Current.IsEnabled){$restartAvailable=$true;break}
   }
   if($restartAvailable){Invoke-Button '^ابدأ الجديدة$'}
   Wait-Button '^قواعد اللعبة$' | Out-Null
   Invoke-Button '^قواعد اللعبة$'
   Invoke-Button '^فهمت، كمّل$'
   $checks.Add("Catalog game opened and rules dialog responded: $($g.id)")
   if($g.id -in @('kout6','baloot','hand','oono','bank','jackaroo','dama','shesh','ludo')){Save-Evidence ('game-'+$g.id)}
  }
 }
 $result=[ordered]@{status='passed';platform=[Environment]::OSVersion.VersionString;executable=$exe;checks=$checks;testedAt=[DateTime]::UtcNow.ToString('o');scope='Native Windows launch, rendered home, bidding and rules dialog. Expanded mode also tests Syrian/400 bids, Basra card confirmation, Spider deal/undo. AllGames checks every catalog entry and its rules dialog when requested. Rules covered separately by Node/DOM tests.'}
 $result | ConvertTo-Json -Depth 6 | Tee-Object -FilePath (Join-Path $OutputDirectory 'result.json')
} catch {
 if($script:root){try{Save-Evidence 'failure'; Get-Content (Join-Path $OutputDirectory 'failure-ui.json') | Write-Output}catch{}}
 [ordered]@{status='failed';checks=$checks;error=$_.Exception.Message} | ConvertTo-Json -Depth 6 | Set-Content (Join-Path $OutputDirectory 'result.json') -Encoding utf8
 throw
} finally {
 if($process -and !$process.HasExited){Stop-Process -Id $process.Id -Force -ErrorAction SilentlyContinue}
}

 -and $el.Current.IsEnabled){$restartAvailable=$true;break}
  }
  if($restartAvailable){Invoke-Button '^ابدأ الجديدة
  Invoke-Button 'جرّب تحدي 4 دقائق'
  Invoke-Button '^تأكيد وبدء لعبة جديدة$'
  Wait-Button 'إنهاء وتسليم النتيجة' | Out-Null
  Save-Evidence '08-solitaire-time-trial'
  Invoke-Button 'إنهاء وتسليم النتيجة'
  Invoke-Button 'تأكيد إنهاء التدريب'
  $checks.Add('Solitaire timed practice opened and submitted through native Windows UI')
  Invoke-Button '^الألعاب$'
  Invoke-Button '^العب كاسحة الألغام$'
  # A finished Solitaire trial may launch Mines directly, with no restart prompt.
  $restartAvailable=$false
  foreach($el in (Read-Elements)){
   if($el.Current.ControlType -eq [Windows.Automation.ControlType]::Button -and $el.Current.Name -match '^ابدأ الجديدة$' -and $el.Current.IsEnabled){$restartAvailable=$true;break}
  }
  if($restartAvailable){Invoke-Button '^ابدأ الجديدة$'}
  Invoke-Button 'جرّب شبكة جواكر'
  Invoke-Button 'تدريب ٥ دقائق'
  Invoke-Button '^تأكيد وبدء لعبة جديدة$'
  Wait-Button 'إنهاء التدريب' | Out-Null
  Save-Evidence '09-mines-five-minute-practice'
  Invoke-Button '^إنهاء التدريب$'
  Invoke-Button '^تأكيد إنهاء التدريب$'
  $checks.Add('Mines five-minute practice opened and submitted through native Windows UI')
 }
 if($AllGames){
  $catalogPath=Join-Path $OutputDirectory 'catalog.json'
  & node -e "require('node:fs').writeFileSync(process.argv[1],JSON.stringify(require('./src/catalog.js').map(g=>({id:g.id,name:g.name}))),'utf8')" $catalogPath
  if($LASTEXITCODE -ne 0){throw 'Could not export the catalog'}
  $games=Get-Content -Raw -Encoding UTF8 $catalogPath | ConvertFrom-Json
  if($games.Count -ne 50){throw 'Expected exactly 50 games in the packaged catalog test'}
  foreach($g in $games){
   Write-Output ("Testing catalog game: "+$g.id)
   Invoke-Button '^الألعاب$'
   if($g.id -eq 'tarneeb'){Save-Evidence '08-library'}
   Invoke-Button ('^العب '+[regex]::Escape($g.name)+'$')
   # A completed previous game can launch directly without a restart prompt.
   $restartAvailable=$false
   foreach($el in (Read-Elements)){
    if($el.Current.ControlType -eq [Windows.Automation.ControlType]::Button -and $el.Current.Name -match '^ابدأ الجديدة$' -and $el.Current.IsEnabled){$restartAvailable=$true;break}
   }
   if($restartAvailable){Invoke-Button '^ابدأ الجديدة$'}
   Wait-Button '^قواعد اللعبة$' | Out-Null
   Invoke-Button '^قواعد اللعبة$'
   Invoke-Button '^فهمت، كمّل$'
   $checks.Add("Catalog game opened and rules dialog responded: $($g.id)")
   if($g.id -in @('kout6','baloot','hand','oono','bank','jackaroo','dama','shesh','ludo')){Save-Evidence ('game-'+$g.id)}
  }
 }
 $result=[ordered]@{status='passed';platform=[Environment]::OSVersion.VersionString;executable=$exe;checks=$checks;testedAt=[DateTime]::UtcNow.ToString('o');scope='Native Windows launch, rendered home, bidding and rules dialog. Expanded mode also tests Syrian/400 bids, Basra card confirmation, Spider deal/undo. AllGames checks every catalog entry and its rules dialog when requested. Rules covered separately by Node/DOM tests.'}
 $result | ConvertTo-Json -Depth 6 | Tee-Object -FilePath (Join-Path $OutputDirectory 'result.json')
} catch {
 if($script:root){try{Save-Evidence 'failure'; Get-Content (Join-Path $OutputDirectory 'failure-ui.json') | Write-Output}catch{}}
 [ordered]@{status='failed';checks=$checks;error=$_.Exception.Message} | ConvertTo-Json -Depth 6 | Set-Content (Join-Path $OutputDirectory 'result.json') -Encoding utf8
 throw
} finally {
 if($process -and !$process.HasExited){Stop-Process -Id $process.Id -Force -ErrorAction SilentlyContinue}
}

}
  Invoke-Button 'جرّب تحدي 4 دقائق'
  Invoke-Button '^تأكيد وبدء لعبة جديدة$'
  Wait-Button 'إنهاء وتسليم النتيجة' | Out-Null
  Save-Evidence '08-solitaire-time-trial'
  Invoke-Button 'إنهاء وتسليم النتيجة'
  Invoke-Button 'تأكيد إنهاء التدريب'
  $checks.Add('Solitaire timed practice opened and submitted through native Windows UI')
  Invoke-Button '^الألعاب$'
  Invoke-Button '^العب كاسحة الألغام$'
  # A finished Solitaire trial may launch Mines directly, with no restart prompt.
  $restartAvailable=$false
  foreach($el in (Read-Elements)){
   if($el.Current.ControlType -eq [Windows.Automation.ControlType]::Button -and $el.Current.Name -match '^ابدأ الجديدة$' -and $el.Current.IsEnabled){$restartAvailable=$true;break}
  }
  if($restartAvailable){Invoke-Button '^ابدأ الجديدة$'}
  Invoke-Button 'جرّب شبكة جواكر'
  Invoke-Button 'تدريب ٥ دقائق'
  Invoke-Button '^تأكيد وبدء لعبة جديدة$'
  Wait-Button 'إنهاء التدريب' | Out-Null
  Save-Evidence '09-mines-five-minute-practice'
  Invoke-Button '^إنهاء التدريب$'
  Invoke-Button '^تأكيد إنهاء التدريب$'
  $checks.Add('Mines five-minute practice opened and submitted through native Windows UI')
 }
 if($AllGames){
  $catalogPath=Join-Path $OutputDirectory 'catalog.json'
  & node -e "require('node:fs').writeFileSync(process.argv[1],JSON.stringify(require('./src/catalog.js').map(g=>({id:g.id,name:g.name}))),'utf8')" $catalogPath
  if($LASTEXITCODE -ne 0){throw 'Could not export the catalog'}
  $games=Get-Content -Raw -Encoding UTF8 $catalogPath | ConvertFrom-Json
  if($games.Count -ne 50){throw 'Expected exactly 50 games in the packaged catalog test'}
  foreach($g in $games){
   Write-Output ("Testing catalog game: "+$g.id)
   Invoke-Button '^الألعاب$'
   if($g.id -eq 'tarneeb'){Save-Evidence '08-library'}
   Invoke-Button ('^العب '+[regex]::Escape($g.name)+'$')
   # A completed previous game can launch directly without a restart prompt.
   $restartAvailable=$false
   foreach($el in (Read-Elements)){
    if($el.Current.ControlType -eq [Windows.Automation.ControlType]::Button -and $el.Current.Name -match '^ابدأ الجديدة$' -and $el.Current.IsEnabled){$restartAvailable=$true;break}
   }
   if($restartAvailable){Invoke-Button '^ابدأ الجديدة$'}
   Wait-Button '^قواعد اللعبة$' | Out-Null
   Invoke-Button '^قواعد اللعبة$'
   Invoke-Button '^فهمت، كمّل$'
   $checks.Add("Catalog game opened and rules dialog responded: $($g.id)")
   if($g.id -in @('kout6','baloot','hand','oono','bank','jackaroo','dama','shesh','ludo')){Save-Evidence ('game-'+$g.id)}
  }
 }
 $result=[ordered]@{status='passed';platform=[Environment]::OSVersion.VersionString;executable=$exe;checks=$checks;testedAt=[DateTime]::UtcNow.ToString('o');scope='Native Windows launch, rendered home, bidding and rules dialog. Expanded mode also tests Syrian/400 bids, Basra card confirmation, Spider deal/undo. AllGames checks every catalog entry and its rules dialog when requested. Rules covered separately by Node/DOM tests.'}
 $result | ConvertTo-Json -Depth 6 | Tee-Object -FilePath (Join-Path $OutputDirectory 'result.json')
} catch {
 if($script:root){try{Save-Evidence 'failure'; Get-Content (Join-Path $OutputDirectory 'failure-ui.json') | Write-Output}catch{}}
 [ordered]@{status='failed';checks=$checks;error=$_.Exception.Message} | ConvertTo-Json -Depth 6 | Set-Content (Join-Path $OutputDirectory 'result.json') -Encoding utf8
 throw
} finally {
 if($process -and !$process.HasExited){Stop-Process -Id $process.Id -Force -ErrorAction SilentlyContinue}
}

