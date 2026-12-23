# Produces JSON on stdout. No usernames, hostnames, IPs or file listings.
# A failed query produces null so a partial report remains usable.
[CmdletBinding()]
param()

function Read-DeskcheckMetric {
    param([scriptblock]$Query)
    $ErrorActionPreference = 'Stop'
    try { & $Query } catch { return $null }
}

$disk = Read-DeskcheckMetric {
    $drive = Get-CimInstance -ClassName Win32_LogicalDisk -Filter "DeviceID='$env:SystemDrive'"
    if ($drive.Size -gt 0) { [math]::Round(100.0 * $drive.FreeSpace / $drive.Size, 1) }
}
$memory = Read-DeskcheckMetric {
    $os = Get-CimInstance -ClassName Win32_OperatingSystem
    if ($os.TotalVisibleMemorySize -gt 0) {
        [math]::Round(100.0 * $os.FreePhysicalMemory / $os.TotalVisibleMemorySize, 1)
    }
}
$adapters = Read-DeskcheckMetric {
    $active = @(Get-NetAdapter | Where-Object Status -eq 'Up')
    [pscustomobject]@{ Index = @($active | Select-Object -ExpandProperty ifIndex) }
}
[ordered]@{
    schema          = 'deskcheck/1'
    diskFreePct     = $disk
    memoryFreePct   = $memory
    linkUp          = if ($null -ne $adapters) { $adapters.Index.Count -gt 0 }
    hasRoute        = Read-DeskcheckMetric {
        if ($null -ne $adapters) {
            $routes = @(Get-NetRoute -AddressFamily IPv4 |
                Where-Object { $_.DestinationPrefix -eq '0.0.0.0/0' -and $adapters.Index -contains $_.InterfaceIndex })
            $routes.Count -gt 0
        }
    }
    hasDns          = Read-DeskcheckMetric {
        if ($null -ne $adapters) {
            $servers = @(Get-DnsClientServerAddress -AddressFamily IPv4 |
                Where-Object { $adapters.Index -contains $_.InterfaceIndex -and $_.ServerAddresses.Count -gt 0 })
            $servers.Count -gt 0
        }
    }
    spoolerRunning  = Read-DeskcheckMetric { (Get-Service -Name Spooler).Status -eq 'Running' }
} | ConvertTo-Json -Compress
