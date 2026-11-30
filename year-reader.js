import { dateLabel, makeQuarter, numberOfQuarter, yearOfQuarter } from "./quarters.js";

const histories = new WeakMap();

export function annualHistory(profile, history) {
  if (histories.has(history)) return histories.get(history);
  const years = new Map();
  const first = yearOfQuarter(history.first);
  const last = yearOfQuarter(history.last);
  for (let year = first; year <= last; year++) {
    years.set(year, {year, events: [], context: []});
  }

  // Quarter history already includes the original milestones, with the most
  // precise source-backed dates available. Each appears once in the annual view.
  for (const key of history.keys) {
    const year = yearOfQuarter(key);
    for (const event of history.byQuarter.get(key)) {
      years.get(year).events.push({...event, year, quarter: numberOfQuarter(key), key});
    }
  }
  for (const [year, events] of history.yearOnly) {
    for (const event of events) {
      const approximate = profile.bornApprox === true && event === profile.events[0];
      years.get(year).events.push({...event, year, date: String(year), quarter: null, key: null, approximate});
    }
  }
  for (const period of history.periods) {
    const start = Math.max(first, yearOfQuarter(period.start));
    const end = Math.min(last, yearOfQuarter(period.end));
    for (let year = start; year <= end; year++) years.get(year).context.push(period);
  }
  histories.set(history, years);
  return years;
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function sourceLink(item) {
  const link = element("a", "quarter-source", item.source);
  link.href = item.url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.setAttribute("aria-label", item.source + ", source for " + item.title + " (opens in a new tab)");
  return link;
}

function eventStory(event) {
  const article = element("article", "quarter-story annual-story");
  const meta = element("div", "story-meta");
  const date = (event.approximate ? "c. " : "") + dateLabel(event.date);
  meta.append(element("span", "", date));
  if (Number.isInteger(event.score)) {
    const score = element("span", "story-score", event.score + " / 100");
    score.setAttribute("aria-label", "Editorial index " + event.score + " out of 100");
    meta.append(score);
  }
  article.append(meta, element("h4", "", event.title), element("p", "", event.text));
  if (event.why) article.append(element("p", "score-reason", event.why));
  article.append(sourceLink(event));
  return article;
}

export function showYear(container, record, openQuarter) {
  const title = element("h3", "", String(record.year));
  title.id = "annual-title";
  const intro = element("div", "quarter-intro annual-intro");
  const count = record.events.length;
  intro.append(title, element("span", "quarter-range", count + (count === 1 ? " documented event" : " documented events")));
  const content = [intro];

  if (!count) content.push(element("p", "quarter-empty", "This collection has no event dated to this year."));
  let section, previousQuarter;
  for (const event of record.events) {
    if (event.quarter !== previousQuarter) {
      section = element("section", "annual-group");
      const head = element("div", "annual-group-head");
      if (event.quarter === null) {
        head.append(element("span", "context-label", "Quarter unknown"));
      } else {
        const quarter = event.quarter;
        const button = element("button", "annual-quarter-link", "Open Q" + quarter);
        button.type = "button";
        button.setAttribute("aria-label", "Open " + record.year + " Q" + quarter + " in Quarter view");
        button.addEventListener("click", () => openQuarter(makeQuarter(record.year, quarter)));
        head.append(button);
      }
      section.append(head);
      content.push(section);
      previousQuarter = event.quarter;
    }
    section.append(eventStory(event));
  }

  for (const period of record.context) {
    const context = element("section", "quarter-context annual-context");
    const range = dateLabel(period.from) + " – " + dateLabel(period.to);
    context.append(element("div", "context-label", "During this period · " + range),
      element("strong", "", period.title), element("p", "", period.text), sourceLink(period));
    content.push(context);
  }
  container.replaceChildren(...content);
}
