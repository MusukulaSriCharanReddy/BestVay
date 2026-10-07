<#
.SYNOPSIS
    BestVay PowerShell Launcher
.DESCRIPTION
    Runs BestVay with automatic dependency detection, test verification, and Next.js server launching.
.PARAMETER Command
    The command to run: dev (default), test, build, start, check
.EXAMPLE
    .\run.ps1
    .\run.ps1 test
    .\run.ps1 build
#>

[CmdletBinding()]
param (
    [Parameter(Position = 0)]
    [ValidateSet("dev", "test", "build", "start", "check")]
    [string]$Command = "dev"
)

$ErrorActionPreference = "Stop"
Set-Location -Path $PSScriptRoot

try {
    Get-Command node -ErrorAction Stop | Out-Null
} catch {
    Write-Error "[ERROR] Node.js is not found in PATH. Please install Node.js v18 or later."
    exit 1
}

& node "$PSScriptRoot\run.mjs" $Command
