# Run by .github/workflows/installer.yml on a throwaway machine: installs the first release, upgrades it with the new
# installers, and checks that nothing of the old name "quick-translate" is left.
param([Parameter(Mandatory)] [string]$Old, [Parameter(Mandatory)] [string]$New)
$ErrorActionPreference = 'Stop'
# Log of a public repository needs a sign-in, annotations do not: report every line as one.
trap { Write-Host "::error::$_ at line $($_.InvocationInfo.ScriptLineNumber)"; break }

$uninstall = 'HKLM:\Software\Microsoft\Windows\CurrentVersion\Uninstall'
$menu = "$env:ProgramData\Microsoft\Windows\Start Menu\Programs"
$run = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Run'
$failed = 0

function Assert-That([string]$What, [bool]$Value) {
    Write-Host ('  {0} {1}' -f $(if ($Value) { 'ok  ' } else { 'FAIL' }), $What)
    if (-not $Value) { $script:failed++; Write-Host "::error::$What" }
}
function Invoke-Installer([string]$File, [string[]]$Options) {
    $p = Start-Process -FilePath $File -ArgumentList $Options -Wait -PassThru
    Assert-That "$(Split-Path $File -Leaf) $Options exits with 0 ($($p.ExitCode))" ($p.ExitCode -eq 0)
}
function Get-Apps {
    @(Get-ChildItem $uninstall | Get-ItemProperty | Where-Object { $_.DisplayName -match '^quick.translate$' })
}
function Write-Note([string]$Text) { Write-Host "::notice::$Text" }
function Assert-Only([string]$Name) {
    $apps = Get-Apps
    Assert-That "one installed app ($($apps.DisplayName -join ', '))" ($apps.Count -eq 1)
    Assert-That "named $Name" ($apps[0].DisplayName -ceq $Name)
    Assert-That "program in its folder" (Test-Path "$env:ProgramFiles\$Name\quick-translate.exe")
}
function Assert-Upgraded {
    Assert-Only 'Quick Translate'
    Assert-That 'old folder removed' (-not (Test-Path "$env:ProgramFiles\quick-translate\quick-translate.exe"))
    $links = @(Get-ChildItem $menu, "$env:PUBLIC\Desktop" -Recurse -ErrorAction SilentlyContinue -Filter *.lnk | Where-Object Name -Match '^quick.translate')
    Write-Note "shortcuts: $($links.FullName -join ', ')"
    Assert-That 'old shortcuts removed' (@($links | Where-Object BaseName -CEQ 'quick-translate').Count -eq 0)
    Assert-That 'new start menu shortcut' (@($links | Where-Object { $_.BaseName -CEQ 'Quick Translate' -and $_.FullName.StartsWith($menu) }).Count -eq 1)
}

$oldSetup = (Get-ChildItem $Old -Filter *-setup.exe).FullName
$oldMsi = (Get-ChildItem $Old -Filter *.msi).FullName
$newSetup = (Get-ChildItem $New -Recurse -Filter *-setup.exe).FullName
$newMsi = (Get-ChildItem $New -Recurse -Filter *.msi).FullName

foreach ($options in @('/S', '/UPDATE'), @('/S')) {
    Write-Note "NSIS upgrade: $options"
    Invoke-Installer $oldSetup '/S'
    Assert-Only 'quick-translate'
    New-ItemProperty $run 'quick-translate' -Value 'test' -Force | Out-Null
    Invoke-Installer $newSetup $options
    Assert-Upgraded
    Assert-That 'autostart kept' ((Get-ItemProperty $run).'quick-translate' -eq 'test')
    Invoke-Installer "$env:ProgramFiles\Quick Translate\uninstall.exe" '/S'
    for ($i = 0; $i -lt 30 -and (Get-Apps).Count -gt 0; $i++) { Start-Sleep 1 }
    Assert-That 'uninstalled' ((Get-Apps).Count -eq 0)
    Start-Sleep 3
    Assert-That 'autostart removed' ($null -eq (Get-ItemProperty $run).'quick-translate')
}

Write-Note "MSI upgrade"
Invoke-Installer msiexec.exe '/i', "`"$oldMsi`"", '/qn'
Assert-Only 'quick-translate'
Invoke-Installer msiexec.exe '/i', "`"$newMsi`"", '/qn'
Assert-Upgraded

if ($failed -gt 0) { throw "$failed checks failed" }
