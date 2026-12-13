import { beginStage3D, bindOrbitDrag, createOrbitState, onPortfolio3DReady } from "../portfolio-3d.js";
import { smooth, lerp } from "../stage-engine.js";
import { story, chapter, text, box, line, dot, fmt, ink, dim, mint, blue, red, gold } from "./story.js";

const COVER_SCRIPTS = {
  en: {
    name: "English",
    ms: "339.0 ms",
    acLabel: "Assembly Constituency No. & Name :",
    acVal: "11 - VADGAM (SC)",
    psLabel: "No. and Name of Polling Station :",
    psVal: "301 - KODARAM-4 (Primary School)",
    geoLabel: "Main Town / Village :",
    geoVal: "KODARAM · Taluka: VADGAM · PIN: 385410",
    counts: { m: 512, f: 486, t: 0, total: 998 },
  },
  hi: {
    name: "Hindi (देवनागरी)",
    ms: "410.6 ms",
    acLabel: "विधानसभा निर्वाचन क्षेत्र संख्या एवं नाम :",
    acVal: "42 - सुल्तानपुर",
    psLabel: "मतदान स्थल की संख्या और नाम :",
    psVal: "118 - प्राथमिक विद्यालय कक्ष 1",
    geoLabel: "मुख्य शहर / ग्राम :",
    geoVal: "रामपुर · तहसील: सदर · पिन: 228001",
    counts: { m: 468, f: 421, t: 1, total: 890 },
  },
  gu: {
    name: "Gujarati (ગુજરાતી)",
    ms: "491.3 ms",
    acLabel: "વિધાનસભા મતવિભાગ નંબર અને નામ :",
    acVal: "11 - વડગામ (SC)",
    psLabel: "મતદાન મથકનો નંબર અને નામ :",
    psVal: "301 - કોદરામ-4",
    geoLabel: "મુખ્ય ગામ / શહેર :",
    geoVal: "કોદરામ · તાલુકો: વડગામ · પિન: 385410",
    counts: { m: 512, f: 486, t: 0, total: 998 },
  },
};

const fields = ["Constituency", "Polling station", "Village"];
const languages = Object.keys(COVER_SCRIPTS);
const navy = "#142f46";
export function createUnrollTheatre({ unroll: data }) {
  const gu = data.gujarat_48k;
  let language = 2,
    rules = 11,
    stretch = 25,
    divider = 45,
    focus = 1,
    follow = true,
    error = 0;
  const orbit = createOrbitState({ yaw: -0.18, pitch: 0.96, minPitch: 0.42, maxPitch: 1.48 });
  let unsub3d = null;
  let unbindDrag = null;
  const current = () => COVER_SCRIPTS[languages[language]];
  const values = () => [current().acVal, current().psVal, current().geoVal];
  const labels = () => [current().acLabel, current().psLabel, current().geoLabel];
  function languagePicker({ buttons, api }, update) {
    document.fonts.load('14px "Noto Indic"', "કख").then(api.redraw);
    buttons(["English", "हिन्दी", "ગુજરાતી"], language, (i) => {
      language = i;
      update();
    });
  }
  function cover(c, { w, h, t, small, manual }, step) {
    const move = manual ? 1 : smooth(t * 2);
    const dist = (stretch / 100) * move;
    const sheetW = 7.8;
    const sheetD = 5.0;
    const padX = 0.42;
    const xL = -sheetW * 0.5 + padX;
    const xR = sheetW * 0.5 - padX;
    const innerW = xR - xL;
    const splitX = xL + innerW * (divider / 100);
    const fixedX = xL + innerW * 0.4;
    const zs = Array.from(
      { length: rules },
      (_, i) =>
        -sheetD * 0.5 +
        sheetD * (0.2 + (0.72 * (i + dist * 2 * Math.max(0, Math.min(1, (i - 2) / 3)))) / (rules - 1 + dist * 2)),
    );
    const boundaries = [0, 2, 5, 7];

    const stage = beginStage3D(c, w, h, {
      yaw: orbit.yaw,
      pitch: Math.max(0.78, orbit.pitch),
      dist: 11.4,
      target: [0, 0.08, 0.08],
      fov: 35,
    });
    stage.floorGrid(9.6, 6.8, -0.14, "#6ee8bc", 7);
    // Underlying skewed sheet + crisp cream cover slab
    stage.box3D(0.1, -0.04, 0.06, sheetW, 0.05, sheetD, "#9ec2b3", { rotY: 0.04 });
    stage.box3D(0, 0.04, 0, sheetW, 0.08, sheetD, "#fffcf1");

    // 3D horizontal ruling lines lifted off the paper when scanned
    zs.forEach((z, i) => {
      const major = boundaries.includes(i);
      const lit = step === 0 && (manual || i <= t * rules * 1.75);
      stage.box3D(0, lit ? 0.13 : 0.095, z, innerW, lit ? 0.07 : 0.025, lit ? 0.045 : major ? 0.032 : 0.018, lit ? "#08898c" : major ? "#536b75" : "#d9dbcf");
      if (lit) stage.sphere3D(xL - 0.14, 0.14, z, 0.07, "#077c82");
    });

    // 3D detected vertical divider rail
    const zSpan = zs[7] - zs[0];
    const zMid = (zs[0] + zs[7]) * 0.5;
    stage.box3D(splitX, 0.15, zMid, 0.06, 0.14, zSpan, navy);
    if (step === 2) {
      stage.box3D(fixedX, 0.16, zMid, 0.05, 0.16, zSpan, "#cc553c", { opacity: 0.85 });
    }

    // Highlight prism for matched label (step 1) or dynamic crop volume (step 2)
    const index = focus;
    const zTop = zs[boundaries[index]];
    const zBot = zs[boundaries[index + 1]];
    if (step === 1) {
      const lw = Math.max(0.2, splitX - xL - 0.06);
      stage.box3D(xL + lw * 0.5, 0.13, (zTop + zBot) * 0.5, lw, 0.09, Math.max(0.18, zBot - zTop - 0.08), "#f6d779", { opacity: 0.78 });
      const scanX = xL + (splitX - xL) * ((t * 2.4) % 1);
      stage.box3D(scanX, 0.22, zMid, 0.06, 0.2, zSpan, "#00a6be", { opacity: 0.8 });
    }
    if (step === 2) {
      const startX = follow ? lerp(fixedX, splitX, move) : fixedX;
      const cw3 = Math.max(0.2, xR - startX);
      stage.box3D(
        startX + cw3 * 0.5,
        0.16,
        (zTop + zBot) * 0.5,
        cw3,
        0.15,
        Math.max(0.18, zBot - zTop - 0.08),
        follow ? "#63d3b5" : "#ee8979",
        { opacity: 0.56 },
      );
    }

    const res = stage.flush();
    text(c, "3D Electoral Roll Cover · Drag to inspect", w / 2, 22, small ? 12 : 15, dim, w - 24);

    // Project cover typography sharply onto the 3D sheet plane
    const [hdrLx, hdrLy] = res.project(xL + 0.05, 0.12, -sheetD * 0.5 + 0.48);
    const [hdrRx, hdrRy] = res.project(xR - 0.05, 0.12, -sheetD * 0.5 + 0.48);
    text(c, "ELECTORAL ROLL", hdrLx, hdrLy, small ? 10.5 : 13.5, navy, w * 0.36, "left", "serif");
    text(c, current().name, hdrRx, hdrRy, small ? 10 : 12, navy, w * 0.32, "right");

    fields.forEach((_, i) => {
      const zCenter = (zs[boundaries[i]] + zs[boundaries[i] + 1]) * 0.5;
      const [lx, ly] = res.project(xL + 0.08, 0.15, zCenter);
      const [vx, vy] = res.project(splitX + 0.14, 0.18, zCenter);
      text(c, labels()[i], lx, ly, small ? 9.2 : 11.5, navy, Math.max(60, vx - lx - 14), "left");
      text(c, values()[i], vx, vy, small ? 10 : 12.5, navy, Math.max(70, w * 0.42), "left");
    });

    const { m, f, t: third, total } = current().counts;
    const [sumX, sumY] = res.project(0, 0.12, (zs[7] + zs[8]) * 0.5);
    text(c, [m, f, third].join("  +  ") + "  =  " + total, sumX, sumY, small ? 10.5 : 13, navy, w * 0.72, "center", "mono");

    const footer = [
      rules + " horizontal lines lifted in 3D",
      fields[focus] + "   →   " + values()[focus],
      follow ? "Reading from the detected divider" : "Fixed crop at 40%",
    ][step];
    text(c, footer, w / 2, h - 18, small ? 12 : 15, step === 2 && !follow ? red : mint, w - 24);
  }
  const chapters = [
    chapter(
      "Layout",
      "Where does each answer belong?",
      "A polling station’s cover sheet lists its name, location and voter totals. Those fields move when a section grows. Follow the horizontal lines as the form stretches.",
      "Change the layout",
      "The parser located the layout on all 48,211 Gujarat covers tested, across 182 Assembly constituencies. Finding the layout is only the first check.",
      ({ buttons, slider, say, detail }) => {
        function update() {
          say(
            rules + " lines detected in this example",
            "The middle section expands while the fields stay inside their own boxes.",
          );
        }
        buttons(["10 lines", "11 lines"], rules - 10, (n) => {
          rules = n + 10;
          update();
        });
        slider(
          "Stretch the middle section",
          0,
          100,
          stretch,
          (v) => {
            stretch = v;
            update();
          },
          "%",
        );
        detail(
          "How fast is layout detection?",
          "On the Gujarati pilot the median line detection time was " +
            data.pilot_languages.gu.grid_ms_median +
            " ms. Finding the lines and labels took " +
            data.pilot_languages.gu.grid_and_labels_ms_median +
            " ms.",
        );
        update();
      },
      (c, f) => cover(c, f, 0),
    ),
    chapter(
      "Labels",
      "Can a label be found before it’s read?",
      "The same printed label appears on many forms. The parser looks for its shape, then reads the answer beside it. Try the same field in three scripts.",
      "Choose a language and field",
      "The forms are examples. The project matches printed labels visually, then uses a separate reader for the changing text. Each language has its own pilot sample.",
      (ui) => {
        function update() {
          const r = data.pilot_languages[languages[language]];
          ui.say(
            fields[focus] + " · " + values()[focus],
            "Pilot median " +
              r.pdf_to_result_ms_median +
              " ms per cover, based on " +
              r.covers +
              (r.covers === 1 ? " cover." : " covers."),
          );
        }
        languagePicker(ui, update);
        ui.buttons(fields, focus, (v) => {
          focus = v;
          update();
        });
        update();
        ui.detail(
          "Reader coverage",
          "The project includes readers for " +
            data.scripts.join(", ") +
            ". This page illustrates three cover layouts and does not run the recognition models.",
        );
      },
      (c, f) => cover(c, f, 1),
    ),
    chapter(
      "Shift",
      "What if the divider moves?",
      "The red dashed line is where a fixed crop would start. Move the real divider left or right. A fixed crop can cut off an answer or include pieces of the label.",
      "Move the column divider",
      "Across the Gujarat benchmark the parser recovered " +
        gu.shifted_geo_recovered +
        " shifted geography panels. This demonstration moves the crop using the layout you set.",
      ({ buttons, slider, say, detail }) => {
        function update() {
          say(
            follow
              ? "Crop follows the divider"
              : divider === 40
                ? "Both lines coincide"
                : divider > 40
                  ? "Part of the label enters the crop"
                  : "The start of the answer is clipped",
            "The divider is at " + divider + "% of the page width. The original crop starts at 40%.",
            !follow && divider !== 40,
          );
        }
        buttons(["Fixed crop", "Follow divider"], Number(follow), (v) => {
          follow = !!v;
          update();
        });
        slider(
          "Divider position",
          32,
          56,
          divider,
          (v) => {
            divider = v;
            update();
          },
          "%",
        );
        detail(
          "Other repairs in the benchmark",
          "The parser also recovered " +
            fmt(gu.rescues.pin_code_printed_colon) +
            " postal codes affected by printed colons and " +
            fmt(gu.rescues.polling_station_name_printed_dash) +
            " station names affected by printed dashes.",
        );
        update();
      },
      (c, f) => cover(c, f, 2),
    ),
    chapter(
      "Totals",
      "Does the voter count add up?",
      "Add the three voter counts on the cover and compare the sum with the printed total. Change one digit to see what happens when the two disagree.",
      "Test a reading error",
      "In Gujarat, " +
        fmt(gu.elector_total_exact) +
        " of " +
        fmt(gu.elector_total_checked) +
        " checked covers had exact totals. A matching sum cannot rule out errors that cancel each other.",
      (ui) => {
        function update() {
          const a = current().counts;
          ui.say(
            error ? "Review this cover" : "The totals agree",
            fmt(a.m + error) +
              " + " +
              fmt(a.f) +
              " + " +
              a.t +
              " = " +
              fmt(a.total + error) +
              ". The printed total is " +
              a.total +
              ".",
            !!error,
          );
        }
        languagePicker(ui, update);
        ui.buttons(["As printed", "Add 10", "Remove 10"], [0, 10, -10].indexOf(error), (j) => {
          error = [0, 10, -10][j];
          update();
        });
        update();
        ui.detail(
          "From layout to recognition",
          "The Gujarat benchmark reported " +
            gu.layout_ms +
            " ms for layout and " +
            gu.read_ms +
            " ms to read the fields. The separate Delhi test measured " +
            data.delhi_electors.exact_match_pct +
            "% exact matches across " +
            fmt(data.delhi_electors.crops) +
            " crops.",
        );
      },
      (c, { w, h, small, p }) => {
        const a = current().counts;
        const vals = [a.m + error, a.f, a.t];
        const stage = beginStage3D(c, w, h, {
          yaw: orbit.yaw,
          pitch: orbit.pitch,
          dist: 12.2,
          target: [0, 0.75, 0],
          fov: 35,
        });
        stage.floorGrid(8.6, 5.8, 0, "#6ee8bc", 7);

        // 3D input voter columns (Male, Female, Third gender) in back row
        const cols = [error ? red : blue, mint, gold];
        const xs = [-2.5, 0, 2.5];
        vals.forEach((n, i) => {
          const ht = Math.max(0.18, (n / 600) * 2.1 * Math.max(0.15, p));
          stage.box3D(xs[i], ht * 0.5, -1.25, 1.25, ht, 1.05, cols[i]);
          stage.tube3D([[xs[i], 0.14, -0.7], [0, 0.14, 1.05]], 0.04, cols[i]);
        });
        // Reconciled Sum vs Printed Total 3D plinth in front
        const readSum = a.total + error;
        const sumH = Math.max(0.3, (readSum / 1100) * 2.15 * Math.max(0.15, p));
        const prtH = Math.max(0.3, (a.total / 1100) * 2.15);
        stage.box3D(-0.8, sumH * 0.5, 1.45, 1.45, sumH, 1.05, error ? red : mint);
        stage.box3D(0.95, prtH * 0.5, 1.45, 1.45, prtH, 1.05, "#e6dfc8");

        const res = stage.flush();
        text(c, current().name + "   /   3D Voter Reconciliation", w / 2, 24, small ? 13 : 16, dim, w - 24);
        vals.forEach((n, i) => {
          const ht = Math.max(0.18, (n / 600) * 2.1 * Math.max(0.15, p));
          const [tx, ty] = res.project(xs[i], ht + 0.3, -1.25);
          text(c, ["Male", "Female", "Third"][i] + " · " + n, tx, Math.max(44, ty), small ? 10 : 12, cols[i]);
        });
        const [rx, ry] = res.project(-0.8, sumH + 0.3, 1.45);
        const [px, py] = res.project(0.95, prtH + 0.3, 1.45);
        text(c, "Read " + readSum, rx, Math.max(54, ry), small ? 12 : 14, error ? red : mint, 110, "center", "mono");
        text(c, "Printed " + a.total, px, Math.max(54, py), small ? 12 : 14, ink, 110, "center", "mono");
        text(
          c,
          error ? "Difference of " + Math.abs(error) + "  ·  Check the scan" : "All three counts reconcile",
          w / 2,
          h - 18,
          small ? 13 : 16,
          error ? red : mint,
          w - 16,
        );
      },
    ),
  ];
  return story({
    id: "unroll",
    title: "india-erolls-unroll",
    subtitle: "How software reads a polling station’s cover sheet",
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
      { label: "Public Info Tax 3D ↗", url: "./musings.html#public-information-tax" },
      { label: "Code ↗", url: "https://github.com/amitportal/india-erolls-unroll" },
      { label: "Reader models ↗", url: "https://huggingface.co/amitportal/india-erolls-unroll" },
      { label: "Dataverse ↗", url: "https://doi.org/10.7910/DVN/DPZ0QA" },
    ],
  });
}
