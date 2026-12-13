import { beginStage3D, bindOrbitDrag, createOrbitState, onPortfolio3DReady } from "../portfolio-3d.js";
import { smooth } from "../stage-engine.js";
import { story, chapter, text, box, dot, line, fmt, ink, dim, mint, blue, gold, purple } from "./story.js";
const SAMPLE_EXCERPTS = [
  {
    label: "Both topics",
    text: "Constituent Assembly federal distribution of seats in Parliament must protect linguistic minorities and equal citizen representation across states.",
  },
  {
    label: "Hindi circular",
    text: "Number of Hindi typewriters and routine Rajbhasha departmental circulars issued by the ministry during the financial year.",
  },
  {
    label: "Seat freeze",
    text: "Will the Minister of Law and Justice state whether the Delimitation Commission plans to freeze Lok Sabha seats until after 2026?",
  },
  {
    label: "Two houses",
    text: "A directly elected federal upper house balances linguistic federalism while one-person-one-vote parity governs lower-house delimitation.",
  },
];

function scoreWithDistilledModel(text, model) {
  const cleaned = (text || "").toLowerCase();
  const tokens = cleaned.match(/[a-z]{3,}/g) || [];
  const counts = new Map();
  for (const tok of tokens) counts.set(tok, (counts.get(tok) || 0) + 1);
  for (let i = 0; i < tokens.length - 1; i += 1) {
    const bg = `${tokens[i]} ${tokens[i + 1]}`;
    counts.set(bg, (counts.get(bg) || 0) + 1);
  }

  let normSq = 0;
  const tfidf = [];
  for (const [term, cnt] of counts.entries()) {
    const feat = model.terms[term];
    if (!Object.hasOwn(model.terms, term)) continue;
    const val = (1 + Math.log(cnt)) * feat.idf;
    normSq += val * val;
    tfidf.push([term, val, feat]);
  }
  const norm = Math.sqrt(normSq) || 1;

  let ciis = model.ciis_intercept;

  const scopeLogits = [...model.scope_intercept];
  const matched = [];

  for (const [term, rawVal, feat] of tfidf) {
    const x = rawVal / norm;
    ciis += x * feat.ciis;

    for (let c = 0; c < scopeLogits.length; c += 1) {
      scopeLogits[c] += x * feat.scope[c];
    }
    matched.push({ term, weight: x * feat.ciis });
  }

  const hasDelim = /(delimit|seat|lok sabha|malapportion|parity|constituenc|census|2026|lower house)/i.test(
    cleaned,
  );
  const hasLang =
    /(linguist|language|federal|hindi|rajbhasha|minorit|tamil|state autonomy|senate|upper house)/i.test(cleaned);
  const ciisClamped = Math.max(0, Math.min(5, ciis));

  let bestIdx = 0;
  for (let i = 1; i < scopeLogits.length; i += 1) {
    if (scopeLogits[i] > scopeLogits[bestIdx]) bestIdx = i;
  }
  matched.sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight));

  return {
    ciis: ciisClamped,

    scope: model.scope_classes[bestIdx],
    hasDelim,
    hasLang,
    topFeatures: matched.slice(0, 5),
  };
}

export function createDiscourseTheatre(benchmarks) {
  const disc = benchmarks.discourse;
  const [lok, raj, assembly] = disc.archives;
  const parliament = { name: "Parliamentary questions", docs: lok.docs + raj.docs, both: lok.both + raj.both };
  const states = disc.malapportionment;
  let source = 2,
    focus = 0,
    year = 2,
    mode = 0,
    compare = states.findIndex((r) => r.name === "Bihar");
  const years = [1971, 2011, 2026, 2051];
  let sample = 0,
    draft = SAMPLE_EXCERPTS[0].text;
  let score = scoreWithDistilledModel(draft, disc.model);
  const orbit = createOrbitState({ yaw: -0.34, pitch: 0.5, minPitch: 0.24, maxPitch: 1.35 });
  let unsub3d = null;
  let unbindDrag = null;
  const proportion = (r) => (100 * r.both) / r.docs;
  function figures() {
    const key = "pop_" + years[year],
      seats = mode === 1 ? "pc_824" : "pc_543";
    const people = states.reduce((s, r) => s + r[key], 0);
    const total = mode === 1 ? 824 : 543;
    const rows = [states[compare], states.find((r) => r.name === "Kerala")].map((r) => ({
      name: r.name,
      pop: r[key],
      seats: r[seats],
      ratio: mode === 2 ? people / total : r[key] / r[seats],
    }));
    return { rows, total, mean: people / total };
  }
  const chapters = [
    chapter(
      "Archives",
      "Who talked about both issues?",
      "Giving a state more seats can change how much say its language communities have in Parliament. I looked for records that discuss both questions together.",
      "Choose an archive",
      "The audit searched 32,77,499 records. The 2,583 relevant documents include debates, questions and news. Each archive covers a different period and format.",
      ({ select, say, detail }) => {
        function update() {
          const a = disc.archives[source];
          say(
            fmt(a.docs) + " relevant records",
            fmt(a.both) + " covered both topics out of " + fmt(a.docs) + " relevant records in this archive.",
          );
        }
        select(
          "Archive",
          disc.archives.map((a) => a.name),
          source,
          (v) => {
            source = v;
            update();
          },
        );
        detail(
          "How to read the counts",
          "The three groups are mutually exclusive. A record that mentions both issues appears only in the middle group. The document count excludes unrelated records.",
        );
        update();
      },
      (c, { w, h, p, small, t }) => {
        const a = disc.archives[source];
        const groups = [
          ["Seats only", a.delim, blue],
          ["Both", a.both, gold],
          ["Language only", a.lang, purple],
        ];
        const maxCount = Math.max(1, ...groups.map((g) => g[1]));
        const stage = beginStage3D(c, w, h, {
          yaw: orbit.yaw,
          pitch: orbit.pitch,
          dist: 12.2,
          target: [0, 0.85, 0],
          fov: 35,
        });
        stage.floorGrid(9.2, 5.2, 0, "#9d8cff", 8);
        const coords = [];
        groups.forEach(([name, count, col], i) => {
          const x = (i - 1) * 2.65;
          const normH = count > 0 ? Math.max(0.28, (Math.log10(count + 1) / Math.log10(maxCount + 1)) * 2.65) : 0.08;
          const ht = normH * Math.max(0.15, p);
          const slabs = Math.max(1, Math.min(7, Math.ceil(ht / 0.36)));
          for (let s = 0; s < slabs; s++) {
            const sy = (s + 0.5) * (ht / slabs);
            stage.box3D(x, sy, 0, 1.48, Math.max(0.06, ht / slabs - 0.04), 1.05, col, { opacity: count ? 0.94 : 0.25 });
          }
          coords.push({ x, ht, name, count, col });
        });
        const res = stage.flush();
        text(c, a.name, w / 2, 24, small ? 13.5 : 16.5, ink, w - 32);
        text(c, fmt(a.scanned) + " searched", w / 2, 47, small ? 15 : 19, dim);
        coords.forEach(({ x, ht, name, count, col }) => {
          const [tx, ty] = res.project(x, ht + 0.32, 0);
          const [bx, by] = res.project(x, 0, 1.0);
          text(c, fmt(count), tx, Math.max(66, ty), small ? 17 : 22, col, 110, "center", "mono");
          text(c, name, bx, Math.min(h - 40, by), small ? 11 : 13, ink, 110);
        });
        text(
          c,
          fmt(a.docs) + " relevant  ·  " + proportion(a).toFixed(2) + "% cover both",
          w / 2,
          h - 16,
          small ? 12 : 14.5,
          mint,
          w - 20,
        );
      },
    ),
    chapter(
      "Overlap",
      "How rare was the overlap?",
      "Each dot is one relevant record. Gold marks those covering both topics. Compare Constituent Assembly debates with questions in the two houses of Parliament.",
      "Highlight a group",
      "The share is about 65 times higher in the Assembly sample. Debates and written questions serve different purposes, so this comparison alone cannot explain the gap.",
      ({ buttons, say, detail }) => {
        function update() {
          const a = [assembly, parliament, lok, raj][focus];
          say(
            a.both + " of " + fmt(a.docs) + " records",
            proportion(a).toFixed(3) + "% of the relevant records in this group covered both topics.",
          );
        }
        buttons(["Assembly", "Parliament", "Lok Sabha", "Rajya Sabha"], focus, (v) => {
          focus = v;
          update();
        });
        detail(
          "Check the comparison",
          "(29 ÷ 233) ÷ (2 ÷ 1,047) ≈ 65.2. Both parliamentary matches came from the Rajya Sabha.",
        );
        update();
      },
      (c, { w, h, t, small }) => {
        const rows = [{ ...assembly, name: "Constituent Assembly" }, [parliament, parliament, lok, raj][focus]];
        rows.forEach((r, i) => {
          const y = h * (i ? 0.49 : 0.165),
            pad = small ? 18 : 32,
            span = w - pad * 2;
          const cols = Math.ceil(Math.sqrt((1047 * span) / (h * 0.26))),
            step = span / cols;
          text(c, r.name, pad, y, small ? 12 : 16, (i === 0) === (focus === 0) ? gold : ink, span * 0.7, "left");
          text(c, r.both + " / " + fmt(r.docs), w - pad, y, small ? 12 : 16, gold, span * 0.29, "right");
          for (let j = 0; j < r.docs; j++) {
            const hot = j < r.both;
            dot(
              c,
              pad + ((j % cols) + 0.5) * step,
              y + 22 + Math.floor(j / cols) * step,
              step * (hot ? 0.47 : 0.32),
              hot ? gold : j / r.docs < smooth(t * 2.5 - i * 0.45) ? "#8bafcd" : "#3b5373",
            );
          }
        });
        text(c, "One dot per record   ·   Gold = both topics", w / 2, 26, small ? 11 : 14, dim, w - 28);
        text(
          c,
          "12.45%   compared with   " + proportion(rows[1]).toFixed(3) + "%",
          w / 2,
          h * 0.914,
          small ? 15 : 21,
          gold,
          w - 22,
        );
      },
    ),
    chapter(
      "Seats",
      "How many people share one MP?",
      "If two MPs each have one vote in Parliament, the one representing more people has to speak for a larger population. Change the year or seat allocation and compare with Kerala.",
      "Compare residents per MP",
      "These are scenarios applied to each year’s population. 2026 and 2051 use estimates. Equal share is a mathematical reference without rounding to whole seats.",
      ({ buttons, select, say, detail }) => {
        function update() {
          const { rows, total, mean } = figures();
          say(
            fmt(Math.round(mean)) + " per MP nationwide",
            rows[0].name +
              " has " +
              (rows[0].ratio / rows[1].ratio).toFixed(2) +
              " times as many residents per MP as Kerala under this " +
              total +
              "-seat comparison.",
          );
        }
        const options = states.filter((r) => r.name !== "Kerala");
        select(
          "Compare with Kerala",
          options.map((r) => r.name),
          options.indexOf(states[compare]),
          (v) => {
            compare = states.indexOf(options[v]);
            update();
          },
        );
        buttons(years, year, (v) => {
          year = v;
          update();
        });
        buttons(["543 seats", "824 seats", "Equal share"], mode, (v) => {
          mode = v;
          update();
        });
        detail(
          "How the figures are calculated",
          "Divide each state’s population by its allocated seats. Equal share uses the national population divided by 543. The two allocations keep many states in nearly the same proportions.",
        );
        update();
      },
      (c, { w, h, p, small }) => {
        const { rows, mean } = figures();
        const maxVal = Math.max(...rows.map((r) => r.ratio), mean);
        const stage = beginStage3D(c, w, h, {
          yaw: orbit.yaw,
          pitch: orbit.pitch,
          dist: 12.2,
          target: [0, 1.0, 0],
          fov: 35,
        });
        stage.floorGrid(8.6, 5.2, 0, "#78daff", 7);

        // National parity reference plane
        const meanH = (mean / maxVal) * 2.8;
        stage.sheet3D(0, meanH, 0, 7.6, 3.6, ink, { opacity: 0.12 });
        stage.line3D([[-3.8, meanH, 1.8], [3.8, meanH, 1.8]], ink + "aa", 1.6, [5, 5]);

        const towerMeta = [];
        rows.forEach(({ ratio, name, seats }, i) => {
          const x = i === 0 ? -2.0 : 2.0;
          const col = i ? mint : gold;
          const ht = Math.max(0.25, (ratio / maxVal) * 2.8 * Math.max(0.15, p));
          stage.box3D(x, ht * 0.5, 0, 1.85, ht, 1.65, col);
          towerMeta.push({ x, ht, ratio, name, seats, col });
        });
        const res = stage.flush();

        text(c, years[year] + "    /    Residents per MP (3D Parity Towers)", w / 2, 24, small ? 13 : 16, ink, w - 20);
        towerMeta.forEach(({ x, ht, ratio, name, seats, col }) => {
          const [tx, ty] = res.project(x, ht + 0.3, 0);
          const [bx, by] = res.project(x, 0, 1.25);
          text(c, fmt(Math.round(ratio)), tx, Math.max(48, ty), small ? 15 : 20, col, 140, "center", "mono");
          text(c, name, bx, Math.min(h - 46, by), small ? 12.5 : 15, ink);
          text(c, mode === 2 ? "Equal share" : seats + " seats", bx, Math.min(h - 29, by + 16), 11, dim);
        });
        const [mx, my] = res.project(0, meanH + 0.15, 1.8);
        text(c, "National mean · " + fmt(Math.round(mean)), mx, Math.max(58, Math.min(h - 62, my)), 10.5, ink);
        text(
          c,
          rows[0].name + " = " + (rows[0].ratio / rows[1].ratio).toFixed(2) + "× residents per MP vs Kerala",
          w / 2,
          h - 14,
          small ? 11.5 : 13.5,
          gold,
          w - 20,
        );
      },
    ),
    chapter(
      "Reader",
      "Can software spot the connection?",
      "Try a sentence about seats, then add a reference to language. The two topic indicators look for keywords. A small text model separately estimates how closely the sentence connects the issues.",
      "Choose an example or write in English",
      "Examples are illustrative. The compact model runs in this browser. Its score can miss context, irony and regional vocabulary.",
      ({ buttons, input, change, say, detail, api }) => {
        const field = document.createElement("textarea");
        field.className = "sandbox-textarea";
        field.setAttribute("aria-label", "English passage to score");
        field.value = draft;
        const mark = buttons(
          SAMPLE_EXCERPTS.map((d) => d.label),
          sample,
          (j) => {
            draft = field.value = SAMPLE_EXCERPTS[j].text;
            sample = j;
            update();
          },
        );
        function update() {
          score = scoreWithDistilledModel(draft, disc.model);
          const n = score.topFeatures.length;
          say(
            n ? "Model score " + score.ciis.toFixed(2) + " / 5" : "No matching model terms",
            n
              ? "Predicted category — " +
                  score.scope.replaceAll("_", " ") +
                  ". The bars show each term’s contribution."
              : "Try an English sentence with words like states, language or seats.",
          );
        }
        field.onfocus = api.pause;
        field.oninput = () =>
          change(() => {
            draft = field.value;
            sample = -1;
            mark(-1);
            update();
          });
        input.append(field);
        detail(
          "What the model measures",
          "The CIIS score starts at " +
            disc.model.ciis_intercept +
            ". It adds weighted words and word pairs and stays between 0 and 5. The topic indicators do not change that score.",
        );
        update();
      },
      (c, { w, h, p, small }) => {
        const features = score.topFeatures;
        text(c, "Topic matches", w / 2, 27, 15, dim);
        [
          ["Seats", score.hasDelim, blue],
          ["Language", score.hasLang, purple],
        ].forEach(([name, on, col], i) => {
          const x = w * (i ? 0.73 : 0.27),
            y = h * 0.22;
          box(c, x - w * 0.205, y - 20, w * 0.41, 40, on ? col : "#20324d", 20);
          text(c, name + (on ? "  ✓" : "  –"), x, y, small ? 13 : 17, on ? "#142339" : dim);
        });
        text(c, "Strongest model contributions", w / 2, h * 0.37, small ? 14 : 17, ink);
        if (!features.length) return text(c, "No recognised terms", w / 2, h * 0.63, 16, dim);
        const max = Math.max(0.01, ...features.map((f) => Math.abs(f.weight)));
        features.forEach(({ term, weight }, j) => {
          const x = w * 0.61,
            y = h * (0.48 + j * 0.1),
            len = ((w * 0.194 * weight) / max) * p,
            col = weight >= 0 ? mint : gold;
          text(c, term, w * 0.06, y, small ? 11 : 15, ink, w * 0.33, "left");
          line(
            c,
            [
              [x, y - 11],
              [x, y + 11],
            ],
            dim,
            1,
          );
          box(c, Math.min(x, x + len), y - 6, Math.abs(len), 12, col);
          text(
            c,
            (weight >= 0 ? "+" : "") + weight.toFixed(2),
            w * 0.95,
            y,
            small ? 11 : 15,
            col,
            w * 0.14,
            "right",
          );
        });
      },
    ),
  ];
  return story({
    id: "discourse",
    title: "India Delimitation Discourse Audit",
    subtitle: "Seats, language and the questions representatives ask",
    chapters,
    mount(api) {
      unsub3d = onPortfolio3DReady(() => api.redraw());
      unbindDrag = bindOrbitDrag(api.wrap, orbit, () => api.redraw());
    },
    unmount() {
      if (unsub3d) {
        unsub3d();
        unsub3d = null;
      }
      if (unbindDrag) {
        unbindDrag();
        unbindDrag = null;
      }
    },
    links: [
      { label: "Expanded Rights 3D ↓", url: "#demo-expanded-rights-of-people" },
      { label: "Code ↗", url: "https://github.com/amitportal/india-delimitation-discourse-audit" },
      { label: "Classifier ↗", url: "https://huggingface.co/amitportal/india-delimitation-discourse-classifier" },
      {
        label: "Dataset ↗",
        url: "https://huggingface.co/datasets/amitportal/india-delimitation-discourse-dataset",
      },
      { label: "Compare seats ↗", url: "https://india-open-delimitation.vercel.app/bill-2026" },
    ],
  });
}
