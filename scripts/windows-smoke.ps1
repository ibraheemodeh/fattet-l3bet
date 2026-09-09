param([Parameter(Mandatory=$true)][string]$AppDirectory,[string]$OutputDirectory='test-output/windows')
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
 Wait-Button 'يلا نلعب طرنيب' | Out-Null
 $checks.Add('Arabic home screen rendered and exposed working controls')
 Save-Evidence '01-home'
 Invoke-Button 'يلا نلعب طرنيب'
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
 $result=[ordered]@{status='passed';platform=[Environment]::OSVersion.VersionString;executable=$exe;checks=$checks;testedAt=[DateTime]::UtcNow.ToString('o');scope='Native Windows launch, rendered home, bidding and rules dialog. Full rules covered separately by 21 Node/DOM tests.'}
 $result | ConvertTo-Json -Depth 6 | Tee-Object -FilePath (Join-Path $OutputDirectory 'result.json')
} catch {
 if($script:root){try{Save-Evidence 'failure'; Get-Content (Join-Path $OutputDirectory 'failure-ui.json') | Write-Output}catch{}}
 [ordered]@{status='failed';checks=$checks;error=$_.Exception.Message} | ConvertTo-Json -Depth 6 | Set-Content (Join-Path $OutputDirectory 'result.json') -Encoding utf8
 throw
} finally {
 if($process -and !$process.HasExited){Stop-Process -Id $process.Id -Force -ErrorAction SilentlyContinue}
}
