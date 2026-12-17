import marimo

__generated_with = "0.26.1"
app = marimo.App(
    width="medium",
    app_title="India Open Delimitation — Fair Seat Sizes & State Representation App",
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
            '<a href="./delimitation_link_cost.html" target="_blank" rel="noopener noreferrer">open clean App View ↗</a>.</em>'
        )
    elif is_wasm:
        mode_hint = (
            '<em>Running as an interactive app — want to inspect or edit the Python code directly? '
            '<a href="./delimitation_link_cost_code.html" target="_blank" rel="noopener noreferrer">Open editable Python code in a new tab ↗</a>.</em>'
        )
    else:
        mode_hint = "<em>Running locally in Marimo — edit any parameter below or switch to Edit mode in Marimo.</em>"

    mo.md(f"""
    # India Open Delimitation — Test Fair Seat Sizes & State Representation
    ### Open Population-Parity & Constituency Size Simulator (Amit Kumar, 2026)

    Adjust target constituency sizes, Assembly-to-Parliament nesting ratios, or type any state or district of your own to see how open geographic rules reshape representation.
    {mode_hint}
    """)


@app.cell
def _(mo):
    target_ac_pop = mo.ui.slider(100000, 400000, step=25000, value=200000, label="Target Assembly seat population")
    ac_per_pc = mo.ui.slider(3, 8, step=1, value=5, label="Assembly seats inside 1 Lok Sabha seat")
    parity_band = mo.ui.slider(2, 15, step=1, value=10, label="Allowed population variation (±%)")
    custom_state = mo.ui.text(value="Custom State / Region", label="Test your own state or region")
    custom_pop_m = mo.ui.number(0.5, 300.0, step=0.5, value=45.0, label="2026 population (millions)")
    custom_cur_mp = mo.ui.number(1, 100, step=1, value=15, label="Current Lok Sabha seats")
    mo.vstack([
        mo.hstack([target_ac_pop, ac_per_pc, parity_band], justify="start", wrap=True),
        mo.hstack([custom_state, custom_pop_m, custom_cur_mp], justify="start", wrap=True),
    ])
    return ac_per_pc, custom_cur_mp, custom_pop_m, custom_state, parity_band, target_ac_pop


@app.cell
def _(ac_per_pc, custom_cur_mp, custom_pop_m, custom_state, mo, parity_band, target_ac_pop):
    states = [
        ("Uttar Pradesh", 242.86, 80),
        ("Maharashtra", 129.30, 48),
        ("Bihar", 132.26, 40),
        ("Tamil Nadu", 77.55, 39),
        ("Gujarat", 74.09, 26),
        ("Kerala", 36.21, 20),
        ("Himachal Pradesh", 7.58, 4),
    ]
    clean_custom = custom_state.value.replace("|", "/").replace("\n", " ").replace("\r", " ").strip()
    if clean_custom:
        pop_m = max(0.1, float(custom_pop_m.value if custom_pop_m.value is not None else 45.0))
        cur_mp = max(1, int(custom_cur_mp.value if custom_cur_mp.value is not None else 15))
        states.append((f"{clean_custom} (custom)", pop_m, cur_mp))

    ac_pop_m = target_ac_pop.value / 1_000_000.0
    pc_pop_m = ac_pop_m * ac_per_pc.value

    rows = []
    for name, p26, cur_pc in states:
        cur_ratio = p26 / cur_pc
        prop_pc_26 = max(1, round(p26 / pc_pop_m))
        prop_ac_26 = prop_pc_26 * ac_per_pc.value
        new_ratio = p26 / prop_pc_26
        rows.append(
            f"| **{name}** | `{p26:.2f}M` | `{cur_pc}` (`{cur_ratio:.2f}M/MP`) | **`{prop_pc_26}`** (`{prop_ac_26}` ACs) | `{new_ratio:.2f}M/MP` |"
        )

    table_md = "\n".join(rows)
    mo.md(
        f"""
        ### Open Seat-Sizing Summary (`±{parity_band.value}%` population band)
        - **Target Assembly seat size:** `{target_ac_pop.value:,}` residents (allowed range: `{target_ac_pop.value*(1-parity_band.value/100):,.0f}` – `{target_ac_pop.value*(1+parity_band.value/100):,.0f}`)
        - **Target Lok Sabha seat size:** `{target_ac_pop.value * ac_per_pc.value:,}` residents (`{ac_per_pc.value}` Assembly seats nested cleanly inside each Lok Sabha seat)
        - **Strict Neutrality Firewall:** Past votes, religion, and caste are mathematically blocked from entering boundary weights — only shared roads, markets, watersheds, schools, and hospitals count.

        | State / Region | 2026 Projected Pop | Current Lok Sabha (1971 Freeze) | Rule-Bound 2026 Seats | New Pop / MP |
        |---|---:|---:|---:|---:|
        {table_md}
        """
    )


if __name__ == "__main__":
    app.run()
