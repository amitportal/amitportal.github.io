import marimo

__generated_with = "0.26.1"
app = marimo.App(
    width="medium",
    app_title="Time-Limited Banknotes — Everyday Markets vs Cash Hoards",
)


@app.cell
def _():
    import sys
    import marimo as mo

    return mo, sys


@app.cell
def _(mo, sys):
    is_wasm = sys.platform == "emscripten"
    is_edit = getattr(mo.app_meta(), "mode", "run") == "edit"
    if is_wasm and is_edit:
        mode_hint = (
            '<em>Editing live Python code — modify any cell and re-run, or '
            '<a href="./time_delimited_currency.html" target="_blank" rel="noopener noreferrer">open clean App View ↗</a>.</em>'
        )
    elif is_wasm:
        mode_hint = (
            '<em>Running as an interactive app — want to inspect or edit the Python code directly? '
            '<a href="./time_delimited_currency_code.html" target="_blank" rel="noopener noreferrer">Open editable Python code in a new tab ↗</a>.</em>'
        )
    else:
        mode_hint = "<em>Running locally in Marimo — edit any parameter below or switch to Edit mode in Marimo.</em>"

    mo.md(f"""
    # How Time-Limited Banknotes Punish Hoarding Without Hurting Daily Markets
    ### Anti-Hoarding Cash Design With Everyday Privacy (Amit Kumar, 2019)

    Test different note denominations, circulation years, monthly step-drop rules, and hidden cash hoard sizes below.
    {mode_hint}
    """)


@app.cell
def _(mo):
    note_face = mo.ui.dropdown(
        options={"₹100 note": 100, "₹200 note": 200, "₹500 note": 500, "₹2,000 note": 2000},
        value="₹100 note",
        label="Banknote face value",
    )
    hoard_lakhs = mo.ui.number(1, 500, step=1, value=10, label="Example hidden cash hoard (₹ Lakh)")
    full_years = mo.ui.slider(1, 5, step=1, value=3, label="Full-value circulation window (years)")
    drop_days = mo.ui.slider(5, 15, step=1, value=10, label="Value-drop days per month (1st..N)")
    daily_drop = mo.ui.slider(0.5, 2.0, step=0.25, value=1.0, label="Daily drop on active days (%)")
    inspect_day = mo.ui.slider(1, 365, step=1, value=135, label="Inspect day in final year (1..365)")
    mo.vstack([
        mo.hstack([note_face, hoard_lakhs, full_years], justify="start", wrap=True),
        mo.hstack([drop_days, daily_drop, inspect_day], justify="start", wrap=True),
    ])
    return daily_drop, drop_days, full_years, hoard_lakhs, inspect_day, note_face


@app.cell
def _(daily_drop, drop_days, full_years, hoard_lakhs, inspect_day, mo, note_face):
    months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
    mdays = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
    face = float(note_face.value)
    hoard_val = max(0.0, float(hoard_lakhs.value if hoard_lakhs.value is not None else 10.0))

    def value_on_day(day_of_year):
        rem = day_of_year
        m = 0
        while m < 11 and rem > mdays[m]:
            rem -= mdays[m]
            m += 1
        step_per_month = drop_days.value * daily_drop.value
        pct = max(0.0, 100.0 - m * step_per_month - min(drop_days.value, rem) * daily_drop.value)
        return m, months[m], rem, pct

    series = [value_on_day(d) for d in range(1, 366)]
    zero_day = next((idx + 1 for idx, row in enumerate(series) if row[3] <= 0.0), None)
    end_pct = series[-1][3]
    end_val = face * end_pct / 100.0
    im, imon, idom, ipct = series[inspect_day.value - 1]
    ival = face * ipct / 100.0
    hoard_val_l = hoard_val * ipct / 100.0
    hoard_loss_l = hoard_val - hoard_val_l

    W, H, padL, padR, topY, botY = 600, 240, 46, 18, 20, 202
    cw, ch = W - padL - padR, botY - topY
    x_at = lambda d: padL + (d - 1) / 364.0 * cw
    y_at = lambda v: botY - (v / 100.0) * ch
    pts = " ".join(f"{x_at(d+1):.1f},{y_at(series[d][3]):.1f}" for d in range(365))
    sx = x_at(inspect_day.value)

    if zero_day is not None:
        _, zmon, zdom, _ = series[zero_day - 1]
        zx = x_at(zero_day)
        zero_shade = f'<rect x="{zx:.1f}" y="{topY}" width="{W-padR-zx:.1f}" height="{ch}" fill="#ff6b6b" fill-opacity="0.14"/>'
        zero_svg_lbl = f"Reaches ₹0 on {zdom} {zmon}"
        zero_svg_col = "#ff6b6b"
        zero_md = f"**Reaches ₹0 on:** `{zdom} {zmon}` (`{365 - zero_day}` audit days left before 1 Jan new series)."
    else:
        zero_shade = ""
        zero_svg_lbl = f"Ends 31 Dec at {end_pct:.1f}% (₹{end_val:,.1f}) — never hits ₹0"
        zero_svg_col = "#f4c430"
        zero_md = (
            f"**Does NOT reach ₹0 in Year {full_years.value + 1}:** ends 31 Dec at **`₹{end_val:,.1f}` (`{end_pct:.1f}%`)** "
            f"(annual total drop = `{100.0 - end_pct:.1f}%`; increase drop days or daily drop to reach `₹0` before year-end)."
        )

    svg = f"""
    <svg viewBox="0 0 {W} {H}" style="width:100%;max-width:660px;background:#091829;border-radius:10px;border:1px solid #2b4764;">
      {zero_shade}
      <line x1="{padL}" y1="{topY}" x2="{W-padR}" y2="{topY}" stroke="#5cd68d" stroke-dasharray="5 4" stroke-width="1.8"/>
      <polyline fill="none" stroke="#f4c430" stroke-width="2.6" points="{pts}"/>
      <line x1="{sx:.1f}" y1="{topY}" x2="{sx:.1f}" y2="{botY}" stroke="#f1f5f9" stroke-dasharray="3 3" stroke-opacity="0.75"/>
      <circle cx="{sx:.1f}" cy="{y_at(ipct):.1f}" r="5.5" fill="#f4c430"/>
      <text x="{padL+4}" y="{topY+14}" fill="#5cd68d" font-size="11" font-family="monospace">Ordinary family note (swapped at bank): ₹{face:,.0f} (0% loss)</text>
      <text x="{W-padR-4}" y="{botY-10}" fill="{zero_svg_col}" font-size="11" font-family="monospace" text-anchor="end">{zero_svg_lbl}</text>
      <text x="{padL}" y="{H-8}" fill="#94a3b8" font-size="11" font-family="monospace">1 Jan (Yr {full_years.value+1})</text>
      <text x="{W-padR}" y="{H-8}" fill="#94a3b8" font-size="11" font-family="monospace" text-anchor="end">31 Dec (RBI Audit)</text>
    </svg>
    """

    mo.vstack([
        mo.Html(svg),
        mo.md(
            f"**Selected day:** `{idom} {imon}`, Year `{full_years.value + 1}` · "
            f"**Hidden vault note:** `₹{ival:,.1f}` (`{ipct:.1f}%`) vs **Everyday banked note:** `₹{face:,.0f}` (`100%`)  \n"
            f"**Impact on a ₹{hoard_val:g}L hidden cash hoard:** worth `₹{hoard_val_l:.2f}L` (lost **`₹{hoard_loss_l:.2f}L`**) · "
            f"{zero_md}"
        ),
    ])


if __name__ == "__main__":
    app.run()
