#!/usr/bin/env python3
"""Generate the per-workflow OpenAI cost-tracking spreadsheet (the free download).

Two sheets:
  - "Cost Model": one row per workflow, monthly cost computed by formula.
    Prices are pulled from the Pricing sheet via VLOOKUP — change a model in
    column B and the cost recomputes. That's how you catch a wrong-model mistake
    before the invoice does.
  - "Pricing": USD per 1M tokens, the single place to update when OpenAI changes prices.

Usage: python make_spreadsheet.py <output.xlsx>
"""
import sys
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

GOLD = "B8961A"
INK = "1A1A1A"
PAPER2 = "EFE9D7"
RED = "B84A4A"
GREEN = "5FB85B"

# (model, input $/1M, output $/1M) — verify at https://openai.com/api/pricing/
PRICING = [
    ("gpt-4o", 5.0, 15.0),
    ("gpt-4o-mini", 0.15, 0.60),
    ("text-embedding-3-small", 0.02, 0.0),
    ("text-embedding-3-large", 0.13, 0.0),
]

# (workflow, model, calls/month, avg input tokens, avg output tokens) — the video's stack,
# pre-filled as an ILLUSTRATIVE example tuned to reproduce the ~$600 email leak on the
# $847 bill. The email row is deliberately on the WRONG model (gpt-4o). Token counts are
# estimates — replace with your own. email-summary: ~17k input (email body + system
# prompt + few-shot) → ~$573/mo on gpt-4o, ~$18/mo on gpt-4o-mini (~32x).
ROWS = [
    ("email-summary", "gpt-4o", 6000, 17000, 700),
    ("crm-transcripts", "gpt-4o", 450, 9000, 1200),
    ("competitor-analysis", "gpt-4o", 200, 12000, 2000),
    ("claude-desktop-mcp", "gpt-4o", 600, 5000, 800),
    ("embeddings", "text-embedding-3-small", 250000, 800, 0),
]

thin = Side(style="thin", color="BBBBBB")
border = Border(bottom=thin)


def style_header(cell):
    cell.font = Font(name="Consolas", bold=True, color="FFFFFF", size=10)
    cell.fill = PatternFill("solid", fgColor=INK)
    cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)


def main(out_path):
    wb = Workbook()

    # ---- Pricing sheet ----
    pr = wb.create_sheet("Pricing")
    pr["A1"] = "Model"
    pr["B1"] = "Input $/1M tokens"
    pr["C1"] = "Output $/1M tokens"
    for c in ("A1", "B1", "C1"):
        style_header(pr[c])
    for i, (model, inp, outp) in enumerate(PRICING, start=2):
        pr[f"A{i}"] = model
        pr[f"B{i}"] = inp
        pr[f"C{i}"] = outp
    pr["A7"] = "Verify current prices at https://openai.com/api/pricing/ — update here, everything recomputes."
    pr["A7"].font = Font(italic=True, color="6A6A6A", size=9)
    pr.column_dimensions["A"].width = 28
    pr.column_dimensions["B"].width = 20
    pr.column_dimensions["C"].width = 20

    # ---- Cost Model sheet ----
    ws = wb.active
    ws.title = "Cost Model"
    headers = [
        "Workflow", "Model", "Calls / month", "Avg input tokens",
        "Avg output tokens", "Input $/1M", "Output $/1M", "Monthly cost $",
    ]
    for col, h in enumerate(headers, start=1):
        cell = ws.cell(row=1, column=col, value=h)
        style_header(cell)

    n_price = len(PRICING)
    price_range = f"Pricing!$A$2:$C${1 + n_price}"
    first_data = 2
    last_data = first_data + len(ROWS) - 1

    for r, (wf, model, calls, ain, aout) in enumerate(ROWS, start=first_data):
        ws.cell(row=r, column=1, value=wf)
        ws.cell(row=r, column=2, value=model)
        ws.cell(row=r, column=3, value=calls)
        ws.cell(row=r, column=4, value=ain)
        ws.cell(row=r, column=5, value=aout)
        # F: input price via VLOOKUP on model
        ws.cell(row=r, column=6, value=f"=VLOOKUP(B{r},{price_range},2,FALSE)")
        # G: output price via VLOOKUP
        ws.cell(row=r, column=7, value=f"=VLOOKUP(B{r},{price_range},3,FALSE)")
        # H: monthly cost = calls * (in/1e6*inprice + out/1e6*outprice)
        ws.cell(row=r, column=8,
                value=f"=C{r}*(D{r}/1000000*F{r}+E{r}/1000000*G{r})")
        for col in range(1, 9):
            ws.cell(row=r, column=col).border = border
        ws.cell(row=r, column=6).number_format = '#,##0.000'
        ws.cell(row=r, column=7).number_format = '#,##0.000'
        ws.cell(row=r, column=8).number_format = '$#,##0.00'

    # Totals row
    total_row = last_data + 1
    tcell = ws.cell(row=total_row, column=1, value="TOTAL / month")
    tcell.font = Font(bold=True)
    sum_cell = ws.cell(row=total_row, column=8,
                       value=f"=SUM(H{first_data}:H{last_data})")
    sum_cell.font = Font(bold=True, color=RED)
    sum_cell.number_format = '$#,##0.00'

    # What-if note
    note_row = total_row + 2
    ws.cell(row=note_row, column=1,
            value="Try it: change email-summary (B2) from gpt-4o to gpt-4o-mini and watch the total drop ~$555.")
    ws.cell(row=note_row, column=1).font = Font(italic=True, color="6A6A6A", size=9)

    widths = [22, 24, 14, 16, 17, 12, 12, 15]
    for i, w in enumerate(widths, start=1):
        ws.column_dimensions[get_column_letter(i)].width = w
    ws.freeze_panes = "A2"

    wb.save(out_path)
    print(f"wrote {out_path}")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "openai-cost-tracker.xlsx")
