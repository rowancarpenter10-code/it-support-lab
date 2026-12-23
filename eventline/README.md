# Eventline

[Open the demo](https://rowancarpenter10-code.github.io/it-support-lab/#eventline) · [Sample log](sample.jsonl) · [Engine and CLI](eventline.js) · [Tests](eventline.test.js)

I made Eventline so I could follow a sign-in one attempt at a time. It marks the exact event that triggered a review. Open **Why this case was flagged** to see how long it took and whether another source used the account in the meantime.

## A sign-in worth checking

At 09:05:45 UTC on 15 April 2026, fictional account `sam.demo` reached its fourth failure on `desk-07` within five minutes. Event E105 was a fifth failure. E106 then recorded a success at 09:07:01. A successful event on `mobile-12` at 09:04:11 belongs to another source.

I’d start with the desktop sign-in. After following the team’s identity checks, I’d ask whether the user recognised it. They might just have remembered their password. If they didn’t recognise the activity, I’d pass the times and event IDs to the right team for review.

The other case, `mia.demo` on `tablet-03`, contains four failures and no matching success. Check for an outdated saved password or a recent credential change. Keep the evidence separate from the explanation.

## Run the analysis

Node.js 22 or later is sufficient. From the repository root run the following commands.

```sh
node eventline/eventline.js --demo
node eventline/eventline.js eventline/sample.jsonl 5 5
node --test eventline/eventline.test.js
```

The two numbers after the filename set the failure threshold and window length in minutes. A valid run prints a JSON report. The CLI returns 1 for bad arguments or read errors and 2 if no usable records remain.

| Failures in five minutes | Cases | Why |
| --- | ---: | --- |
| 4 | 2 | Both accounts meet the threshold. |
| 5 | 1 | Only the desktop case remains. |
| 6 | 0 | The same evidence is present, but neither case qualifies. |

## How the rule works

1. Validate the input, discard exact duplicate events and flag conflicting IDs. The first valid record with an ID wins. Timestamps ending in `00Z` and `00.000Z` at the same second count as the same instant. Invalid lines are counted separately. The sample includes one duplicate and one invalid record.
2. Sort by time. Equal timestamps keep file order. Partition by exact account and source.
3. At each failure, discard observations older than the rolling window. The boundary is inclusive. Trigger once when the threshold is reached.
4. Keep subsequent failures in the same case while consecutive gaps stay within the window. A case can span longer than the trigger window. A success within one window of the latest failure raises its priority. Any success resets the count for that pair.

Sorting costs O(n log n). The report retains O(n) data to show the original evidence. The rolling queue for each pair is bounded by the threshold. Charts use 30 equal intervals between the earliest and latest accepted events.

## Input contract

The tool reads UTF-8 JSON Lines up to 1 MB. Each line contains one event.

```json
{"id":"E101","time":"2026-04-15T09:03:15Z","user":"sam.demo","source":"desk-07","result":"failure"}
```

Use UTC timestamps with whole seconds or three millisecond digits (e.g. `09:03:15.250Z` after the date), identifiers of 1–64 letters, digits or characters from `_.:@-`, and the result `success` or `failure`. This is a teaching format. An export from a service such as [Microsoft Entra](https://learn.microsoft.com/en-us/entra/identity/monitoring-health/concept-sign-ins) needs field mapping and redaction first.

Use fictional or authorised, de-identified data. The CLI report and downloaded notes include account and source labels. This small rule will miss activity spread across sources, and a shared source can combine unrelated activity. Confirm the context before acting.
