import marimo

__generated_with = "0.26.1"
app = marimo.App(
    width="medium",
    app_title="Public Information Tax & Quick Booth-Result Check App",
)


@app.cell
def _():
    import re
    import sys
    import marimo as mo

    return mo, re, sys


@app.cell
def _(mo, sys):
    is_wasm = sys.platform == "emscripten"
    is_edit = getattr(mo.app_meta(), "mode", "run") == "edit"
    if is_wasm and is_edit:
        mode_hint = (
            '<em>Editing live Python code — modify any cell and re-run, or '
            '<a href="./public_information_tax.html" target="_blank" rel="noopener noreferrer">open clean App View ↗</a>.</em>'
        )
    elif is_wasm:
        mode_hint = (
            '<em>Running as an interactive app — want to inspect or edit the Python code directly? '
            '<a href="./public_information_tax_code.html" target="_blank" rel="noopener noreferrer">Open editable Python code in a new tab ↗</a>.</em>'
        )
    else:
        mode_hint = "<em>Running locally in Marimo — edit any parameter below or switch to Edit mode in Marimo.</em>"

    mo.md(f"""
    # Public Information Tax — Why Cheap, Fast Booth-Result Tools Beat Cloud AI
    ### Measure Scanned-PDF Waste & Test Automatic Row-Sum Verification Live (Amit Kumar)

    Adjust the scale of scanned election PDFs below to calculate avoidable public waste, or type your own polling booth vote counts to see how a dedicated booth-result reader stops instead of guessing.
    {mode_hint}
    """)


@app.cell
def _(mo):
    revisions = mo.ui.slider(1, 10, step=1, value=5, label="National roll revisions")
    teams = mo.ui.slider(1, 20, step=1, value=10, label="Independent teams re-reading scans")
    pages_cr = mo.ui.slider(5, 30, step=5, value=20, label="Pages per revision (crore)")
    cost_mid = mo.ui.slider(0.2, 3.0, step=0.2, value=1.0, label="Mid-range cloud OCR/VLM cost per 20 Cr pages (₹ Cr)")
    mo.vstack([
        mo.md("## 1. Avoidable Waste From Publishing Scanned PDFs Instead of Open Tables"),
        mo.hstack([revisions, teams, pages_cr, cost_mid], justify="start", wrap=True),
    ])
    return cost_mid, pages_cr, revisions, teams


@app.cell
def _(cost_mid, mo, pages_cr, revisions, teams):
    total_passes = revisions.value * teams.value
    avoidable = total_passes - revisions.value
    scale = pages_cr.value / 20.0
    extra_pages_cr = avoidable * pages_cr.value
    cost_lo = avoidable * (0.4 * cost_mid.value) * scale
    cost_hi = avoidable * (1.6 * cost_mid.value) * scale
    gwh_lo = avoidable * 0.04 * scale
    gwh_hi = avoidable * 0.12 * scale
    co2_t = avoidable * 56.0 * scale
    tb_extra = avoidable * 8.0 * scale

    mo.md(
        f"""
        | Cost Category | One Shared Open Table (`{revisions.value}` passes) | Separate PDF Parsing (`{total_passes}` passes) | Avoidable Duplicate Waste (`{avoidable}` extra passes) |
        |---|---|---|---|
        | **Pages Re-Read** | `{revisions.value * pages_cr.value:,}` crore | `{total_passes * pages_cr.value:,}` crore | **`{extra_pages_cr:,}` crore** |
        | **Compute / Cloud API Fees** | `₹{revisions.value*0.4*cost_mid.value*scale:.1f}–{revisions.value*1.6*cost_mid.value*scale:.1f} Cr` | `₹{total_passes*0.4*cost_mid.value*scale:.1f}–{total_passes*1.6*cost_mid.value*scale:.1f} Cr` | **`₹{cost_lo:.1f}–{cost_hi:.1f} Cr`** |
        | **Electricity & Carbon** | `{revisions.value*56*scale:,.0f}` t CO₂ | `{total_passes*56*scale:,.0f}` t CO₂ | **`{gwh_lo:.2f}–{gwh_hi:.2f}` GWh (`{co2_t:,.0f}` t CO₂)** |
        | **Duplicate PDF Storage** | `{revisions.value*8*scale:,.0f}` TB | `{total_passes*8*scale:,.0f}` TB | **`{tb_extra:,.0f}` TB** |
        """
    )


@app.cell
def _(mo):
    custom_votes = mo.ui.text(
        value="214, 189, 57, 22, 13, 8",
        label="Candidate votes in this booth row (comma-separated whole numbers)",
    )
    printed_total_in = mo.ui.number(0, 10000, step=1, value=503, label="Printed total votes on the sheet")
    smudge = mo.ui.slider(-50, 50, step=10, value=0, label="Add a smudge error to Candidate 3")
    blank_as_zero = mo.ui.checkbox(value=False, label="Simulate naive OCR turning an empty cell into '0'")
    tau = mo.ui.slider(0.75, 0.99, step=0.02, value=0.95, label="Minimum reading confidence before auto-accepting (τ)")
    mo.vstack([
        mo.md("## 2. Test How Form20Former Checks a Booth Row & Stops When Unsure"),
        mo.hstack([custom_votes, printed_total_in], justify="start", wrap=True),
        mo.hstack([smudge, blank_as_zero, tau], justify="start", wrap=True),
    ])
    return blank_as_zero, custom_votes, printed_total_in, smudge, tau


@app.cell
def _(blank_as_zero, custom_votes, mo, printed_total_in, re, smudge, tau):
    raw_tokens = [tok.strip() for tok in custom_votes.value.split(",") if tok.strip()]
    bad_tokens = []
    neg_tokens = []
    parsed = []
    for tok in raw_tokens:
        if re.fullmatch(r"[0-9]+", tok):
            parsed.append(int(tok))
        elif re.fullmatch(r"-[0-9]+", tok):
            neg_tokens.append(tok)
        else:
            bad_tokens.append(tok)

    if not raw_tokens or bad_tokens or neg_tokens or printed_total_in.value is None:
        errs = []
        if not raw_tokens:
            errs.append("Enter at least one candidate vote count (e.g. `214, 189, 57, 22, 13, 8`).")
        if bad_tokens:
            errs.append(f"Unreadable non-integer values: `{', '.join(bad_tokens)}`.")
        if neg_tokens:
            errs.append(f"Negative vote counts are invalid: `{', '.join(neg_tokens)}`.")
        if printed_total_in.value is None:
            errs.append("Printed total votes cannot be empty.")
        out_callout = mo.callout(
            mo.md(
                "**Decision:** `STOPPED — Invalid Booth Input (Zero Guessing)`  \n"
                f"**Why:** {' '.join(errs)}"
            ),
            kind="danger",
        )
    else:
        cand_votes = list(parsed)
        target_idx = min(2, len(cand_votes) - 1)
        cand_votes[target_idx] = max(0, cand_votes[target_idx] + smudge.value)
        printed_total = int(printed_total_in.value)
        cell_conf = [0.72 if (i == target_idx and smudge.value != 0) else 0.97 for i in range(len(cand_votes))]
        row_sum = sum(cand_votes)
        sum_ok = row_sum == printed_total
        min_conf = min(cell_conf)
        blank_fault = blank_as_zero.value
        accepted = sum_ok and (min_conf >= tau.value) and not blank_fault

        reasons = []
        if not sum_ok:
            reasons.append(f"Row total does not match ({row_sum} counted vs {printed_total} printed)")
        if min_conf < tau.value:
            reasons.append(f"Lowest cell reading confidence {min_conf:.2f} is below cutoff τ={tau.value:.2f}")
        if blank_fault:
            reasons.append("Blank-vs-zero visual check caught an empty cell falsely turned into '0'")

        status = "AUTO-ACCEPTED — Exact Booth Math Verified" if accepted else "STOPPED — Sent to Human Review (Zero Guessing)"
        detail = "Every candidate vote adds up to the printed total with zero fabricated zeros." if accepted else "; ".join(reasons)

        out_callout = mo.callout(
            mo.md(
                f"**Decision:** `{status}`  \n"
                f"**Booth Votes:** `{cand_votes}` (Counted Sum = `{row_sum}` vs Printed Total = `{printed_total}`)  \n"
                f"**Why:** {detail}"
            ),
            kind="success" if accepted else "danger",
        )
    out_callout


if __name__ == "__main__":
    app.run()
