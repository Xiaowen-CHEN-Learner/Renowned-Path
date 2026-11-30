const NS = "http://www.w3.org/2000/svg";
const COPPER = "#b45d34";
const DARK = "#322e29";
const MUTED = "#706b63";
const LABEL_FONT = "system-ui, -apple-system, sans-serif";
const axisFont = { "font-family": LABEL_FONT, "font-size": 12, fill: MUTED };

let nextId = 0;
const chartIds = new WeakMap();

function node(parent, tag, attributes, content) {
  const el = document.createElementNS(NS, tag);
  for (const [key, value] of Object.entries(attributes)) el.setAttribute(key, value);
  if (content !== undefined) el.textContent = content;
  parent.append(el);
  return el;
}

function horizontalTicks(first, last, pixels) {
  const target = Math.min(7, Math.max(4, Math.round(pixels / 111) + 1));
  const span = last - first;
  const roughStep = span / (target - 1);
  const base = 10 ** Math.floor(Math.log10(roughStep));
  const candidates = new Set();
  for (const factor of [0.5, 1, 2, 2.5, 5, 10, 20]) {
    const step = Math.max(1, Math.round(base * factor));
    candidates.add(step);
  }
  let best = [first, last];
  let bestCost = Infinity;
  for (const step of candidates) {
    const ticks = [first];
    const gap = Math.max(1, (50 / pixels) * span);
    for (let v = Math.ceil((first + gap) / step) * step; v <= last - gap; v += step) {
      ticks.push(v);
    }
    ticks.push(last);
    const cost = Math.abs(ticks.length - target) + 0.2 * Math.abs(Math.log(step / roughStep));
    if (cost < bestCost) {
      bestCost = cost;
      best = ticks;
    }
  }
  return best;
}

function bound(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

// An event known only by year can fall on either side of the person’s birthday.
export function ageLabel(profile, event) {
  if (Number.isInteger(event.age)) return "Age " + event.age;
  const elapsed = event.year - profile.events[0].year;
  return elapsed === 0 ? "Age 0" : `${profile.bornApprox ? "About age" : "Age"} ${elapsed - 1}–${elapsed}`;
}

export function drawTrajectory(svg, profile, index, mode, select) {
  const events = profile.events;
  if (!events.length) return;
  const selected = bound(index, 0, events.length - 1);
  const picked = events[selected];
  const first = events[0].year;
  const last = events[events.length - 1].year;
  const width = Math.max(180, Math.round(svg.clientWidth || 720));
  const compact = width < 480;
  const height = compact ? 220 : 250;
  const left = compact ? 34 : 43;
  const right = width - (compact ? 22 : 27);
  const top = 32;
  const bottom = height - 32;
  const asAge = mode === "age";
  const start = asAge ? 0 : first;
  const end = asAge ? (events.at(-1).age ?? last - first) : last;
  const x = value => left + (value - start) * (right - left) / Math.max(1, end - start);
  const eventX = event => {
    if (!asAge) return x(event.year);
    if (Number.isInteger(event.age)) return x(event.age);
    if (event.year === first) return x(0);
    if (event.year === last) return x(end);
    return x(event.year - first - 0.5);
  };
  const y = score => bottom - score * (bottom - top) / 100;
  const xLabel = event => asAge ? ageLabel(profile, event) : String(event.year);
  if (!chartIds.has(svg)) chartIds.set(svg, "trajectory-" + (++nextId));
  const id = chartIds.get(svg);

  svg.replaceChildren();
  svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
  svg.setAttribute("preserveAspectRatio", "none");
  svg.style.width = "100%";
  svg.style.height = height + "px";
  svg.style.display = "block";
  svg.style.touchAction = "pan-y";
  svg.style.outlineOffset = "3px";
  svg.setAttribute("tabindex", "0");
  svg.setAttribute("role", "slider");
  svg.setAttribute("aria-orientation", "horizontal");
  svg.setAttribute("aria-label", profile.name + " life milestones");
  svg.setAttribute("aria-describedby", id + "-desc");
  svg.setAttribute("aria-valuemin", 1);
  svg.setAttribute("aria-valuemax", events.length);
  svg.setAttribute("aria-valuenow", selected + 1);
  svg.setAttribute("aria-valuetext",
    `${picked.year}, ${picked.title}, ${profile.metric} ${picked.score} out of 100`);
  node(svg, "desc", { id: id + "-desc" },
    `${profile.metric} from ${first} to ${last}. Birth and death are zero. ` +
    `The peak of 100 is relative to ${profile.name}’s own life. ` +
    (asAge ? "Year-only events show a range of possible ages. " : "") +
    "Use the arrow keys to explore milestones, Home for the first, or End for the last.");

  const defs = node(svg, "defs", {});
  const fill = node(defs, "linearGradient", { id: id + "-fill", x1: 0, x2: 0, y1: 0, y2: 1, gradientUnits: "objectBoundingBox" });
  node(fill, "stop", { offset: "0%", "stop-color": COPPER, "stop-opacity": 0.14 });
  node(fill, "stop", { offset: "100%", "stop-color": COPPER, "stop-opacity": 0.015 });

  const ink = node(svg, "g", { "aria-hidden": "true", "pointer-events": "none" });
  for (const value of [0, 25, 50, 75, 100]) {
    node(ink, "line", {
      x1: left, x2: right, y1: y(value), y2: y(value),
      stroke: value === 0 ? "#c6c1b7" : "#d6d1c7",
      "stroke-width": 1, "stroke-dasharray": value === 0 ? "none" : "3 5",
    });
    node(ink, "text", { ...axisFont, x: left - 9, y: y(value) + 4, "text-anchor": "end" }, value);
  }
  const ticks = horizontalTicks(start, end, right - left);
  for (const tick of ticks) {
    const px = x(tick);
    node(ink, "line", { x1: px, x2: px, y1: bottom, y2: bottom + 4, stroke: "#c6c1b7" });
    node(ink, "text", { ...axisFont, x: px, y: bottom + 22, "text-anchor": "middle" }, tick);
  }

  const path = events.map((event, i) => `${i ? "L" : "M"}${eventX(event)} ${y(event.score)}`).join(" ");
  node(ink, "path", {
    d: `${path} L${right} ${bottom} L${left} ${bottom} Z`,
    fill: `url(#${id}-fill)`,
  });
  const pinX = eventX(picked);
  node(ink, "line", {
    x1: pinX, x2: pinX, y1: 25, y2: bottom, stroke: "#8e7969",
    "stroke-width": 1.1, "stroke-dasharray": "3 4",
  });
  node(ink, "path", {
    d: path, fill: "none", stroke: COPPER, "stroke-width": 2.75,
    "stroke-linecap": "round", "stroke-linejoin": "round",
  });
  events.forEach(event => node(ink, "circle", {
    cx: eventX(event), cy: y(event.score), r: compact ? 3 : 3.4,
    fill: "#fffaf2", stroke: COPPER, "stroke-width": 1.7,
  }));
  node(ink, "circle", { cx: pinX, cy: y(picked.score), r: 10, fill: COPPER, "fill-opacity": 0.16 });
  node(ink, "circle", { cx: pinX, cy: y(picked.score), r: 5.8, fill: COPPER, stroke: "#fffaf2", "stroke-width": 2 });

  const pinWidth = asAge ? Math.max(76, 14 + 7 * xLabel(picked).length) : 49;
  const labelX = bound(pinX, pinWidth / 2 + 1, width - pinWidth / 2 - 1);
  node(ink, "rect", {
    x: labelX - pinWidth / 2, y: 1, width: pinWidth, height: 22, rx: 3, fill: DARK,
  });
  node(ink, "text", {
    x: labelX, y: 16.5, "text-anchor": "middle", fill: "#fffdf8",
    "font-family": LABEL_FONT, "font-size": 12, "font-weight": 600,
  }, xLabel(picked));

  const hover = node(ink, "g", { visibility: "hidden" });
  const hoverDot = node(hover, "circle", { r: 6, fill: "#fffaf2", stroke: COPPER, "stroke-width": 2.3 });
  const tooltip = node(hover, "g", {});
  const box = node(tooltip, "rect", { height: 51, rx: 4, fill: DARK });
  const tipMeta = node(tooltip, "text", { x: 10, y: 17, "font-family": LABEL_FONT, "font-size": 12, fill: "#e4c0a6" });
  const tipTitle = node(tooltip, "text", { x: 10, y: 37, "font-family": LABEL_FONT, "font-size": 14, "font-weight": 550, fill: "#fffdf8" });
  let hoverIndex = -1;

  function pointerMilestone(ev) {
    const rect = svg.getBoundingClientRect();
    if (!rect.width || !rect.height) return -1;
    const px = (ev.clientX - rect.left) * width / rect.width;
    const py = (ev.clientY - rect.top) * height / rect.height;
    if (px < left - 9 || px > right + 9 || py < 0 || py > bottom + 7) return -1;
    let best = 0;
    for (let i = 1; i < events.length; i++) {
      const dx = Math.abs(px - eventX(events[i])), bestDx = Math.abs(px - eventX(events[best]));
      if (dx < bestDx || (dx === bestDx && Math.abs(py-y(events[i].score)) < Math.abs(py-y(events[best].score)))) best = i;
    }
    return best;
  }

  function hideTooltip() {
    hoverIndex = -1;
    hover.setAttribute("visibility", "hidden");
    svg.style.cursor = "default";
  }

  function showTooltip(i) {
    if (i === hoverIndex) return;
    hoverIndex = i;
    const ev = events[i];
    const px = eventX(ev);
    const py = y(ev.score);
    tipMeta.textContent = `${xLabel(ev)}   ·   ${ev.score}/100`;
    tipTitle.textContent = ev.title;
    const maxWidth = Math.min(300, width - 16);
    let count = ev.title.length;
    while (count > 0 && tipTitle.getComputedTextLength() > maxWidth - 20) {
      tipTitle.textContent = ev.title.slice(0, --count).trimEnd() + "…";
    }
    const boxWidth = Math.ceil(Math.max(tipTitle.getComputedTextLength(), tipMeta.getComputedTextLength()) + 20);
    const bx = bound(px - boxWidth / 2, 6, width - boxWidth - 6);
    const by = py < top + 64 ? py + 13 : py - 64;
    hoverDot.setAttribute("cx", px);
    hoverDot.setAttribute("cy", py);
    tooltip.setAttribute("transform", `translate(${bx} ${by})`);
    box.setAttribute("width", boxWidth);
    hover.setAttribute("visibility", "visible");
  }

  svg.onpointermove = ev => {
    if (ev.pointerType === "touch") return;
    const i = pointerMilestone(ev);
    if (i < 0) return hideTooltip();
    svg.style.cursor = "pointer";
    showTooltip(i);
  };
  svg.onpointerleave = hideTooltip;
  svg.onpointercancel = hideTooltip;
  svg.onclick = ev => {
    const i = pointerMilestone(ev);
    if (i >= 0) select(i);
  };
  svg.onkeydown = ev => {
    let target = selected;
    switch (ev.key) {
      case "ArrowLeft":
      case "ArrowDown": target--; break;
      case "ArrowRight":
      case "ArrowUp": target++; break;
      case "Home": target = 0; break;
      case "End": target = events.length - 1; break;
      case "Escape": hideTooltip(); return;
      default: return;
    }
    ev.preventDefault();
    hideTooltip();
    target = bound(target, 0, events.length - 1);
    if (target !== selected) select(target);
  };
}
