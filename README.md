# Rowan Carpenter’s IT Support Lab

I’m looking for my first IT support apprenticeship in Devon. I made two small projects to practise what I’d do if someone rang the service desk. Both run in the browser with fictional data.

[**Open my portfolio**](https://rowancarpenter10-code.github.io/it-support-lab/)  ·  [One-page PDF](docs/Rowan-Carpenter-Portfolio.pdf)  ·  [Download both projects](https://github.com/rowancarpenter10-code/it-support-lab/archive/refs/heads/main.zip)

## Where I’d start

Open [ticket IT-1046](https://rowancarpenter10-code.github.io/it-support-lab/#deskcheck/IT-1046) and select **Compare sample retest**. Five checks pass. Would you close the ticket?

I’d leave it open. The laptop has reconnected, but the caller still can’t get onto the intranet. The DNS settings were missing both times. That’s easy to miss if you only look at what changed. I made the comparison show when a reading stays the same but its priority changes.

[See the filter in action](https://rowancarpenter10-code.github.io/it-support-lab/#handover-example)  ·  [Read my handover](docs/handover.md)

| [Deskcheck · Windows support](https://rowancarpenter10-code.github.io/it-support-lab/#deskcheck) | [Eventline · Sign-in review](https://rowancarpenter10-code.github.io/it-support-lab/#eventline) |
| --- | --- |
| [![Deskcheck shows a disconnected adapter and two dependent warnings](docs/deskcheck-1340.png)](https://rowancarpenter10-code.github.io/it-support-lab/#deskcheck) | [![Eventline shows a burst of failures followed by a success](docs/eventline-1340.png)](https://rowancarpenter10-code.github.io/it-support-lab/#eventline) |
| PowerShell, Windows diagnostics, JavaScript | Node.js, JSON Lines, rolling time windows |

## 1. Deskcheck

I’d start with the connection. If the PC is offline, that could explain why both the default route and DNS settings are missing.

1. Open [the network ticket](https://rowancarpenter10-code.github.io/it-support-lab/#deskcheck). Expand **IPv4 DNS settings** to see why it can wait.
2. Select **Compare sample retest**. The connection, route and DNS settings come back together. All six checks now pass.
3. Open **View handover**. The note preserves both sets of readings and asks the user to retry the original task.
4. Try **DNS still missing** and compare the retest. Five checks pass. The DNS reading stays the same, but its priority changes when the connection comes back.
5. Choose **Download comparison (CSV)** to review all six checks in a spreadsheet. [Practise writing a handover](docs/handover.md) from the results.

**Other examples** include a slow laptop, a stuck print queue and a partial set of readings.

[Read the case notes and run the Windows collector](deskcheck/README.md) · [Review the rules](deskcheck/deskcheck.js) · [See the tests](deskcheck/deskcheck.test.js)

## 2. Eventline

I wanted to see how easy it would be to mix up two devices on the same account. There’s a successful sign-in from a phone halfway through a run of failed attempts on a PC.

1. Open [the sign-in review](https://rowancarpenter10-code.github.io/it-support-lab/#eventline). **Data quality** explains how 29 lines became 27 usable events.
2. Select **Why this case was flagged**. The fourth failure, E104, triggered the review. E124 came from the phone, so it doesn’t interrupt the desktop sequence. I’d ask the user whether they recognise the sign-in on the PC.
3. Keep the five-minute window and raise **Failures** from 4 to 5 to 6. The number of cases falls from 2 to 1 to 0. A higher threshold can hide a case worth reviewing.

[Read the incident walkthrough and CLI instructions](eventline/README.md) · [Review the detection logic](eventline/eventline.js) · [See the tests](eventline/eventline.test.js)

## Run locally

[![Lab checks](https://github.com/rowancarpenter10-code/it-support-lab/actions/workflows/checks.yml/badge.svg)](https://github.com/rowancarpenter10-code/it-support-lab/actions/workflows/checks.yml)

Extract the ZIP and open `index.html` in a current browser. The portfolio opens first. The direct links ending in `#deskcheck` and `#eventline` open each demo. All scripts, styles and illustrations are included. The interface reads selected files in memory. Refreshing the page restores the examples. Exported notes stay wherever you save them.

With Node.js 22 or later, run these commands from the project root.

```sh
node --test
node eventline/eventline.js --demo
```

The rule tests use the Node standard library. The [Windows workflow](.github/workflows/checks.yml) also validates the collector output and runs [browser checks](tests/browser.cjs) in Edge at five widths. To repeat the browser checks with Edge installed, run the following commands.

```sh
npm install --no-save --ignore-scripts playwright-core@1.56.1
node tests/browser.cjs
```

For Chromium, set `LAB_EXECUTABLE` to the full path to your browser executable. Set `LAB_PREVIEW=1` to save desktop and phone previews in `docs/`.

## Scope

The examples are simulations. Deskcheck reads a limited set of local signals. Eventline looks for one pattern in a small, defined log format. Neither tool changes a system, contacts a live account or takes automatic action. Keep real tickets and logs out of public repositories.
