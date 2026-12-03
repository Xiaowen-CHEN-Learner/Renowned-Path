import { dateLabel, makeQuarter, monthRanges, numberOfQuarter, quarterLabel, quarterRecord, yearOfQuarter } from "./quarters.js";

const $ = id=>document.getElementById(id);
function tag(name, cls, value) {
  const el=document.createElement(name);
  if(cls)el.className=cls;
  if(value!==undefined)el.textContent=value;
  return el;
}
function sourceLink(item) {
  const link=tag("a","quarter-source",item.source);
  link.href=item.url; link.target="_blank"; link.rel="noopener noreferrer";
  link.setAttribute("aria-label","Read the source at "+item.source+" (opens a new tab)");
  return link;
}
function story(item) {
  const article=tag("article","quarter-story");
  const meta=tag("div","story-meta");
  meta.append(tag("span","",dateLabel(item.date)));
  if(Number.isInteger(item.score)) meta.append(tag("span","story-score",item.score+" / 100"));
  article.append(meta,tag("h4","",item.title),tag("p","",item.text));
  if(item.why) article.append(tag("p","score-reason","Score rationale · "+item.why));
  article.append(sourceLink(item));
  return article;
}
function contextBlock(heading,title,text,ref) {
  const section=tag("section","quarter-context");
  section.append(tag("div","context-label",heading),tag("strong","",title),tag("p","",text),sourceLink(ref));
  return section;
}
export function setupYearOptions(h) {
  const years=Array.from({length:yearOfQuarter(h.last)-yearOfQuarter(h.first)+1},(_,i)=>yearOfQuarter(h.first)+i);
  const withEvents=new Set(h.keys.map(yearOfQuarter));
  $("quarter-year").replaceChildren(...years.map(year=>new Option(String(year)+(withEvents.has(year)?" · events":h.yearOnly.has(year)?" · year record":""),year)));
}
export function showQuarter(h,key,choose) {
  const year=yearOfQuarter(key), q=numberOfQuarter(key), rec=quarterRecord(h,key);
  $("quarter-year").value=String(year);
  const tabs=$("quarter-tabs");
  if(!tabs.childElementCount) {
    for(let i=1;i<=4;i++){
      const btn=tag("button","quarter-tab");
      btn.append(tag("strong","", "Q"+i), tag("small","",monthRanges[i-1]));
      tabs.append(btn);
    }
  }
  [...tabs.children].forEach((btn,i)=>{
    const k=makeQuarter(year,i+1), n=(h.byQuarter.get(k)||[]).length;
    btn.disabled=k<h.first||k>h.last;
    btn.setAttribute("aria-pressed",String(k===key));
    btn.setAttribute("aria-label",quarterLabel(k)+", "+monthRanges[i]+", "+n+" dated "+(n===1?"event":"events"));
    btn.classList.toggle("has-dates",n>0);btn.onclick=()=>choose(k);
  });
  $("prev").disabled=key===h.first; $("next").disabled=key===h.last;
  const panel=$("quarter-stories");
  const head=tag("div","quarter-intro"), title=tag("h3","",quarterLabel(key));
  title.id="quarter-title";
  head.append(tag("div","quarter-range",monthRanges[q-1]+" "+year),title);
  const nodes=[head];
  if(rec.events.length) {
    nodes.push(...rec.events.map(story));
  } else {
    nodes.push(tag("p","quarter-empty","This collection has no event dated to this quarter."));
  }
  if(rec.score && rec.score.key!==key){
    const last=rec.score;
    nodes.push(tag("p","quarter-carry","Last dated score: "+last.event.score+"/100 · "+quarterLabel(last.key)+" · "+last.event.title+"."));
  }
  if(rec.uncertain && !rec.annual.length) {
    nodes.push(tag("p","quarter-carry","The "+rec.uncertain.year+" milestone has an annual score of "+rec.uncertain.score+"/100. Its quarter is unknown, so the quarterly line pauses until another dated score."));
  }
  if(rec.context.length){
    rec.context.forEach(item=>nodes.push(contextBlock("During this period",item.title,item.text,item)));
  } else if(!rec.events.length) {
    for(const [label,k] of [["Earlier dated event",rec.before],["Later dated event",rec.after]]) {
      if(k===undefined)continue;
      const adjacent=k<key?h.byQuarter.get(k).at(-1):h.byQuarter.get(k)[0];
      nodes.push(contextBlock(label+" · "+quarterLabel(k),adjacent.title,adjacent.text,adjacent));
    }
  }
  for (const entry of rec.annual){
    const score = Number.isInteger(entry.score) ? " Annual editorial score: " + entry.score + "/100." : "";
    nodes.push(contextBlock("Year-level record · quarter unknown",entry.title,entry.text + score,entry));
  }
  panel.replaceChildren(...nodes);
  for(const [id,dest,title] of [["prior-dated",rec.before,"Previous"],["following-dated",rec.after,"Next"]]){
    const btn=$(id);btn.disabled=dest===undefined;
    btn.querySelector("span").textContent=dest===undefined?title:title+" · "+quarterLabel(dest);
    btn.setAttribute("aria-label",title+" documented quarter"+(dest===undefined?"":", "+quarterLabel(dest)));
    btn.onclick=()=>{if(dest!==undefined)choose(dest)};
  }
}
export function makeQuarterTimeline(h,choose) {
  const entries=[];
  for(const k of h.keys) {
    const list=h.byQuarter.get(k);
    const li=tag("li"),btn=tag("button","");
    btn.dataset.period=String(k);
    btn.append(tag("span","year",quarterLabel(k)),tag("span","title",list.map(e=>e.title).join(" · ")),tag("span","q-count",list.length===1?"1 event":list.length+" events"));
    btn.onclick=()=>{choose(k);$("trajectory-heading").focus({preventScroll:true});$("chart-section").scrollIntoView({block:"start"})};
    li.append(btn);entries.push({at:k,li});
  }
  for(const [year,items] of h.yearOnly) for(const item of items) {
    const li=tag("li","annual-row");
    li.append(tag("span","year",String(year)),tag("span","",item.title+" · Quarter unknown"),sourceLink(item));
    entries.push({at:makeQuarter(year,4)+.5,li});
  }
  entries.sort((a,b)=>a.at-b.at);
  $("timeline-list").replaceChildren(...entries.map(e=>e.li));
  $("timeline-label").textContent="Documented chronology";
  $("timeline-count").textContent=h.keys.length+" dated quarters";
}
