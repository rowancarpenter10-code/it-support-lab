# A service desk handover for a colleague

A caller still can’t open the intranet. The laptop is connected again. What would help the next technician pick up the ticket without asking the caller to start over?

For a quick review, go to the [portfolio](https://rowancarpenter10-code.github.io/it-support-lab/) and scroll to **IT-1046**. Switch between **Changed readings** and **Needs investigation**, then select **Download all six checks (CSV)**. The export includes the full retest even when you filter the table.

To recreate the comparison, use the fictional sample in [Deskcheck](https://rowancarpenter10-code.github.io/it-support-lab/#deskcheck) or open the included `index.html` and select Deskcheck. Choose **DNS still missing**, then **Compare sample retest** and **Download comparison (CSV)**.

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

Write a one-sentence update for the caller in plain English. Proofread the ticket number and the results against the spreadsheet. Leave out any names, passwords or personal details.

## Compare your answer

Five checks pass. The adapter and default route recovered. The DNS reading still says Missing, but the status changed from Watch to Investigate. A filter showing only changed readings would hide this issue.

**Example handover**

> One laptop is affected. Other staff can open the intranet. The network connection and default route have returned, but DNS settings are still missing and the caller still cannot open the site. Check whether work is being delayed. Ask the network support team to verify the approved settings and arrange a retest with the caller. Keep the ticket open until the outcome is confirmed.

**Example caller update**

> Your laptop is connected again, but the intranet still won’t open. I’ll ask the network team to check one more setting and let you know when we can try again.
