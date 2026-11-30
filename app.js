import { profiles } from "./profiles.js";
import { pictures, birthplaces } from "./catalog/profile-media.js";
import { drawTrajectory } from "./chart.js";
import { quarterHistory, preferredQuarter, clampQuarter, makeQuarter, numberOfQuarter, yearOfQuarter } from "./quarters.js";
import { drawQuarterChart } from "./quarter-chart.js";
import { setupYearOptions, showQuarter, makeQuarterTimeline } from "./quarter-reader.js";

const $ = (id) => document.getElementById(id);
const iconPaths = {
  expand: '<path d="M9 3H3v6m12-6h6v6M3 15v6h6m12-6v6h-6"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4.5 4.5"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M7.5 3v4m9-4v4M4 10h16"/>',
  pin: '<path d="M19 9.5c0 5-7 11-7 11s-7-6-7-11a7 7 0 1 1 14 0Z"/><circle cx="12" cy="9.5" r="2.2"/>',
  bookmark: '<path d="M6 3.5h12v17l-6-4-6 4z"/>',
  "chevron-left": '<path d="m14 6-6 6 6 6"/>', "chevron-right": '<path d="m10 6 6 6-6 6"/>',
  "chevron-down": '<path d="m6 9 6 6 6-6"/>', x: '<path d="m6 6 12 12M18 6 6 18"/>',
  book: '<path d="M12 6c-2-2-6-2.5-9-1.7v14c3-.8 7-.3 9 1.7 2-2 6-2.5 9-1.7v-14C18 3.5 14 4 12 6Z"/><path d="M12 6v14"/>',
  external: '<path d="M14 4h6v6m0-6-9 9M10 6H5a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-5"/>',
  pointer: '<path d="m5 3 14 10-7.2.9L9 21z"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.4"/>',
  timeline: '<path d="M5 4v16m4-13h11M9 12h8m-8 5h11"/><circle cx="5" cy="7" r="1.3"/><circle cx="5" cy="17" r="1.3"/>'
};
const icon = (name) => '<svg aria-hidden="true" viewBox="0 0 24 24" class="icon" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">' + iconPaths[name] + '</svg>';
document.querySelectorAll("[data-icon]").forEach((el) => { el.outerHTML = icon(el.dataset.icon); });

const span = (name, content) => {
  const el = document.createElement("span");
  el.className = name;
  el.textContent = content;
  return el;
};
const portrait = person => "./assets/portraits/" + person.id + ".webp";
const lifetime = (person) => (person.bornApprox ? "c. " : "") + person.events[0].year + " – " + person.events.at(-1).year;
const imageFor = (person, className) => {
  const img = document.createElement("img");
  img.src = portrait(person);
  img.alt = "";
  img.loading = "lazy";
  img.decoding = "async";
  img.style.objectPosition = pictures[person.id].position || "50% 27%";
  img.className = className;
  return img;
};
const measures = {
  "Political influence": "For this profile, the index tracks the authority to make decisions, set policy and influence other political actors. A high score measures the ability to exercise power, including when that power caused widespread harm.",
  "Formal political standing": "Puyi’s index tracks the rank attached to his formal titles. Regents governed during his Qing childhood, and Japanese authorities constrained his later role in Manchukuo.",
  "Investment influence": "Munger’s index tracks his role in allocating capital and influencing Berkshire Hathaway’s investment decisions. Portfolio returns and net worth would be different measures.",
  "Career standing": "Bryant’s index tracks his standing as a player in professional basketball. Championships, leadership, individual honors and injury shape the selected milestones."
};

let person, quarterData, currentQuarter, overviewOrigin, selected = 0, mode = "quarter";
const chart = $("trajectory");
function openDialog(dialog) {
  document.body.style.overflow = "hidden";
  dialog.showModal();
}
document.querySelectorAll("dialog").forEach((dialog) => {
  dialog.addEventListener("click", (e) => {
    if (e.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) dialog.close();
  });
  dialog.addEventListener("close", () => { document.body.style.overflow = ""; });
  dialog.querySelector("[data-close]").addEventListener("click", () => dialog.close());
});
document.querySelectorAll(".method-button").forEach((button) => {
  button.addEventListener("click", () => openDialog($("method-dialog")));
});

function creditLink(label, url) {
  const link = document.createElement("a");
  link.textContent = label;
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  return link;
}
$("portrait-open").addEventListener("click", () => {
  const picture = pictures[person.id];
  $("portrait-name").textContent = person.name;
  $("full-portrait").src = portrait(person);
  $("full-portrait").alt = "Portrait of " + person.name;
  $("portrait-credit").textContent = picture.credit;
  const rights = picture.licenseUrl ? creditLink(picture.license, picture.licenseUrl) : document.createTextNode(picture.license);
  const notes = [rights];
  if (picture.source) notes.push(" · ",creditLink("Original image",picture.source));
  notes.push(" · Resized for display");
  $("portrait-license").replaceChildren(...notes);
  openDialog($("portrait-dialog"));
});

function updateUrl(push = false) {
  const url = new URL(window.location.href);
  url.searchParams.set("figure", person.id);
  const quarterly = mode === "quarter";
  url.searchParams.set("year", quarterly ? yearOfQuarter(currentQuarter) : person.events[selected].year);
  if (quarterly) url.searchParams.set("quarter", numberOfQuarter(currentQuarter));
  else url.searchParams.delete("quarter");
  if (mode === "age") url.searchParams.set("axis", "age");
  else url.searchParams.delete("axis");
  if (!quarterly && person.events.filter(e=>e.year===person.events[selected].year).length>1) url.searchParams.set("milestone",selected+1);
  else url.searchParams.delete("milestone");
  url.hash = "";
  if (push && url.href !== location.href) history.pushState(null, "", url);
  else history.replaceState(null, "", url);
}
function paintChart() {
  if (!person) return;
  if (mode === "quarter") drawQuarterChart(chart, person, quarterData, currentQuarter, pickQuarter);
  else drawTrajectory(chart, person, selected, mode, pickEvent);
}
function pickQuarter(key) {
  if (!Number.isInteger(key)) return;
  currentQuarter = clampQuarter(quarterData, key);
  showEvent();
  updateUrl();
}
function setLayout() {
  const quarterly = mode === "quarter";
  document.body.classList.toggle("quarter-mode",quarterly);
  for (const id of ["quarter-controls","quarter-key","quarter-stories","quarter-jumps"]) $(id).hidden = !quarterly;
  for (const id of ["event-copy","event-source"]) $(id).hidden = quarterly;
  $("detail-label").textContent = quarterly ? "Quarter in focus" : "Selected milestone";
  $("quarter-stories").parentElement.setAttribute("aria-labelledby",quarterly?"quarter-title":"event-title");
  $("chart-prompt").textContent = quarterly ? "Select a quarter to read its history." : "Select a point to explore its milestone.";
  $("prev").setAttribute("aria-label",quarterly?"Previous quarter":"Previous milestone");
  $("next").setAttribute("aria-label",quarterly?"Next quarter":"Next milestone");
  for (const option of ["quarter","year","age"]) $("mode-"+option).setAttribute("aria-pressed", String(mode===option));
}
function showEvent() {
  if(mode === "quarter") {
    showQuarter(quarterData,currentQuarter,pickQuarter);
    $("timeline-list").querySelectorAll("button").forEach(btn=>btn.setAttribute("aria-current",String(Number(btn.dataset.period)===currentQuarter)));
    paintChart();
    return;
  }
  const event = person.events[selected];
  $("event-year").textContent = event.year;
  $("event-score").textContent = event.score + " / 100";
  $("event-score").setAttribute("aria-label", "Index score " + event.score + " out of 100");
  $("event-title").textContent = event.title;
  $("event-text").textContent = event.text;
  $("event-source").href = event.url;
  $("event-source").querySelector("span").textContent = event.source;
  $("event-source").setAttribute("aria-label", "Read the source for this milestone at " + event.source + " (opens a new tab)");
  $("prev").disabled = selected === 0;
  $("next").disabled = selected === person.events.length - 1;
  $("timeline-list").querySelectorAll("button").forEach((b,i) => b.setAttribute("aria-current", String(i === selected)));
  $("mode-year").setAttribute("aria-pressed", String(mode === "year"));
  $("mode-age").setAttribute("aria-pressed", String(mode === "age"));
  paintChart();
}
function pickEvent(index) {
  if (!Number.isInteger(index) || index < 0 || index >= person.events.length) return;
  if(index!==selected) overviewOrigin=undefined;
  selected = index;
  showEvent();
  updateUrl();
}
function buildTimeline() {
  if(mode==="quarter"){ makeQuarterTimeline(quarterData,pickQuarter); return; }
  $("timeline-label").textContent="Milestone timeline";
  $("timeline-count").textContent = person.events.length + " events";
  $("timeline-list").replaceChildren(...person.events.map((e,i) => {
    const li = document.createElement("li"), button = document.createElement("button");
    button.append(span("year", e.year), span("title", e.title), span("score", e.score + " / 100"));
    button.setAttribute("aria-label", e.year + ", " + e.title + ", index " + e.score);
    button.onclick = () => {
      pickEvent(i);
      $("trajectory-heading").focus({preventScroll:true});
      $("chart-section").scrollIntoView({block:"start"});
    };
    li.append(button); return li;
  }));
}
function setPerson(p, year, quarter, milestone) {
  person = p;
  overviewOrigin=undefined;
  quarterData = quarterHistory(p);
  const targetYear = Number.isInteger(year) && year>=p.events[0].year && year<=p.events.at(-1).year ? year : p.openingYear;
  currentQuarter = Number.isInteger(quarter) && quarter>=1 && quarter<=4 ?
    clampQuarter(quarterData, makeQuarter(targetYear,quarter)) : preferredQuarter(p,quarterData,targetYear);
  setupYearOptions(quarterData);
  setLayout();
  const requested = p.events.findIndex((e) => e.year === targetYear);
  selected = requested < 0 ? p.events.findIndex((e) => e.year === p.openingYear) : requested;
  if (!Number.isInteger(year) && p.peak) selected=p.events.indexOf(p.peak);
  if (Number.isInteger(milestone) && p.events[milestone-1]?.year===targetYear) selected=milestone-1;
  $("category").textContent = p.category;
  $("profile-name").textContent = p.name;
  $("lifespan").textContent = lifetime(p);
  $("profile-role").textContent = p.role;
  const birth = birthplaces[p.id];
  const region = [birth.place,birth.country].filter(Boolean).join(", ");
  $("place").textContent = "Born in " + region;
  $("place").href = birth.source;
  $("place").setAttribute("aria-label","Birthplace of "+p.name+": "+region+" (source opens in a new tab)");
  $("profile-summary").textContent = p.summary;
  $("metric").textContent = p.metric;
  $("hero-portrait").src = portrait(p);
  $("hero-portrait").alt = "Portrait of " + p.name;
  $("portrait-open").setAttribute("aria-label","View portrait and credit for "+p.name);
  const peak = p.peak;
  $("peak-exhibit").hidden = !peak;
  if (peak) {
    $("peak-year").textContent = peak.year;
    $("peak-title").textContent = peak.title;
  }
  $("method-profile").textContent = measures[p.metric] || "The profile’s metric is " + p.metric.toLowerCase() + ".";
  $("timeline").open = false;
  document.title = p.name + " · Renowned Path";
  buildTimeline();
  showEvent();
}
function markNav(collection) {
  $("collection-link").classList.toggle("active", collection);
  $("explorer-link").classList.toggle("active", !collection);
  $("collection-link").setAttribute("aria-current", collection ? "location" : "false");
  $("explorer-link").setAttribute("aria-current", collection ? "false" : "location");
}
function goToPerson(p) {
  setPerson(p);
  updateUrl(true);
  if ($("find-dialog").open) $("find-dialog").close();
  markNav(false);
  $("profile-name").setAttribute("tabindex","-1");
  $("profile-name").focus({preventScroll:true});
  window.scrollTo({top:0});
}
function restore() {
  const q = new URLSearchParams(location.search);
  const p = profiles.find((item) => item.id === q.get("figure")) || profiles[0];
  // Legacy links with a year and no quarter still open the lifetime chart.
  const axis = q.get("axis");
  if (axis === "age" || axis === "year") mode = axis;
  else mode = q.has("quarter") || !q.has("year") ? "quarter" : "year";
  setPerson(p, q.has("year") ? Number(q.get("year")) : undefined, q.has("quarter") ? Number(q.get("quarter")) : undefined, Number(q.get("milestone")));
  markNav(location.hash === "#collection");
}
window.addEventListener("popstate",restore);
$("explorer-link").addEventListener("click",() => markNav(false));
$("collection-link").addEventListener("click",() => markNav(true));
function step(direction) {
  if (mode==="quarter") pickQuarter(currentQuarter+direction);
  else pickEvent(selected+direction);
}
$("next").addEventListener("click", () => step(1));
$("prev").addEventListener("click", () => step(-1));
$("quarter-year").addEventListener("change", e => pickQuarter(makeQuarter(Number(e.target.value),numberOfQuarter(currentQuarter))));
for (const name of ["quarter","year","age"]) {
  $("mode-" + name).addEventListener("click", () => {
    if (name===mode) return;
    if (name==="quarter") {
      currentQuarter=overviewOrigin?.index===selected ? overviewOrigin.key : preferredQuarter(person,quarterData,person.events[selected].year,person.events[selected]);
      overviewOrigin=undefined;
    } else if (mode==="quarter") {
      const year=yearOfQuarter(currentQuarter);
      const dated=quarterData.byQuarter.get(currentQuarter)?.at(-1);
      const exact=dated ? person.events.findIndex(e=>e.year===year && (e.date ? e.date===dated.date && e.title===dated.title : e.title===dated.title)) : -1;
      selected=exact>=0 ? exact : person.events.reduce((best,e,i)=>Math.abs(e.year-year)<Math.abs(person.events[best].year-year)?i:best,0);
      overviewOrigin={key:currentQuarter,index:selected};
    }
    mode=name;
    setLayout();
    buildTimeline();
    showEvent();
    updateUrl();
  });
}
const normalize = value => String(value).normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().replace(/[.’’']/g,"").replace(/[^\p{L}\p{N}]+/gu," ").trim();
const searchFields = new Map(profiles.map(p=>[p.id, normalize([p.name,p.native,p.aliases,p.role,p.category,p.place,birthplaces[p.id].place,birthplaces[p.id].country].filter(Boolean).join(" "))]));
function matchesQuery(person, query) {
  const words = normalize(query).split(/\s+/);
  return words.every(word=>searchFields.get(person.id).includes(word));
}
function buildCollection() {
  const field = $("filters").value;
  const country = $("location-filter").value;
  const query = $("collection-query").value;
  const matches = profiles.filter(p=>(!field || p.category===field) && (!country || birthplaces[p.id].country===country) && matchesQuery(p,query));
  $("clear-filters").hidden = !field && !country && !query;
  $("collection-count").textContent = matches.length + (matches.length===1?" figure":" figures");
  $("collection-grid").replaceChildren(...matches.map((p) => {
    const button = document.createElement("button"), words = span("card-body","");
    button.className = "figure-card";
    words.append(span("card-cat",p.category), span("card-title",p.name), span("card-years",lifetime(p)+" · "+birthplaces[p.id].country));
    button.append(imageFor(p,"card-portrait"), words);
    button.addEventListener("click",() => goToPerson(p));
    return button;
  }));
  if (!matches.length) $("collection-grid").append(span("empty","No figures match these filters."));
}
for (const [id,all,values] of [
  ["filters","All fields",profiles.map(p=>p.category)],
  ["location-filter","All locations",profiles.map(p=>birthplaces[p.id].country)]
]) {
  const select = $(id);
  select.add(new Option(all,""));
  for (const value of [...new Set(values)].sort((a,b)=>a.localeCompare(b))) select.add(new Option(value,value));
  select.addEventListener("change",buildCollection);
}
$("clear-filters").addEventListener("click",()=>{
  for (const id of ["collection-query","filters","location-filter"]) $(id).value="";
  buildCollection();
  $("collection-query").focus();
});
$("collection-query").addEventListener("input",buildCollection);
function renderMatches() {
  const matches = profiles.filter(p=>matchesQuery(p,$("query").value));
  $("match-count").textContent = matches.length + (matches.length === 1 ? " figure" : " figures") + " found";
  $("matches").replaceChildren(...matches.map((p) => {
    const button = document.createElement("button");
    button.className = "search-result";
    const body = span("result-body","");
    const title = document.createElement("strong"), description = document.createElement("small");
    title.textContent = p.name; description.textContent = lifetime(p) + " · " + p.role + " · "+birthplaces[p.id].country;
    body.append(title,description);
    button.append(imageFor(p,""),body);
    button.insertAdjacentHTML("beforeend",icon("chevron-right"));
    button.addEventListener("click",() => goToPerson(p));
    return button;
  }));
  if (!matches.length) $("matches").append(span("empty","No matching figures. Try a surname or field."));
}
function openSearch() {
  $("query").value = ""; renderMatches(); openDialog($("find-dialog")); $("query").focus();
}
$("query").addEventListener("input",renderMatches);
$("query").addEventListener("keydown",(e) => {
  if (e.key === "Enter") { const first = $("matches").querySelector("button"); if (first) first.click(); }
  if (e.key === "ArrowDown") { e.preventDefault(); $("matches").querySelector("button")?.focus(); }
});
$("find-open").addEventListener("click",openSearch);
$("find-open").setAttribute("aria-label","Find a figure");
document.addEventListener("keydown",(e) => {
  if (e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey && !document.querySelector("dialog[open]") && !e.target.closest("input,textarea,[contenteditable=true]")) {
    e.preventDefault(); openSearch();
  }
});
restore();
buildCollection();
let lastWidth = 0;
const resize = new ResizeObserver(([entry]) => {
  const width = Math.round(entry.contentRect.width);
  if (lastWidth !== width) { lastWidth = width; paintChart(); }
});
resize.observe(chart);
const navigationObserver = new IntersectionObserver(([entry]) => {
  if (entry.isIntersecting) markNav(true);
  else if (entry.boundingClientRect.top > 0) markNav(false);
},{rootMargin:"-3% 0px -70% 0px"});
navigationObserver.observe($("collection"));
