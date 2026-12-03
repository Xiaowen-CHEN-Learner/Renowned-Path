// Periods use integer calendar quarters so stepping across Q4/Q1 is exact.
import { quarterlyData } from "./quarter-data.js";
import { importantEvents } from "./catalog/important-events.js";

export const numberOfQuarter = key => key % 4 + 1;
export const yearOfQuarter = key => Math.floor(key / 4);
export const makeQuarter = (year, quarter) => year * 4 + quarter - 1;
export const quarterLabel = key => `${yearOfQuarter(key)} Q${numberOfQuarter(key)}`;
export const monthRanges = ["Jan–Mar", "Apr–Jun", "Jul–Sep", "Oct–Dec"];
const months = ["January","February","March","April","May","June","July","August","September","October","November","December"];

function keyOf(date) {
  const [year, unit] = date.split("-");
  return makeQuarter(Number(year), unit.startsWith("Q") ? Number(unit[1]) : Math.ceil(Number(unit) / 3));
}
export function dateLabel(date) {
  const [year, month, day] = date.split("-");
  if (!month) return year;
  if (month.startsWith("Q")) return year + " " + month;
  return months[Number(month)-1] + (day ? " " + Number(day) + "," : "") + " " + year;
}
const cache = new Map();
export function quarterHistory(profile) {
  if (cache.has(profile.id)) return cache.get(profile.id);
  const data = quarterlyData[profile.id];
  const byQuarter = new Map(), yearOnly = new Map();
  function add(event) {
    if (event.date.length === 4) {
      const year = Number(event.date);
      if (!yearOnly.has(year)) yearOnly.set(year, []);
      yearOnly.get(year).push(event);
      return;
    }
    const key = keyOf(event.date);
    if (!byQuarter.has(key)) byQuarter.set(key,[]);
    byQuarter.get(key).push(event);
  }
  for (const milestone of profile.events) {
    const anchor = milestone.date ? (milestone.date.length > 4 ? milestone : null) : data.anchors[milestone.year];
    if (anchor) add({...milestone, ...anchor});
    else {
      if (!yearOnly.has(milestone.year)) yearOnly.set(milestone.year, []);
      yearOnly.get(milestone.year).push(milestone);
    }
  }
  for (const event of data?.extra || []) add(event);
  for (const event of importantEvents[profile.id] || []) add(event);
  const keys = Array.from(byQuarter.keys()).sort((a,b)=>a-b);
  const scored = [];
  for (const key of keys) {
    const events = byQuarter.get(key);
    events.sort((a,b)=>a.date.localeCompare(b.date));
    const ratings = events.filter(e=>Number.isInteger(e.score));
    if (ratings.length) scored.push({key, event:ratings.at(-1)});
  }
  // If only the birth year is known, allow browsing it without assigning a birth quarter.
  function boundary(milestone, q) {
    const date = milestone.date || data.anchors[milestone.year].date;
    return date.length > 4 ? keyOf(date) : makeQuarter(milestone.year,q);
  }
  const first = boundary(profile.events[0],1);
  const last = boundary(profile.events.at(-1),4);
  const periods = (data?.periods || []).map(p=>({...p,start:keyOf(p.from),end:keyOf(p.to)}));
  const undatedScores = Array.from(yearOnly.values()).flat().filter(event => Number.isInteger(event.score)).sort((a,b)=>a.year-b.year);
  const history = {first,last,keys,scored,byQuarter,yearOnly,undatedScores,periods};
  cache.set(profile.id,history);
  return history;
}
export function preferredQuarter(profile, history, year, milestone) {
  const chosen = milestone || (profile.peak?.year === year ? profile.peak : undefined);
  if (chosen?.date?.length > 4) return keyOf(chosen.date);
  const anchor = quarterlyData[profile.id]?.anchors[year];
  const datedKey = history.keys.find(k=>yearOfQuarter(k)===year);
  return clampQuarter(history, anchor ? keyOf(anchor.date) : (datedKey ?? makeQuarter(year,1)));
}
export const clampQuarter = (h,key) => Math.max(h.first, Math.min(h.last,key));
function undatedSince(h,key,latest) {
  if (!latest || latest.key === key) return null;
  const start = yearOfQuarter(latest.key), end = yearOfQuarter(key);
  return h.undatedScores.findLast(event => start <= event.year && event.year <= end);
}
export function scoreAt(h,key) {
  const latest = h.scored.findLast(s=>s.key<=key);
  if (!latest || (latest.key < key && latest.event.score === 0) || undatedSince(h,key,latest)) return null;
  return latest;
}
export function quarterRecord(h,key) {
  return {
    events:h.byQuarter.get(key) || [],
    context:h.periods.filter(p=>p.start<=key && key<=p.end),
    annual:h.yearOnly.get(yearOfQuarter(key)) || [],
    score:scoreAt(h,key),
    uncertain:undatedSince(h,key,h.scored.findLast(s=>s.key<=key)),
    before:h.keys.findLast(k=>k<key),
    after:h.keys.find(k=>k>key)
  };
}
