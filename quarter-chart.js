import { makeQuarter, numberOfQuarter, yearOfQuarter, quarterLabel, scoreAt } from "./quarters.js";

const ns = "http://www.w3.org/2000/svg";
function add(parent, tag, attrs, text) {
  const el = document.createElementNS(ns,tag);
  Object.entries(attrs).forEach(([k,v])=>el.setAttribute(k,v));
  if (text !== undefined) el.textContent=text;
  parent.append(el);
  return el;
}
export function drawQuarterChart(svg, profile, history, selected, choose) {
  const width=Math.max(205, Math.round(svg.clientWidth||720)), compact=width<510;
  const height=compact ? 202 : 218;
  const left=35, right=width-8, top=20, bottom=height-51;
  const selectedYear=yearOfQuarter(selected), birthYear=yearOfQuarter(history.first), endYear=yearOfQuarter(history.last);
  const yearsShown=compact ? 1 : Math.min(3,endYear-birthYear+1);
  const startYear=Math.max(birthYear,Math.min(selectedYear-Math.floor(yearsShown/2), endYear-yearsShown+1));
  const first=makeQuarter(startYear,1), count=4*yearsShown, cell=(right-left)/count;
  const x=key=>left+(key-first+.5)*cell, y=score=>bottom-(bottom-top)*score/100;
  const ink="#1b3e32", copper="#ac552e", muted="#647166";
  const label=(parent,tx,ty,value,attrs={})=>add(parent,"text",{x:tx,y:ty,"text-anchor":"middle","font-family":"system-ui, sans-serif","font-size":12,fill:muted,...attrs},value);
  const events=history.byQuarter.get(selected)||[];
  // The lifetime chart and quarter chart share a single focusable SVG.
  svg.replaceChildren();
  svg.onpointermove=null; svg.onpointerleave=null; svg.onpointercancel=null;
  svg.style.width="100%"; svg.style.height=height+"px"; svg.style.touchAction="pan-y"; svg.style.cursor="pointer";
  svg.setAttribute("viewBox",`0 0 ${width} ${height}`);
  svg.setAttribute("preserveAspectRatio","none");
  svg.setAttribute("tabindex","0"); svg.setAttribute("role","slider");
  svg.setAttribute("aria-orientation","horizontal");svg.setAttribute("aria-label",profile.name+" by calendar quarter");
  svg.setAttribute("aria-valuemin","1");svg.setAttribute("aria-valuemax",String(history.last-history.first+1));
  svg.setAttribute("aria-valuenow",String(selected-history.first+1));
  const selectedScore=scoreAt(history,selected);
  const scoreText=selectedScore?(selectedScore.key===selected?"Score ":"Last dated score ")+selectedScore.event.score+" out of 100":"No quarterly score";
  svg.setAttribute("aria-valuetext",quarterLabel(selected)+", "+scoreText+". "+(events.length?events.map(e=>e.title).join(". "):"No dated event in this collection"));
  svg.setAttribute("aria-describedby","quarter-chart-description");
  add(svg,"desc",{id:"quarter-chart-description"},"The chart marks newly scored quarters with solid dots. Dashed segments carry the last recorded score. Diamonds on the lower track mark quarters with dated events. Use arrow keys to select quarters or Home and End to visit birth and death.");
  const g=add(svg,"g",{"aria-hidden":"true"});
  add(g,"rect",{x:x(selected)-cell/2+1,y:top-8,width:Math.max(1,cell-2),height:bottom-top+35,rx:3,fill:"#edf1e7"});
  for(let i=0;i<count;i++){
    const key=first+i;
    if(key<history.first || key>history.last) add(g,"rect",{x:x(key)-cell/2,y:top-8,width:cell,height:bottom-top+35,fill:"#f2f2ed"});
  }
  for(const s of [0,25,50,75,100]){
    add(g,"line",{x1:left,x2:right,y1:y(s),y2:y(s),stroke:"#d3d9cd","stroke-dasharray":s?"3 5":"none"});
    label(g,left-8,y(s)+4,s,{"text-anchor":"end"});
  }
  for(let i=0;i<count;i++){
    const k=first+i,cx=x(k),inside=k>=history.first&&k<=history.last;
    if(i&&numberOfQuarter(k)===1) add(g,"line",{x1:cx-cell/2,x2:cx-cell/2,y1:top-5,y2:bottom+34,stroke:"#cdd5c8"});
    if(inside){
      const score=scoreAt(history,k),prev=k>history.first?scoreAt(history,k-1):null;
      if(score){
        const sy=y(score.event.score),known=score.key===k;
        const x0=cx-cell/2+1,x1=cx+cell/2-1;
        if(known && prev && prev.event.score!==score.event.score){
          add(g,"path",{d:`M ${x0} ${y(prev.event.score)} H ${cx} V ${sy}`,fill:"none",stroke:copper,"stroke-opacity":".55","stroke-width":1.7,"stroke-dasharray":"4 3"});
        } else if(!known || prev) {
          add(g,"line",{x1:x0,x2:cx,y1:sy,y2:sy,stroke:copper,"stroke-opacity":".8","stroke-width":1.9,"stroke-dasharray":"4 3"});
        }
        if(k<history.last && score.event.score>0) add(g,"line",{x1:cx,x2:x1,y1:sy,y2:sy,stroke:copper,"stroke-opacity":".8","stroke-width":1.9,"stroke-dasharray":"4 3"});
        if(known || k===selected) add(g,"circle",{cx,cy:sy,r:k===selected?5.7:4.5,fill:known?copper:"#fffefa",stroke:known?"#fffefa":copper,"stroke-width":2});
      }
      if(history.byQuarter.has(k)) add(g,"path",{d:`M${cx} ${bottom+3} l3.6 3.6 -3.6 3.6 -3.6 -3.6 z`,fill:ink});
      const title = (history.byQuarter.get(k)||[]).map(e=>e.title).join(" · ");
      let hit=add(g,"rect",{x:cx-cell/2+1,y:top-8,width:Math.max(1,cell-2),height:bottom-top+36,fill:"transparent"});
      add(hit,"title",{},quarterLabel(k)+(title?" · "+title:" · No event dated to this quarter"));
    }
    label(g,cx,bottom+24,"Q"+numberOfQuarter(k),{fill:!inside?"#8d958c":k===selected?ink:muted,"font-weight":k===selected?700:400});
    if(i%4===0) label(g,cx+cell*1.5,height-6,yearOfQuarter(k),{fill:ink,"font-weight":600});
  }
  svg.onclick=e=>{
    const rect=svg.getBoundingClientRect();
    const px=(e.clientX-rect.left)*width/rect.width;
    if(px<left||px>=right)return;
    const k=first+Math.floor((px-left)/cell);
    if(k>=history.first&&k<=history.last)choose(k);
  };
  svg.onkeydown=e=>{
    const keys={ArrowLeft:selected-1,ArrowDown:selected-1,ArrowRight:selected+1,ArrowUp:selected+1,Home:history.first,End:history.last};
    if(e.key in keys){e.preventDefault();choose(Math.min(history.last,Math.max(history.first,keys[e.key])));}
  };
}
