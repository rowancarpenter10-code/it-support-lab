# Support Lab

[**Try Deskcheck**](https://rowancarpenter10-code.github.io/it-support-lab/#deskcheck) · [**Try Eventline**](https://rowancarpenter10-code.github.io/it-support-lab/#eventline) · [Download both projects](https://github.com/rowancarpenter10-code/it-support-lab/archive/refs/heads/main.zip)

[![Lab checks](https://github.com/rowancarpenter10-code/it-support-lab/actions/workflows/checks.yml/badge.svg)](https://github.com/rowancarpenter10-code/it-support-lab/actions/workflows/checks.yml)

Two hands-on IT projects for practising how to investigate a fault, weigh evidence and communicate the next step. Both demos open with fictional records and run in the browser. No sign-in or installation is needed.

| [Deskcheck · Windows support](https://rowancarpenter10-code.github.io/it-support-lab/#deskcheck) | [Eventline · Sign-in review](https://rowancarpenter10-code.github.io/it-support-lab/#eventline) |
| --- | --- |
| [![Deskcheck shows a disconnected adapter and two dependent warnings](docs/deskcheck-1340.png)](https://rowancarpenter10-code.github.io/it-support-lab/#deskcheck) | [![Eventline shows a burst of failures followed by a success](docs/eventline-1340.png)](https://rowancarpenter10-code.github.io/it-support-lab/#eventline) |
| PowerShell, Windows diagnostics, JavaScript | Node.js, JSON Lines, rolling time windows |

## 1. Deskcheck

A new starter cannot open email or the intranet. Three checks look wrong. **Which should the technician investigate first?**

1. Open [the network ticket](https://rowancarpenter10-code.github.io/it-support-lab/#deskcheck). Expand **IPv4 DNS settings** to see why it can wait.
2. Select **Compare sample retest**. The link, route and DNS readings recover together. Three passes become six.
3. Open **View handover**. The note preserves both sets of readings and asks the user to retry the original task.
4. Try **Slow laptop**. Freeing disk space leaves one warning, so a partial improvement still needs a follow-up.

[Read the case notes and run the Windows collector](deskcheck/README.md) · [Review the rules](deskcheck/deskcheck.js) · [See the tests](deskcheck/deskcheck.test.js)

## 2. Eventline

A log contains 29 lines. **Which sign-in should be checked with the user first?**

1. Open [the sign-in review](https://rowancarpenter10-code.github.io/it-support-lab/#eventline). **Data quality** explains how 29 lines became 27 usable events.
2. Inspect the six events for `sam.demo` on `desk-07`. Five failures precede a success. The timeline warrants verification. It cannot establish who signed in.
3. Keep the five-minute window and raise **Failures** from 4 to 5 to 6. The number of cases falls from 2 to 1 to 0. A higher threshold can hide a case worth reviewing.

[Read the incident walkthrough and CLI instructions](eventline/README.md) · [Review the detection logic](eventline/eventline.js) · [See the tests](eventline/eventline.test.js)

## Run locally

Extract the ZIP and open `index.html` in a current browser. All scripts, styles and illustrations are included. The interface reads selected files in memory. Refreshing the page restores the examples. Exported notes stay wherever you save them.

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

## Scope

The examples are simulations. Deskcheck reads a limited set of local signals. Eventline looks for one pattern in a small, defined log format. Neither tool changes a system, contacts a live account or takes automatic action. Keep real tickets and logs out of public repositories.
