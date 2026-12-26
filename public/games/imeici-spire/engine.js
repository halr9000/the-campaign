// Imeici Spire: fixed-step arcade rigid-body and constraint physics.
// Coordinates are world-space pixels; actor y is the foot position.
(function(root,factory){const api=factory();if(typeof module==='object')module.exports=api;else root.Spire=api})(globalThis,()=>{
'use strict';
const W=1170,H=650,FLOOR=558,STEP=1/60,GRAV=1770;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),lerp=(a,b,t)=>a+(b-a)*t,sign=(n)=>n<0?-1:1;
const heroes=[
 {id:'morkk',name:'Morkk',role:'Bruiser',hp:148,speed:300,damage:28,range:137,color:'#f8a75b',power:'Predator slam',desc:'Wide axe strikes. Slam the floor and launch everyone nearby.',kind:'melee',size:124},
 {id:'deech',name:'Deech',role:'Duelist',hp:118,speed:355,damage:25,range:135,color:'#ffdc38',power:'Stormblade rush',desc:'Rapid saber combos and a powerful lunging strike.',kind:'melee',size:116},
 {id:'dax',name:'Dax',role:'Marksman',hp:112,speed:333,damage:20,range:430,color:'#53dfff',power:'Holo burst',desc:'Rapid blaster shots; a holographic shockwave scatters pursuers.',kind:'rifle',size:112},
 {id:'dv-8',name:'DV-8',role:'Heavy gunner',hp:140,speed:274,damage:23,range:440,color:'#ff8d43',power:'System overload',desc:'Heavy blaster fire and a disabling electrical shockwave.',kind:'rifle',size:116},
 {id:'maurice',name:'Maurice',role:'Armortech',hp:130,speed:303,damage:31,range:315,color:'#ffb670',power:'Jetpack assault',desc:'Hand cannon recoil, rocket-assisted aerial strikes.',kind:'cannon',size:121},
 {id:'kreia',name:'Kreia',role:'Force caster',hp:106,speed:323,damage:22,range:300,color:'#db9dff',power:'Force tempest',desc:'Ranged telekinetic pulses; hurl enemies into each other.',kind:'force',size:115}
];
const stages=[
 {name:'Loading platform',level:12,tag:'WORK CREW',desc:'Break through the security cordon.',tint:'#e09a62',enemies:[['guard',500],['guard',750],['tech',935]],props:[[375,'crate'],[620,'crate'],[890,'glass']],platforms:[[272,425,410],[810,425,940],[405,300,560]]},
 {name:'Crystalline overlook',level:47,tag:'SECURITY CHECK',desc:'Clear the inspection deck.',tint:'#6cb9df',enemies:[['guard',420],['rifle',820,420],['guard',810],['tech',1010]],props:[[310,'glass'],[600,'crate'],[917,'glass']],platforms:[[212,425,390],[735,420,905],[565,288,760]]},
 {name:'Engineering lab',level:93,tag:'RESTRICTED',desc:'Recover the engineering data.',tint:'#87e5bb',enemies:[['tech',380],['rifle',650,435],['guard',740],['guard',990],['rifle',1000,420]],props:[[270,'console'],[520,'glass'],[812,'console'],[940,'crate']],platforms:[[220,420,380],[550,435,740],[886,420,1040],[365,290,535]]},
 {name:'Inquisitorium',level:157,tag:'LOCKDOWN',desc:'Get past the security commander.',tint:'#e06f88',enemies:[['guard',365],['rifle',830,430],['tech',790],['elite',970]],props:[[280,'crate'],[665,'glass'],[880,'console']],platforms:[[250,418,430],[786,430,966],[435,280,600]]},
 {name:'Rooftop extraction',level:200,tag:'EXTRACTION',desc:'Hold the landing zone and escape.',tint:'#c5a5ed',enemies:[['guard',400],['rifle',820,417],['guard',710],['elite',940],['tech',1040]],props:[[315,'crate'],[635,'crate'],[845,'glass']],platforms:[[225,430,385],[743,417,940],[385,295,570]]}
];
const reserves=[
 [['guard',1040],['tech',920],['guard',125]],
 [['rifle',1035],['guard',150],['tech',260],['guard',900]],
 [['guard',1050],['tech',150],['rifle',825],['rifle',210]],
 [['elite',1050],['guard',125],['tech',225],['rifle',810]],
 [['elite',1010],['guard',125],['tech',260],['rifle',860],['guard',700]]
];
const gaps={2:[497,582],3:[590,684],4:[610,715]};
const types={guard:{hp:68,speed:169,damage:14,range:65,wind:.35,cd:.76},tech:{hp:54,speed:218,damage:12,range:66,wind:.26,cd:.61},rifle:{hp:58,speed:130,damage:12,range:415,wind:.43,cd:1.06},elite:{hp:205,speed:170,damage:24,range:94,wind:.44,cd:.93}};
// A supply cache always offers a technique, a piece of gear and a wildcard.
// Gear occupies one slot per class. Techniques stay with the hero all run.
const ranks=['Common','Uncommon','Rare','Prototype'],inks=['#c5d1db','#75dca7','#70cafa','#e7a0ff'];
const kit=[
 ['impact','Impact drive','Technique',0,'Add 35% knockback to attacks.'],
 ['tempo','Quick hands','Technique',0,'Attacks recover about 14% sooner. Move 10% faster.'],
 ['launch','Gravity shear','Technique',0,'Jump about 24% higher; launch enemies upward 22% faster.'],
 ['armor','Armor patch','Supply',0,'Restore 32 health and gain 20 maximum health.'],
 ['edge','Precision tuning','Technique',1,'Deal 25% more damage with your regular strikes.'],
 ['surge','Power reservoir','Rig',1,'Special cooldown -30%; special damage +12.'],
 ['boots','Breach boots','Rig',0,'Dodge through enemies to deal 24 damage and launch them.'],
 ['lining','Shock lining','Rig',0,'Absorb one hit. The lining recharges after eight seconds.'],
 ['siphon','Salvage tap','Tool',0,'Breaking a fresh crate, console or pane restores 6 health.'],
 ['collision','Pinball coil','Tool',1,'Body collisions deal 18 extra damage. Fast wall impacts deal 14.'],
 ['shock','Aftershock','Technique',1,'Land after a high jump to blast nearby enemies for 23 damage.'],
 ['rally','Second wind','Technique',1,'Every third knockout restores 10 health and refreshes your dodge.'],
 ['chain','Arc relay','Tool',2,'A finisher jumps to one nearby enemy for 24 damage.'],
 ['tractor','Gravity well','Rig',2,'Dodge to pull nearby enemies toward you and deal 7 damage.'],
 ['glass','Splinter charge','Tool',1,'Breaking scenery blasts nearby enemies for 18 damage.'],
 ['rebound','Return pulse','Technique',2,'Dodge through enemy fire to reflect a 32-damage shot.'],
 ['echo','Echo chamber','Tool',3,'Each special triggers a delayed 28-damage blast at your starting position.'],
 ['clutch','Failsafe','Rig',3,'Survive one lethal hit per floor with 35 health and a shockwave.'],
 ['surplus','Trauma pack','Supply',0,'Immediately heal 55 health and recharge your special.']
];
Object.assign(types,{
 shield:{hp:80,speed:132,damage:13,range:80,wind:.53,cd:1.33},jet:{hp:54,speed:167,damage:13,range:325,wind:.74,cd:2.8},warden:{hp:84,speed:116,damage:12,range:365,wind:1.0,cd:2.7}
});
stages[1].enemies[2][0]='shield';stages[2].enemies[0][0]='warden';stages[2].enemies[3][0]='shield';stages[3].enemies[2][0]='jet';stages[4].enemies[0][0]='shield';stages[4].enemies[4][0]='jet';
reserves[0][1][0]='shield';reserves[1][1][0]='jet';reserves[2][1][0]='warden';reserves[2][0][0]='shield';reserves[3][1][0]='jet';reserves[3][2][0]='warden';reserves[4][2][0]='warden';reserves[4][4][0]='jet';
const upgrades=kit.map(([id,name,group,tier,desc])=>({id,name,group,tier,rarity:ranks[tier],color:inks[tier],desc}));
const byId=Object.fromEntries(upgrades.map(a=>[a.id,a]));
const has=(s,id)=>s.upgrades[id]>0;
function cacheOffers(s){
 const roll=()=>{s.supplySeed=(Math.imul(1664525,s.supplySeed)+1013904223)>>>0;return s.supplySeed/4294967296};
 const fresh=upgrades.filter(a=>!has(s,a.id)&&(!s.seenLast.includes(a.id)||a.group==='Supply')&&(a.id!=='surplus'||s.p.hp<s.p.maxHp*.8));
 const picks=[],eligible=x=>!picks.some(a=>a.id===x.id);
 function draw(pool){const chances=[[12,6,2,.45],[9,7,4,1],[5,7,6,2],[2,6,8,4]][Math.min(3,s.stage)];
 const weight=a=>chances[a.tier]*(s.seen[a.id]?0.20:1);const total=pool.reduce((v,a)=>v+weight(a),0);let n=roll()*total;
 for(const a of pool){n-=weight(a);if(n<=0)return a}return pool[pool.length-1]}
 function pick(f){let pool=fresh.filter(a=>eligible(a)&&f(a));if(!pool.length)pool=upgrades.filter(a=>eligible(a)&&!has(s,a.id)&&f(a));if(pool.length)picks.push(draw(pool))}
 pick(a=>a.group==='Technique');pick(a=>a.group==='Tool'||a.group==='Rig');
 // The final cache guarantees a genuinely rare option, not merely a new border.
 if(s.stage>=2&&!picks.some(a=>a.tier>=2))pick(a=>a.tier>=2);else pick(a=>true);
 s.seenLast=picks.map(a=>a.id);for(const id of s.seenLast)s.seen[id]=true;
 return picks;
}
function wavePulse(s,x,y,r,dmg,force,color){
 fx(s,x,y-35,color,18,270);emit(s,'pulse',{x,y:y-35,r,color});
 for(const e of s.enemies)if(e.hp>0&&Math.abs(e.x-x)<r&&Math.abs(e.y-y)<105)hurt(s,e,dmg,force,210,sign(e.x-x||1),'proc');
}
function rng(s){s.seed=(1664525*s.seed+1013904223)>>>0;return s.seed/4294967296}
function emit(s,k,opts={}){s.events.push({k,...opts});}
function newState(heroId='morkk',seed=1234){
 const h=heroes.find(x=>x.id===heroId)||heroes[0];
 const s={hero:h,seed:seed>>>0,stage:0,time:0,stageTime:0,mode:'run',p:{x:115,y:FLOOR,vx:0,vy:0,dir:1,hp:h.hp,maxHp:h.hp,ground:true,inv:0,atk:0,dash:0,dashCd:0,specialCd:0,chain:0,chainTimer:0,attackAnim:0,jumpHold:0,jumps:0},enemies:[],props:[],shots:[],ragdolls:[],debris:[],particles:[],events:[],score:0,ko:0,combo:0,comboTimer:0,bestCombo:0,broken:0,clear:false,upgrades:Object.fromEntries(kit.map(a=>[a[0],0])),supplySeed:((seed>>>0)^0x3cab8d21)>>>0,seen:{},seenLast:[],gear:{Rig:null,Tool:null},picked:[],delays:[],choice:[],nextId:0,hitstop:0,shake:0,transition:0,prev:{},toast:'',toastTime:0,quality:0};
 loadStage(s,0);return s;
}
function spawn(s,list){
 return list.map(([type,x,y=FLOOR],j)=>({id:++s.nextId,type,x,y,vx:0,vy:0,dir:-1,ground:true,hp:types[type].hp+(s.stage>2&&type==='guard'?8:0),maxHp:types[type].hp+(s.stage>2&&type==='guard'?8:0),stun:0,cd:.5+j*.15,wind:0,flash:0,angle:0,impact:0,active:false,arrival:.38+j*.08}))
}
function loadStage(s,i){
 s.stage=i;s.stageTime=0;s.clear=false;s.mode='run';s.wave=0;s.reinforce=0;s.enemies=spawn(s,stages[i].enemies);
 s.delays=[];s.p.clutchUsed=false;s.p.shockArmed=false;s.p.airTop=FLOOR;s.p.dashHits=[];s.props=stages[i].props.map(([x,type])=>({x,y:FLOOR,w:type==='glass'?26:type==='console'?65:54,h:type==='glass'?145:type==='console'?64:49,type,hp:type==='glass'?12:24,broken:false}));
 s.shots=[];s.ragdolls=[];s.debris=[];s.particles=[];s.hitstop=0;s.shake=0;s.transition=0;Object.assign(s.p,{x:110,y:FLOOR,vx:0,vy:0,ground:true,atk:0,dash:0,inv:1.2,attackAnim:0,jumps:0,chain:0,chainTimer:0,shield:100,shieldBroken:0,shieldDelay:0,shieldLock:false,fastFalling:false,crouch:false,blocking:false,grabAnim:0,charge:0,charging:false,attackDir:'neutral',attackAir:false,attackType:'normal',drop:0,speedStun:0});s.p.hp=Math.min(s.p.maxHp,s.p.hp+8);s.toast=stages[i].name;s.toastTime=1.7;emit(s,'floor',{stage:i});
}
function toast(s,t){s.toast=t;s.toastTime=1.15}
function fx(s,x,y,color,count=10,power=150){for(let i=0;i<count;i++){const a=rng(s)*Math.PI*2,sp=power*(.25+rng(s)*.75),life=.15+rng(s)*.45;s.particles.push({x,y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-45,life,max:life,color,sz:2+rng(s)*5})}if(s.particles.length>260)s.particles.splice(0,s.particles.length-260)}
function damageProp(s,o,amount,dir){
 if(o.broken)return;o.hp-=amount;if(o.hp>0)return;
 o.broken=true;if(has(s,'siphon'))s.p.hp=Math.min(s.p.maxHp,s.p.hp+6);if(has(s,'glass'))wavePulse(s,o.x,o.y,135,18,360,'#96ffea');s.broken++;s.score+=40;const c=o.type==='glass'?'#8eeaff':o.type==='console'?'#83ffd2':'#c0986f';fx(s,o.x,o.y-o.h/2,c,20,380);
 for(let i=0;i<7;i++)s.debris.push({x:o.x+(rng(s)-.5)*o.w,y:o.y-rng(s)*o.h,vx:dir*(90+rng(s)*310)+(rng(s)-.5)*150,vy:-100-rng(s)*340,a:rng(s)*5,va:(rng(s)-.5)*14,life:1.8+rng(s)*1.2,c,w:5+rng(s)*13,h:4+rng(s)*14});
 s.shake=Math.max(s.shake,6);emit(s,'break',{type:o.type});
}
function makeRagdoll(s,e,dir,force){
 // Ten Verlet joints with rest-length constraints: head, shoulders, hips, elbows, hands, knees and feet.
 const x=e.x,y=e.y,scale=e.type==='elite'?1.14:1;
 const local=[[0,-84],[0,-65],[0,-39],[-19,-52],[-30,-33],[19,-52],[30,-33],[-13,-19],[-17,0],[13,-19],[17,0]];
 const nodes=local.map(([dx,dy],i)=>{const xx=x+dx*scale,yy=y+dy*scale;return{x:xx,y:yy,px:xx-dir*force/60+(i%2===0?2:-2),py:yy+Math.min(16,force/72)}});
 const edges=[[0,1],[1,2],[1,3],[3,4],[1,5],[5,6],[2,7],[7,8],[2,9],[9,10],[3,5],[7,9]].map(([a,b])=>({a,b,len:Math.hypot(nodes[a].x-nodes[b].x,nodes[a].y-nodes[b].y)}));
 s.ragdolls.push({nodes,edges,type:e.type,life:2.7,scale,hit:new Set(),age:0});if(s.ragdolls.length>12)s.ragdolls.shift();
}
function hurt(s,e,damage,force,launch,dir,kind='hit'){
 if(e.hp<=0)return;
 if(e.type==='jet'&&e.flight){e.flight=null;e.cd=1.4}if(e.wind>0)e.cd=Math.max(e.cd,.45);
 if(e.type==='shield'&&e.dir===-dir&&kind==='hit'&&force<625&&e.stun<=0&&Math.abs(s.p.y-e.y)<45){damage*=.30;force*=.23;launch*=.12;fx(s,e.x+e.dir*27,e.y-45,'#76effe',5,110);emit(s,'block',{x:e.x,y:e.y-70})}
 if(kind==='chain'&&has(s,'collision'))damage+=18;
 if(e.type==='elite'&&force<520&&kind!=='power'){damage*=.82;force*=.45;launch*=.25}
 const vulnerability=1+.25*(1-clamp(e.hp/e.maxHp,0,1));force*=vulnerability;launch*=vulnerability;
 e.hp-=damage;e.vx=dir*force;e.vy=-launch;e.ground=false;e.stun=e.type==='elite'&&force<350?.12:.23+Math.min(.52,force/1600);e.flash=.11;if(force>300||e.type!=='elite')e.wind=0;e.impact=.55;
 s.combo++;s.comboTimer=2.3;s.bestCombo=Math.max(s.bestCombo,s.combo);s.score+=Math.ceil(damage*2*(1+Math.min(s.combo,15)*.025));s.shake=Math.max(s.shake,Math.min(12,force/75));s.hitstop=Math.max(s.hitstop,kind==='power'?.075:.035);
 fx(s,e.x,e.y-48,s.hero.color,kind==='power'?20:10,force*.7);emit(s,'hit',{x:e.x,y:e.y-45,damage,kind});
 if(e.hp<=0){s.ko++;s.score+=160;makeRagdoll(s,e,dir,Math.max(force,470));emit(s,'ko',{type:e.type});if(has(s,'rally')&&s.ko%3===0){s.p.hp=Math.min(s.p.maxHp,s.p.hp+10);s.p.dashCd=0}if(s.ko%5===0)s.p.hp=Math.min(s.p.maxHp,s.p.hp+4)}
}
function enemyHit(s,e,amount,dir,launch=180,bypass=false){
 const p=s.p;if(p.inv>0||p.dash>0||p.hp<=0)return;
 if(p.blocking&&!bypass){
 p.shield=Math.max(0,p.shield-amount*2.0);p.shieldDelay=.70;p.vx=dir*85;p.inv=.15;fx(s,p.x,p.y-36,'#8de7ff',10,180);emit(s,'block',{x:p.x,y:p.y-70,player:true,amount});if(p.shield<=0)breakShield(s);return}
 p.charge=0;p.charging=false;p.blocking=false;
 if(has(s,'lining')&&!p.liningCd){p.liningCd=8;p.inv=.55;fx(s,p.x,p.y-45,'#96ffea',16,200);emit(s,'absorb');return}if(has(s,'clutch')&&!p.clutchUsed&&amount>=p.hp){p.clutchUsed=true;p.hp=35;p.inv=1.8;wavePulse(s,p.x,p.y,230,20,580,'#e7a0ff');return}p.hp=Math.max(0,p.hp-amount);p.inv=.72;p.vx=dir*(390+220*(1-p.hp/p.maxHp));p.speedStun=.22;p.vy=-launch*(1+.30*(1-p.hp/p.maxHp));p.ground=false;s.combo=0;s.comboTimer=0;s.shake=9;fx(s,p.x,p.y-45,'#ff526e',12,220);emit(s,'hurt',{amount});
 if(!p.hp){s.mode='lost';emit(s,'lost')}
}
function fire(s,x,y,dir,speed,damage,owner,kind,range,force,launch){
 s.shots.push({x,y,vx:dir*speed,vy:0,dir,damage,owner,kind,life:range/speed,force,launch,px:x});emit(s,'shot',{kind,owner})
}
function arc(s,e){if(!has(s,'chain'))return;const n=s.enemies.filter(o=>o!==e&&o.hp>0&&Math.hypot(o.x-e.x,o.y-e.y)<240).sort((a,b)=>Math.hypot(a.x-e.x,a.y-e.y)-Math.hypot(b.x-e.x,b.y-e.y))[0];if(n){emit(s,'arc',{x:e.x,y:e.y-55,x2:n.x,y2:n.y-55});hurt(s,n,24,340,145,sign(n.x-e.x),'proc')}}
function breakShield(s){const p=s.p;p.shield=0;p.shieldLock=true;p.shieldBroken=1.15;p.shieldDelay=1.15;p.blocking=false;p.atk=Math.max(p.atk,1.15);emit(s,'shieldBreak',{x:p.x,y:p.y-55});toast(s,'SHIELD BROKEN');fx(s,p.x,p.y-45,'#92d8ff',26,250)}
function attackDirection(x,y){return y<-.5?'up':y>.5?'down':Math.abs(x)>.5?'side':'neutral'}
function hitDirection(s,e,mode,baseDir,force){return mode==='up'?sign(e.x-s.p.x||baseDir):mode==='down'?sign(e.x-s.p.x||baseDir):baseDir}
function attack(s,heavy=false,mode='neutral',charge=0){
 const p=s.p,h=s.hero;if(p.atk>0||p.dash>0||p.blocking||p.shieldBroken>0||s.mode!=='run')return false;
 if(p.chainTimer<=0)p.chain=0;
 const chain=p.chain%3;p.chain=(chain+1)%3;p.chainTimer=.93;
 const finisher=chain===2||heavy;
 const tempo=1+s.upgrades.tempo*.16;
 p.attackDir=mode;p.attackAir=!p.ground;
 p.atk=(heavy?.54:(h.kind==='cannon'?.39:h.kind==='melee'?.30:.24))/tempo+(finisher?.075:0);p.attackAnim=p.atk;p.attackMax=p.atk;p.finisher=finisher;p.attackType=heavy?'heavy':'normal';
 let d=h.damage*(1+s.upgrades.edge*.25)*(finisher?1.55:1),force=(finisher?740:330)*(1+s.upgrades.impact*.35),launch=(finisher?410:155)*(1+s.upgrades.launch*.22);
 if(heavy){d*=1.18+charge*.88;force*=1.18+charge*.52;launch*=1.15+charge*.35;emit(s,'heavy',{direction:mode,charge});toast(s,mode==='up'?'UP SMASH':mode==='down'?'DOWN SMASH':'FORWARD SMASH')}
 if(p.attackAir){d*=1.08;force*=1.05}
 if(mode==='up'||mode==='down'){
 const up=mode==='up',reach=({melee:126,force:186,rifle:160,cannon:153})[h.kind]+(heavy?56:0);
 for(const e of s.enemies){if(e.hp<=0)continue;const dx=e.x-p.x,dy=e.y-p.y;
 if(Math.abs(dx)<(up?reach*.70:reach)&& (up?dy<40&&dy>-(p.attackAir?260:220):dy>-(p.attackAir?45:90)&&dy<(p.attackAir?210:60))){hurt(s,e,d*(up?.94:.80),force*(up?.34:1.15),launch*(up?2.1:p.attackAir?.70:.30),sign(dx||p.dir),heavy?'heavy':'hit');if(finisher)arc(s,e);}}
 if(mode==='down'){for(const o of s.props)if(!o.broken&&Math.abs(o.x-p.x)<reach&&Math.abs(p.y-o.y)<210)damageProp(s,o,d,sign(o.x-p.x));if(p.attackAir)p.vy=Math.max(p.vy,680)}
 if(mode==='up'&&p.attackAir)p.vy=Math.min(p.vy,-160);
 emit(s,'swing',{finisher,direction:mode,air:p.attackAir});fx(s,p.x,p.y-(up?97:21),h.color,8,210);return true;
 }
 if(mode==='side'){force*=1.17;d*=.91}
 if(h.kind==='melee'){
   p.vx+=p.dir*(finisher?210:110);let hit=0;
   for(const e of s.enemies){if(e.hp>0&&Math.abs(e.y-p.y)<100&&((e.x-p.x)*p.dir>=-34)&&Math.abs(e.x-p.x)<h.range+(finisher?24:0)+(mode==='side'?30:0)+(heavy?29:0)){hurt(s,e,d,force,launch,p.dir);if(finisher&&!hit)arc(s,e);hit++}}
   for(const o of s.props)if(!o.broken&&Math.abs(o.x-p.x)<h.range+30&&(o.x-p.x)*p.dir>-20&&p.y>o.y-o.h-70)damageProp(s,o,d,p.dir);
   emit(s,'swing',{finisher,direction:mode,air:p.attackAir});if(hit&&finisher)toast(s,'FINISHER');
 }else{
   const range=h.range+(finisher?65:0)+(mode==='side'?80:0)+(heavy?70:0),kind=h.kind==='force'?'force':h.kind==='cannon'?'cannon':'bolt';
   fire(s,p.x+p.dir*49,p.y-69,p.dir,h.kind==='force'?780:1250,d,'player',kind,range,force*(h.kind==='cannon'?1.23:1),launch);
   s.shots[s.shots.length-1].finisher=finisher;if(h.kind==='cannon')p.vx-=p.dir*85;
 }
 return true;
}
function grab(s,mode){
 const p=s.p;if(p.atk>0||p.dash>0||p.blocking||p.shieldBroken>0||!p.ground)return false;
 const e=s.enemies.filter(e=>e.hp>0&&Math.abs(e.y-p.y)<74&&Math.abs(e.x-p.x)<87&&(e.x-p.x)*p.dir>-28).sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0];
 p.grabAnim=.44;p.attackType='grab';p.attackDir=mode;p.attackAir=false;p.atk=.52;p.attackAnim=.44;p.attackMax=.44;p.chain=0;
 if(!e){emit(s,'grab',{miss:true,x:p.x,y:p.y-48});return true}
 const dx=e.x-p.x,dir=sign(dx||p.dir);hurt(s,e,24,mode==='up'?240:mode==='down'?550:910,mode==='up'?810:mode==='down'?120:375,dir,'throw');emit(s,'grab',{x:e.x,y:e.y-45,direction:mode});toast(s,mode==='up'?'UP THROW':mode==='down'?'DOWN THROW':'THROW');return true;
}
function special(s,mode='neutral'){
 const p=s.p,h=s.hero;if(s.mode!=='run'||p.specialCd>0||p.blocking||p.shieldBroken>0)return false;
 p.specialCd=(h.id==='morkk'?6.2:5.7)*Math.pow(.70,s.upgrades.surge);p.attackAnim=.57;p.attackMax=.57;p.attackType='power';p.attackDir=mode;p.attackAir=!p.ground;p.charging=false;p.charge=0;p.atk=.36;p.inv=.46;
 if(has(s,'echo'))s.delays.push({x:p.x,y:p.y,t:.42});const damage=36+s.upgrades.surge*12+8*s.upgrades.edge;
 let radius=h.id==='kreia'?350:h.id==='dv-8'?255:h.id==='morkk'?225:h.id==='deech'?238:h.id==='maurice'?245:265;
 if(h.id==='deech'&&(mode==='neutral'||mode==='side')){p.vx=p.dir*710;p.dash=.19}
 if(h.id==='maurice'&&mode!=='down'){p.vy=-700;p.ground=false;p.jumps=1}
 if(h.id==='morkk'&&!p.ground&&mode!=='up'){p.vy=850}
 if(mode==='up'){p.vy=-720*(h.id==='maurice'?1.18:1);p.jumps=2;p.ground=false;radius*=.79}
 if(mode==='down'){p.vx*=.35;if(!p.ground)p.vy=980;radius*=.86}
 if(mode==='side'){p.vx+=p.dir*360;radius*=1.18}

 for(const e of s.enemies){if(e.hp<=0)continue;let dx=e.x-p.x,dy=e.y-p.y;if(Math.abs(dx)<radius&&(mode==='up'?dy<35&&dy>-270:mode==='down'?dy>-80&&dy<225:Math.abs(dy)<176)&&(mode==='side'||h.id==='deech'&&mode==='neutral'?dx*p.dir>=-50:true)){hurt(s,e,damage*(mode==='side'?1.12:mode==='down'?1.17:1),(850+(h.id==='kreia'?180:0))*(1+s.upgrades.impact*.35)*(mode==='up'?.38:1),470*(1+s.upgrades.launch*.22)*(mode==='up'?1.75:mode==='down'?.50:1),sign(dx||p.dir),'power');if(h.id==='dv-8')e.stun=1.35}}
 for(const o of s.props)if(!o.broken&&Math.abs(o.x-p.x)<radius)damageProp(s,o,60,sign(o.x-p.x));fx(s,p.x,p.y-45,h.color,30,500);s.shake=15;toast(s,h.power.toUpperCase());emit(s,'power',{id:h.id});return true;
}
function physics(s,b,dt,isPlayer=false){
 const old=b.y;b.vy+=GRAV*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.ground=false;
 const margin=isPlayer?32:24;
 if(b.x<margin||b.x>W-margin){const speed=Math.abs(b.vx);b.x=clamp(b.x,margin,W-margin);if(!isPlayer&&speed>470&&b.impact>0){b.vx=-b.vx*.42;b.vy=Math.min(-145,b.vy);b.stun=.52;fx(s,b.x,b.y-45,'#ffd0ac',12,240);s.score+=50;if(has(s,'collision'))hurt(s,b,14,360,150,sign(b.vx),'proc');emit(s,'wall')}else b.vx=0;}
 let ground=FLOOR;const gap=gaps[s.stage];
 if(gap&&b.x>gap[0]&&b.x<gap[1])ground=Infinity;
 if(b.vy>=0){for(const [x1,y,x2] of stages[s.stage].platforms)if(b.x>x1&&b.x<x2&&old<=y+8&&b.y>=y)ground=Math.min(ground,y);
 if(b.y>=ground){b.y=ground;b.vy=0;b.ground=true;if(isPlayer)b.jumps=0;}}
 // Worker-protection tractor fields catch falls below an unfinished deck.
 if(b.y>FLOOR+43){const cx=gap?(gap[0]+gap[1])/2:b.x;const dir=sign(b.vx||b.x-cx||1);b.y=FLOOR+29;b.vy=-810;b.vx=dir*205;if(gap)b.x=clamp(b.x+(dir*31),gap[0]-5,gap[1]+5);if(isPlayer){b.inv=.60;b.jumps=0;toast(s,'SAFETY FIELD')}else b.stun=.25;fx(s,b.x,b.y-10,'#7deaff',14,255);emit(s,'beam',{x:b.x,y:b.y})}
 if(b.y<-120){b.y=-120;b.vy=50}
}
function updateEnemy(s,e,dt){
 if(e.hp<=0)return;const p=s.p,t=types[e.type],dx=p.x-e.x,dy=p.y-e.y,dist=Math.abs(dx);e.arrival=Math.max(0,e.arrival-dt);e.active=e.active||s.stageTime>1.0||dist<500;
 e.flash=Math.max(0,e.flash-dt);e.impact=Math.max(0,e.impact-dt);e.cd=Math.max(0,e.cd-dt);e.stun=Math.max(0,e.stun-dt);
 if(e.stun>0){e.vx*=Math.pow(.26,dt);physics(s,e,dt);return}
 if(!e.active||e.arrival>0){physics(s,e,dt);return}
 if(e.flight){const f=e.flight;f.t+=dt;const a=Math.min(1,f.t/.72);e.x=lerp(f.x,f.tx,a);e.y=lerp(f.y,f.ty,a)-Math.sin(a*Math.PI)*104;e.ground=false;
 if(a>=1){e.flight=null;e.y=f.ty;e.vx=0;e.vy=0;e.stun=.42;e.cd=t.cd;emit(s,'pulse',{x:e.x,y:e.y-8,r:81,color:'#ffaa66'});if(Math.abs(p.x-e.x)<81&&Math.abs(p.y-e.y)<55)enemyHit(s,e,t.damage,sign(p.x-e.x),280)}return}
 if(e.wind>0){e.wind-=dt;e.vx*=Math.pow(.006,dt);if(e.wind<=0){if(e.type==='jet'){e.flight={x:e.x,y:e.y,tx:e.lockX,ty:e.lockY,t:0}}
 else if(e.type==='warden'){fire(s,e.x+30,e.y-11,1,285,t.damage,'enemy','wave',385,0,0);fire(s,e.x-30,e.y-11,-1,285,t.damage,'enemy','wave',385,0,0)}
 else if(e.type==='rifle'){fire(s,e.x+e.dir*32,e.y-53,e.dir,740,t.damage,'enemy','red',650,0,0)}else if(dist<t.range+26&&Math.abs(dy)<72&&(dx*e.dir>=-25)){enemyHit(s,e,t.damage,e.dir,e.type==='elite'?330:150,!!e.grabbing)}e.cd=t.cd;emit(s,'enemyAttack',{type:e.type});}physics(s,e,dt);return}
 e.dir=sign(dx);const reach=e.type==='rifle'?t.range-90:t.range-10;
 let move=dist>reach?e.dir:0;if(e.type==='rifle'&&dist<115)move=-e.dir;
 if(dy>85&&e.ground){const pl=stages[s.stage].platforms.find(([l,y,r])=>Math.abs(e.y-y)<5&&e.x>l&&e.x<r);if(pl)move=Math.abs(e.x-pl[0])<Math.abs(e.x-pl[2])?-1:1}
 for(const other of s.enemies){if(other!==e&&other.hp>0&&Math.abs(other.y-e.y)<38&&Math.abs(other.x-e.x)<42)move+=sign(e.x-other.x)*.43}
 e.vx=lerp(e.vx,clamp(move,-1,1)*t.speed,.19);
 if(p.y<e.y-55&&e.ground&&dist<245&&e.cd<.45){e.vy=-775;e.ground=false;e.cd=.55}
 if(dist<t.range&&Math.abs(dy)<86&&e.cd<=0){e.grabbing=e.type==='elite'&&p.blocking&&dist<100;e.wind=e.grabbing?.66:t.wind;e.windTotal=e.wind;e.vx*=.2;
 if(e.type==='jet'){const walls=stages[s.stage].platforms.filter(([l,y,r])=>p.x>l&&p.x<r&&y>=p.y-5).map(a=>a[1]);e.lockX=clamp(p.x,35,W-35);e.lockY=Math.min(FLOOR,...walls)}emit(s,'telegraph',{type:e.type,grab:!!e.grabbing})}
 physics(s,e,dt);
}
function updateShots(s,dt){
 for(const b of s.shots){if(b.life<=0)continue;b.px=b.x;b.x+=b.vx*dt;b.life-=dt;
  const crossed=x=>x>=Math.min(b.px,b.x)-18&&x<=Math.max(b.px,b.x)+18;
  if(b.owner==='player'){
   const candidates=s.enemies.filter(e=>e.hp>0&&crossed(e.x)&&b.y>e.y-110&&b.y<e.y+12).sort((a,c)=>Math.abs(a.x-b.px)-Math.abs(c.x-b.px));
   const target=candidates[0];const prop=s.props.filter(o=>!o.broken&&crossed(o.x)&&b.y>o.y-o.h&&b.y<o.y).sort((a,c)=>Math.abs(a.x-b.px)-Math.abs(c.x-b.px))[0];
   if(prop&&(!target||Math.abs(prop.x-b.px)<Math.abs(target.x-b.px))){damageProp(s,prop,b.damage,b.dir);if(b.kind!=='force')b.life=0}
   else if(target){hurt(s,target,b.damage,b.force,b.launch,b.dir);if(b.finisher)arc(s,target);b.life=0;}
  }else if(crossed(s.p.x)&&b.y>s.p.y-(s.p.crouch?42:95)&&b.y<s.p.y+10){if(has(s,'rebound')&&s.p.dash>0){b.owner='player';b.dir*=-1;b.vx*=-1;b.damage=32;b.force=560;b.launch=185;b.life=.75;b.x=s.p.x+b.dir*23;b.kind='reflected';emit(s,'reflect')}else{enemyHit(s,{x:b.x},b.damage,b.dir,110);b.life=0}}
  if(b.x<0||b.x>W)b.life=0;
 }s.shots=s.shots.filter(x=>x.life>0)
}
function updateRagdolls(s,dt){
 for(const r of s.ragdolls){r.life-=dt;r.age+=dt;for(const n of r.nodes){let vx=(n.x-n.px)*.993,vy=(n.y-n.py)*.993;n.px=n.x;n.py=n.y;n.x+=vx;n.y+=vy+GRAV*dt*dt}
 for(let k=0;k<6;k++){for(const {a,b,len} of r.edges){let n=r.nodes[a],m=r.nodes[b],dx=m.x-n.x,dy=m.y-n.y,l=Math.hypot(dx,dy)||1,d=(l-len)/l*.5;n.x+=dx*d;n.y+=dy*d;m.x-=dx*d;m.y-=dy*d}for(const n of r.nodes){if(n.y>FLOOR-3){n.y=FLOOR-3;n.px=lerp(n.px,n.x,.14);n.py=n.y+Math.min(5,Math.abs(n.y-n.py)*.24)}if(n.x<5||n.x>W-5){n.x=clamp(n.x,5,W-5);n.px=n.x+(n.x-n.px)*.43}}}
 const n=r.nodes[1],speed=Math.abs(n.x-n.px)/dt;
 if(r.age<.9&&speed>170){
  for(const o of s.props)if(!o.broken&&Math.abs(n.x-o.x)<o.w*.5+22&&n.y>o.y-o.h-10&&n.y<o.y)damageProp(s,o,35,sign(n.x-n.px));
  for(const e of s.enemies)if(e.hp>0&&!r.hit.has(e.id)&&Math.abs(e.x-n.x)<45&&Math.abs(e.y-55-n.y)<54){r.hit.add(e.id);hurt(s,e,13,390,215,sign(n.x-n.px),'chain');s.score+=75;toast(s,'CHAIN REACTION')}
 }
 }s.ragdolls=s.ragdolls.filter(r=>r.life>0)
}
function updateEffects(s,dt){
 s.shake*=Math.pow(.035,dt);s.toastTime=Math.max(0,s.toastTime-dt);
 for(const f of s.particles){f.life-=dt;f.x+=f.vx*dt;f.y+=f.vy*dt;f.vy+=GRAV*.45*dt}
 for(const d of s.debris){d.life-=dt;d.x+=d.vx*dt;d.y+=d.vy*dt;d.a+=d.va*dt;d.vy+=GRAV*dt;if(d.y>FLOOR-4){d.y=FLOOR-4;d.vy*=-.28;d.vx*=.78;d.va*=.7}}
 s.particles=s.particles.filter(f=>f.life>0);s.debris=s.debris.filter(d=>d.life>0).slice(-100);
}
function choose(s,id){
 if(s.mode!=='upgrade'||!s.choice.some(x=>x.id===id))return false;
 const item=byId[id],slot=item.group;if(slot==='Rig'||slot==='Tool'){if(s.gear[slot])s.upgrades[s.gear[slot]]=0;s.gear[slot]=id}
 s.upgrades[id]++;s.picked.push(id);
 if(id==='armor'){s.p.maxHp+=20;s.p.hp=Math.min(s.p.maxHp,s.p.hp+32)}else if(id==='surplus'){s.p.hp=Math.min(s.p.maxHp,s.p.hp+55);s.p.specialCd=0}else s.p.hp=Math.min(s.p.maxHp,s.p.hp+8);
 s.mode='lift';s.transition=1.05;emit(s,'lift',{id});return true;
}
function openLift(s){s.mode='upgrade';s.choice=cacheOffers(s);emit(s,'upgrade')}
function tick(s,dt=STEP,input={}){
 dt=clamp(dt,0,.034);s.time+=dt;if(s.mode==='lift'){s.transition-=dt;updateEffects(s,dt);if(s.transition<=0)loadStage(s,s.stage+1);return}
 if(s.mode!=='run')return;
 if(s.hitstop>0){s.hitstop=Math.max(0,s.hitstop-dt);updateEffects(s,dt*.25);return}
 s.stageTime+=dt;const p=s.p,h=s.hero;p.liningCd=Math.max(0,(p.liningCd||0)-dt);
 for(const d of s.delays){d.t-=dt;if(d.t<=0)wavePulse(s,d.x,d.y,235,28,570,'#e7a0ff')}s.delays=s.delays.filter(d=>d.t>0);
 for(const k of ['inv','atk','dash','dashCd','specialCd','chainTimer','attackAnim','shieldBroken','shieldDelay','grabAnim','drop','speedStun'])p[k]=Math.max(0,p[k]-dt);
 s.comboTimer=Math.max(0,s.comboTimer-dt);if(!s.comboTimer)s.combo=0;
 const x=clamp(input.x||0,-1,1),y=clamp(input.y||0,-1,1),ax=clamp(input.aimX||0,-1,1),ay=clamp(input.aimY||0,-1,1),aimed=Math.hypot(ax,ay)>.5,dir=attackDirection(aimed?ax:x,aimed?ay:y);
 const roll=input.block&&Math.abs(x)>.55&&(!s.prev.block||Math.abs(s.prev.x||0)<=.55||sign(x)!==sign(s.prev.x||0));
 const blocked=p.shieldBroken>0;if(!input.block&&!blocked)p.shieldLock=false;
 p.blocking=!!input.block&&p.ground&&!p.shieldLock&&!blocked&&p.atk<=0&&p.dash<=0&&!p.charging&&p.shield>0;
 p.crouch=p.ground&&y>.5&&!p.blocking&&p.dash<=0&&!blocked&&!p.charging;
 if(p.blocking){p.shield=Math.max(0,p.shield-17*dt);p.shieldDelay=.70;if(!p.shield)breakShield(s)}
 else if(!p.shieldDelay&&!p.shieldBroken)p.shield=Math.min(100,p.shield+30*dt);if(!p.shieldBroken&&p.shield<1&&!input.block&&p.shieldDelay<=0)p.shield=1;
 if(p.ground||y<=.5)p.fastFalling=false;if(!p.ground&&y>.5&&p.vy>-120&&p.dash<=0){if(!p.fastFalling){emit(s,'fastFall');p.fastFalling=true}p.vy=Math.max(p.vy,720)}

 if(Math.abs(x)>.1&&p.dash<=0)p.dir=sign(x);
 if(((input.dash&&!s.prev.dash)||roll)&&p.dashCd<=0&&!blocked){p.blocking=false;p.charging=false;p.charge=0;p.crouch=false;p.dashHits=[];if(has(s,'tractor')){for(const e of s.enemies)if(e.hp>0&&Math.abs(e.x-p.x)<270&&Math.abs(e.y-p.y)<115){hurt(s,e,7,340,120,sign(p.x-e.x),'proc')}emit(s,'pulse',{x:p.x,y:p.y-40,r:150,color:'#70cafa'})}p.dash=.18;p.dashCd=.85;p.inv=.22;p.vx=p.dir*830;p.vy*=.25;fx(s,p.x,p.y-40,h.color,9,220);emit(s,'dash')}
 if(input.jump&&!s.prev.jump&&!p.blocking&&!blocked&&!p.charging&&(p.ground||p.jumps<2)){p.vy=-(p.ground?(h.id==='maurice'?825:790):h.id==='maurice'?760:640)*(1+s.upgrades.launch*.115);p.ground=false;p.jumps++;p.shockArmed=true;p.airTop=p.y;emit(s,'jump')}
 if(p.dash<=0){const speed=h.speed*(1+s.upgrades.tempo*.10),target=(p.blocking||p.shieldBroken>0||p.charging?0:p.crouch?x*speed*.27:x*speed);let accel=p.ground?.24:.10;if(p.inv>.52||p.speedStun>0)accel=.07;p.vx=lerp(p.vx,target,accel)}
 else{p.vy=Math.min(p.vy,60)}
 s.prevAttackHeld=!!input.attack;
 if(input.heavy&&!s.prev.heavy&&p.atk<=0&&!p.blocking&&!blocked&&p.dash<=0){p.charging=true;p.charge=.01;p.attackDir=dir;p.chargeFacing=aimed&&Math.abs(ax)>.5?sign(ax):p.dir;p.attackAir=!p.ground;emit(s,'charge',{direction:dir})}
 if(p.charging){if(input.heavy){p.charge=Math.min(1,p.charge+dt/.85);if(dir!=='neutral'){p.attackDir=dir;if(Math.abs(aimed?ax:x)>.5)p.chargeFacing=sign(aimed?ax:x)}}if(!input.heavy||p.charge>=1){const a=p.charge;const aimDir=p.attackDir;p.dir=p.chargeFacing||p.dir;p.charging=false;p.charge=0;attack(s,true,aimDir,a)}}
 else if(!p.blocking&&!blocked){if(aimed&&Math.abs(ax)>.5&&(input.attack||input.special||input.grab))p.dir=sign(ax);if(input.grab&&!s.prev.grab)grab(s,dir);else if(input.attack&&!input.heavy)attack(s,false,dir);if(input.special&&!s.prev.special)special(s,dir)}

 physics(s,p,dt,true);if(p.dash>0&&has(s,'boots'))for(const e of s.enemies)if(e.hp>0&&!p.dashHits.includes(e.id)&&Math.abs(e.x-p.x)<62&&Math.abs(e.y-p.y)<80){p.dashHits.push(e.id);hurt(s,e,24,510,230,p.dir,'proc')}
 if(p.shockArmed){p.airTop=Math.min(p.airTop,p.y);if(p.ground){if(has(s,'shock')&&p.y-p.airTop>65)wavePulse(s,p.x,p.y,135,23,430,'#75dca7');p.shockArmed=false}}s.prev={jump:!!input.jump,dash:!!input.dash,special:!!input.special,block:!!input.block,heavy:!!input.heavy,grab:!!input.grab,x,fastFall:y>.5&&!p.ground};
 for(const e of s.enemies)updateEnemy(s,e,dt);
 // Momentum transfers between live bodies and breakable scenery.
 for(const e of s.enemies){if(e.hp<=0||e.impact<=0||Math.abs(e.vx)<260)continue;
  for(const o of s.props){if(o.broken||Math.abs(e.x-o.x)>o.w*.5+25||e.y<o.y-o.h-35||e.y>o.y+5)continue;damageProp(s,o,40,sign(e.vx));e.vx*=.76}
  for(const b of s.enemies){if(b===e||b.hp<=0||b.impact>.35||Math.abs(e.x-b.x)>42||Math.abs(e.y-b.y)>65)continue;hurt(s,b,11,Math.abs(e.vx)*.65,170,sign(e.vx),'chain');e.vx*=.76;s.score+=50;toast(s,'CHAIN REACTION')}
 }
 updateShots(s,dt);updateRagdolls(s,dt);updateEffects(s,dt);
 if(s.mode!=='run')return;
 if(!s.clear&&s.enemies.every(e=>e.hp<=0)){
  if(s.wave===0){if(!s.reinforce){s.reinforce=1.0;toast(s,'REINFORCEMENTS');emit(s,'reinforce')}else{s.reinforce-=dt;if(s.reinforce<=0){s.wave=1;s.enemies=spawn(s,reserves[s.stage]);s.reinforce=0;emit(s,'wave')}}}
  else{s.clear=true;s.score+=300;toast(s,s.stage===stages.length-1?'LANDING ZONE SECURE':'LIFT UNLOCKED');emit(s,'clear')}
 }
 if(s.clear&&p.x>W-102&&p.y>FLOOR-100){
   if(s.stage===stages.length-1){s.mode='won';s.score+=Math.round(p.hp*5);emit(s,'won')}
   else openLift(s);
 }
 // Bound events if a renderer is not attached.
 if(s.events.length>100)s.events.splice(0,s.events.length-100)
}
return {W,H,FLOOR,STEP,heroes,stages,types,upgrades,byId,openLift,gaps,reserves,newState,loadStage,tick,attack,special,choose,hurt,damageProp,clamp,sign};
});
