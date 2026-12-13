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
    const sw = Math.min(590, w - 28),
      x = (w - sw) / 2,
      sy = h * 0.135,
      sh = h * 0.65;
    const split = x + (sw * divider) / 100;
    const index = focus;
    const pad = small ? 10 : 18;
    const move = manual ? 1 : smooth(t * 2);
    const dist = (stretch / 100) * move;
    const ys = Array.from(
      { length: rules },
      (_, i) =>
        sy +
        sh * (0.18 + (0.76 * (i + dist * 2 * Math.max(0, Math.min(1, (i - 2) / 3)))) / (rules - 1 + dist * 2)),
    );
    text(c, "Illustrated electoral roll cover", w / 2, 23, small ? 13 : 16, dim);
    c.save();
    c.translate(w / 2, sy + sh / 2);
    c.rotate(-0.026);
    box(c, -sw / 2, -sh / 2, sw, sh, "#c0d4c9", 4);
    c.restore();
    box(c, x, sy, sw, sh, "#fffcf1", 4);
    text(c, "ELECTORAL ROLL", x + pad, sy + sh * 0.095, small ? 12 : 16, navy, sw * 0.53, "left", "serif");
    text(c, current().name, x + sw - pad, sy + sh * 0.095, small ? 11 : 13, navy, sw * 0.4, "right");
    const boundaries = [0, 2, 5, 7];
    ys.forEach((y, i) => {
      const major = boundaries.includes(i);
      line(
        c,
        [
          [x + pad, y],
          [x + sw - pad, y],
        ],
        major ? "#536b75" : "#d9dbcf",
        1,
      );
      if (step === 0 && (manual || i <= t * rules * 1.75)) {
        dot(c, x + pad - 4, y, 2.6, "#077c82");
        line(
          c,
          [
            [x + pad, y],
            [x + sw - pad, y],
          ],
          "#08898c",
          1.4,
        );
      }
    });
    const fixed = x + sw * 0.4;
    line(
      c,
      [
        [split, ys[0]],
        [split, ys[7]],
      ],
      navy,
      1.5,
    );
    if (step === 2)
      line(
        c,
        [
          [fixed, ys[0]],
          [fixed, ys[7]],
        ],
        "#cc553c",
        2,
        [4, 4],
      );
    fields.forEach((_, i) => {
      const top = ys[boundaries[i]],
        bottom = ys[boundaries[i + 1]],
        y = (top + ys[boundaries[i] + 1]) / 2;
      if (step === 1 && i === index) box(c, x + pad, top + 2, split - x - pad - 2, bottom - top - 4, "#f6d779", 3);
      if (step === 2 && i === index) {
        const start = follow ? lerp(fixed, split, move) : fixed;
        box(c, start, top + 2, x + sw - pad - start, bottom - top - 4, follow ? "#63d3b590" : "#ee897970", 3);
      }
      const val = values()[i];
      text(c, labels()[i], x + pad + 4, y, small ? 11 : 14, navy, split - x - pad - 9, "left");
      text(c, val, split + 6, y, small ? 12 : 15, navy, x + sw - pad - split - 10, "left");
    });
    const { m, f, t: third, total } = current().counts;
    text(
      c,
      [m, f, third].join("  +  ") + "  =  " + total,
      x + sw / 2,
      (ys[7] + ys[8]) / 2,
      small ? 12 : 15,
      navy,
      sw * 0.85,
      "center",
      "mono",
    );
    if (step === 1) {
      const xscan = x + pad + (split - x - pad) * ((t * 3) % 1);
      line(
        c,
        [
          [xscan, ys[0]],
          [xscan, ys[7]],
        ],
        "#008899",
        2,
      );
    }
    const footer = [
      rules + " horizontal lines",
      fields[focus] + "   →   " + values()[focus],
      follow ? "Reading from the detected line" : "Fixed crop at 40%",
    ][step];
    text(c, footer, w / 2, h * 0.902, small ? 13 : 17, step === 2 && !follow ? red : mint, w - 30);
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
        text(c, current().name + "   /   Example counts", w / 2, 26, small ? 13 : 16, dim, w - 24);
        [a.m + error, a.f, a.t].forEach((n, i) => {
          const x = ((i + 0.5) * w) / 3,
            y = h * 0.3,
            col = i === 0 && error ? red : [blue, mint, gold][i];
          line(
            c,
            [
              [x, y + 19],
              [x, h * 0.47],
              [w / 2, h * 0.57],
            ],
            col + "90",
            1.8,
          );
          dot(c, lerp(x, w / 2, p), lerp(h * 0.47, h * 0.57, p), 4, col);
          text(c, ["Male", "Female", "Third gender"][i], x, h * 0.19, small ? 12 : 16, dim, w / 3 - 6);
          text(c, n, x, y, small ? 24 : 30, col);
        });
        box(c, w * 0.2, h * 0.55, w * 0.6, h * 0.16, "#fffcf1");
        text(c, "Read sum   " + (a.total + error), w / 2, h * 0.63, small ? 19 : 26, navy, w * 0.56);
        text(c, "Printed   " + a.total, w / 2, h * 0.8, 17, ink);
        text(
          c,
          error ? "Difference of 10  ·  Check the scan" : "All three counts reconcile",
          w / 2,
          h * 0.92,
          small ? 13 : 17,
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
    links: [
      { label: "Code ↗", url: "https://github.com/amitportal/india-erolls-unroll" },
      { label: "Reader models ↗", url: "https://huggingface.co/amitportal/india-erolls-unroll" },
      { label: "Dataverse ↗", url: "https://doi.org/10.7910/DVN/DPZ0QA" },
    ],
  });
}
