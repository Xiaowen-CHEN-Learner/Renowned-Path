import { dateLabel } from "./quarters.js";

const byId = id => document.getElementById(id);
const decadeOf = year => Math.floor(year / 10) * 10;

function element(tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function listEvent(event) {
  const li = element("li", "history-entry");
  const date = event.quarter ? dateLabel(event.date) : (event.approximate ? "Approximate year" : "Year only");
  const source = element("a", "history-source", event.source);
  source.href = event.url;
  source.target = "_blank";
  source.rel = "noopener noreferrer";
  source.setAttribute("aria-label", event.source + ", source for " + event.title + " (opens a new tab)");
  li.append(element("span", "history-date", date), element("h3", "history-title", event.title),
    element("p", "history-text", event.text), source);
  return li;
}

let selectTimelineYear;

export function setupYearTimeline(annual, currentYear, chooseYear) {
  const select = byId("decade-select");
  const list = byId("timeline-list");
  const records = [...annual.values()].filter(record => record.events.length);
  const decades = [...new Set(records.map(record => decadeOf(record.year)))];
  byId("timeline-label").textContent = "Important events";
  select.replaceChildren(new Option("All years", ""), ...decades.map(decade => new Option(decade + "s", decade)));

  function render() {
    const visible = select.value ? records.filter(record => decadeOf(record.year) === Number(select.value)) : records;
    const count = visible.reduce((total, record) => total + record.events.length, 0);
    byId("timeline-count").textContent = count + (count === 1 ? " event" : " events");
    list.replaceChildren(...visible.map(record => {
      const group = element("li", "history-group");
      const year = element("button", "history-year", String(record.year));
      year.type = "button";
      year.dataset.year = String(record.year);
      year.setAttribute("aria-label", "View " + record.year + " on the chart");
      year.setAttribute("aria-current", String(record.year === currentYear));
      year.addEventListener("click", () => {
        chooseYear(record.year);
        byId("trajectory-heading").focus({preventScroll: true});
        byId("chart-section").scrollIntoView({block: "start"});
      });
      const entries = element("ol", "history-events");
      entries.append(...record.events.map(listEvent));
      group.append(year, entries);
      return group;
    }));
  }

  select.onchange = render;
  selectTimelineYear = year => {
    if (year === currentYear) return;
    currentYear = year;
    if (select.value && Number(select.value) !== decadeOf(year)) {
      select.value = decades.includes(decadeOf(year)) ? String(decadeOf(year)) : "";
      render();
      return;
    }
    for (const button of list.querySelectorAll(".history-year")) {
      button.setAttribute("aria-current", String(Number(button.dataset.year) === year));
    }
  };
  render();
}

export function updateYearTimeline(currentYear) {
  selectTimelineYear?.(currentYear);
}
