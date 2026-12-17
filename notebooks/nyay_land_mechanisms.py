import marimo

__generated_with = "0.26.1"
app = marimo.App(
    width="medium",
    app_title="Test Self-Declared Income & Land Taxes Live — NYAY & Land Reform",
)


@app.cell
def _():
    import marimo as mo

    return (mo,)


@app.cell
def _(mo):
    mo.md("""
    # Test Self-Declared Income & Land Taxes Live
    ### Reconceptualised NYAY & Land Redistribution App (Amit Kumar)

    Change any income, wealth, tax rate, or buyout price below to test whether lying ever pays off.
    *Running as an interactive app — want to edit the Python formulas directly? [Open editable Python code ↗](./nyay_land_mechanisms_code.html).*
    """)


@app.cell
def _(mo):
    nyay_floor = mo.ui.number(3000, 15000, step=500, value=6000, label="Monthly minimum income guarantee (₹)")
    true_wage = mo.ui.slider(4500, 15000, step=500, value=7000, label="Cheater's real monthly wage (₹)")
    decl_wage = mo.ui.slider(2000, 6000, step=500, value=4000, label="Declared monthly wage (₹)")
    flag_tail_pct = mo.ui.slider(1.5, 10.0, step=0.5, value=3.5, label="Suspicious top-flagged group (%)")
    audit_pop_pct = mo.ui.slider(0.5, 3.0, step=0.25, value=1.5, label="Share of population checked each cycle (%)")
    true_wealth = mo.ui.number(50000, 500000, step=10000, value=120000, label="Repeat cheater's real wealth (₹)")
    decl_wealth = mo.ui.slider(40000, 120000, step=5000, value=75000, label="Declared wealth (₹)")
    mo.vstack([
        mo.md("## 1. Self-Declared Income Guarantee (Reconceptualised NYAY)"),
        mo.hstack([nyay_floor, true_wage, decl_wage], justify="start", wrap=True),
        mo.hstack([flag_tail_pct, audit_pop_pct, true_wealth, decl_wealth], justify="start", wrap=True),
    ])
    return audit_pop_pct, decl_wage, decl_wealth, flag_tail_pct, nyay_floor, true_wage, true_wealth


@app.cell
def _(audit_pop_pct, decl_wage, decl_wealth, flag_tail_pct, mo, nyay_floor, true_wage, true_wealth):
    wealth_cap = 200000
    floor_v = nyay_floor.value
    w = true_wage.value
    d = min(decl_wage.value, w)
    grant = max(0, floor_v - d)
    work_offer = d + 1
    loss_if_called = max(0, w - work_offer)
    q_cond = min(1.0, audit_pop_pct.value / flag_tail_pct.value)
    q_star = grant / (grant + loss_if_called) if (grant + loss_if_called) > 0 else 0.0
    expected_cheat = (1.0 - q_cond) * grant - q_cond * loss_if_called
    asset_loss = max(0, true_wealth.value - decl_wealth.value)

    verdict = (
        "TELLING THE TRUTH WINS — cheating loses money on average"
        if expected_cheat <= 0
        else "CHEATING STILL PAYS — narrow the flagged group or raise the check budget"
    )

    mo.vstack([
        mo.callout(mo.md(f"**Result:** {verdict}"), kind="success" if expected_cheat <= 0 else "warn"),
        mo.md(
            f"""
            | Household Scenario | Monthly / Asset Outcome | Why the Rule Holds |
            |---|---|---|
            | **1. Honest Low-Income Worker (`₹3,500/mo`)** | `+₹{max(0, floor_v - 3500):,}/mo -> ₹{max(3500, floor_v):,}/mo` | `₹0` downside if called to work at `declared + ₹1` |
            | **2. Under-Reporter (`₹{w:,}` real, `₹{d:,}` declared)** | `Expected gain = ₹{expected_cheat:,.0f}/mo` | Chance of work-call `q = {q_cond*100:.1f}%` vs break-even `{q_star*100:.1f}%` |
            | **3. Repeat Cheater Asset Buyout** | `-₹{asset_loss:,}` lost at declared `₹{decl_wealth.value:,}` | Eligibility capped at `₹{wealth_cap:,}` (protects modest homes) |
            | **4. Humane Exemption** | `100%` protected | Pregnant women, mothers of infants & disabled citizens are exempt from work-calls |
            """
        ),
    ])


@app.cell
def _(mo):
    land_type = mo.ui.dropdown(
        options={
            "Active Farm (0.5%/yr)": 0.005,
            "Primary Family Home (1.0%/yr)": 0.010,
            "Idle Farm (1.5%/yr)": 0.015,
            "Second Home (2.0%/yr)": 0.020,
            "Vacant Urban Plot (4.0%/yr)": 0.040,
        },
        value="Vacant Urban Plot (4.0%/yr)",
        label="Property or land type",
    )
    true_val_l = mo.ui.number(5, 200, step=5, value=20, label="Real market value V (₹ Lakh)")
    extra_mult = mo.ui.slider(1, 4, step=1, value=2, label="Extra-property multiplier (1x–4x)")
    decl_pct = mo.ui.slider(40, 130, step=5, value=85, label="Owner's declared value D (% of real value)")
    buyout_pct = mo.ui.slider(105, 150, step=5, value=115, label="State buyout price (% of declared value)")
    landless_pct = mo.ui.slider(120, 250, step=10, value=200, label="Landless forced buyout after 3 idle yrs (%)")
    mo.vstack([
        mo.md("## 2. Self-Declared Land Value & Redistribution (7% Hold ~50% of Farm Area)"),
        mo.hstack([land_type, true_val_l, extra_mult], justify="start", wrap=True),
        mo.hstack([decl_pct, buyout_pct, landless_pct], justify="start", wrap=True),
    ])
    return buyout_pct, decl_pct, extra_mult, land_type, landless_pct, true_val_l


@app.cell
def _(buyout_pct, decl_pct, extra_mult, land_type, landless_pct, mo, true_val_l):
    true_v = float(true_val_l.value)
    base_rate = land_type.value
    mult = 1 if base_rate == 0.010 else extra_mult.value
    eff_rate = base_rate * mult
    b_mult = buyout_pct.value / 100.0
    l_mult = landless_pct.value / 100.0

    def cost_components(pct):
        d_l = true_v * pct / 100.0
        forfeit = max(0.0, true_v - b_mult * d_l)
        tax10 = d_l * eff_rate * 10.0
        return forfeit, tax10, forfeit + tax10

    f_cur, t10_cur, tot_cur = cost_components(decl_pct.value)
    max_y = max(22.0, true_v * 1.15, cost_components(40)[2] * 1.1, cost_components(130)[2] * 1.1)

    W, H, padL, padR, topY, botY = 580, 230, 48, 18, 22, 196
    cw, ch = W - padL - padR, botY - topY
    x_at = lambda p: padL + (p - 40.0) / 90.0 * cw
    y_at = lambda v: botY - min(1.0, max(0.0, v / max_y)) * ch

    pts_f = " ".join(f"{x_at(p):.1f},{y_at(cost_components(p)[0]):.1f}" for p in range(40, 132, 2))
    pts_t = " ".join(f"{x_at(p):.1f},{y_at(cost_components(p)[1]):.1f}" for p in range(40, 132, 2))
    pts_c = " ".join(f"{x_at(p):.1f},{y_at(cost_components(p)[2]):.1f}" for p in range(40, 132, 2))
    sx = x_at(decl_pct.value)
    d_star_pct = min(130.0, max(40.0, 100.0 / b_mult))
    kx = x_at(d_star_pct)

    svg = f"""
    <svg viewBox="0 0 {W} {H}" style="width:100%;max-width:640px;background:#091829;border-radius:10px;border:1px solid #2b4764;">
      <line x1="{kx:.1f}" y1="{topY}" x2="{kx:.1f}" y2="{botY}" stroke="#5cd68d" stroke-dasharray="4 4" stroke-opacity="0.6"/>
      <text x="{kx+4:.1f}" y="{topY+12}" fill="#5cd68d" font-size="11" font-family="monospace">Sweet spot = {d_star_pct:.0f}% V (₹{true_v*d_star_pct/100:.1f}L)</text>
      <polyline fill="none" stroke="#ff6b6b" stroke-width="2" points="{pts_f}"/>
      <polyline fill="none" stroke="#f4c430" stroke-width="2" points="{pts_t}"/>
      <polyline fill="none" stroke="#5cd68d" stroke-width="2.8" points="{pts_c}"/>
      <line x1="{sx:.1f}" y1="{topY}" x2="{sx:.1f}" y2="{botY}" stroke="#f1f5f9" stroke-dasharray="3 3" stroke-opacity="0.7"/>
      <circle cx="{sx:.1f}" cy="{y_at(tot_cur):.1f}" r="5.5" fill="#5cd68d"/>
      <text x="{padL}" y="{H-8}" fill="#94a3b8" font-size="11" font-family="monospace">40% D</text>
      <text x="{x_at(100):.1f}" y="{H-8}" fill="#5cd68d" font-size="11" font-family="monospace" text-anchor="middle">100% V</text>
      <text x="{W-padR}" y="{H-8}" fill="#94a3b8" font-size="11" font-family="monospace" text-anchor="end">130% D</text>
    </svg>
    """

    decl_val = true_v * decl_pct.value / 100.0
    mo.vstack([
        mo.Html(svg),
        mo.md(
            f"**At declared value `{decl_pct.value}%` (`₹{decl_val:.1f}L`) and `{eff_rate*100:.1f}%/yr` tax ({mult}x):** "
            f"Loss if bought out at `{buyout_pct.value}%` = `₹{f_cur:.2f}L` · 10-Yr Holding Tax = `₹{t10_cur:.2f}L` · "
            f"**Combined 10-Yr Exposure = `₹{tot_cur:.2f}L`** · Landless Forced Buyout (`{landless_pct.value}%`) = `₹{l_mult * decl_val:.1f}L`."
        ),
    ])


if __name__ == "__main__":
    app.run()
