/* Sel Zonn Breakout · deterministic simulation shared by the browser and run-through tests. */
(function(scope){
"use strict";
const W=1440,H=620,TOP=249,BOTTOM=594;
const heroes=[
{id:'morkk',n:'Morkk',role:'Vanguard',power:'Bulwark',desc:'Shove probes away and shield both you and the courier.',weapon:'Vibroaxe',range:124,dmg:2.5,speed:166,cd:9,tint:'#ffae65'},
{id:'deech',n:'Deech',role:'Forceblade',power:'Blade rush',desc:'Dash through the nearest threat, saber first.',weapon:'Stormblade',range:127,dmg:2.3,speed:182,cd:5.8,tint:'#f7db64'},
{id:'dax',n:'Dax',role:'Scout',power:'Holo double',desc:'Leave a decoy to draw fire while you reposition.',weapon:'Heavy blaster rifle',range:360,dmg:1.35,speed:173,cd:9,tint:'#f8cf78'},
{id:'dv-8',n:'DV-8',role:'Slicer',power:'Override',desc:'Jam nearby probes and cut time off an active uplink.',weapon:'Heavy blaster rifle',range:342,dmg:1.5,speed:160,cd:10,tint:'#9fe0ad'},
{id:'maurice',n:'Maurice',role:'Armortech',power:'Jet grapple',desc:'Vault ahead, reel the courier closer, and stagger pursuers.',weapon:'Hand cannon',range:283,dmg:2,speed:163,cd:8,tint:'#ffb3a2'},
{id:'kreia',n:'Kreia',role:'Seer',power:'Force veil',desc:'Mask both of you from probes. Their next scans become visible.',weapon:'Force pulse',range:295,dmg:1.65,speed:172,cd:10,tint:'#d7a7ff'}];
const decks=[
{name:'Observation concourse',short:'Concourse',art:'concourse',floor:.445,msg:'Maya has the route off-station. Get to her before the patrol does.',objs:[
['meet','Find Maya',254,449,0],['relay','Copy the transit code',876,336,20],['exit','Take the freight lift',1320,507,0]],
crates:[[477,402,81,47],[570,514,63,35],[1042,480,96,48],[1111,316,60,35]],haz:[]},
{name:'Freight exchange',short:'Freight',art:'freight',floor:.60,msg:'Two relays control the freight gate. Cross the scan lanes between sweeps.',objs:[
['relay','Isolate the first relay',437,505,22],['relay','Unlock the freight gate',966,320,23],['exit','Cross to the hangar',1325,507,0]],
crates:[[250,352,90,45],[554,414,70,43],[849,492,94,46],[1166,381,75,38]],haz:[[680,0],[1091,.52]]},
{name:'Hangar seven',short:'Hangar',art:'hangar',floor:.55,msg:'Sirona has the Banshee ready. Release the clamps and bring Maya aboard.',objs:[
['relay','Release the dock clamps',465,332,24],['relay','Call the Banshee',1037,504,28],['exit','Board with Maya',1250,314,0]],
crates:[[289,482,82,43],[651,382,98,45],[875,494,63,35],[1172,424,74,40]],haz:[[759,.34]]}];
const clamp=(a,b,c)=>Math.min(c,Math.max(b,a)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function start(id='morkk',seed=17){let h=heroes.find(h=>h.id===id)||heroes[0];let s={hero:h,mode:'run',deck:0,idx:0,t:0,dt:0,wallTime:0,seed,kills:0,hits:0,locks:0,attached:false,hp:10,mhp:9,cd:0,atk:0,move:false,face:1,dir:{x:1,y:0},motion:0,attackAnim:0,inv:0,minv:0,shield:0,veil:0,decoy:null,bolts:[],fx:[],drones:[],spawn:5,relay:0,aux:null,auxDone:false,linking:false,notice:0,line:'',lineTag:'',p:{x:130,y:474},m:{x:254,y:449},route:[],nav:0,v:0,droneId:0};say(s,'MAYA ON COMMS',decks[0].msg,6);return s}
function rnd(s){s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;return s.seed/4294967296}
function say(s,tag,line,sec=3){s.lineTag=tag;s.line=line;s.notice=sec;s.v++}
function obj(s){let a=decks[s.deck].objs[s.idx];return {type:a[0],name:a[1],x:a[2],y:a[3],sec:a[4]}}
function goal(s){return s.aux||obj(s)}
function inside(s,x,y,r=11){return x<r+12||x>W-r-12||y<TOP||y>BOTTOM||decks[s.deck].crates.some(([cx,cy,w,h])=>Math.abs(x-cx)<w/2+r&&Math.abs(y-cy)<h/2+r)}
function slide(s,a,dx,dy,r=11){if(!inside(s,a.x+dx,a.y,r))a.x+=dx;if(!inside(s,a.x,a.y+dy,r))a.y+=dy}
function turn(a,b){let dx=b.x-a.x,dy=b.y-a.y,l=Math.hypot(dx,dy)||1;return{x:dx/l,y:dy/l}}
function direct(s,a,b){let n=Math.ceil(dist(a,b)/14);for(let i=1;i<=n;i++)if(inside(s,a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n))return false;return true}
function path(s,a,b){if(direct(s,a,b))return[b];let step=32,ny=11,nx=45,to=(x,y)=>[clamp(Math.round((x-24)/step),0,nx-1),clamp(Math.round((y-TOP-12)/step),0,ny-1)],point=(x,y)=>({x:24+x*step,y:TOP+12+y*step}),[sx,sy]=to(a.x,a.y),[tx,ty]=to(b.x,b.y),key=(x,y)=>y*nx+x,init=key(sx,sy),q=[init],prev=new Map([[init,-1]]);let best=init,score=Infinity;
for(let j=0;j<q.length;j++){let n=q[j],x=n%nx,y=Math.floor(n/nx),d=(x-tx)**2+(y-ty)**2;if(d<score){score=d;best=n}if(!d)break;for(let [i,k] of [[1,0],[-1,0],[0,1],[0,-1]]){let u=x+i,v=y+k,f=key(u,v),p=point(u,v);if(u<0||u>=nx||v<0||v>=ny||prev.has(f)||inside(s,p.x,p.y,13))continue;prev.set(f,n);q.push(f)}}let pts=[{...b}];for(let n=best;n!==init&&n!==undefined;n=prev.get(n)){pts.unshift(point(n%nx,Math.floor(n/nx)))}return pts}
// Slab intersection against physical crate footprints, symmetric for either shooter.
function los(s,a,b){return !decks[s.deck].crates.some(([x,y,w,h])=>{let lo=0,hi=1;for(let [q,v,min,max] of [[a.x,b.x-a.x,x-w/2,x+w/2],[a.y,b.y-a.y,y-h/2,y+h/2]]){if(Math.abs(v)<1e-9){if(q<min||q>max)return false;continue}let t=(min-q)/v,u=(max-q)/v;lo=Math.max(lo,Math.min(t,u));hi=Math.min(hi,Math.max(t,u));if(lo>hi)return false}return true})}
function closest(s,a,max,clear=false){return s.drones.filter(d=>d.hp>0&&dist(d,a)<=max&&(!clear||los(s,a,d))).sort((d,e)=>dist(d,a)-dist(e,a))[0]}
function fx(s,kind,a,b,ttl=.25,color='#ffe294'){s.fx.push({kind,x:a.x,y:a.y,toX:b?.x||a.x,toY:b?.y||a.y,t:ttl,max:ttl,color})}
function wound(s,d,n){if(d.hp<=0)return;d.hp-=n;d.flick=.13;if(d.hp<=0){s.kills++;fx(s,'burst',d,null,.45,'#f8a85c')}}
function strike(s){if(s.mode!=='run'||s.atk>0)return;let h=s.hero,p=s.p,d=closest(s,p,h.range,true);s.atk=h.range>150?.43:.51;s.attackAnim=.31;if(d)s.face=d.x<p.x?-1:1;let b=d||{x:p.x+s.face*65,y:p.y};fx(s,h.id==='kreia'?'force':h.id==='deech'?'contact':h.range>150?'bolt':'sweep',p,b,h.id==='kreia'?.29:.17,h.tint);if(d){wound(s,d,h.dmg);if(h.id==='kreia'){let n=turn(p,d);push(s,d,n,14)}}}
function push(s,d,n,length){for(let i=0;i<length;i+=4)slide(s,d,n.x*Math.min(4,length-i),n.y*Math.min(4,length-i))}
function power(s){if(s.mode!=='run'||s.cd>.01)return false;s.cd=s.hero.cd;let p=s.p,h=s.hero.id,safe=(length,intent=false)=>{let d=closest(s,p,length+40);let v=!intent&&d?turn(p,d):s.dir;for(let i=0;i<length;i+=5)slide(s,p,v.x*5,v.y*5)};fx(s,'wave',p,null,.55,s.hero.tint);
if(h==='morkk'){s.shield=4.5;for(let d of s.drones)if(dist(d,p)<180){let n=turn(p,d);push(s,d,n,85);d.stun=2;wound(s,d,2)}}
if(h==='deech'){let old={...p};safe(145);s.inv=.85;s.attackAnim=.45;fx(s,'bolt',old,p,.3,'#f8dd73');for(let d of s.drones)if(dist(d,old)+dist(d,p)<dist(old,p)+165)wound(s,d,4)}
if(h==='dax')s.decoy={...p,t:6};
if(h==='dv-8'){for(let d of s.drones)if(dist(d,p)<285){d.stun=4;d.wind=0}if(s.linking&&!s.aux&&dist(p,obj(s))<160)s.relay=Math.min(obj(s).sec,s.relay+3)}
if(h==='maurice'){let old={...p};safe(122,true);s.inv=1.2;if(s.attached&&!s.linking&&direct(s,s.m,old)){let n=turn(s.m,old),length=Math.min(dist(s.m,old),120);push(s,s.m,n,length)}for(let d of s.drones)if(dist(d,p)<160)d.stun=2.5}
if(h==='kreia'){s.veil=5;s.bolts=[];for(let d of s.drones)d.wind=0}
return true}
function interaction(s){let o=goal(s);if(s.mode!=='run')return 'inactive';if(s.linking&&!s.aux)return 'linking';if(dist(s.p,o)>(s.aux?75:91))return 'far';if(!s.aux&&o.type!=='meet'&&(!s.attached||dist(s.m,o)>119))return 'maya';return 'ready'}
function interact(s){let status=interaction(s);if(status!=='ready'){if(status==='far')say(s,'NAV','Follow the amber marker.',2);if(status==='maya')say(s,'MAYA','Wait for me at the marker.',2);return false}let o=obj(s);if(s.aux){s.aux=null;s.auxDone=true;s.v++;say(s,'MAYA','Signal restored. Get back here before they find me.',3);return true}
if(o.type==='meet'){s.attached=true;s.idx++;say(s,'MAYA','I have the route. Cover me while I copy the transit code.',4);return true}

if(o.type==='relay'){s.linking=true;s.relay=0;s.aux=null;s.auxDone=false;s.m.x=o.x+26;s.m.y=o.y+9;s.route=[];say(s,'MAYA','Working. Keep those probes off me.',3);return true}
if(s.deck===2){if(s.locks!==5)return false;s.mode='win';return true}
s.deck++;s.idx=0;s.p={x:112,y:480};s.m={x:80,y:490};s.hp=Math.min(10,s.hp+3);s.mhp=Math.min(9,s.mhp+3);s.drones=[];s.bolts=[];s.fx=[];s.decoy=null;s.spawn=4.5;s.aux=null;s.auxDone=false;s.relay=0;s.linking=false;s.route=[];s.nav=0;say(s,'SIRONA',decks[s.deck].msg,5);return true}
function damage(s,who){if(s.shield>0||s.veil>0||who==='m'&&!s.attached)return;if(who==='p'){if(s.inv>0)return;s.hp--;s.inv=1.45}else{if(s.minv>0)return;s.mhp--;s.minv=1.8}let a=who==='p'?s.p:s.m;s.hits++;fx(s,'hit',a,null,.35,'#ff816e');if(s.hp<=0||s.mhp<=0){s.mode='lose';s.reason=s.mhp<=0?'Maya was intercepted.':'Your cover broke.'}}
function spawn(s){if(s.drones.length>=(s.linking?5:3))return;let target=s.attached&&s.linking?s.m:s.p,x,y;for(let k=0;k<24;k++){let side=rnd(s)>.5?1:-1;x=clamp(target.x+side*(245+rnd(s)*160),30,W-30);y=clamp(TOP+25+rnd(s)*(BOTTOM-TOP-40),TOP,BOTTOM);if(!inside(s,x,y))break}if(inside(s,x,y))return;s.drones.push({x,y,hp:3+s.deck*.45,fire:3+rnd(s)*2,wind:0,stun:0,flick:0,aim:null,id:++s.droneId})}
function scan(s,p){return ((s.t/5.8+p)%1)}
function tick(s,dt,input={}){if(s.mode!=='run')return;dt=clamp(dt,0,.075);s.t+=dt;s.dt=dt;for(let k of ['cd','atk','attackAnim','inv','minv','shield','veil','notice'])s[k]=Math.max(0,s[k]-dt);if(s.decoy&&(s.decoy.t-=dt)<=0)s.decoy=null;
let x=input.x||0,y=input.y||0,l=Math.hypot(x,y);s.move=l>.05;if(s.move){let nx=x/Math.max(1,l),ny=y/Math.max(1,l);s.dir={x:nx,y:ny};if(Math.abs(x)>.18)s.face=x<0?-1:1;slide(s,s.p,nx*s.hero.speed*dt,ny*s.hero.speed*.89*dt);s.motion+=dt}if(input.fire)strike(s);
if(s.attached&&!s.linking){let m=s.m,p=s.p,dd=dist(m,p);if(dd>43){s.nav-=dt;if(s.nav<=0||!s.route.length){s.route=path(s,m,p);s.nav=.47}let b=s.route[0]||p,n=turn(m,b),step=Math.min(dist(m,b),dt*(dd>130?168:151));slide(s,m,n.x*step,n.y*step);if(dist(m,b)<7)s.route.shift()}}
if(s.attached){s.spawn-=dt;if(s.spawn<=0){spawn(s);s.spawn=(s.linking?4:7)+rnd(s)*2}}
for(let d of s.drones){if(d.hp<=0)continue;d.flick=Math.max(0,d.flick-dt);if(d.stun>0){d.stun-=dt;continue}let target=s.decoy||(s.linking&&d.id%3===0?s.m:s.p);if(s.veil>0){d.fire=Math.max(d.fire,1);continue}
if(d.wind>0){d.wind-=dt;if(d.wind<=0){let n=turn(d,d.aim);s.bolts.push({x:d.x,y:d.y,dx:n.x,dy:n.y,t:2.5});d.fire=3.5+rnd(s)*2}continue}
let dd=dist(d,target),n=turn(d,target);if(dd>105||!los(s,d,target)){d.nav=(d.nav||0)-dt;if(d.nav<=0||!d.route?.length){d.route=path(s,d,target);d.nav=.45}let b=d.route[0]||target;let v=turn(d,b);if(dist(d,b)<7)d.route.shift();slide(s,d,v.x*54*dt,v.y*54*dt)}else if(dd<66){slide(s,d,-n.x*34*dt,-n.y*34*dt)}d.fire-=dt;if(d.fire<=0&&dd<310&&los(s,d,target)){d.wind=1.1;d.aim={x:target.x,y:target.y}}}
s.drones=s.drones.filter(d=>d.hp>0);for(let b of s.bolts){b.t-=dt;let from={x:b.x,y:b.y};b.x+=b.dx*183*dt;b.y+=b.dy*183*dt;if(!los(s,from,b)){b.t=0;continue}if(s.decoy&&dist(b,s.decoy)<20)b.t=0;else if(dist(b,s.p)<17){damage(s,'p');b.t=0}else if(s.attached&&dist(b,s.m)<15){damage(s,'m');b.t=0}else if(decks[s.deck].crates.some(([x,y,w,h])=>Math.abs(x-b.x)<w/2&&Math.abs(y-b.y)<h/2))b.t=0}
s.bolts=s.bolts.filter(b=>b.t>0);for(let [hx,offset] of decks[s.deck].haz){let a=scan(s,offset);if(a>.77&&a<.91){if(Math.abs(s.p.x-hx)<10)damage(s,'p');if(s.attached&&Math.abs(s.m.x-hx)<9)damage(s,'m')}}for(let f of s.fx)f.t-=dt;s.fx=s.fx.filter(f=>f.t>0);
if(s.mode==='run'&&s.linking&&!s.aux){s.relay+=dt;let base=obj(s);if(!s.auxDone&&s.relay>=base.sec*.38){let positions=[[[515,529]],[[173,335],[685,511]],[[190,523],[745,334]]], spot=positions[s.deck][s.deck===0?0:s.idx];s.aux={type:'aux',name:'Reset the backup panel',x:spot[0],y:spot[1],sec:0};say(s,'MAYA','Line cut! Reset the amber backup panel. I have to stay here.',4);return}if(s.relay>=obj(s).sec){s.linking=false;s.idx++;s.locks++;s.mhp=Math.min(9,s.mhp+1);say(s,'MAYA','Done. '+obj(s).name+'.',3);s.v++}}
}
scope.SZ={W,H,TOP,BOTTOM,heroes,decks,start,rnd,obj,goal,inside,slide,direct,los,path,dist,tick,strike,power,interaction,interact,scan,damage,spawn};if(typeof module!=='undefined')module.exports=scope.SZ;
})(typeof window==='undefined'?globalThis:window);
