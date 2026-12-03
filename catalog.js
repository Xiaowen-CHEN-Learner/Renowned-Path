import { science } from "./catalog/science.js";
import { publicLife } from "./catalog/public-life.js";
import { literature } from "./catalog/literature.js";
import { arts } from "./catalog/arts.js";
import { warrenBuffett } from "./catalog/warren-buffett.js";

const months = new Intl.DateTimeFormat("en", {month:"long",timeZone:"UTC"});
function writtenDate(value) {
  const [year, month, day] = value.split("-").map(Number);
  if (!month) return String(year);
  const monthName = months.format(new Date(Date.UTC(year,month-1,1)));
  return day ? monthName + " " + day + ", " + year : monthName + " " + year;
}
function ageAt(born, date) {
  const [by,bm,bd] = born.split("-").map(Number);
  const [ey,em,ed] = date.split("-").map(Number);
  if (!bm || !em) return undefined;
  if (bm === em && (!bd || !ed)) return undefined;
  return ey-by-Number(em<bm || (em===bm && ed<bd));
}
const metrics = {
  Science:"Scientific influence", Medicine:"Medical influence", Technology:"Technical influence",
  Politics:"Political influence", Activism:"Public advocacy", Philosophy:"Intellectual influence",
  Literature:"Literary influence", Art:"Artistic influence", Music:"Musical influence",
  Cinema:"Influence in cinema", Business:"Business influence", Sport:"Athletic standing"
};

function makeProfile(record) {
  const {id,name,role,summary,category,born,died,sources} = record;
  function milestone(entry) {
    const reference = sources[entry.source];
    return {...entry,year:Number(entry.date.slice(0,4)),age:ageAt(born,entry.date),source:reference.label,url:reference.url};
  }
  const events = [
    {...milestone({date:born,title:"Birth of " + name,text:record.bornNote || name + " was born in " + born.slice(0,4) + ".",source:record.bornSource ?? 0,score:0}),age:0},
    ...record.events.map(milestone),
    milestone({date:died,title:"Death of " + name,text:record.diedNote || name + " died in " + died.slice(0,4) + ".",source:record.diedSource ?? 0,score:0})
  ];
  for (const [event,when,verb,note] of [[events[0],born,"was born",record.bornNote],[events.at(-1),died,"died",record.diedNote]]) {
    if (!note && when.length>4) event.text = name+" "+verb+(when.length===10?" on ":" in ")+writtenDate(when)+".";
  }
  const peak = events.find(e=>e.score===100);
  return {id,name,role,summary,category,events,metric:record.metric || metrics[category],openingYear:peak.year,peak,
    aliases:record.aliases || "", bornApprox:record.bornApprox===true};
}
export const additionalProfiles = [...science,...publicLife,...literature,...arts,warrenBuffett].map(makeProfile);
