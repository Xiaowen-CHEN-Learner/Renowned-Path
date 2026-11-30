const byId = id => document.getElementById(id);
const decadeOf = year => Math.floor(year / 10) * 10;
const shortMonths = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function compactDate(event) {
  if (!event.quarter) return event.approximate ? "c. " + event.year : "Year only";
  const [, unit, day] = event.date.split("-");
  if (unit.startsWith("Q")) return unit;
  return shortMonths[Number(unit) - 1] + (day ? " " + Number(day) : "");
}

function span(className, text) {
  const node = document.createElement("span");
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

let selectTimelineYear;

export function setupYearTimeline(annual, currentYear, chooseYear) {
  const select = byId("decade-select");
  const list = byId("timeline-list");
  const records = Array.from(annual.values());
  const decades = [...new Set(records.map(record => decadeOf(record.year)))];
  const count = records.reduce((sum, record) => sum + record.events.length, 0);
  byId("timeline-label").textContent = "Year-by-year timeline";
  byId("timeline-count").textContent = count + (count === 1 ? " documented event" : " documented events");
  select.replaceChildren(...decades.map(decade => new Option(decade + "s", String(decade))));

  function renderDecade(decade) {
    select.value = String(decade);
    const items = [];
    for (const record of records) {
      if (decadeOf(record.year) !== decade || !record.events.length) continue;
      const li = document.createElement("li");
      const button = document.createElement("button");
      button.type = "button";
      button.className = "decade-year";
      button.dataset.year = String(record.year);
      button.setAttribute("aria-current", String(record.year === currentYear));
      const stories = span("decade-stories");
      for (const event of record.events) {
        const entry = span("decade-entry");
        entry.append(span("decade-date", compactDate(event)), span("decade-title", event.title));
        stories.append(entry);
      }
      button.append(span("year", String(record.year)), stories);
      button.addEventListener("click", () => {
        chooseYear(record.year);
        byId("trajectory-heading").focus({preventScroll: true});
        byId("chart-section").scrollIntoView({block: "start"});
      });
      li.append(button);
      items.push(li);
    }
    if (!items.length) {
      const empty = document.createElement("li");
      empty.className = "decade-empty";
      empty.textContent = "This collection has no event dated to the " + decade + "s.";
      items.push(empty);
    }
    list.replaceChildren(...items);
  }

  select.onchange = () => renderDecade(Number(select.value));
  selectTimelineYear = year => {
    if (year === currentYear) return;
    currentYear = year;
    const decade = decadeOf(year);
    if (Number(select.value) !== decade) {
      renderDecade(decade);
      return;
    }
    for (const button of list.querySelectorAll(".decade-year")) {
      button.setAttribute("aria-current", String(Number(button.dataset.year) === year));
    }
  };
  renderDecade(decadeOf(currentYear));
}

export function updateYearTimeline(currentYear) {
  selectTimelineYear?.(currentYear);
}
