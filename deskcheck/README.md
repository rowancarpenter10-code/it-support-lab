# Deskcheck

[Open the demo](https://rowancarpenter10-code.github.io/it-support-lab/#deskcheck) · [Collector](Get-Deskcheck.ps1) · [Decision rules](deskcheck.js) · [Tests](deskcheck.test.js)

I built Deskcheck to practise deciding what to check first when several things look wrong on a Windows PC. It compares two snapshots and turns the results into a note I can pass to the next person.

## Ticket IT-1042

**Impact** — A new starter cannot open email or the intranet. Nearby colleagues can work. Start by checking what is different at this workstation.

| Observation | First inspection | Follow-up | Interpretation |
| --- | --- | --- | --- |
| Network adapter | No link | Up | Check the local connection first. |
| IPv4 default route | Missing | Present | A missing route can follow a lost link. |
| IPv4 DNS settings | Missing | Configured | A configured resolver still needs a functional check. |
| Disk and memory | 42% and 35% free | Unchanged | Neither reading triggers a capacity warning. |
| Print spooler | Running | Running | No change relevant to the reported fault. |

**What to tell the user**

> The laptop now shows a network connection. Could you reopen the intranet and send a test email? If either still fails, please tell me the error and the time you saw it.

**What to pass to the next technician**

> One workstation affected. The first inspection showed no active adapter. The route and DNS configuration returned with the link. No evidence yet that either application works. If the user still cannot connect, record the exact error, time, affected applications and whether the issue follows the user to another device.

I used two fictional snapshots. They show that the connection came back, but I can’t tell from the readings alone what fixed it.

## Ticket IT-1046

In [**DNS still missing**](https://rowancarpenter10-code.github.io/it-support-lab/#deskcheck/IT-1046), the initial readings match IT-1042. The follow-up now shows a connection and a default route, while the DNS settings are still missing. Five of six checks pass. The caller still cannot open the intranet.

The retest highlights the change from **Watch** to **Investigate** and the handover includes the original problem and a suggested update for the caller.

After comparing any sample retest, **Download comparison (CSV)** saves six rows of readings and statuses. “Reading changed” compares the measurements only. DNS can move from Watch to Investigate while its value stays Missing. [Review the handover exercise](../docs/handover.md) to see why the distinction matters.

CSV export is available for the fictional samples only. The text handover remains available for local snapshots.

## Reproduce the comparison

In Deskcheck choose **Load snapshot** and open [first.json](first.json). Choose **Load follow-up JSON** and open [second.json](second.json). Three readings change. Export the handover or return to the initial inspection.

For an optional real capture on an authorised Windows machine, inspect the script first. From the repository root, use PowerShell 7 where local policy allows scripts.

```powershell
./deskcheck/Get-Deskcheck.ps1 | Set-Content -Encoding utf8 ./before.local.json
```

Repeat with a different filename after a change. Keep both captures on the same device. This is a manual check because snapshots deliberately omit device identifiers. If the environment restricts scripts, use the included fixtures.

## Decisions and limits

- Every field must be present. A failed query returns `null`, shown as **Unknown**. This preserves the difference between missing evidence and zero free space.
- The demo marks less than 5% free memory or disk for investigation. From 5% to below 15% it shows **Watch**. These are illustrative cut-offs. A single reading says little about sustained pressure.
- The collector checks for an active adapter, a configured [default IPv4 route](https://learn.microsoft.com/en-us/powershell/module/nettcpip/get-netroute) and [IPv4 DNS server settings](https://learn.microsoft.com/en-us/powershell/module/dnsclient/get-dnsclientserveraddress) on active interfaces. Virtual adapters can affect the result. Different interfaces can satisfy different checks. It sends no test traffic.
- A stopped print service might be intentional. Check the device role before recommending a change.
- The output holds a schema version, two percentages and four Boolean readings, each nullable. It omits addresses, usernames, hostnames and file lists. Review any exported notes before sharing.
