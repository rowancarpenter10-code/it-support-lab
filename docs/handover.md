# IT-1046 · The intranet still won’t open

This is a fictional service desk ticket. I’ve written the note I’d give the network team and the update I’d give the caller. They need different details.

## My handover to the network team

**Open.** One laptop is affected. The caller still can’t open the intranet. Other staff can access it. I’d check whether this is delaying patient care and record the answer before deciding the priority.

**What changed.** The network adapter is up and the default route is back. Five of six checks pass. The IPv4 DNS settings are still missing. The two snapshots alone can’t confirm the cause.

**Next step.** Please check the DNS settings against the approved configuration. I’ll agree a time to call back, ask the caller to reopen the intranet and record the result before closing the ticket.

## What I’d say on the phone

> Your laptop’s connected again, but I know you still can’t open the site. I’ll ask the network team to check a setting. When would be a good time to call you back?

## How I checked the figures

Open [my sample ticket](https://rowancarpenter10-code.github.io/it-support-lab/#handover-example). Switch between **Changed readings** and **Needs investigation**, then select **Download all six checks (CSV)**. The export includes the full retest even when a filter is on.

To recreate it from the first reading, open [Deskcheck on IT-1046](https://rowancarpenter10-code.github.io/it-support-lab/#deskcheck/IT-1046) and select **Compare sample retest**. You can also open `index.html` offline and choose **Deskcheck** then **DNS still missing**.

## Check the evidence in Excel

1. Open the downloaded CSV. Check that it has six columns and six data rows. If all the text is in column A, import the file with a comma delimiter.
2. Select A1:F7 and format it as a table with headers. Filter **Retest status** to **Investigate**. Which check is still outstanding?
3. Clear the filter. In H1 type **Checks passed**. In H2 enter `=COUNTIF(E2:E7,"Pass")`. Compare the result with the number on screen.
4. Filter **Reading changed** to **Yes**. Compare the visible checks with the one that still needs investigation. Save your work as an Excel workbook so the formula and formatting are kept.

## Write the handover in Word

Start a blank document with the title **IT-1046 – intranet unavailable**. Use three short headings.

- **Impact** — What is the caller unable to do? Who else is affected? What do you still need to ask about urgency?
- **Checks** — Which readings recovered and what is still missing?
- **Next step** — Who should investigate and how will you confirm the caller can work again?

Write a short update for the caller in plain English. Proofread the ticket number and the results against the spreadsheet. Leave out any names, passwords or personal details.

## What I’d double-check

The answer in H2 should be **5**. Filtering for **Yes** shows two readings, the network adapter and the default route. The DNS value stayed at Missing, so that filter hides it. Its status changed from Watch to Investigate. That’s why I look at the outstanding checks as well.
