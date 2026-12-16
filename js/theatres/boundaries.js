import { clamp01, lerp, smooth } from "../stage-engine.js";
import { blue, box, chapter, dim, dot, fmt, gold, ink, line, mint, story, text } from "./story.js";

const colours = ["#eab16f", "#67d7b9", "#80afff", "#c5a4ef", "#ea8eae", "#b4d986", "#69cfed"];
const unitStroke = "#799baa";
const mapFill = "#152f43";
const linkType = {
  panchayat: { colour: mint, width: 2 },
  services: { colour: blue, width: 1.8 },
  neighbour: { colour: "#7293a8", width: 1 },
  river: { colour: gold, width: 2, dash: [4, 5] },
};
const projectUrl = "https://github.com/amitportal/india-open-delimitation";
const sourceUrl = projectUrl + "/blob/df1630262a3c62b01cfc8f81904ac0d09c3e6238/src/open_delimitation";
const dataFile = new URL("../../data/boundaries.json", import.meta.url);

function mapArea(bbox, w, h) {
  const [left, bottom, right, top] = bbox;
  const lonScale = Math.cos((top + bottom) * Math.PI / 360);
  const mapHeight = h - 106;
  const mapWidth = w - 36;
  const scale = Math.min(mapWidth / ((right - left) * lonScale), mapHeight / (top - bottom));
  const x = (w - (right - left) * scale * lonScale) / 2;
  const y = 46 + (mapHeight - (top - bottom) * scale) / 2;
  const project = ([lon, lat]) => [x + (lon - left) * scale * lonScale, y + (top - lat) * scale];
  const cache = new WeakMap();

  function prepare(rings, closed) {
    if (cache.has(rings)) return cache.get(rings);
    const path = new Path2D();
    const segments = [];
    let length = 0;
    for (const ring of rings) {
      const [first, ...points] = ring.map(project);
      path.moveTo(...first);
      let previous = first;
      for (const point of points) {
        path.lineTo(...point);
        const step = Math.hypot(point[0] - previous[0], point[1] - previous[1]);
        if (step > 0) {
          segments.push({ first: previous, point, step, from: length });
          length += step;
        }
        previous = point;
      }
      if (closed) path.closePath();
    }
    const prepared = { path, segments, length };
    cache.set(rings, prepared);
    return prepared;
  }

  function draw(ctx, rings, { fill, stroke, width = 1, part = 1, closed = true }) {
    const { path, segments, length } = prepare(rings, closed);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill(path, "evenodd");
    }
    if (!stroke || part <= 0) return;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    if (part >= 1) {
      ctx.stroke(path);
      return;
    }
    const end = part * length;
    ctx.beginPath();
    let previous, tip;
    for (const { first, point, step, from } of segments) {
      if (end <= from) break;
      if (first !== previous) ctx.moveTo(...first);
      const t = Math.min(1, (end - from) / step);
      tip = [lerp(first[0], point[0], t), lerp(first[1], point[1], t)];
      ctx.lineTo(...tip);
      previous = point;
    }
    ctx.stroke();
    if (tip) {
      dot(ctx, ...tip, width + 3, "#fff6c524");
      dot(ctx, ...tip, width + 0.8, "#fff6c5");
    }
  }

  return { project, draw };
}

function reveal(t, i, count) {
  return smooth(t * 2.45 - i / Math.max(1, count - 1) * 1.35);
}

function register(ctx, w, h, title, step, legend) {
  text(ctx, title, 17, 23, w < 385 ? 11 : 12, dim, w * 0.58, "left");
  text(ctx, step, w - 17, 23, w < 385 ? 11 : 12, ink, w * 0.42, "right");
  line(ctx, [[17, 38], [w - 17, 38]], "#91c2d52f", 1);
  line(ctx, [[17, h - 47], [w - 17, h - 47]], "#91c2d52f", 1);
  const width = (w - 34) / legend.length;
  legend.forEach(([label, colour, dash], i) => {
    const x = 17 + i * width;
    line(ctx, [[x, h - 24], [x + 14, h - 24]], colour, 2.5, dash);
    text(ctx, label, x + 21, h - 24, w < 385 ? 10 : 11, dim, width - 25, "left");
  });
}

function labelPlace(ctx, name, point, colour, w, h) {
  const [x, y] = point;
  const width = Math.min(w - 28, Math.max(78, name.length * 7.3 + 16));
  const cx = Math.max(width / 2 + 14, Math.min(w - width / 2 - 14, x));
  const cy = Math.max(58, Math.min(h - 67, y - 26));
  line(ctx, [[x, y], [cx, cy + 10]], colour, 1);
  box(ctx, cx - width / 2, cy - 11, width, 22, "#071b2df5", 6);
  text(ctx, name, cx, cy, 11, ink, width - 12);
  dot(ctx, x, y, 3.5, colour);
}

function localScene(ctx, frame, map, local, state) {
  const { w, h, actIndex, t } = frame;
  const units = local.units;
  const showingLinks = actIndex === 1;
  const drawProgress = showingLinks ? 1 : clamp01(t * 1.7 + 0.07);
  const boundary = showingLinks ? smooth((t - 0.33) * 2.6) : 0;
  const show = state.links;
  units.forEach((unit, i) => {
    const selected = !showingLinks && i === state.village;
    const fraction = reveal(drawProgress, i, units.length);
    const tint = i < units.length / 2 ? mint : blue;
    map.draw(ctx, unit.rings, {
      fill: boundary > 0 ? tint + Math.round(boundary * 88 + 18).toString(16).padStart(2, "0") : mapFill,
      stroke: selected ? gold : unitStroke,
      width: selected ? 1.8 : 0.9,
      part: fraction,
    });
  });
  if (!showingLinks) {
    const selected = units[state.village];
    labelPlace(ctx, selected.name, map.project(selected.point), gold, w, h);
    register(ctx, w, h, "Himachal Pradesh", fmt(units.length) + " villages in view", [["Village boundary", unitStroke], ["Selected village", gold]]);
    return;
  }

  const nodes = units.map((unit) => map.project(unit.point));
  const edges = local.links.filter(([a, b]) => show === 0 || (units[a].seat === units[b].seat) === (show === 1));
  edges.forEach(([a, b, type], i) => {
    const p = reveal(Math.min(1, 1.65 * t + 0.05), i, edges.length);
    const from = nodes[a];
    const to = nodes[b];
    const style = linkType[type];
    const cross = units[a].seat !== units[b].seat;
    ctx.globalAlpha = cross ? lerp(0.9, 0.43, boundary) : 0.86;
    if (p > 0) {
      line(ctx, [from, [lerp(from[0], to[0], p), lerp(from[1], to[1], p)]], style.colour, style.width, style.dash || []);
    }
  });
  ctx.globalAlpha = 1;
  nodes.forEach(([x, y]) => dot(ctx, x, y, 2.2, ink));

  map.draw(ctx, local.boundary, {
    stroke: gold,
    width: 2.7,
    part: boundary,
    closed: false,
  });
  const step = boundary > 0.5 ? "Proposed Assembly boundary" : fmt(edges.length) + " links in view";
  register(ctx, w, h, "Village links", step, [
    ["Same panchayat", mint],
    ["Shared services", blue],
    [boundary > 0.5 ? "Seat boundary" : "River barrier", gold, boundary > 0.5 ? [] : [4, 5]],
  ]);
}

function statewideScene(ctx, frame, map, stateMap, state) {
  const { w, h, actIndex, t } = frame;
  const nested = actIndex === 3;
  const groups = stateMap.parliament;
  const assembly = stateMap.assembly;
  const pcColour = new Map(groups.map((group, i) => [group.id, colours[i]]));
  const progress = t * 1.42;
  map.draw(ctx, stateMap.outline, { fill: mapFill, stroke: "#7297ad", width: 1.35 });
  if (!nested) {
    ctx.globalAlpha = 1 - smooth(progress) * 0.82;
    stateMap.districts.forEach((rings) => map.draw(ctx, rings, { stroke: "#bfccd5", width: 1 }));
    ctx.globalAlpha = 1;
  }
  const visible = [];
  assembly.forEach((seat, i) => {
    let p = nested ? 1 : reveal(progress, i, assembly.length);
    let stroke = nested ? "#b8d3df" : colours[i % colours.length];
    let fill = nested ? "#376385" : stroke;
    let alpha = 0.17;
    if (nested) {
      const groupIndex = groups.findIndex((group) => group.id === seat.pcId);
      const group = groups[groupIndex];
      const rank = group.members.indexOf(seat.id);
      const join = smooth(progress * 2.85 - groupIndex * 0.17 - rank * 0.19);
      if (join > 0) {
        fill = pcColour.get(seat.pcId);
        alpha = lerp(0.16, 0.72, join);
        p = 1;
      }
      const selected = !state.group || state.group === group.id;
      if (!selected) alpha *= 0.29;
      stroke = selected ? "#102d42" : "#3a5666";
    }
    if (p >= 1) visible.push(seat);
    const fillAlpha = Math.round(alpha * smooth(p * 2.1 - 0.35) * 255).toString(16).padStart(2, "0");
    map.draw(ctx, seat.rings, { fill: fill + fillAlpha, stroke, part: p, width: nested ? 0.65 : 1.2 });
  });
  if (!nested) {
    register(ctx, w, h, "Himachal Pradesh", visible.length + " of " + assembly.length + " Assembly seats", [
      ["District boundary", "#bfccd5"], ["Proposed Assembly boundary", blue],
    ]);
    return;
  }
  let finished = 0;
  groups.forEach((group, i) => {
    const p = smooth(progress * 2.8 - i * 0.17 - 0.7);
    if (p >= 1) finished++;
    const focus = state.group === group.id;
    const colour = pcColour.get(group.id);
    map.draw(ctx, group.rings, {
      stroke: focus || !state.group ? colour : colour + "68",
      width: focus ? 2.8 : 2.1,
      part: p,
    });
    if (focus) labelPlace(ctx, group.name, map.project(group.point), colour, w, h);
  });
  register(ctx, w, h, "Himachal Pradesh", finished + " of " + groups.length + " Lok Sabha seats", [
    ["Assembly boundary", "#92a9b9"], ["Lok Sabha boundary", mint],
  ]);
}

export function createBoundaryTheatre() {
  let data;
  let loading;
  let failed = false;
  let refresh;
  let dimensions = "";
  let localMap;
  let stateMap;
  let inspect;
  const state = { village: 0, links: 0, group: "" };

  function load(api) {
    inspect = api.seek;
    if (!loading) {
      loading = fetch(dataFile).then((result) => {
        if (!result.ok) throw new Error("Could not fetch the Himachal Pradesh map.");
        return result.json();
      }).then((result) => {
        data = result;
        refresh?.();
        api.redraw();
      }).catch(() => {
        failed = true;
        refresh?.();
        api.redraw();
      });
    }
  }

  function withData(show) {
    return (controls) => {
      function update() {
        if (data) show(controls);
        else controls.say(failed ? "Map unavailable" : "Loading map", failed ? "Reload the page to try again." : "The Himachal Pradesh data is loading.");
      }
      refresh = update;
      update();
    };
  }

  function render(ctx, frame) {
    const { w, h, actIndex } = frame;
    const gradient = ctx.createLinearGradient(0, 0, w * 0.58, h);
    gradient.addColorStop(0, "#142e42");
    gradient.addColorStop(1, "#071727");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);
    if (!data) {
      text(ctx, failed ? "Himachal Pradesh map unavailable" : "Loading Himachal Pradesh map…", w / 2, h / 2, 15, dim, w - 32);
      return;
    }
    const size = w + "x" + h;
    if (size !== dimensions) {
      dimensions = size;
      localMap = mapArea(data.local.bbox, w, h);
      stateMap = mapArea(data.state.bbox, w, h);
    }
    if (actIndex < 2) localScene(ctx, frame, localMap, data.local, state);
    else statewideScene(ctx, frame, stateMap, data.state, state);
  }

  const chapters = [
    chapter(
      "Units", "Start with whole villages",
      "The software starts with small areas, such as villages and urban wards. Each area has a boundary and a population count. This map shows 18 villages in Una district.",
      "Select a village",
      "The project uses population counts from the 2011 Census. The boundaries are proposals.",
      withData(({ select, say }) => {
        const villages = data.local.units;
        const show = () => {
          const unit = villages[state.village];
          say(unit.name, fmt(unit.population) + " residents in the 2011 Census.");
        };
        select("Village", villages.map((unit) => unit.name), state.village, (index) => {
          state.village = index;
          inspect(1);
          show();
        });
        show();
      }),
      render,
    ),
    chapter(
      "Links", "Find links between neighbours",
      "Each line connects two villages that share a boundary. Two villages can share a village council or a health centre. A river can separate them if there is no bridge.",
      "Choose which links to show",
      "Watch the proposed Assembly boundary appear. The animation shows one small part of the research plan.",
      withData(({ buttons, say }) => {
        const [first, second] = data.local.focus.map((index) => data.local.units[index].name);
        const captions = [
          ["All links", `A dashed gold line marks the river barrier between ${first} and ${second}.`],
          ["Inside seats", "Both villages on each line belong to the same Assembly constituency."],
          ["Across the boundary", "Each line connects villages in different Assembly constituencies."],
        ];
        const show = () => say(...captions[state.links]);
        buttons(["All links", "Within seats", "Across boundary"], state.links, (index) => {
          state.links = index;
          inspect(index === 0 ? 0.35 : 1);
          show();
        });
        show();
      }),
      render,
    ),
    chapter(
      "Assembly", "Draw the Assembly seats",
      "The software divides a district into Assembly constituencies. It checks the population and travel routes. It can move a whole village if both constituencies stay connected.",
      "Inspect the drawing",
      "The animation draws the final boundaries. The drawing order can differ from the order of the calculations.",
      withData(({ buttons, say }) => {
        const labels = ["Districts", "Drawing seats", "Finished map"];
        const values = [0, 0.36, 1];
        const messages = [
          ["Adjusted district boundaries", "The project starts the Assembly calculations from these districts."],
          ["Proposed Assembly boundaries", "Each coloured line traces a seat boundary from the research plan."],
          [data.state.assembly.length + " proposed Assembly seats", fmt(data.population) + " residents across the full map."],
        ];
        say("From districts to seats", "Use the timeline to watch the outlines appear.");
        buttons(labels, -1, (index) => {
          inspect(values[index]);
          say(...messages[index]);
        });
      }),
      render,
    ),
    chapter(
      "Lok Sabha", "Group whole Assembly seats",
      "The software groups neighbouring Assembly constituencies. It checks that the areas touch. It compares the population of each group. Each group becomes one proposed Lok Sabha seat.",
      "Inspect a Lok Sabha seat",
      "The project excludes election results and party data. It fixes the map and records a digital fingerprint before it applies reservation rules.",
      withData(({ select, say, detail }) => {
        const groups = data.state.parliament;
        const show = () => {
          const group = groups.find((group) => group.id === state.group);
          if (group) say(group.name, group.members.length + " Assembly seats · " + fmt(group.population) + " residents in 2011.");
          else say(groups.length + " proposed Lok Sabha seats", data.state.assembly.length + " Assembly seats fit inside them.");
        };
        select("Proposed Lok Sabha seat", ["All Lok Sabha seats", ...groups.map((group) => group.name)], groups.findIndex((group) => group.id === state.group) + 1, (index) => {
          state.group = index ? groups[index - 1].id : "";
          inspect(1);
          show();
        });
        show();
        const fingerprint = document.createElement("p");
        const digest = document.createElement("code");
        digest.style.overflowWrap = "anywhere";
        digest.textContent = data.fingerprint;
        fingerprint.append("The project recorded this SHA-256 fingerprint for the assignments. ", digest);
        detail("View the map fingerprint", fingerprint);
      }),
      render,
    ),
  ];

  const theatre = story({
    id: "boundaries",
    title: "India Open Delimitation",
    preview: 0.31,
    subtitle: "See how the project groups villages into constituencies in Himachal Pradesh.",
    links: [
      { label: "Compare maps ↓", url: "#himachal" },
      { label: "Project code ↗", url: projectUrl },
      { label: "Boundary solver ↗", url: sourceUrl + "/solver_ac.py" },
    ],
    chapters,

    mount: load,
    unmount() { refresh = null; },
  });
  return theatre;
}
