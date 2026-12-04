$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

# This file stays pure ASCII: it is piped through Invoke-Expression, which may
# decode it with the wrong code page. Every symbol is built with [char].

#region Variables
$snowtifyFolderPath = "$env:LOCALAPPDATA\snowtify"
$esc = [char]27
$glyph = @{
  Flake = [string][char]0x2744
  Check = [string][char]0x2713
  Cross = [string][char]0x2717
  Dot   = [string][char]0x00B7
  Bar   = [string][char]0x2501
}
#endregion Variables

#region Functions
function Test-SnowAnimation {
  # Snowfall needs a real, VT-capable console. Anything else (CI, redirected
  # output, old hosts) gets the plain step list. SNOWTIFY_NO_SNOW=1 opts out.
  if ($env:SNOWTIFY_NO_SNOW) { return $false }
  try {
    if ([Console]::IsOutputRedirected) { return $false }
    if (-not $Host.UI.SupportsVirtualTerminal) { return $false }
    return ([Console]::WindowWidth -ge 50 -and [Console]::WindowHeight -ge 14)
  }
  catch { return $false }
}

function Show-SnowtifyBanner {
  Write-Host
  Write-Host -Object "   $($glyph.Flake)  " -ForegroundColor 'Cyan' -NoNewline
  Write-Host -Object 'S N O W T I F Y' -ForegroundColor 'White' -NoNewline
  Write-Host -Object '   Spotify, customized. And it stays that way.' -ForegroundColor 'DarkGray'
  Write-Host
}

function Write-Step {
  param ([string]$Text, [ValidateSet('Ok', 'Fail', 'Info')][string]$Kind = 'Ok')
  $mark, $color = switch ($Kind) {
    'Ok'   { $glyph.Check, 'Green' }
    'Fail' { $glyph.Cross, 'Red' }
    'Info' { $glyph.Flake, 'Cyan' }
  }
  Write-Host -Object "   $mark " -ForegroundColor $color -NoNewline
  Write-Host -Object $Text
}

function Test-Admin {
  $currentUser = New-Object Security.Principal.WindowsPrincipal([Security.Principal.WindowsIdentity]::GetCurrent())
  -not $currentUser.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
}

function Get-TargetVersion {
  if (-not $v) { return $null }
  if ($v -match '^v?(\d+\.\d+\.\d+(?:-snow\.\d+)?)$') { return $Matches[1] }
  Write-Warning -Message "You have specified an invalid Snowtify version: $v `nUse a version such as 2.44.0-snow.1"
  Pause
  exit
}

# Runs in a background runspace so the console stays free for the snowfall.
# It only talks to the foreground through the synchronized $state table.
$installWork = {
  param ($state)
  $ErrorActionPreference = 'Stop'
  $ProgressPreference = 'SilentlyContinue'
  [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
  $archivePath = [System.IO.Path]::Combine([System.IO.Path]::GetTempPath(), 'snowtify.zip')
  try {
    if (-not $state.Version) {
      $state.Step = 'Finding the latest version'
      $latestRelease = Invoke-RestMethod -Uri 'https://api.github.com/repos/SnoW-099/snowtify/releases/latest'
      $state.Version = $latestRelease.tag_name -replace '^v', ''
    }
    $state.Done.Add("Latest version: v$($state.Version)") | Out-Null

    $state.Step = "Downloading Snowtify v$($state.Version)"
    $architecture = switch ($env:PROCESSOR_ARCHITECTURE) { 'AMD64' { 'x64' } 'ARM64' { 'arm64' } default { 'x32' } }
    $parameters = @{
      Uri             = "https://github.com/SnoW-099/snowtify/releases/download/v$($state.Version)/snowtify-$($state.Version)-windows-$architecture.zip"
      UseBasicParsing = $true
      OutFile         = $archivePath
    }
    Invoke-WebRequest @parameters
    $state.Done.Add('Downloaded') | Out-Null

    $state.Step = 'Unpacking'
    Expand-Archive -Path $archivePath -DestinationPath $state.Folder -Force
    Set-Content -Path "$($state.Folder)\spicetify.cmd" -Encoding 'ASCII' -Value '@echo off
"%~dp0snowtify.exe" %*'
    $state.Done.Add("Installed to $($state.Folder)") | Out-Null

    $state.Step = 'Adding snowtify to your PATH'
    $user = [EnvironmentVariableTarget]::User
    $path = [Environment]::GetEnvironmentVariable('PATH', $user)
    if ($path -notlike "*$($state.Folder)*") {
      [Environment]::SetEnvironmentVariable('PATH', "$path;$($state.Folder)", $user)
    }
    $state.Done.Add('Available as "snowtify" in new terminals') | Out-Null
  }
  catch {
    $state.Error = $_.Exception.Message
  }
  finally {
    Remove-Item -Path $archivePath -Force -ErrorAction 'SilentlyContinue'
  }
}

function Show-Snowfall {
  # Draws snow over the whole window on the alternate screen buffer until the
  # install finishes, so the terminal comes back exactly as it was. It never
  # waits for anything but the real work.
  param ($state, $handle)

  $random = New-Object System.Random
  $palette = @("$esc[38;2;255;255;255m", "$esc[38;2;166;236;255m", "$esc[38;2;122;221;247m", "$esc[38;2;90;130;145m")
  $shapes = @('*', '*', '+', '.', $glyph.Dot)
  $spin = @(0x280B, 0x2819, 0x2839, 0x2838, 0x283C, 0x2834, 0x2826, 0x2827, 0x2807, 0x280F) | ForEach-Object { [string][char]$_ }
  $width = 0; $height = 0; $flakes = @(); $frame = 0

  $out = [Console]::Out
  $out.Write("$esc[?1049h$esc[?25l$esc[2J")
  try {
    while (-not $handle.IsCompleted) {
      if ([Console]::WindowWidth -ne $width -or [Console]::WindowHeight -ne $height) {
        $width = [Console]::WindowWidth; $height = [Console]::WindowHeight
        $out.Write("$esc[2J")
        $flakes = for ($i = 0; $i -lt [int]($width * $height / 22); $i++) {
          $layer = $random.Next(4)
          [pscustomobject]@{
            X = $random.Next($width); Y = [double]$random.Next($height)
            Speed = 0.55 - $layer * 0.12; Layer = $layer
            Shape = $shapes[[Math]::Min($layer + $random.Next(2), $shapes.Count - 1)]
            Row = -1; Col = -1
          }
        }
      }

      # Centre card: title, current step, finished steps.
      $card = @(
        "$($glyph.Flake)  S N O W T I F Y",
        '',
        "$($spin[$frame % $spin.Count])  $($state.Step)...",
        ''
      ) + @($state.Done | ForEach-Object { "$($glyph.Check)  $_" })
      $cardWidth = [Math]::Min($width - 4, 52)
      $cardTop = [Math]::Max(1, [int]($height / 2) - 4)
      $cardLeft = [int](($width - $cardWidth) / 2)
      $cardBottom = $cardTop + 8

      $sb = New-Object System.Text.StringBuilder
      foreach ($f in $flakes) {
        if ($f.Row -ge 0) { [void]$sb.Append("$esc[$($f.Row + 1);$($f.Col + 1)H ") }
        $f.Y += $f.Speed
        if ($random.Next(9) -eq 0) { $f.X += $random.Next(-1, 2) }
        if ($f.Y -ge $height) { $f.Y = 0; $f.X = $random.Next($width) }
        $f.X = [Math]::Max(0, [Math]::Min($width - 1, $f.X))
        $row = [int][Math]::Floor($f.Y)
        $inCard = $row -ge ($cardTop - 1) -and $row -le $cardBottom -and $f.X -ge ($cardLeft - 2) -and $f.X -lt ($cardLeft + $cardWidth + 2)
        if ($inCard -or ($row -eq $height - 1 -and $f.X -eq $width - 1)) { $f.Row = -1; continue }
        $f.Row = $row; $f.Col = $f.X
        [void]$sb.Append("$esc[$($row + 1);$($f.X + 1)H$($palette[$f.Layer])$($f.Shape)")
      }
      for ($i = 0; $i -lt 9; $i++) {
        $line = if ($i -lt $card.Count) { [string]$card[$i] } else { '' }
        if ($line.Length -gt $cardWidth) { $line = $line.Substring(0, $cardWidth - 3) + '...' }
        $color = if ($i -eq 0) { "$esc[1m$($palette[1])" } elseif ($i -eq 2) { $palette[2] } else { "$esc[38;2;156;232;205m" }
        [void]$sb.Append("$esc[$($cardTop + $i + 1);$($cardLeft + 1)H$esc[0m$color$($line.PadRight($cardWidth))")
      }
      [void]$sb.Append("$esc[0m")
      $out.Write($sb.ToString())
      $frame++
      Start-Sleep -Milliseconds 33
    }
  }
  finally {
    $out.Write("$esc[0m$esc[?25h$esc[?1049l")
  }
}

function Install-Snowtify {
  $state = [hashtable]::Synchronized(@{
      Version = (Get-TargetVersion); Folder = $snowtifyFolderPath
      Step = 'Starting'; Done = [System.Collections.ArrayList]::Synchronized((New-Object System.Collections.ArrayList))
      Error = $null
    })
  $worker = [PowerShell]::Create()
  [void]$worker.AddScript($installWork).AddArgument($state)
  $handle = $worker.BeginInvoke()

  if (Test-SnowAnimation) {
    Show-Snowfall -state $state -handle $handle
  }
  else {
    Write-Step -Text 'Installing Snowtify...' -Kind 'Info'
  }
  try { [void]$worker.EndInvoke($handle) } finally { $worker.Dispose() }

  foreach ($line in $state.Done) { Write-Step -Text $line }
  if ($state.Error) {
    Write-Step -Text "Install failed: $($state.Error)" -Kind 'Fail'
    throw 'Snowtify could not be installed.'
  }
  if (($env:PATH -split ';') -notcontains $snowtifyFolderPath) {
    $env:PATH = "$env:PATH;$snowtifyFolderPath"
  }
}

function Enable-Snowtify {
  Write-Host
  Write-Step -Text 'Applying Snowtify to Spotify (your theme and extensions are kept)...' -Kind 'Info'
  $snowtifyStatePath = if ($env:SPICETIFY_STATE) { $env:SPICETIFY_STATE } else { "$env:APPDATA\spicetify" }
  $backupPath = "$snowtifyStatePath\Backup"
  $hasBackup = (Test-Path -LiteralPath $backupPath -PathType 'Container') -and
    [bool](Get-ChildItem -LiteralPath $backupPath -Force -ErrorAction 'SilentlyContinue' | Select-Object -First 1)

  if ($hasBackup) {
    & "$snowtifyFolderPath\snowtify.exe" restore backup apply
  }
  else {
    & "$snowtifyFolderPath\snowtify.exe" backup apply
  }
  if ($LASTEXITCODE -ne 0) {
    throw 'Snowtify could not be applied to Spotify.'
  }

  # Background guard: reapplies Snowtify after Spotify updates and installs
  # Snowtify updates from inside Spotify. Not fatal if it fails.
  & "$snowtifyFolderPath\snowtify.exe" guard install
  if ($LASTEXITCODE -ne 0) {
    Write-Warning -Message 'Automatic repair could not be enabled. Run "snowtify guard install" later to turn it on.'
  }

  Write-Host
  Write-Host -Object "   $($glyph.Flake)  Snowtify is active." -ForegroundColor 'Cyan'
  Write-Host -Object '      Run ' -NoNewline
  Write-Host -Object 'snowtify -h' -ForegroundColor 'Cyan' -NoNewline
  Write-Host -Object ' to see what it can do.'
  Write-Host
}
#endregion Functions

#region Main
Show-SnowtifyBanner

#region Checks
if ($PSVersionTable.PSVersion -lt [version]'5.1') {
  Write-Step -Text "PowerShell 5.1 or higher is required (you have $($PSVersionTable.PSVersion))" -Kind 'Fail'
  Write-Host -Object 'PowerShell 7 install guide:'
  Write-Host -Object 'https://learn.microsoft.com/powershell/scripting/install/installing-powershell-on-windows'
  Pause
  exit
}
if (-not (Test-Admin)) {
  Write-Warning -Message "The script was run as administrator. This can result in problems with the installation process or unexpected behavior. Do not continue if you do not know what you are doing."
  $Host.UI.RawUI.Flushinputbuffer()
  $choices = [System.Management.Automation.Host.ChoiceDescription[]] @(
    (New-Object System.Management.Automation.Host.ChoiceDescription '&Yes', 'Abort installation.'),
    (New-Object System.Management.Automation.Host.ChoiceDescription '&No', 'Resume installation.')
  )
  $choice = $Host.UI.PromptForChoice('', 'Do you want to abort the installation process?', $choices, 0)
  if ($choice -eq 0) {
    Write-Host -Object 'Snowtify installation aborted' -ForegroundColor 'Yellow'
    Pause
    exit
  }
}
#endregion Checks

#region Snowtify
$installedSnowtify = Join-Path -Path $snowtifyFolderPath -ChildPath 'snowtify.exe'
if (Test-Path -LiteralPath $installedSnowtify -PathType Leaf) {
  $Host.UI.RawUI.Flushinputbuffer()
  $choices = [System.Management.Automation.Host.ChoiceDescription[]] @(
    (New-Object System.Management.Automation.Host.ChoiceDescription '&Yes', 'Run snowtify update.'),
    (New-Object System.Management.Automation.Host.ChoiceDescription '&No', 'Continue with installation.')
  )
  $choice = $Host.UI.PromptForChoice('', 'Snowtify is already installed. Do you want to update and repair it instead?', $choices, 0)
  if ($choice -eq 0) {
    & $installedSnowtify update
    if ($LASTEXITCODE -ne 0) {
      throw "Snowtify update failed with exit code $LASTEXITCODE."
    }
    return
  }
}

Install-Snowtify
#endregion Snowtify

#region Marketplace
$Host.UI.RawUI.Flushinputbuffer()
$choices = [System.Management.Automation.Host.ChoiceDescription[]] @(
    (New-Object System.Management.Automation.Host.ChoiceDescription "&Yes", "Install Spicetify Marketplace (compatible with Snowtify)."),
    (New-Object System.Management.Automation.Host.ChoiceDescription "&No", "Do not install Spicetify Marketplace.")
)
$choice = $Host.UI.PromptForChoice('', "`nDo you also want to install Spicetify Marketplace? It will become available within the Spotify client, where you can easily install themes and extensions.", $choices, 0)
if ($choice -eq 1) {
  Write-Host -Object 'Spicetify Marketplace installation aborted' -ForegroundColor 'Yellow'
}
else {
  Write-Host -Object 'Starting the Spicetify Marketplace installation script...'
  $Parameters = @{
    Uri             = 'https://raw.githubusercontent.com/spicetify/spicetify-marketplace/main/resources/install.ps1'
    UseBasicParsing = $true
  }
  Invoke-WebRequest @Parameters | Invoke-Expression
}
#endregion Marketplace

#region Apply
Enable-Snowtify
#endregion Apply
#endregion Main
