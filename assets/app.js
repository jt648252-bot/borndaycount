(function(){
"use strict";
var MS_DAY=86400000;
function $(id){return document.getElementById(id)}
function fmt(n){return Math.round(n).toLocaleString("en-US")}
function startOfDay(d){var x=new Date(d);x.setHours(0,0,0,0);return x}
function exactDaysBetween(from,to){var a=Date.UTC(from.getFullYear(),from.getMonth(),from.getDate());var b=Date.UTC(to.getFullYear(),to.getMonth(),to.getDate());return Math.round((b-a)/MS_DAY)}
function addDays(d,n){return new Date(d.getFullYear(),d.getMonth(),d.getDate()+n)}
function addMonths(d,n){var x=new Date(d);var day=x.getDate();x.setMonth(x.getMonth()+n);if(x.getDate()<day)x.setDate(0);return x}
function fmtDate(d){return d.toLocaleDateString("en-US",{weekday:"long",day:"numeric",month:"long",year:"numeric"})}
function fmtDateShort(d){return d.toLocaleDateString("en-US",{day:"numeric",month:"long",year:"numeric"})}
function iso(d){var m=String(d.getMonth()+1).padStart(2,"0");var day=String(d.getDate()).padStart(2,"0");return d.getFullYear()+"-"+m+"-"+day}
function isLeap(y){return (y%4===0&&y%100!==0)||y%400===0}
function parseDateInput(v){if(!v)return null;var p=String(v).split("-");if(p.length!==3)return null;var y=+p[0],mo=+p[1],da=+p[2];if(!y||y<1900||mo<1||mo>12||da<1||da>31)return null;var d=new Date(y,mo-1,da);if(isNaN(d.getTime())||d.getFullYear()!==y||d.getMonth()!==mo-1||d.getDate()!==da)return null;return d}
function showError(input,errEl,msg){errEl.textContent=msg;errEl.classList.add("show");if(input){input.setAttribute("aria-invalid","true");input.setAttribute("aria-describedby",errEl.id);input.focus()}}
function clearError(input,errEl){errEl.classList.remove("show");if(input)input.removeAttribute("aria-invalid")}
function validateDob(input,errEl){
  var d=parseDateInput(input.value);
  if(!d){showError(input,errEl,input.value?"That date is not valid — dates from 1900 onwards are supported. Please check the year.":"Please choose a date of birth first.");return null}
  if(startOfDay(d)>startOfDay(new Date())){showError(input,errEl,"That date is in the future — pick the day it all began.");return null}
  clearError(input,errEl);return d;
}
function ymdDiff(from,to){
  // Count whole calendar months from the start date (addMonths clamps to
  // the target month's last day, so Jan 31 + 1 month = Feb 28/29 and a
  // Feb 29 start reaches its anniversary on Feb 28 in non-leap years —
  // the same convention the countdown uses), then the remaining days.
  var totalMonths=(to.getFullYear()-from.getFullYear())*12+(to.getMonth()-from.getMonth());
  var anchor=addMonths(from,totalMonths);
  if(startOfDay(anchor)>startOfDay(to)){totalMonths--;anchor=addMonths(from,totalMonths)}
  var days=exactDaysBetween(anchor,to);
  return{years:Math.floor(totalMonths/12),months:totalMonths%12,days:days};
}
function nextBirthday(dob,fromDate){
  var ref=fromDate||new Date();
  function observed(year){
    var mo=dob.getMonth(),da=dob.getDate();
    if(mo===1&&da===29&&!isLeap(year))da=28;
    return new Date(year,mo,da);
  }
  var cand=observed(ref.getFullYear());
  if(startOfDay(cand)<startOfDay(ref))cand=observed(ref.getFullYear()+1);
  return cand;
}
function kvGrid(el,items){el.innerHTML=items.map(function(i){return '<div class="kv"><div class="v">'+i[1]+'</div><div class="k">'+i[0]+"</div></div>"}).join("")}
function shareTextGeneric(text){
  var url="https://jt648252-bot.github.io/borndaycount/";
  var wa=$("shareWA"),fb=$("shareFB");
  if(wa)wa.href="https://wa.me/?text="+encodeURIComponent(text+" "+url);
  if(fb)fb.href="https://www.facebook.com/sharer/sharer.php?u="+encodeURIComponent(url);
  return url;
}

function roundedShare(days,weeks){if(days<365)return "in my first year of life";var d=Math.floor(days/1000)*1000;var w=Math.floor(weeks/100)*100;return "over "+fmt(d)+" days lived and over "+fmt(w)+" weeks so far"}
/* ---------- Theme toggle (only the theme choice is stored, locally) ---------- */
var themeBtn=$("themeBtn");
function applyTheme(t){document.documentElement.setAttribute("data-theme",t);if(themeBtn){themeBtn.textContent=t==="dark"?"Light mode":"Dark mode";themeBtn.setAttribute("aria-pressed",t==="dark"?"true":"false")}var tc=document.querySelector('meta[name="theme-color"]');if(tc)tc.setAttribute("content",t==="dark"?"#0a1128":"#2563eb");if(window.__redrawLife)window.__redrawLife()}
var savedTheme=null;try{savedTheme=window.localStorage.getItem("borndaycount-theme")}catch(e){}
if(savedTheme==="dark"||savedTheme==="light")applyTheme(savedTheme);
else if(window.matchMedia("(prefers-color-scheme: dark)").matches)applyTheme("dark");
if(themeBtn)themeBtn.addEventListener("click",function(){var cur=document.documentElement.getAttribute("data-theme")==="dark"?"light":"dark";applyTheme(cur);try{window.localStorage.setItem("borndaycount-theme",cur)}catch(e){}});
/* Date input bounds: DOBs 1900..today */
["dob","ageDob","cdDob","nbDob","dlDob","dobirthDate","compatA","compatB","cardDob"].forEach(function(id){var el=$(id);if(el){el.min="1900-01-01";el.max=iso(new Date())}});

/* ---------- Life in Numbers core (preserved math) ---------- */
var form=$("entryForm"),dobInput=$("dob"),nameInput=$("pname"),lifeInput=$("lifespan"),errorEl=$("formError"),results=$("results");
var today=new Date();if(dobInput){dobInput.max=iso(today);dobInput.min="1900-01-01"}
var reducedMotion=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
var state=null,pulseRaf=null,statCards=[];
function compute(dob,lifespanYears){
  var now=new Date();
  var daysLived=exactDaysBetween(dob,now);
  var weeksLived=Math.floor(daysLived/7);
  var totalWeeks=lifespanYears*52;
  var secondsLived=daysLived*86400;
  return{dob:dob,now:now,lifespan:lifespanYears,daysLived:daysLived,yearsLived:daysLived/365.25,weeksLived:weeksLived,totalWeeks:totalWeeks,weeksLeft:Math.max(0,Math.round(lifespanYears*365.25/7)-weeksLived),pct:Math.min(100,(daysLived/(lifespanYears*365.25))*100),heartbeats:daysLived*1440*72,breaths:daysLived*1440*12,moons:daysLived/29.53059,sunKm:secondsLived*29.78,galaxyKm:secondsLived*220,lightYears:daysLived/365.25,sleepYears:(daysLived/3)/365.25,sunrises:daysLived,hoursLived:daysLived*24,minutesLived:daysLived*1440,secondsLived:secondsLived,monthsLived:(function(){var d=ymdDiff(dob,now);return d.years*12+d.months})(),seasons:Math.floor(daysLived/91.3125),meals:daysLived*3,blinks:daysLived*14400,steps:daysLived*7500,dreams:daysLived*5,dreamYears:(daysLived*2/24)/365.25};
}
function isDark(){return document.documentElement.getAttribute("data-theme")==="dark"||(!document.documentElement.getAttribute("data-theme")&&window.matchMedia("(prefers-color-scheme: dark)").matches)}
function drawCalendar(pulse){
  if(!state)return;
  var canvas=$("lifeCanvas");if(!canvas)return;var wrap=canvas.parentElement;var cssW=wrap.clientWidth-36;if(cssW<200)cssW=200;
  var cols=52,rows=state.lifespan;var gap=Math.max(2,cssW*0.004);var cell=(cssW-gap*(cols-1))/cols;var cssH=rows*cell+(rows-1)*gap;
  var dpr=window.devicePixelRatio||1;canvas.width=Math.round(cssW*dpr);canvas.height=Math.round(cssH*dpr);canvas.style.height=cssH+"px";
  var ctx=canvas.getContext("2d");ctx.setTransform(dpr,0,0,dpr,0,0);
  var dark=isDark();var livedCol=dark?"#f5b82e":"#2563eb";var empty=dark?"rgba(71,90,138,0.5)":"rgba(15,30,61,0.12)";var ring=dark?"#38bdf8":"#f59e0b";
  var total=state.totalWeeks,lived=Math.min(state.weeksLived,total);
  for(var i=0;i<total;i++){var r=Math.floor(i/cols),c=i%cols;var x=c*(cell+gap)+cell/2,y=r*(cell+gap)+cell/2;ctx.beginPath();
    if(i<lived){ctx.arc(x,y,cell*0.42,0,Math.PI*2);ctx.fillStyle=livedCol;ctx.fill()}
    else if(i===lived&&state.weeksLived<total){var pr=cell*(0.55+0.22*pulse);ctx.arc(x,y,pr,0,Math.PI*2);ctx.strokeStyle=ring;ctx.lineWidth=Math.max(1.4,cell*0.16);ctx.stroke();ctx.beginPath();ctx.arc(x,y,cell*0.2,0,Math.PI*2);ctx.fillStyle=ring;ctx.fill()}
    else{ctx.arc(x,y,cell*0.34,0,Math.PI*2);ctx.fillStyle=empty;ctx.fill()}}
}
var pulseVisible=true,pulseObserver=null;
function stopPulse(){if(pulseRaf)cancelAnimationFrame(pulseRaf);pulseRaf=null}
function startPulse(){if(reducedMotion){drawCalendar(0.5);return}stopPulse();var canvas=$("lifeCanvas");if(canvas&&"IntersectionObserver" in window&&!pulseObserver){pulseObserver=new IntersectionObserver(function(en){pulseVisible=en[0].isIntersecting;if(pulseVisible&&state)startPulse();else stopPulse()},{threshold:0.05});pulseObserver.observe(canvas)}
var t0=null,lastDraw=0;function frame(ts){if(!state||document.hidden||!pulseVisible){pulseRaf=null;return}if(t0===null)t0=ts;if(ts-lastDraw>=33){lastDraw=ts;var p=(Math.sin(((ts-t0)/900)*Math.PI)+1)/2;drawCalendar(p)}pulseRaf=requestAnimationFrame(frame)}pulseRaf=requestAnimationFrame(frame)}
document.addEventListener("visibilitychange",function(){if(document.hidden)stopPulse();else if(state)startPulse()});
window.__redrawLife=function(){if(state)drawCalendar(0.5)};
function renderStats(s){
  var sunB=s.sunKm/1e9,galB=s.galaxyKm/1e9;
  var cards=[
    {num:s.yearsLived.toFixed(1),what:"years lived",how:"Counted from your birth date — about 365.25 days in a year, leap years included.",desc:"Your exact days lived divided by 365.25 — the average length of a year once leap years are included — so this is your precise age, not just your last birthday. 0.1 of a year is about five weeks of living."},
    {num:fmt(s.monthsLived),what:"months lived",how:"Whole calendar months counted from your birth date.",desc:"Whole calendar months from your birth date to today — the same total the Age Calculator shows. 500 months is 41 years and 8 months."},
    {num:fmt(s.weeksLived),what:"weeks lived",how:"One dot for each week on your Life Calendar.",desc:"Your days lived divided by 7, rounded down — one week for each dot on your Life Calendar. A year holds 52 of them."},
    {num:fmt(s.daysLived),what:"days old today",how:"Every one of them already counted in your calendar.",desc:"The exact number of whole calendar days from your birth date to today, counted day by day. 10,000 days is only about 27 years and 4 months of life."},
    {num:fmt(s.hoursLived),what:"hours lived",how:"24 hours for each full day lived, counted from midnight.",desc:"Your full days lived multiplied by 24, counted from midnight at the start of today (your birth time of day is not asked). Your first 100,000 hours arrive at about 11 years and 5 months old."},
    {num:fmt(s.minutesLived),what:"minutes lived",how:"1,440 minutes in every one of your days.",desc:"Your days lived multiplied by 1,440. One million minutes pass in a little under two years."},
    {num:fmt(s.secondsLived),what:"seconds lived",how:"86,400 seconds for each full day lived, counted from midnight.",desc:"Your full days lived multiplied by 86,400, counted from midnight at the start of today (your birth time of day is not asked). A whole billion seconds takes about 31 years and 8 months to collect."},
    {num:fmt(s.heartbeats),what:"heartbeats so far",how:"Estimate — at an average resting rate of 72 beats a minute.",desc:"An estimate: 72 beats a minute at rest, about 103,680 beats a day. Your real total varies with activity and fitness."},
    {num:fmt(s.breaths),what:"breaths taken",how:"Estimate — roughly 12 a minute, awake and asleep.",desc:"An estimate: roughly 12 breaths a minute — about 17,280 breaths in a single day."},
    {num:fmt(s.blinks),what:"eye blinks",how:"Estimate — about 14,400 a day, based on 15 blinks a minute while awake.",desc:"An estimate: about 15 blinks a minute across 16 waking hours — roughly 14,400 blinks a day."},
    {num:fmt(s.sunrises),what:"sunrises seen",how:"One for every morning since the day you arrived.",desc:"One sunrise for every day you have lived. 10,000 sunrises take about 27 years and 4 months to collect."},
    {num:fmt(s.moons),what:"full moons seen",how:"One every 29.5 days since you arrived.",desc:"Your days lived divided by 29.5 — the average time between full moons. Roughly 12 or 13 in every year of your life."},
    {num:fmt(s.seasons),what:"seasons passed",how:"Four seasons a year — spring, summer, autumn and winter.",desc:"Your days lived divided by about 91.3 days — one quarter of a year for each season that has passed."},
    {num:sunB.toFixed(1)+" billion km",what:"traveled around the Sun",how:"Riding Earth at 29.78 km every second.",desc:"Your seconds lived (counted in full days) multiplied by 29.78 km — Earth's average orbital speed. About 2.6 million km every single day."},
    {num:galB.toFixed(1)+" billion km",what:"traveled through the Galaxy",how:"The Sun carries us around the Milky Way at about 220 km a second.",desc:"Your seconds lived (counted in full days) multiplied by 220 km — the Sun's speed around the center of the Milky Way. About 19 million km a day."},
    {num:s.lightYears.toFixed(1),what:"light-years away — the light of your first day",how:"Light from the day you were born has been traveling ever since.",desc:"This number is simply your age in years. Light travels exactly one light-year in one year, so light from your first day is now this far away."},
    {num:fmt(s.meals),what:"meals eaten",how:"Estimate — at 3 meals a day since birth.",desc:"An estimate: 3 meals a day for every day since you were born — about 1,095 meals in a single year."},
    {num:fmt(s.steps),what:"steps walked",how:"Estimate — at an average of 7,500 steps a day. Your real total will vary a lot.",desc:"An estimate: an average of 7,500 steps a day. This is the roughest number here — work, health and habits change it hugely."},
    {num:fmt(s.dreams),what:"dreams dreamed",how:"Estimate — about 5 dreams a night during REM sleep.",desc:"An estimate: about 5 dreams a night — roughly 1,825 dreams a year, most forgotten within minutes of waking."},
    {num:s.dreamYears.toFixed(1)+" years",what:"spent dreaming",how:"Estimate — about 2 hours of dreaming each night.",desc:"An estimate: about 2 hours of dreaming each night, added up across your whole life so far."},
    {num:s.sleepYears.toFixed(1)+" years",what:"spent asleep",how:"About a third of every life.",desc:"About a third of each day asleep — roughly 8 hours in every 24. Someone who reaches 80 will have spent around 26 to 27 years asleep."}
  ];
  statCards=cards;
  var grid=$("statsGrid");
  grid.innerHTML=cards.map(function(c,i){return '<div class="stat" role="button" tabindex="0" data-stat-idx="'+i+'" aria-haspopup="dialog" aria-label="'+c.what+' — tap for a short explanation"><span class="more" aria-hidden="true">&rsaquo;</span><div class="num">'+c.num+'</div><div class="what">'+c.what+'</div><div class="how">'+c.how+"</div></div>"}).join("");
  requestAnimationFrame(function(){var nums=grid.querySelectorAll(".num");for(var i=0;i<nums.length;i++){(function(el){el.style.fontSize="";var size=parseFloat(window.getComputedStyle(el).fontSize);var guard=0;while(el.scrollWidth>el.clientWidth+1&&size>11&&guard<24){size-=1;el.style.fontSize=size+"px";guard++}})(nums[i])}});
}
var statModal=$("statModal"),lastStatCard=null;
function openStatModal(idx,el){var c=statCards[idx];if(!c)return;$("statModalNum").textContent=c.num;$("statModalWhat").textContent=c.what;$("statModalDesc").textContent=c.desc;lastStatCard=el||null;statModal.hidden=false;document.body.classList.add("modal-open");$("statModalClose").focus()}
function closeStatModal(){statModal.hidden=true;document.body.classList.remove("modal-open");if(lastStatCard){lastStatCard.focus();lastStatCard=null}}
if($("statsGrid"))$("statsGrid").addEventListener("click",function(e){var t=e.target;while(t&&t!==this){if(t.classList&&t.classList.contains("stat")){openStatModal(parseInt(t.getAttribute("data-stat-idx"),10),t);return}t=t.parentNode}});
if($("statsGrid"))$("statsGrid").addEventListener("keydown",function(e){if((e.key==="Enter"||e.key===" ")&&e.target.classList&&e.target.classList.contains("stat")){e.preventDefault();openStatModal(parseInt(e.target.getAttribute("data-stat-idx"),10),e.target)}});
if($("statModalClose"))$("statModalClose").addEventListener("click",closeStatModal);
if(statModal)statModal.addEventListener("click",function(e){if(e.target===statModal)closeStatModal()});
document.addEventListener("keydown",function(e){if(e.key==="Escape"&&statModal&&!statModal.hidden)closeStatModal()});
function relDays(target,now){var diff=exactDaysBetween(now,target);if(diff===0)return "That's today.";if(diff>0)return "In "+fmt(diff)+(diff===1?" day":" days")+" — put it in the calendar.";return fmt(-diff)+(diff===-1?" day":" days")+" ago — hope you marked it."}
function renderMilestones(s){
  var miles=[];var lastDay=s.daysLived>=5000?Math.floor(s.daysLived/5000)*5000:null;var nextDay=(Math.floor(s.daysLived/5000)+1)*5000;
  if(s.daysLived<10000&&nextDay!==10000){/* keep 10,000th day visible below via next 5,000 mark */}
  if(nextDay){var dN=addDays(s.dob,nextDay);miles.push({open:true,title:"Your "+fmt(nextDay)+"th day",date:fmtDate(dN),rel:relDays(dN,s.now)})}
  if(lastDay){var dL=addDays(s.dob,lastDay);miles.push({open:false,title:"Your "+fmt(lastDay)+"th day",date:fmtDate(dL),rel:relDays(dL,s.now)})}
  var billionSec=new Date(s.dob.getTime()+1000000000*1000);
  miles.push({open:billionSec>s.now,title:"Your 1-billionth second",date:fmtDate(billionSec),rel:relDays(billionSec,s.now)});
  var m500=addMonths(s.dob,500);
  miles.push({open:m500>s.now,title:"500 months old",date:fmtDate(m500),rel:relDays(m500,s.now)});
  var nb=nextBirthday(s.dob,s.now);var turning=nb.getFullYear()-s.dob.getFullYear();
  miles.push({open:true,title:turning>0?"Next birthday — you turn "+turning:"Born today — happy birthday!",date:fmtDate(nb),rel:relDays(nb,s.now)});
  $("milesList").innerHTML=miles.map(function(m){return '<div class="mile"><span class="dotmark'+(m.open?" open":"")+'"></span><div><h3>'+m.title+'</h3><div class="date">'+m.date+'</div><div class="rel">'+m.rel+"</div></div></div>"}).join("");
}
function drawPoster(s,name){
  var cv=$("posterCanvas"),ctx=cv.getContext("2d");var W=1080,H=1350;
  ctx.fillStyle="#0a1226";ctx.fillRect(0,0,W,H);
  var grad=ctx.createLinearGradient(0,0,W,0);grad.addColorStop(0,"#2563eb");grad.addColorStop(.55,"#7c3aed");grad.addColorStop(1,"#f59e0b");
  ctx.fillStyle=grad;ctx.fillRect(0,0,W,10);ctx.fillRect(0,H-10,W,10);
  var blue="#60a5fa",pale="#eef2ff",soft="#a8b4d4",gold="#f59e0b";
  var cardFill="rgba(238,242,255,0.05)",cardLine="rgba(245,158,11,0.28)";
  function fitFont(text,maxWidth,baseSize,family,weight){var size=baseSize;ctx.font=(weight?weight+" ":"")+size+"px "+family;while(ctx.measureText(text).width>maxWidth&&size>16){size-=2;ctx.font=(weight?weight+" ":"")+size+"px "+family}return ctx.font}
  function rr(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.arcTo(x+w,y,x+w,y+r,r);ctx.lineTo(x+w,y+h-r);ctx.arcTo(x+w,y+h,x+w-r,y+h,r);ctx.lineTo(x+r,y+h);ctx.arcTo(x,y+h,x,y+h-r,r);ctx.lineTo(x,y+r);ctx.arcTo(x,y,x+r,y,r);ctx.closePath()}
  ctx.textAlign="center";
  ctx.fillStyle=gold;ctx.font="700 26px Outfit, sans-serif";ctx.fillText("B O R N D A Y C O U N T",W/2,64);
  ctx.fillStyle=pale;var heading=name?name.toUpperCase()+(name.slice(-1).toLowerCase()==="s"?"' LIFE IN NUMBERS":"'S LIFE IN NUMBERS"):"MY LIFE IN NUMBERS";
  fitFont(heading,W-120,44,"Sora, Outfit, sans-serif","");
  ctx.fillText(heading,W/2,116);
  ctx.fillStyle=soft;ctx.font="300 26px Outfit, sans-serif";ctx.fillText("Born "+fmtDate(s.dob),W/2,158);
  ctx.strokeStyle=cardLine;ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(340,184);ctx.lineTo(740,184);ctx.stroke();
  ctx.fillStyle=blue;ctx.font="600 23px Outfit, sans-serif";ctx.fillText("L I F E   I N   N U M B E R S",W/2,226);
  ctx.fillStyle=pale;var pctLine=s.pct.toFixed(1)+"% of "+(s.lifespan===80?"an":"a")+" "+s.lifespan+"-year life lived";
  fitFont(pctLine,W-160,44,"Sora, Outfit, sans-serif","");ctx.fillText(pctLine,W/2,280);
  ctx.fillStyle=soft;ctx.font="300 25px Outfit, sans-serif";ctx.fillText(fmt(s.weeksLeft)+" weeks still unwritten",W/2,318);
  var sunB=(s.sunKm/1e9).toFixed(1),galB=(s.galaxyKm/1e9).toFixed(1);
  var stats=[{num:s.yearsLived.toFixed(1),label:"YEARS LIVED"},{num:fmt(s.monthsLived),label:"MONTHS LIVED"},{num:fmt(s.weeksLived),label:"WEEKS LIVED"},{num:fmt(s.daysLived),label:"DAYS OLD"},{num:fmt(s.hoursLived),label:"HOURS LIVED"},{num:fmt(s.minutesLived),label:"MINUTES LIVED"},{num:fmt(s.secondsLived),label:"SECONDS LIVED"},{num:fmt(s.heartbeats),label:"HEARTBEATS SO FAR (EST.)"},{num:fmt(s.breaths),label:"BREATHS TAKEN (EST.)"},{num:fmt(s.blinks),label:"EYE BLINKS (EST.)"},{num:fmt(s.sunrises),label:"SUNRISES SEEN"},{num:fmt(s.moons),label:"FULL MOONS SEEN"},{num:fmt(s.seasons),label:"SEASONS PASSED"},{num:sunB+" billion km",label:"TRAVELED AROUND THE SUN"},{num:galB+" billion km",label:"TRAVELED THROUGH THE GALAXY"},{num:s.lightYears.toFixed(1)+" light-years",label:"LIGHT OF YOUR FIRST DAY"},{num:fmt(s.meals),label:"MEALS EATEN (EST.)"},{num:fmt(s.steps),label:"STEPS WALKED (EST.)"},{num:fmt(s.dreams),label:"DREAMS DREAMED (EST.)"},{num:s.dreamYears.toFixed(1)+" years",label:"SPENT DREAMING (EST.)"},{num:s.sleepYears.toFixed(1)+" years",label:"SPENT ASLEEP (EST.)"}];
  var gridLeft=48,gridTop=342,gridW=W-gridLeft*2,colGap=14,rowGap=10,colsN=3,cellW=(gridW-colGap*(colsN-1))/colsN,cellH=110;
  for(var i=0;i<stats.length;i++){var r=Math.floor(i/colsN),c=i%colsN;var cx=gridLeft+c*(cellW+colGap),cy=gridTop+r*(cellH+rowGap);rr(cx,cy,cellW,cellH,14);ctx.fillStyle=cardFill;ctx.fill();ctx.strokeStyle=cardLine;ctx.lineWidth=1;ctx.stroke();ctx.fillStyle="#93c5fd";fitFont(stats[i].num,cellW-24,33,"Sora, Outfit, sans-serif","");ctx.fillText(stats[i].num,cx+cellW/2,cy+49);ctx.fillStyle=soft;fitFont(stats[i].label,cellW-24,16,"Outfit, sans-serif","600");ctx.fillText(stats[i].label,cx+cellW/2,cy+82)}
  ctx.fillStyle=gold;ctx.font="32px Sora, Outfit, sans-serif";ctx.fillText("Your Birthday. Your Age. Your Story.",W/2,H-128);
  ctx.fillStyle=soft;ctx.font="300 21px Outfit, sans-serif";fitFont("Estimates are labeled EST. This poster includes the birth date — share thoughtfully.",W-96,21,"Outfit, sans-serif","300");ctx.fillText("Estimates are labeled EST. This poster includes the birth date — share thoughtfully.",W/2,H-90);
  ctx.font="300 23px Outfit, sans-serif";ctx.fillText("BornDayCount — Discover Your Life in Numbers",W/2,H-52);
}
function renderHomeAge(dob,asOf){
  var diff=ymdDiff(dob,asOf);var days=exactDaysBetween(dob,asOf);
  $("homeAgeHeadline").innerHTML="Your exact age: <span class='hl'>"+diff.years+" years, "+diff.months+" months and "+diff.days+" days</span>";
  kvGrid($("homeAgeGrid"),[["Total months",fmt(diff.years*12+diff.months)],["Total weeks",fmt(Math.floor(days/7))],["Total days",fmt(days)],["Total hours",fmt(days*24)],["Total minutes",fmt(days*1440)],["Total seconds",fmt(days*86400)]]);
  $("homeAgeNote").textContent="Exact age counted on the real calendar as of "+fmtDateShort(asOf)+". The life calendar and Life in Numbers below are always counted to today.";
}
function reveal(dob,lifespanYears,name,asOf){
  renderHomeAge(dob,asOf||new Date());
  state=compute(dob,lifespanYears);var s=state;
  var summary=$("summaryLine");
  if(s.weeksLived>=s.totalWeeks){summary.innerHTML="You have filled the whole "+s.lifespan+"-year picture — <span class='hl'>"+fmt(s.daysLived)+" days</span> lived. Every dot from here is a bonus."}
  else{summary.innerHTML="You are <span class='hl'>"+fmt(s.daysLived)+" days</span> old. <span class='hl'>"+fmt(s.weeksLived)+" weeks</span> are behind you — and <span class='hl'>"+fmt(s.weeksLeft)+" weeks</span> are still unwritten."}
  $("pctLabel").textContent="About "+s.pct.toFixed(1)+"% of "+(s.lifespan===80?"an":"a")+" "+s.lifespan+"-year life lived · "+fmt(s.totalWeeks)+" dots in total";
  $("calendarSub").innerHTML="<strong>"+fmt(Math.min(s.weeksLived,s.totalWeeks))+"</strong> dots behind you, <strong>"+fmt(s.weeksLeft)+"</strong> still to fill. The ringed dot is this week — the only one you can actually spend.";
  renderStats(s);renderMilestones(s);drawPoster(s,name);
  shareTextGeneric("I just discovered my life in numbers on BornDayCount — "+roundedShare(s.daysLived,s.weeksLived)+". Discover yours:");
  $("shareMsg").textContent="";
  results.classList.add("show");
  requestAnimationFrame(function(){$("pctFill").style.width=s.pct+"%";startPulse();results.scrollIntoView({behavior:reducedMotion?"auto":"smooth",block:"start"})});
}
if($("calcAgeBtn"))$("calcAgeBtn").addEventListener("click",function(){form.scrollIntoView({behavior:reducedMotion?"auto":"smooth",block:"center"});dobInput.focus({preventScroll:true})});
if(form)form.addEventListener("submit",function(e){e.preventDefault();var dob=validateDob(dobInput,errorEl);if(!dob)return;
  var asOf=new Date();var asOfInput=$("asOf");
  if(asOfInput.value){asOf=parseDateInput(asOfInput.value);if(!asOf){errorEl.textContent="That calculation date is not valid.";errorEl.classList.add("show");return}
    if(startOfDay(asOf)<startOfDay(dob)){errorEl.textContent="The calculation date is before the birth date — pick the birth date or a later calculation date.";errorEl.classList.add("show");return}}
  reveal(dob,parseInt(lifeInput.value,10),nameInput.value.trim(),asOf)});
if($("exampleBtn"))$("exampleBtn").addEventListener("click",function(){var ex=new Date(1992,5,14);dobInput.value=iso(ex);nameInput.value="";$("asOf").value="";errorEl.classList.remove("show");reveal(ex,parseInt(lifeInput.value,10),"",new Date())});
if($("againBtn"))$("againBtn").addEventListener("click",function(){stopPulse();state=null;results.classList.remove("show");$("pctFill").style.width="0";window.scrollTo({top:0,behavior:reducedMotion?"auto":"smooth"});dobInput.focus()});
function downloadCanvas(cv,filename){if(cv.toBlob){cv.toBlob(function(blob){if(!blob)return;var a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(a.href)},4000)},"image/png")}}
if($("downloadBtn"))$("downloadBtn").addEventListener("click",function(){downloadCanvas($("posterCanvas"),"borndaycount-poster.png")});
function openPoster(){var cv=$("posterCanvas");var win=null;try{win=window.open("","_blank")}catch(err){win=null}if(cv.toBlob){cv.toBlob(function(blob){if(!blob){if(win)win.close();return}var url=URL.createObjectURL(blob);if(win){win.location.replace(url)}else{window.open(url,"_blank")}setTimeout(function(){URL.revokeObjectURL(url)},60000)},"image/png")}else if(win){win.location.replace(cv.toDataURL("image/png"))}}
if($("posterFrame"))$("posterFrame").addEventListener("click",openPoster);
if($("posterFrame"))$("posterFrame").addEventListener("keydown",function(e){if(e.key==="Enter"||e.key===" "){e.preventDefault();openPoster()}});

var resizeTimer=null;window.addEventListener("resize",function(){if(!state)return;clearTimeout(resizeTimer);resizeTimer=setTimeout(function(){drawCalendar(0.5)},180)});

/* ---------- Age Calculator ---------- */
if($("ageForm"))$("ageForm").addEventListener("submit",function(e){e.preventDefault();var err=$("ageError");var dob=validateDob($("ageDob"),err);if(!dob)return;
  var asOf=new Date();if($("ageAsOf").value){asOf=parseDateInput($("ageAsOf").value);if(!asOf){err.textContent="That “as of” date is not valid.";err.classList.add("show");return}}
  if(startOfDay(asOf)<startOfDay(dob)){err.textContent="The “as of” date is before the birth date — pick a later date.";err.classList.add("show");return}
  err.classList.remove("show");
  var diff=ymdDiff(dob,asOf);var days=exactDaysBetween(dob,asOf);
  var totalMonths=diff.years*12+diff.months;
  $("ageHeadline").innerHTML="You are <span class='hl'>"+diff.years+" years, "+diff.months+" months and "+diff.days+" days</span> old"+($("ageAsOf").value?" as of "+fmtDateShort(asOf):"");
  kvGrid($("ageGrid"),[["Total months",fmt(totalMonths)],["Total weeks",fmt(Math.floor(days/7))],["Total days",fmt(days)],["Total hours",fmt(days*24)],["Total minutes",fmt(days*1440)],["Total seconds",fmt(days*86400)]]);
  $("ageResult").classList.add("show");
});

/* ---------- Countdown + Next Birthday ---------- */
var cdTimer=null,cdDob=null;
function cdTick(){
  if(!cdDob)return;
  var now=new Date();var target=nextBirthday(cdDob,now);
  var isToday=exactDaysBetween(now,target)===0&&now.getDate()===target.getDate()&&now.getMonth()===target.getMonth();
  var endOfDay=new Date(target.getFullYear(),target.getMonth(),target.getDate(),23,59,59,999);
  var msLeft;
  var turning=target.getFullYear()-cdDob.getFullYear();var headline;
  if(isToday){msLeft=endOfDay-now;headline=turning>0?"<span class='hl'>Happy birthday!</span> Today is the day — you turn "+turning+".":"<span class='hl'>Happy birthday!</span> Born today — welcome to the world."}
  else{msLeft=startOfDay(target)-now;headline="Your next birthday is <span class='hl'>"+fmtDate(target)+"</span> — you turn "+turning+"."}
  if($("cdHeadline").innerHTML!==headline)$("cdHeadline").innerHTML=headline;
  if(msLeft<0)msLeft=0;
  var secs=Math.floor(msLeft/1000);var d=Math.floor(secs/86400),h=Math.floor(secs%86400/3600),m=Math.floor(secs%3600/60),ss=secs%60;
  $("cdD").textContent=d;$("cdH").textContent=h;$("cdM").textContent=m;$("cdS").textContent=ss;
  // progress: from last birthday to next
  var last=new Date(target.getFullYear()-1,cdDob.getMonth(),cdDob.getDate());
  if(cdDob.getMonth()===1&&cdDob.getDate()===29&&!isLeap(last.getFullYear()))last=new Date(last.getFullYear(),1,28);
  if(startOfDay(last)>startOfDay(now))last=new Date(target.getFullYear()-2,cdDob.getMonth(),cdDob.getDate());
  var totalDays=exactDaysBetween(last,target);var doneDays=exactDaysBetween(last,now);
  var pct=totalDays>0?Math.min(100,Math.max(0,doneDays/totalDays*100)):0;
  $("cdProg").style.width=pct+"%";$("cdProgLabel").textContent=pct.toFixed(1)+"% of the way from your last birthday to your next.";
}
if($("cdForm"))$("cdForm").addEventListener("submit",function(e){e.preventDefault();var dob=validateDob($("cdDob"),$("cdError"));if(!dob)return;cdDob=dob;$("cdResult").classList.add("show");if(cdTimer)clearInterval(cdTimer);cdTick();cdTimer=setInterval(cdTick,1000)});
if($("cdShare"))$("cdShare").addEventListener("click",function(){if(!cdDob)return;var t=nextBirthday(cdDob,new Date());var days=exactDaysBetween(new Date(),t);var text=days===0?"Today is my birthday! Count down yours on BornDayCount:":"My birthday is coming up in about "+Math.max(1,Math.round(days/30.44))+" month"+(Math.round(days/30.44)===1?"":"s")+"! Count down yours on BornDayCount:";var url="https://jt648252-bot.github.io/borndaycount/";window.open("https://wa.me/?text="+encodeURIComponent(text+" "+url),"_blank","noopener")});
if($("nbForm"))$("nbForm").addEventListener("submit",function(e){e.preventDefault();var dob=validateDob($("nbDob"),$("nbError"));if(!dob)return;var now=new Date();var nb=nextBirthday(dob,now);var days=exactDaysBetween(now,nb);
  kvGrid($("nbGrid"),[["Next birthday",fmtDateShort(nb)],["Day of the week",nb.toLocaleDateString("en-US",{weekday:"long"})],["Days remaining",days===0?"Today!":fmt(days)],["You will turn",nb.getFullYear()-dob.getFullYear()>0?fmt(nb.getFullYear()-dob.getFullYear())+" years old":"Born today — happy birthday!"],["Born on",dob.toLocaleDateString("en-US",{weekday:"long"})],["Birth date",fmtDateShort(dob)]]);
  $("nbResult").classList.add("show");
});

/* ---------- Days Lived ---------- */
if($("dlForm"))$("dlForm").addEventListener("submit",function(e){e.preventDefault();var dob=validateDob($("dlDob"),$("dlError"));if(!dob)return;var now=new Date();var days=exactDaysBetween(dob,now);
  var dlDiff=ymdDiff(dob,now);
  kvGrid($("dlGrid"),[["Total days lived",fmt(days)],["Total weeks lived",fmt(Math.floor(days/7))],["Total months lived",fmt(dlDiff.years*12+dlDiff.months)],["Total years lived",(days/365.25).toFixed(1)],["Total hours lived",fmt(days*24)],["Total minutes lived",fmt(days*1440)]]);
  var nextMark=(Math.floor(days/5000)+1)*5000;var marks=[1000,5000,10000,nextMark,nextMark+5000,nextMark+10000].filter(function(v,i,a){return a.indexOf(v)===i}).sort(function(a,b){return a-b});var html="";
  marks.forEach(function(mk){var date=addDays(dob,mk);var reached=mk<=days;html+='<div class="mile"><span class="dotmark'+(reached?"":" open")+'"></span><div><h3>'+fmt(mk)+'-day milestone</h3><div class="date">'+fmtDate(date)+'</div><div class="rel">'+(reached?"Reached "+fmt(days-mk)+" days ago.":("In "+fmt(mk-days)+" days — still to come."))+"</div></div></div>"});
  $("dlMiles").innerHTML=html;$("dlResult").classList.add("show");
});

/* ---------- Day of Birth ---------- */
var ZODIAC=[[1,19,"Capricorn","Dec 22 – Jan 19"],[2,18,"Aquarius","Jan 20 – Feb 18"],[3,20,"Pisces","Feb 19 – Mar 20"],[4,19,"Aries","Mar 21 – Apr 19"],[5,20,"Taurus","Apr 20 – May 20"],[6,20,"Gemini","May 21 – Jun 20"],[7,22,"Cancer","Jun 21 – Jul 22"],[8,22,"Leo","Jul 23 – Aug 22"],[9,22,"Virgo","Aug 23 – Sep 22"],[10,22,"Libra","Sep 23 – Oct 22"],[11,21,"Scorpio","Oct 23 – Nov 21"],[12,21,"Sagittarius","Nov 22 – Dec 21"],[12,31,"Capricorn","Dec 22 – Jan 19"]];
function zodiacFor(d){var m=d.getMonth()+1,day=d.getDate();for(var i=0;i<ZODIAC.length;i++){if(m<ZODIAC[i][0]||(m===ZODIAC[i][0]&&day<=ZODIAC[i][1]))return{name:ZODIAC[i][2],range:ZODIAC[i][3]}}return{name:"Capricorn",range:"Dec 22 – Jan 19"}}
function isoWeek(d){var date=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()));var dayNum=date.getUTCDay()||7;date.setUTCDate(date.getUTCDate()+4-dayNum);var yearStart=new Date(Date.UTC(date.getUTCFullYear(),0,1));return Math.ceil(((date-yearStart)/86400000+1)/7)}
if($("dobirthForm"))$("dobirthForm").addEventListener("submit",function(e){e.preventDefault();var d=validateDob($("dobirthDate"),$("dobirthError"));if(!d)return;var z=zodiacFor(d);var leap=isLeap(d.getFullYear());var doy=exactDaysBetween(new Date(d.getFullYear(),0,1),d)+1;
  kvGrid($("dobirthGrid"),[["Day of the week",d.toLocaleDateString("en-US",{weekday:"long"})],["Month",d.toLocaleDateString("en-US",{month:"long"})],["Year",d.getFullYear()],["Zodiac sign",z.name],["Zodiac dates",z.range],["Leap year?",leap?"Yes — Feb had 29 days":"No — Feb had 28 days"],["Day of the year","Day "+doy+" of "+(leap?366:365)],["Week number (ISO)","Week "+isoWeek(d)],["Days in your birth month",new Date(d.getFullYear(),d.getMonth()+1,0).getDate()]]);
  $("dobirthResult").classList.add("show");
});

/* ---------- Compatibility ---------- */
if($("compatForm"))$("compatForm").addEventListener("submit",function(e){e.preventDefault();var err=$("compatError");var a=validateDob($("compatA"),err);if(!a)return;var b=validateDob($("compatB"),err);if(!b)return;
  var daysBetween=Math.abs(exactDaysBetween(a,b));var older=a<b?a:b,younger=a<b?b:a;var gap=ymdDiff(older,younger);
  var sameMonth=a.getMonth()===b.getMonth();var sameDay=a.getMonth()===b.getMonth()&&a.getDate()===b.getDate();
  var za=zodiacFor(a),zb=zodiacFor(b);
  kvGrid($("compatGrid"),[["Age difference",gap.years+"y "+gap.months+"m "+gap.days+"d"],["Days between births",fmt(daysBetween)],["Same birth month?",sameMonth?"Yes — both "+a.toLocaleDateString("en-US",{month:"long"}):"No"],["Same birthday?",sameDay?"Yes — same month and day!":"No"],["Person A born on",a.toLocaleDateString("en-US",{weekday:"long"})],["Person B born on",b.toLocaleDateString("en-US",{weekday:"long"})],["Person A zodiac",za.name],["Person B zodiac",zb.name],["Both leap-year births?",(isLeap(a.getFullYear())&&isLeap(b.getFullYear()))?"Yes":((isLeap(a.getFullYear())||isLeap(b.getFullYear()))?"One of the two":"No")]]);
  $("compatResult").classList.add("show");
});

/* ---------- Date Difference ---------- */
if($("ddForm"))$("ddForm").addEventListener("submit",function(e){e.preventDefault();var err=$("ddError");err.classList.remove("show");
  var from=parseDateInput($("ddFrom").value),to=parseDateInput($("ddTo").value);
  if(!from||!to){err.textContent="Please choose both dates.";err.classList.add("show");return}
  var swapped=false;if(to<from){var tmp=from;from=to;to=tmp;swapped=true}
  var days=exactDaysBetween(from,to);var diff=ymdDiff(from,to);
  $("ddHeadline").innerHTML="<span class='hl'>"+diff.years+" years, "+diff.months+" months and "+diff.days+" days</span> between the two dates"+(swapped?" (order swapped — difference is shown as a positive span)":"");
  kvGrid($("ddGrid"),[["Total days",fmt(days)],["Total weeks",fmt(Math.floor(days/7))+" + "+(days%7)+" days"],["Total months (calendar)",fmt(diff.years*12+diff.months)+" + "+diff.days+" days"],["Total years (calendar)",diff.years+" + "+diff.months+" months"],["Total hours",fmt(days*24)],["Total minutes",fmt(days*1440)]]);
  $("ddResult").classList.add("show");
});

/* ---------- Birthday Card Generator ---------- */
var CARD_THEMES={
  navy:{bg1:"#0a1226",bg2:"#1d2f5e",accent:"#f59e0b",text:"#eef2ff",sub:"#a8b4d4",confetti:["#2563eb","#7c3aed","#f59e0b","#60a5fa"]},
  sunset:{bg1:"#3b1030",bg2:"#7c2d52",accent:"#fb923c",text:"#fff7ed",sub:"#fed7aa",confetti:["#f97316","#ec4899","#a855f7","#fbbf24"]},
  garden:{bg1:"#06281e",bg2:"#14532d",accent:"#facc15",text:"#ecfdf5",sub:"#a7f3d0",confetti:["#2dd4bf","#4ade80","#facc15","#f0fdf4"]},
  berry:{bg1:"#2e1065",bg2:"#701a4a",accent:"#fbbf24",text:"#fdf4ff",sub:"#f5d0fe",confetti:["#e879f9","#f472b6","#a78bfa","#fbbf24"]}
};
function wrapText(ctx,text,maxW){var words=text.split(/\s+/);var lines=[],line="";function pushWord(w){while(ctx.measureText(w).width>maxW&&w.length>1){var cut=w.length;while(cut>1&&ctx.measureText(w.slice(0,cut)).width>maxW)cut--;lines.push(w.slice(0,cut));w=w.slice(cut)}return w}
for(var i=0;i<words.length;i++){var word=words[i];if(ctx.measureText(word).width>maxW){if(line){lines.push(line);line=""}word=pushWord(word)}var test=line?line+" "+word:word;if(ctx.measureText(test).width>maxW&&line){lines.push(line);line=word}else{line=test}}if(line)lines.push(line);return lines}
function fitCardFont(ctx,text,maxW,base,weight,family){var size=base;ctx.font=weight+" "+size+"px "+family;while(ctx.measureText(text).width>maxW&&size>20){size-=4;ctx.font=weight+" "+size+"px "+family}return size}
var CARD_FONTS={
  modern:{head:"Sora, Outfit, sans-serif",body:"Outfit, sans-serif",hw:800,bw:400},
  serif:{head:"Georgia, 'Times New Roman', serif",body:"Georgia, 'Times New Roman', serif",hw:700,bw:400},
  playful:{head:"'Segoe Print', 'Comic Sans MS', cursive",body:"'Segoe Print', 'Comic Sans MS', cursive",hw:700,bw:400},
  clean:{head:"Outfit, sans-serif",body:"Outfit, sans-serif",hw:300,bw:300}
};
function drawCard(){
  var name=$("cardName").value.trim(),msg=$("cardMsg").value.trim(),from=$("cardFrom").value.trim(),theme=CARD_THEMES[$("cardTheme").value]||CARD_THEMES.navy;
  var font=CARD_FONTS[$("cardFont").value]||CARD_FONTS.modern;
  var design=$("cardBg").value||"confetti";
  var cv=$("cardCanvas"),ctx=cv.getContext("2d");var W=1200,H=800;
  var g=ctx.createLinearGradient(0,0,W,H);g.addColorStop(0,theme.bg1);g.addColorStop(1,theme.bg2);ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  // deterministic decoration (seeded by name length so re-renders are stable)
  var seed=(name.length*37+11)%97+13;
  function rnd(){seed=(seed*9301+49297)%233280;return seed/233280}
  var i,x,y;
  if(design==="confetti"){
    for(i=0;i<90;i++){ctx.save();ctx.translate(rnd()*W,rnd()*H);ctx.rotate(rnd()*Math.PI);ctx.fillStyle=theme.confetti[i%theme.confetti.length];ctx.globalAlpha=.5+rnd()*.5;if(i%3===0){ctx.beginPath();ctx.arc(0,0,5+rnd()*4,0,Math.PI*2);ctx.fill()}else{ctx.fillRect(-7,-3,14,6)}ctx.restore()}
  }else if(design==="stars"){
    for(i=0;i<70;i++){x=rnd()*W;y=rnd()*H;var r=4+rnd()*7;ctx.save();ctx.translate(x,y);ctx.rotate(rnd()*Math.PI);ctx.fillStyle=theme.confetti[i%theme.confetti.length];ctx.globalAlpha=.55+rnd()*.45;ctx.beginPath();for(var p=0;p<5;p++){var a=-Math.PI/2+p*2*Math.PI/5;ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r);var a2=a+Math.PI/5;ctx.lineTo(Math.cos(a2)*r*.45,Math.sin(a2)*r*.45)}ctx.closePath();ctx.fill();ctx.restore()}
  }else if(design==="dots"){
    ctx.globalAlpha=.16;var k=0;
    for(var gy=40;gy<H;gy+=64){for(var gx=40;gx<W;gx+=64){ctx.fillStyle=theme.confetti[k%theme.confetti.length];ctx.beginPath();ctx.arc(gx,gy,11,0,Math.PI*2);ctx.fill();k++}}
  }else if(design==="balloons"){
    var bx=[90,190,1010,1110,150,1050];
    for(i=0;i<bx.length;i++){x=bx[i];y=90+(i%3)*36;ctx.globalAlpha=.9;ctx.fillStyle=theme.confetti[i%theme.confetti.length];ctx.beginPath();ctx.ellipse(x,y,34,44,0,0,Math.PI*2);ctx.fill();ctx.globalAlpha=.7;ctx.strokeStyle=theme.sub;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,y+44);ctx.quadraticCurveTo(x+10,y+90,x,y+128);ctx.stroke()}
  }else{ // plain with gold frame
    ctx.globalAlpha=1;ctx.strokeStyle=theme.accent;ctx.lineWidth=4;ctx.strokeRect(28,28,W-56,H-56);ctx.lineWidth=1.5;ctx.strokeRect(42,42,W-84,H-84);
  }
  ctx.globalAlpha=1;ctx.textAlign="center";
  ctx.fillStyle=theme.accent;ctx.font="700 30px "+font.body;ctx.fillText("H A P P Y   B I R T H D A Y",W/2,150);
  ctx.fillStyle=theme.text;
  var disp=name||"Friend";fitCardFont(ctx,disp,W-160,92,font.hw,font.head);
  ctx.fillText(disp,W/2,268);
  ctx.strokeStyle=theme.accent;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(W/2-130,308);ctx.lineTo(W/2+130,308);ctx.stroke();
  // Optional DOB line: age they will turn + next birthday date (Feb 29 -> Feb 28 in non-leap years, via nextBirthday)
  var turningLine="";
  var dobRaw=$("cardDob").value;
  if(dobRaw){var cdob=parseDateInput(dobRaw);var p=dobRaw.split("-");
    if(cdob&&cdob.getFullYear()===+p[0]&&cdob.getMonth()===+p[1]-1&&cdob.getDate()===+p[2]&&cdob.getFullYear()>=1900&&startOfDay(cdob)<=startOfDay(new Date())){
      var nb=nextBirthday(cdob,new Date());var turningAge=nb.getFullYear()-cdob.getFullYear();
      if(turningAge>0)turningLine="Turning "+turningAge+" on "+nb.toLocaleDateString("en-US",{weekday:"long",day:"numeric",month:"long",year:"numeric"});
    }}
  var msgY=386;
  if(turningLine){ctx.fillStyle=theme.accent;ctx.font="600 30px "+font.body;if(ctx.measureText(turningLine).width>W-160)ctx.font="600 24px "+font.body;ctx.fillText(turningLine,W/2,356);msgY=434}
  ctx.fillStyle=theme.text;ctx.font=font.bw+" 36px "+font.body;
  var maxLines=Math.max(1,Math.floor((H-150-msgY)/52));var lines=wrapText(ctx,msg||"Happy birthday!",W-260).slice(0,Math.min(5,maxLines));
  lines.forEach(function(ln,i){ctx.fillText(ln,W/2,msgY+i*52)});
  if(from){ctx.fillStyle=theme.sub;fitCardFont(ctx,"With love, "+from,W-200,30,font.bw,font.body);ctx.fillText("With love, "+from,W/2,Math.min(H-84,msgY+lines.length*52+44))}
  ctx.fillStyle=theme.sub;ctx.font="600 22px Outfit, sans-serif";ctx.fillText("Made with BornDayCount — Your Birthday. Your Age. Your Story.",W/2,H-44);
}
var cardDobInput=$("cardDob");if(cardDobInput){cardDobInput.max=iso(new Date());cardDobInput.min="1900-01-01"}
if($("cardForm"))$("cardForm").addEventListener("submit",function(e){e.preventDefault();var err=$("cardError");
  if(!$("cardName").value.trim()){err.textContent="Add the birthday person's name first.";err.classList.add("show");return}
  var dobRaw=cardDobInput.value.trim();
  if(dobRaw){var cdob=parseDateInput(dobRaw);var p=dobRaw.split("-");
    if(!cdob||cdob.getFullYear()!==+p[0]||cdob.getMonth()!==+p[1]-1||cdob.getDate()!==+p[2]){err.textContent="That date of birth is not valid — pick a real date, or leave the field empty.";err.classList.add("show");return}
    if(cdob.getFullYear()<1900){err.textContent="That date of birth is before 1900 — please check the year, or leave the field empty.";err.classList.add("show");return}
    if(startOfDay(cdob)>startOfDay(new Date())){err.textContent="That date of birth is in the future — pick a past date, or leave the field empty.";err.classList.add("show");return}}
  err.classList.remove("show");drawCard();$("cardResult").classList.add("show");$("cardResult").scrollIntoView({behavior:reducedMotion?"auto":"smooth",block:"center"})});
if($("cardTheme"))$("cardTheme").addEventListener("change",function(){if($("cardResult").classList.contains("show"))drawCard()});
if($("cardFont"))$("cardFont").addEventListener("change",function(){if($("cardResult").classList.contains("show"))drawCard()});
if($("cardBg"))$("cardBg").addEventListener("change",function(){if($("cardResult").classList.contains("show"))drawCard()});
if($("cardDownload"))$("cardDownload").addEventListener("click",function(){downloadCanvas($("cardCanvas"),"borndaycount-birthday-card.png")});
if($("cardShare"))$("cardShare").addEventListener("click",function(){var cv=$("cardCanvas");if(navigator.share&&navigator.canShare&&cv.toBlob){cv.toBlob(function(blob){if(!blob)return;var file=new File([blob],"borndaycount-birthday-card.png",{type:"image/png"});var data={files:[file],title:"Happy Birthday!"};if(navigator.canShare(data)){navigator.share(data).catch(function(){})}else{downloadCanvas(cv,"borndaycount-birthday-card.png")}}) }else{downloadCanvas(cv,"borndaycount-birthday-card.png")}});
/* ---------- Menu / tools dropdown ---------- */
var menuBtn=$("menuBtn"),mobileNav=$("mobileNav");
if(menuBtn&&mobileNav){menuBtn.addEventListener("click",function(){var open=mobileNav.classList.toggle("open");menuBtn.setAttribute("aria-expanded",open?"true":"false")})}
var toolsBtn=$("toolsBtn"),toolsMenu=$("toolsMenu");
function closeTools(){if(toolsMenu)toolsMenu.hidden=true;if(toolsBtn)toolsBtn.setAttribute("aria-expanded","false")}
if(toolsBtn&&toolsMenu){
  toolsBtn.addEventListener("click",function(e){e.stopPropagation();var willOpen=toolsMenu.hidden;toolsMenu.hidden=!willOpen;toolsBtn.setAttribute("aria-expanded",willOpen?"true":"false")});
  document.addEventListener("click",function(e){var t=e.target;while(t&&t!==document){if(t.classList&&t.classList.contains("nav-dropdown"))return;t=t.parentNode}closeTools()});
  document.addEventListener("keydown",function(e){if(e.key==="Escape")closeTools()});
}
window.BornDayCount={parseDateInput:parseDateInput,ymdDiff:ymdDiff,nextBirthday:nextBirthday,exactDaysBetween:exactDaysBetween,addMonths:addMonths,addDays:addDays,compute:compute,roundedShare:roundedShare,isLeap:isLeap};
})();
