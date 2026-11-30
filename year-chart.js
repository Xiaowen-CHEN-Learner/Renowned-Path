const ns = 'http://www.w3.org/2000/svg';
const copper = '#ac552e';
const green = '#244537';
const muted = '#526256';
const paper = '#fffdf7';
const font = 'system-ui, sans-serif';

function add(parent, tag, attributes, value) {
  const element = document.createElementNS(ns, tag);
  for (const [name, attribute] of Object.entries(attributes)) element.setAttribute(name, attribute);
  if (value !== undefined) element.textContent = value;
  parent.append(element);
  return element;
}

function countLabel(n) {
  if (n === 0) return 'No recorded events';
  return `${n} recorded ${n === 1 ? 'event' : 'events'}`;
}

function tickYears(first, last, pixels) {
  const step = [1, 2, 5, 10, 20, 25, 50, 100].find(interval => interval * pixels / Math.max(1,last-first) >= 53) || 100;
  const ticks = new Set([first, last]);
  for (let year = Math.ceil(first / step) * step; year < last; year += step) {
    const distance = Math.min(year-first, last-year) * pixels / Math.max(1,last-first);
    if (distance >= 40) ticks.add(year);
  }
  return [...ticks].sort((a,b) => a-b);
}

export function drawYearChart(svg, profile, annual, selectedYear, chooseYear) {
  const first = profile.events[0].year;
  const last = profile.events.at(-1).year;
  const clamp = year => Math.min(last, Math.max(first, year));
  const width = Math.max(180, Math.round(svg.clientWidth || 720));
  const compact = width < 480;
  const height = compact ? 236 : 261;
  const left = compact ? 33 : 41;
  const right = width - (compact ? 19 : 23);
  const top = 35;
  const baseline = height - 48;
  const eventTrack = baseline + 13;
  const x = year => left + (right - left) * (year - first) / Math.max(1, last - first);
  const y = score => baseline - (baseline - top) * score / 100;
  const selectedX = x(selectedYear);
  const selectedEvents = annual.get(selectedYear)?.events || [];
  const selectedScores = selectedEvents.filter(event => Number.isFinite(event.score));
  const recorded = [...annual.values()].filter(record => record.events.length).sort((a,b) => a.year-b.year);
  const milestones = recorded.flatMap(record => record.events.filter(event => Number.isFinite(event.score))
    .map(event => ({year:record.year, score:event.score})));

  svg.replaceChildren();
  svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.style.width = '100%';
  svg.style.height = `${height}px`;
  svg.style.touchAction = 'pan-y';
  svg.style.cursor = 'pointer';
  svg.setAttribute('tabindex','0');
  svg.setAttribute('role','slider');
  svg.setAttribute('aria-orientation','horizontal');
  svg.setAttribute('aria-label',`${profile.name} by calendar year`);
  svg.setAttribute('aria-valuemin',String(first));
  svg.setAttribute('aria-valuemax',String(last));
  svg.setAttribute('aria-valuenow',String(selectedYear));
  const valueTexts = [String(selectedYear), countLabel(selectedEvents.length)];
  for (const event of selectedScores) valueTexts.push(`${event.title}, ${event.score} out of 100`);
  svg.setAttribute('aria-valuetext',valueTexts.join('. '));
  svg.setAttribute('aria-describedby','year-chart-description');
  add(svg,'desc',{id:'year-chart-description'},`Calendar years ${first} to ${last}. The line connects scored events. Each score is an editorial assessment for the individual event. Diamonds below the plot mark years with recorded events. Select any year with the arrow keys. Home and End select the first and last years.`);

  const g = add(svg,'g',{'aria-hidden':'true','pointer-events':'none'});
  const label = (x, y, value, options = {}) => add(g,'text',{
    x, y, 'text-anchor':'middle', 'font-family':font, 'font-size':12, fill:muted, ...options
  },value);
  for (const score of [0,25,50,75,100]) {
    add(g,'line',{x1:left,x2:right,y1:y(score),y2:y(score),stroke:'#d3d9cd','stroke-dasharray':score ? '3 5' : 'none'});
    label(left-8,y(score)+4,score,{'text-anchor':'end'});
  }
  // The date rail and index have separate baselines: a recorded event need not have a score.
  add(g,'line',{x1:left,x2:right,y1:eventTrack,y2:eventTrack,stroke:'#d8dfd2'});
  for (const tick of tickYears(first,last,right-left)) {
    add(g,'line',{x1:x(tick),x2:x(tick),y1:eventTrack+4,y2:eventTrack+8,stroke:'#9aa898'});
    label(x(tick),eventTrack+26,tick);
  }
  add(g,'line',{x1:selectedX,x2:selectedX,y1:23,y2:eventTrack+5,stroke:'#6c796c','stroke-width':1.2,'stroke-dasharray':'3 4'});

  const line = milestones.map((event,i) => `${i ? 'L' : 'M'}${x(event.year)} ${y(event.score)}`).join(' ');
  if (line) {
    add(g,'path',{d:`${line} L${x(milestones.at(-1).year)} ${baseline} L${x(milestones[0].year)} ${baseline} Z`,fill:copper,'fill-opacity':0.055});
    add(g,'path',{d:line,fill:'none',stroke:copper,'stroke-width':2.6,'stroke-linejoin':'round','stroke-linecap':'round'});
  }
  for (const event of milestones) {
    const active = event.year === selectedYear;
    add(g,'circle',{cx:x(event.year),cy:y(event.score),r:active ? 5.1 : 3.3,fill:active ? copper : paper,stroke:active ? paper : copper,'stroke-width':active ? 2 : 1.7});
  }
  for (const {year} of recorded) {
    const size = year === selectedYear ? 4.8 : (compact && (right-left)/Math.max(1,last-first) < 4 ? 2.4 : 3.2);
    add(g,'path',{d:`M${x(year)} ${eventTrack-size} l${size} ${size} -${size} ${size} -${size} -${size} Z`,fill:green});
  }
  const badgeWidth = 48;
  const badgeX = Math.max(badgeWidth/2+1, Math.min(width-badgeWidth/2-1,selectedX));
  add(g,'rect',{x:badgeX-badgeWidth/2,y:1,width:badgeWidth,height:22,rx:3,fill:green});
  label(badgeX,16.5,selectedYear,{fill:paper,'font-weight':650});

  // Year columns are continuous even in gaps between recorded events. The tooltip has no vertical score position.
  const hover = add(g,'g',{visibility:'hidden'});
  const guide = add(hover,'line',{y1:25,y2:eventTrack+3,stroke:'#849182','stroke-dasharray':'2 4'});
  const tooltip = add(hover,'g',{});
  const box = add(tooltip,'rect',{height:44,rx:3,fill:'#253a2e'});
  const heading = add(tooltip,'text',{x:9,y:16,fill:'#fffdf7','font-family':font,'font-size':12,'font-weight':600});
  const caption = add(tooltip,'text',{x:9,y:33,fill:'#e6edde','font-family':font,'font-size':12});
  let hoverYear;

  function pointerYear(e) {
    const rect = svg.getBoundingClientRect();
    if (!rect.width) return null;
    const px = (e.clientX-rect.left)*width/rect.width;
    if (px < left-5 || px > right+5) return null;
    return clamp(Math.round(first+(px-left)*(last-first)/(right-left)));
  }
  function hideHover() {
    hoverYear = null;
    hover.setAttribute('visibility','hidden');
  }
  svg.onpointermove = e => {
    if (e.pointerType === 'touch') return;
    const year = pointerYear(e);
    if (year === null) return hideHover();
    if (year === hoverYear) return;
    hoverYear = year;
    const events = annual.get(year)?.events || [];
    heading.textContent = events.length ? `${year} · ${countLabel(events.length)}` : String(year);
    const title = events[0]?.title || 'No recorded events';
    caption.textContent = title;
    const limit = Math.min(295,width-14);
    let count = title.length;
    while (count > 0 && caption.getComputedTextLength() > limit-18) {
      caption.textContent = title.slice(0,--count).trimEnd()+'…';
    }
    const tooltipWidth = Math.ceil(Math.max(heading.getComputedTextLength(),caption.getComputedTextLength())+18);
    guide.setAttribute('x1',x(year)); guide.setAttribute('x2',x(year));
    box.setAttribute('width',tooltipWidth);
    tooltip.setAttribute('transform',`translate(${Math.max(4,Math.min(width-tooltipWidth-4,x(year)-tooltipWidth/2))} 29)`);
    hover.setAttribute('visibility','visible');
  };
  svg.onpointerleave = hideHover;
  svg.onpointercancel = hideHover;
  svg.onclick = e => {
    const year = pointerYear(e);
    if (year !== null && year !== selectedYear) chooseYear(year);
  };
  svg.onkeydown = e => {
    if (e.key === 'Escape') return hideHover();
    const target = {ArrowLeft:selectedYear-1, ArrowDown:selectedYear-1, ArrowRight:selectedYear+1,
      ArrowUp:selectedYear+1, PageDown:selectedYear-10, PageUp:selectedYear+10, Home:first, End:last}[e.key];
    if (target === undefined) return;
    e.preventDefault();
    hideHover();
    if (clamp(target) !== selectedYear) chooseYear(clamp(target));
  };
}
