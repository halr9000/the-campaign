// Imeici Spire: fixed-step arcade rigid-body and constraint physics.
// Coordinates are world-space pixels; actor y is the foot position.
(function(root,factory){const api=factory();if(typeof module==='object')module.exports=api;else root.Spire=api})(globalThis,()=>{
'use strict';
const W=1536,H=790,FLOOR=685,STEP=1/60,GRAV=1770;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),lerp=(a,b,t)=>a+(b-a)*t,sign=(n)=>n<0?-1:1;
const heroes=[
 {id:'morkk',name:'Morkk',role:'Bruiser',hp:158,speed:295,damage:31,range:137,color:'#f8a75b',power:'Grenade toss',desc:'Axe and grenades',kind:'melee',size:124,defense:'Second wind',mobility:'Shoulder charge',specialTime:6.2,mobilityTime:1.9},
 {id:'deech',name:'Deech',role:'Duelist',hp:118,speed:395,damage:25,range:135,color:'#ffdc38',power:'Stormblade rush',desc:'Saber rush and deflection',kind:'melee',size:116,defense:'Saber guard',mobility:'Force dash',specialTime:5.9,mobilityTime:1.1},
 {id:'dax',name:'Dax',role:'Marksman',hp:112,speed:315,damage:20,range:485,color:'#53dfff',power:'Rift crossfire',desc:'Rifles and portals',kind:'rifle',size:112,defense:'Shield',mobility:'Portal step',specialTime:5.4,mobilityTime:4.2},
 {id:'dv-8',name:'DV-8',role:'Tech caster',hp:140,speed:270,damage:25,range:470,color:'#ff8d43',power:'Spectrum ray',desc:'Spectrum ray and EMP',kind:'rifle',size:116,defense:'Deflector',mobility:'Repulsor pulse',specialTime:6.0,mobilityTime:2.4},
 {id:'maurice',name:'Maurice',role:'Armortech',hp:144,speed:282,damage:40,range:470,color:'#ffb670',power:'Rocket salvo',desc:'Heavy cannon and rockets',kind:'cannon',size:121,defense:'Heavy shield',mobility:'Jetpack burst',specialTime:6.3,mobilityTime:1.75},
 {id:'kreia',name:'Kreia',role:'Force caster',hp:68,speed:314,damage:32,range:400,color:'#db9dff',power:'Chain lightning',desc:'Lightning and invisibility',kind:'force',size:115,defense:'Force repulse',mobility:'Force veil',specialTime:5.4,mobilityTime:6.5}
];
const stages=[
 {name:'Loading platform',level:12,tag:'WORK CREW',desc:'Break through the security cordon.',tint:'#e09a62',enemies:[['guard',500],['guard',890],['captain',1250]],props:[[375,'crate'],[620,'crate'],[890,'glass'],[1190,'crate']],platforms:[[272,550,460],[570,405,820],[885,550,1100],[1080,405,1300]],hazards:[]},
 {name:'Crystalline overlook',level:47,tag:'SECURITY CHECK',desc:'Clear the inspection deck.',tint:'#6cb9df',enemies:[['guard',420],['storm',1060,550],['guard',810],['captain',1325]],props:[[310,'glass'],[600,'crate'],[1217,'glass']],platforms:[[185,550,405],[520,420,760],[910,550,1135],[1120,420,1340]],hazards:[{kind:'door',x:780,bottom:FLOOR,height:135,period:5.8,offset:.7}]},
 {name:'Engineering lab',level:93,tag:'RESTRICTED',desc:'Recover the engineering data.',tint:'#87e5bb',enemies:[['warden',380],['storm',650,550],['guard',900],['captain',1290],['storm',1180,550]],props:[[270,'console'],[520,'glass'],[950,'console'],[1290,'crate']],platforms:[[220,550,440],[550,550,740],[880,550,1230],[365,415,600],[680,300,910],[1000,415,1270]],hazards:[{kind:'turret',x:1080,y:FLOOR-52,period:4.7,offset:1.4,range:580},{kind:'door',x:490,bottom:FLOOR,height:128,period:6.5,offset:1.2}]},
 {name:'Inquisitorium',level:157,tag:'LOCKDOWN',desc:'Get past the security commander.',tint:'#e06f88',enemies:[['guard',365],['deathRanged',920,550],['jet',1020],['deathMelee',1280]],props:[[280,'crate'],[940,'glass'],[1280,'console']],platforms:[[250,550,500],[510,410,710],[830,550,1040],[930,410,1175],[640,278,890],[1190,550,1390]],hazards:[{kind:'door',x:610,bottom:FLOOR,height:145,period:6.1,offset:2.2},{kind:'turret',x:1135,y:410-52,period:5.3,offset:.5,range:520}]},
 {name:'Rooftop extraction',level:200,tag:'EXTRACTION',desc:'Hold the landing zone and escape.',tint:'#c5a5ed',enemies:[['deathMelee',400],['storm',865,550],['guard',620],['deathRanged',1240],['jet',1350]],props:[[315,'crate'],[635,'crate'],[1050,'glass']],platforms:[[205,550,420],[430,415,665],[760,550,1030],[1000,415,1270],[650,280,875],[1210,550,1420]],hazards:[{kind:'turret',x:995,y:FLOOR-52,period:4.4,offset:2.1,range:600},{kind:'edge',a:39,b:130,y:FLOOR,period:4.8,offset:0},{kind:'edge',a:1320,b:1380,y:FLOOR,period:4.8,offset:2.0}]}
];
const reserves=[
 [['guard',1320],['captain',1030],['guard',125]],
 [['storm',1340],['guard',150],['jet',260],['guard',1110]],
 [['guard',1370],['warden',150],['storm',825],['storm',210]],
 [['deathMelee',1350],['jet',125],['warden',225],['deathRanged',1190]],
 [['deathMelee',1380],['guard',125],['warden',260],['deathRanged',1120],['jet',1355]]
];
const gaps={2:[745,865],3:[715,825],4:[675,755]};
const types={
 guard:{hp:58,speed:173,damage:11,range:64,wind:.33,cd:.82,weapon:'baton'},
 captain:{hp:74,speed:155,damage:12,range:275,wind:.43,cd:1.21,weapon:'pistol',ranged:true,retreat:88},
 storm:{hp:65,speed:155,damage:12,range:415,wind:.47,cd:1.22,weapon:'rifle',ranged:true,retreat:175},
 deathMelee:{hp:155,speed:152,damage:20,range:96,wind:.58,cd:1.24,weapon:'vibro',heavy:true,shield:true},
 deathRanged:{hp:104,speed:145,damage:15,range:470,wind:.60,cd:1.62,weapon:'heavyRifle',heavy:true,ranged:true,retreat:205},
 tech:{hp:54,speed:218,damage:12,range:66,wind:.26,cd:.61,weapon:'baton'},
 rifle:{hp:58,speed:130,damage:12,range:415,wind:.43,cd:1.06,weapon:'rifle',ranged:true,retreat:115},
 elite:{hp:205,speed:170,damage:24,range:94,wind:.44,cd:.93,weapon:'vibro',heavy:true},
};
// Every cache offers an owned-character option where available, a Technique and
// a gear choice. Gear occupies one slot per class; grenade types accumulate.
const ranks=['Common','Uncommon','Rare','Prototype'],inks=['#c5d1db','#75dca7','#70cafa','#e7a0ff'];
const kit=[
 ['impact','Impact drive','Technique',0,'Knockback +35%'],
 ['tempo','Quick hands','Technique',0,'Attack speed +16% · Movement +10%'],
 ['launch','Gravity shear','Technique',0,'Jump speed +11.5% · Upward launch +22%'],
 ['armor','Armor patch','Supply',0,'Heal 32 · Max health +20'],
 ['edge','Precision tuning','Technique',1,'Attack damage +25%'],
 ['surge','Power reservoir','Rig',1,'Special cooldown -30% · Base damage +12'],
 ['boots','Breach boots','Rig',0,'Mobility through enemies: 24 damage + launch'],
 ['lining','Shock lining','Rig',0,'Absorb 1 hit · 8s recharge'],
 ['siphon','Salvage tap','Tool',0,'Break an object: heal 6'],
 ['collision','Pinball coil','Tool',1,'Collisions +18 damage · Wall impacts +14'],
 ['shock','Aftershock','Technique',1,'High landing: 23 area damage'],
 ['rally','Combat recovery','Technique',1,'Every 3 KOs: heal 10 + mobility reset'],
 ['chain','Arc relay','Tool',2,'Normal finisher chains: 24 damage'],
 ['tractor','Gravity well','Rig',2,'Mobility: pull enemies in, 7 damage'],
 ['glass','Splinter charge','Tool',1,'Break an object: 18 area damage'],
 ['rebound','Return pulse','Technique',2,'Mobility through bolts: reflect 32 damage'],
 ['echo','Echo chamber','Tool',3,'Special repeats as a 28-damage blast'],
 ['clutch','Failsafe','Rig',3,'Survive a lethal hit: 35 health + blast (1/floor)'],
 ['surplus','Trauma pack','Supply',0,'Heal 55 · Recharge special'],
 ['grenadeFrag','Frag grenade','Grenade',0,'Adds to grenade pool · Knockback +50%','morkk'],
 ['grenadeIon','Ion grenade','Grenade',1,'Adds to grenade pool · Stun 2s','morkk'],
 ['grenadeThermal','Thermal charge','Grenade',2,'Adds to grenade pool · Damage +40%','morkk'],
 ['grenadeCluster','Cluster charge','Grenade',3,'Adds to grenade pool · 2 secondary blasts','morkk'],
 ['grenadeSize','Blast amplifier','Technique',1,'Grenade radius +35%','morkk'],
 ['grenadeFuse','Quick fuse','Technique',2,'Grenade cooldown -25%','morkk'],
 ['secondWind','Iron lungs','Technique',1,'Second Wind healing +50%','morkk'],
 ['saberRush','Flurry matrix','Technique',2,'Stormblade rush +2 strikes','deech'],
 ['saberReflect','Prism guard','Technique',1,'Reflected damage +50%','deech'],
 ['portalSurge','Portal coil','Technique',2,'Portal cooldown -25%','dax'],
 ['marksman','Deadeye lens','Technique',1,'Ranged damage +20%','dax'],
 ['techRay','Spectrum prism','Technique',2,'Spectrum Ray damage +25%','dv-8'],
 ['overclock','Overclock core','Technique',1,'Tech special cooldown -25%','dv-8'],
 ['rocketRack','Rocket rack','Technique',2,'Rocket damage +30%','maurice'],
 ['jetFuel','Fuel injector','Technique',1,'Jetpack mobility cooldown -25%','maurice'],
 ['shadowVeil','Shroud weave','Technique',2,'Invisibility duration +50%','kreia'],
 ['stormFocus','Storm channel','Technique',1,'Lightning damage +30%','kreia']
];
Object.assign(types,{
 shield:{hp:80,speed:132,damage:13,range:80,wind:.53,cd:1.33,weapon:'baton',shield:true},jet:{hp:54,speed:167,damage:13,range:325,wind:.74,cd:2.8,weapon:'jet'},warden:{hp:84,speed:116,damage:12,range:365,wind:1.0,cd:2.7,weapon:'pulse'}
});
const upgrades=kit.map(([id,name,group,tier,desc,hero])=>({id,name,group,tier,rarity:ranks[tier],color:inks[tier],desc,hero:hero||null}));
const byId=Object.fromEntries(upgrades.map(a=>[a.id,a]));
const has=(s,id)=>s.upgrades[id]>0;
const perk=(s,id)=>s.upgrades[id]||0;
const specialTime=s=>s.hero.specialTime*Math.pow(.70,perk(s,'surge'))*(s.hero.id==='morkk'&&has(s,'grenadeFuse')||s.hero.id==='dv-8'&&has(s,'overclock')?.75:1);
const mobilityTime=s=>s.hero.mobilityTime*(s.hero.id==='dax'&&has(s,'portalSurge')||s.hero.id==='maurice'&&has(s,'jetFuel')?.75:1);
const defenseTime=s=>s.hero.id==='morkk'?8:s.hero.id==='kreia'?4.6:0;
const canLoot=(s,item)=>!!item&&(!item.hero||item.hero===s.hero.id)&&(!['boots','rebound'].includes(item.id)||!['dax','kreia'].includes(s.hero.id));
function lootInventory(s,history=false){
 const items=Array.from(new Set(s.picked)).map(id=>byId[id]).filter(Boolean);
 return items.map(item=>({item,status:!has(s,item.id)?'replaced':item.group==='Supply'&&item.id!=='armor'?'spent':'active'}))
  .filter(x=>history||x.status==='active');
}
function cacheOffers(s){
 const roll=()=>{s.supplySeed=(Math.imul(1664525,s.supplySeed)+1013904223)>>>0;return s.supplySeed/4294967296};
 const available=upgrades.filter(a=>!has(s,a.id)&&canLoot(s,a));
 const fresh=available.filter(a=>(!s.seenLast.includes(a.id)||a.group==='Supply')&&(a.id!=='surplus'||s.p.hp<s.p.maxHp*.8));
 const picks=[],eligible=x=>!picks.some(a=>a.id===x.id),gear=a=>a.group==='Tool'||a.group==='Rig',tech=a=>a.group==='Technique',rare=a=>a.tier>=2;
 function draw(pool){const chances=[[12,6,2,.45],[9,7,4,1],[5,7,6,2],[2,6,8,4]][Math.min(3,s.stage)];
 const weight=a=>chances[a.tier]*(s.seen[a.id]?0.20:1);const total=pool.reduce((v,a)=>v+weight(a),0);let n=roll()*total;
 for(const a of pool){n-=weight(a);if(n<=0)return a}return pool[pool.length-1]}
 function pick(f){let pool=fresh.filter(a=>eligible(a)&&f(a));if(!pool.length)pool=available.filter(a=>eligible(a)&&f(a));if(pool.length)picks.push(draw(pool))}
 const exclusive=a=>a.hero===s.hero.id,late=s.stage>=2;
 // Give the hero's build a viable branch at every cache until its exclusive pool
 // is exhausted. Late caches guarantee a rare candidate, even for Grenades.
 if(late&&available.some(a=>exclusive(a)&&rare(a)))pick(a=>exclusive(a)&&rare(a));else pick(exclusive);
 if(!picks.some(tech))pick(tech);
 if(!picks.some(gear))pick(a=>gear(a)&&(!late||picks.some(rare)||picks.length<2||rare(a)));
 if(picks.length<3)pick(a=>!late||picks.some(rare)||rare(a));
 if(picks.length<3)pick(a=>true);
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
 s.stage=i;s.stageTime=0;s.clear=false;s.hazards=stages[i].hazards.map(h=>({...h,phase:'open',aim:-1,lastShot:-1,contactCd:0}));s.mode='run';s.wave=0;s.reinforce=0;s.enemies=spawn(s,stages[i].enemies);
 s.delays=[];s.grenades=[];s.p.portal=null;s.p.rush=null;s.p.invisible=0;s.p.windHeal=0;s.p.defenseCd=0;s.p.jet=0;s.p.chargeBody=false;s.p.clutchUsed=false;s.p.shockArmed=false;s.p.airTop=FLOOR;s.p.dashHits=[];s.props=stages[i].props.map(([x,type])=>({x,y:FLOOR,w:type==='glass'?26:type==='console'?65:54,h:type==='glass'?145:type==='console'?64:49,type,hp:type==='glass'?12:24,broken:false}));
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
 const x=e.x,y=e.y,scale=types[e.type]?.heavy?1.14:1;
 const local=[[0,-84],[0,-65],[0,-39],[-19,-52],[-30,-33],[19,-52],[30,-33],[-13,-19],[-17,0],[13,-19],[17,0]];
 const nodes=local.map(([dx,dy],i)=>{const xx=x+dx*scale,yy=y+dy*scale;return{x:xx,y:yy,px:xx-dir*force/60+(i%2===0?2:-2),py:yy+Math.min(16,force/72)}});
 const edges=[[0,1],[1,2],[1,3],[3,4],[1,5],[5,6],[2,7],[7,8],[2,9],[9,10],[3,5],[7,9]].map(([a,b])=>({a,b,len:Math.hypot(nodes[a].x-nodes[b].x,nodes[a].y-nodes[b].y)}));
 s.ragdolls.push({nodes,edges,type:e.type,life:2.7,scale,hit:new Set(),age:0});if(s.ragdolls.length>12)s.ragdolls.shift();
}
function hurt(s,e,damage,force,launch,dir,kind='hit'){
 if(e.hp<=0)return;
 if(e.type==='jet'&&e.flight){e.flight=null;e.cd=1.4}if(e.wind>0)e.cd=Math.max(e.cd,.45);
 if(types[e.type]?.shield&&e.dir===-dir&&kind==='hit'&&force<625&&e.stun<=0&&Math.abs(s.p.y-e.y)<45){damage*=.30;force*=.23;launch*=.12;fx(s,e.x+e.dir*27,e.y-45,'#76effe',5,110);emit(s,'block',{x:e.x,y:e.y-70})}
 if(kind==='chain'&&has(s,'collision'))damage+=18;
 if(types[e.type]?.heavy&&force<520&&kind!=='power'){damage*=.82;force*=.45;launch*=.25}
 const vulnerability=1+.25*(1-clamp(e.hp/e.maxHp,0,1));force*=vulnerability;launch*=vulnerability;
 e.hp-=damage;e.vx=dir*force;e.vy=-launch;e.ground=false;e.stun=types[e.type]?.heavy&&force<350?.12:.23+Math.min(.52,force/1600);e.flash=.11;if(force>300||!types[e.type]?.heavy)e.wind=0;e.impact=.55;
 s.combo++;s.comboTimer=2.3;s.bestCombo=Math.max(s.bestCombo,s.combo);s.score+=Math.ceil(damage*2*(1+Math.min(s.combo,15)*.025));s.shake=Math.max(s.shake,Math.min(12,force/75));s.hitstop=Math.max(s.hitstop,kind==='power'?.075:.035);
 fx(s,e.x,e.y-48,s.hero.color,kind==='power'?20:10,force*.7);emit(s,'hit',{x:e.x,y:e.y-45,damage,kind});
 if(e.hp<=0){s.ko++;s.score+=160;makeRagdoll(s,e,dir,Math.max(force,470));emit(s,'ko',{type:e.type});if(has(s,'rally')&&s.ko%3===0){s.p.hp=Math.min(s.p.maxHp,s.p.hp+10);s.p.dashCd=0}if(s.ko%5===0)s.p.hp=Math.min(s.p.maxHp,s.p.hp+4)}
}
function enemyHit(s,e,amount,dir,launch=180,bypass=false){
 const p=s.p;if(p.inv>0||p.dash>0||p.hp<=0)return;
 if(p.blocking&&!bypass){
 p.shield=Math.max(0,p.shield-amount*(s.hero.id==='maurice'?1.35:s.hero.id==='dv-8'?1.7:s.hero.id==='deech'?1.5:2.0));p.shieldDelay=.70;p.vx=dir*85;p.inv=.15;fx(s,p.x,p.y-36,'#8de7ff',10,180);emit(s,'block',{x:p.x,y:p.y-70,player:true,amount});if(p.shield<=0)breakShield(s);return}
 p.charge=0;p.charging=false;p.blocking=false;
 if(has(s,'lining')&&!p.liningCd){p.liningCd=8;p.inv=.55;fx(s,p.x,p.y-45,'#96ffea',16,200);emit(s,'absorb');return}if(has(s,'clutch')&&!p.clutchUsed&&amount>=p.hp){p.clutchUsed=true;p.hp=35;p.inv=1.8;wavePulse(s,p.x,p.y,230,20,580,'#e7a0ff');return}p.hp=Math.max(0,p.hp-amount);p.inv=.72;p.vx=dir*(390+220*(1-p.hp/p.maxHp));p.speedStun=.22;p.vy=-launch*(1+.30*(1-p.hp/p.maxHp));p.ground=false;s.combo=0;s.comboTimer=0;s.shake=9;fx(s,p.x,p.y-45,'#ff526e',12,220);emit(s,'hurt',{amount});
 if(!p.hp){s.mode='lost';emit(s,'lost')}
}
function fire(s,x,y,dir,speed,damage,owner,kind,range,force,launch){
 s.shots.push({x,y,vx:dir*speed,vy:0,dir,damage,owner,kind,life:range/speed,force,launch,px:x});emit(s,'shot',{kind,owner})
}
function bolt(s,kind,damage,force=380,launch=175,range=s.hero.range,speed=950,x=s.p.x+s.p.dir*49,y=s.p.y-69,dir=s.p.dir){
 fire(s,x,y,dir,speed,damage,'player',kind,range,force,launch);return s.shots[s.shots.length-1];
}
function castLine(s,x,y,x2,y2,color=s.hero.color){emit(s,s.hero.id==='deech'?'saberArc':'arc',{x,y,x2,y2,color});}
function burst(s,x,y,r,d,f,l,color,stun=0,kind='power'){
 emit(s,'pulse',{x,y:y-36,r,color});fx(s,x,y-36,color,22,430);s.shake=Math.max(s.shake,Math.min(15,f/60));
 for(const e of s.enemies)if(e.hp>0&&Math.hypot(e.x-x,(e.y-y)*1.25)<r){hurt(s,e,d,f,l,sign(e.x-x||s.p.dir),kind);if(stun)e.stun=Math.max(e.stun,stun)}
 for(const o of s.props)if(!o.broken&&Math.hypot(o.x-x,o.y-y)<r)damageProp(s,o,d,sign(o.x-x||s.p.dir));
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
 p.atk=(heavy?.54:(h.kind==='cannon'?.68:h.id==='deech'?.22:h.id==='morkk'?.35:h.kind==='force'?.30:.27))/tempo+(finisher?.075:0);p.attackAnim=p.atk;p.attackMax=p.atk;p.finisher=finisher;p.attackType=heavy?'heavy':'normal';
 let d=h.damage*(1+s.upgrades.edge*.25)*(finisher?1.55:1),force=(finisher?740:330)*(1+s.upgrades.impact*.35),launch=(finisher?410:155)*(1+s.upgrades.launch*.22);
 if(heavy){d*=1.18+charge*.88;force*=1.18+charge*.52;launch*=1.15+charge*.35;emit(s,'heavy',{direction:mode,charge});toast(s,mode==='up'?'UP SMASH':mode==='down'?'DOWN SMASH':'FORWARD SMASH')}
 if(h.id==='morkk'){force*=1.45;launch*=1.22}
 if(h.id==='dax')d*=1+.20*perk(s,'marksman');
 if(h.id==='kreia')d*=1+.30*perk(s,'stormFocus');
 if(p.attackAir){d*=1.08;force*=1.05}
 if(heavy){
   if(h.id==='morkk'){burst(s,p.x+(mode==='side'?p.dir*65:0),p.y,mode==='up'?170:220,d,force*1.25,launch*1.1,h.color);if(!p.ground&&mode==='down')p.vy=960;return true}
   if(h.id==='deech'){// Saber strike: directional knockback, never a ranged projectile.
     for(const e of s.enemies){const dx=e.x-p.x,dy=e.y-p.y;if(e.hp>0&&Math.abs(dx)<(mode==='up'?112:183)&&Math.abs(dy)<(mode==='up'?265:115)&&(mode==='up'?dy<40:mode==='down'?dy>-95:dx*p.dir>-37)){hurt(s,e,d*1.16,force,launch*(mode==='up'?1.7:1),sign(dx||p.dir),'heavy');arc(s,e);castLine(s,p.x,p.y-65,e.x,e.y-50,'#ffdc38')}}return true}
   if(h.id==='dv-8'){burst(s,p.x+p.dir*72,p.y,195,d*.80,320,195,'#ffb46b',1.6);return true}
   if(h.id==='dax'||h.id==='maurice'){const b=bolt(s,h.id==='maurice'?'cannon':'piercing',d*1.18,force*(h.id==='maurice'?1.22:1),launch,h.range+150,h.id==='maurice'?970:1550);b.finisher=true;b.pierce=h.id==='dax'?2:0;b.vy=mode==='up'?-800:mode==='down'?620:0;if(h.id==='maurice'){p.vx-=p.dir*240;s.shake=Math.max(s.shake,9)}return true}
   if(h.id==='kreia'){let count=0;const targets=s.enemies.filter(e=>e.hp>0&&Math.hypot(e.x-p.x,e.y-p.y)<h.range+55&&(mode==='up'?e.y<p.y+15:mode==='down'?e.y>p.y-80:(e.x-p.x)*p.dir>-45)).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y)).slice(0,3);for(const e of targets){hurt(s,e,d*(count++?.78:1.25),force*.72,launch,sign(e.x-p.x||p.dir),'heavy');castLine(s,p.x+p.dir*25,p.y-70,e.x,e.y-48,'#dd9cff')}return true}
 }
 if(h.kind==='force'){
   // A aimed Force pulse has no contact-melee hitbox.
   const reach=h.range,targets=s.enemies.filter(e=>e.hp>0&&Math.hypot(e.x-p.x,e.y-p.y)<reach&&(mode==='up'?e.y<p.y-36:mode==='down'?e.y>p.y-70&&Math.abs(e.x-p.x)<170:(e.x-p.x)*p.dir>-18&&Math.abs(e.y-p.y)<118)).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y)).slice(0,2);
   for(const e of targets){hurt(s,e,d*(e===targets[0]?1:.62),force*.7,launch*(mode==='up'?1.8:1),sign(e.x-p.x||p.dir),'hit');castLine(s,p.x+p.dir*23,p.y-70,e.x,e.y-48,'#dd9cff');if(finisher)arc(s,e)}
   for(const o of s.props)if(!o.broken&&Math.abs(o.x-p.x)<reach*.7&&(o.x-p.x)*p.dir>0&&Math.abs(o.y-p.y)<110)damageProp(s,o,d,p.dir);
   if(!targets.length){const x2=p.x+p.dir*(mode==='up'?26:150),y2=p.y-69+(mode==='up'?-135:mode==='down'?75:0);castLine(s,p.x,p.y-70,x2,y2,'#dd9cff')}
   emit(s,'shot',{owner:'player',kind:'lightning'});return true;
 }
 if((h.kind==='rifle'||h.kind==='cannon')&&(mode==='up'||mode==='down')){
   const kind=h.kind==='cannon'?'cannon':'bolt',b=bolt(s,kind,d,force,launch*(mode==='up'?1.55:1),h.range+55,h.kind==='cannon'?440:520,p.x+p.dir*22,p.y-69,p.dir);
   b.vy=mode==='up'?-1050:950;b.finisher=finisher;
   if(h.kind==='cannon'){p.vx-=p.dir*110;p.vy+=mode==='up'?110:-90;s.shake=Math.max(s.shake,7)}return true;
 }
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
   s.shots[s.shots.length-1].finisher=finisher;if(h.kind==='cannon'){p.vx-=p.dir*225;s.shake=Math.max(s.shake,7)}
 }
 return true;
}
function grab(s,mode){
 const p=s.p;if(p.atk>0||p.dash>0||p.blocking||p.shieldBroken>0||!p.ground)return false;
 const e=s.enemies.filter(e=>e.hp>0&&Math.abs(e.y-p.y)<74&&Math.abs(e.x-p.x)<(s.hero.id==='kreia'?205:87)&&(e.x-p.x)*p.dir>-28).sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0];
 p.grabAnim=.44;p.attackType=s.hero.id==='kreia'?'power':'grab';p.attackDir=mode;p.attackAir=false;p.atk=.52;p.attackAnim=.44;p.attackMax=.44;p.chain=0;
 if(!e){emit(s,'grab',{miss:true,x:p.x,y:p.y-48});return true}
 const dx=e.x-p.x,dir=sign(dx||p.dir);if(s.hero.id==='kreia')castLine(s,p.x,p.y-64,e.x,e.y-48,'#dd9cff');hurt(s,e,24,mode==='up'?240:mode==='down'?550:910,mode==='up'?810:mode==='down'?120:375,dir,'throw');emit(s,'grab',{x:e.x,y:e.y-45,direction:mode});toast(s,mode==='up'?'UP THROW':mode==='down'?'DOWN THROW':'THROW');return true;
}
const GRENADE={
 standard:{color:'#f8a75b',radius:180,damage:44,force:900,stun:0},
 frag:{color:'#ffdb86',radius:188,damage:44,force:1350,stun:0},
 ion:{color:'#81dfff',radius:185,damage:39,force:780,stun:2},
 thermal:{color:'#ff6b42',radius:180,damage:62,force:900,stun:0},
 cluster:{color:'#c5a5ed',radius:145,damage:36,force:770,stun:0}
};
function grenade(s,mode){
 const p=s.p,types=['standard'];for(const [id,key] of [['grenadeFrag','frag'],['grenadeIon','ion'],['grenadeThermal','thermal'],['grenadeCluster','cluster']])if(has(s,id))types.push(key);
 const type=types[Math.floor(rng(s)*types.length)],cfg=GRENADE[type],aim=mode==='up'?-1:mode==='down'?1:0;
 const target=s.enemies.filter(e=>e.hp>0&&(e.x-p.x)*p.dir>0&&Math.abs(e.x-p.x)<480).sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0],flight=aim===-1?.86:.66,vx=target?clamp((Math.abs(target.x-p.x)-36)/flight,110,640):470;
 const g={type,x:p.x+p.dir*36,y:p.y-72,vx:p.dir*(aim===-1?vx*.73:vx),vy:aim===1?-60:aim===-1?-785:-420,t:aim===-1?.86:.66,radius:cfg.radius*(1+.35*perk(s,'grenadeSize')),damage:cfg.damage+12*perk(s,'surge')};s.grenades.push(g);emit(s,'grenade',{type,color:cfg.color});
}
function portalDestination(s){
 const p=s.p,pl=stages[s.stage].platforms||[],gap=gaps[s.stage],surfaces=[[34,FLOOR,W-34],...pl],candidates=[];
 for(const [l,y,r] of surfaces)for(let x=l+30;x<r-28;x+=100){if(y===FLOOR&&gap&&x>gap[0]-45&&x<gap[1]+45)continue;if(Math.hypot(x-p.x,y-p.y)<230)continue;if((s.hazards||[]).some(h=>h.kind==="door"&&Math.abs(x-h.x)<50&&y>h.bottom-h.height-20||h.kind==="edge"&&x>h.a-35&&x<h.b+35&&Math.abs(y-h.y)<100||h.kind==="turret"&&Math.hypot(x-h.x,y-h.y)<55))continue;candidates.push({x,y})}
 // Safe landing excludes the pit and keeps actor away from edge of every platform.
 if(!candidates.length)return{x:clamp(p.x+250*p.dir,50,W-50),y:p.y};
 return candidates[Math.floor(rng(s)*candidates.length)];
}
function mobility(s){
 const p=s.p,h=s.hero;if(p.dashCd>0||p.portal||p.rush)return false;
 p.blocking=false;p.charging=false;p.charge=0;p.crouch=false;p.dashHits=[];p.dashCd=mobilityTime(s);
 if(has(s,'tractor')){for(const e of s.enemies)if(e.hp>0&&Math.abs(e.x-p.x)<270&&Math.abs(e.y-p.y)<115)hurt(s,e,7,340,120,sign(p.x-e.x),'proc');emit(s,'pulse',{x:p.x,y:p.y-40,r:150,color:'#70cafa'})}
 if(h.id==='dax'){const dst=portalDestination(s);p.portal={sx:p.x,sy:p.y,tx:dst.x,ty:dst.y,dir:p.dir,t:0};p.inv=.9;emit(s,'portal',{x:clamp(p.x+p.dir*36,35,W-35),y:p.y-60,x2:dst.x-p.dir*30,y2:dst.y-60});}
 else if(h.id==='kreia'){p.invisible=2.6*(1+.5*perk(s,'shadowVeil'));p.inv=0;emit(s,'veil',{x:p.x,y:p.y-50});}
 else if(h.id==='dv-8'){burst(s,p.x,p.y,120,7,530,230,'#8bd8ff',.30,'proc');p.dash=.16;p.inv=.21;p.vx=-p.dir*620;p.vy=-240;emit(s,'repulse',{x:p.x,y:p.y-30})}
 else {p.dash=h.id==='morkk'?.25:.19;p.inv=h.id==='morkk'?.18:.25;p.vx=p.dir*(h.id==='deech'?1060:h.id==='maurice'?740:790);p.vy=h.id==='maurice'?-420:p.vy*.25;if(h.id==='maurice'){p.jet=.55;p.ground=false;p.jumps=Math.max(1,p.jumps);emit(s,'jetpack',{x:p.x,y:p.y-20})}if(h.id==='morkk')p.chargeBody=true;fx(s,p.x,p.y-40,h.color,9,220);emit(s,'dash',{id:h.id});}
 return true;
}
function special(s,mode='neutral'){
 const p=s.p,h=s.hero;if(s.mode!=='run'||p.specialCd>0||p.blocking||p.shieldBroken>0||p.portal||p.rush)return false;
 p.specialCd=specialTime(s);p.attackAnim=.60;p.attackMax=.60;p.attackType='power';p.attackDir=mode;p.attackAir=!p.ground;p.charging=false;p.charge=0;p.atk=.44;
 if(has(s,'echo'))s.delays.push({x:p.x,y:p.y,t:.75});
 const damage=40+perk(s,'surge')*12+8*perk(s,'edge');
 if(h.id==='morkk'){grenade(s,mode);p.inv=.15}
 else if(h.id==='deech'){
   const targets=s.enemies.filter(e=>e.hp>0&&Math.hypot(e.x-p.x,e.y-p.y)<510).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y));
   const e=targets.find(e=>(e.x-p.x)*p.dir>=-30)||targets[0];p.rush={target:e?.id,t:0,hitTime:0,hits:0,max:5+2*perk(s,'saberRush'),damage:damage*.39,duration:0};p.inv=.95;p.atk=.95;
 }
 else if(h.id==='dax'){
   const target=s.enemies.filter(e=>e.hp>0&&Math.abs(e.y-p.y)<145).sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0];const dst=target?clamp(target.x+p.dir*120,45,W-45):clamp(p.x+p.dir*240,45,W-45),y=target?target.y-61:p.y-61;
   emit(s,'portal',{x:p.x+p.dir*45,y:p.y-60,x2:dst,y2:y});bolt(s,'bolt',damage*.86,450,180,600,1250);bolt(s,'bolt',damage*.86,450,180,300,1250,dst,y,-p.dir);
 }
 else if(h.id==='dv-8'){
   const targets=s.enemies.filter(e=>e.hp>0&&Math.hypot(e.x-p.x,e.y-p.y)<565&&(e.x-p.x)*p.dir>=-40).sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x));const mult=1+.25*perk(s,'techRay');let end={x:p.x+p.dir*455,y:p.y-64};for(const e of targets){hurt(s,e,damage*1.12*mult,450,235,p.dir,'power');e.stun=Math.max(1.1,e.stun);end={x:e.x,y:e.y-53}}
   emit(s,'ray',{x:p.x+p.dir*42,y:p.y-69,x2:end.x,y2:end.y,color:'#ffb4ef'});
 }
 else if(h.id==='maurice'){
   p.jet=.58;p.vy=mode==='down'?Math.max(p.vy,250):-420;p.ground=false;p.jumps=Math.max(1,p.jumps);for(let i=0;i<3;i++){
     const b=bolt(s,'rocket',damage*.72*(1+.30*perk(s,'rocketRack')),590,270,650,670+i*175,p.x+p.dir*(44+14*i),p.y-72+i*16,p.dir);b.vy=mode==='up'?-520-i*60:mode==='down'?420+i*55:(i-1)*80;}
   p.vx-=p.dir*145;emit(s,'jetpack',{x:p.x,y:p.y-20});
 }
 else if(h.id==='kreia'){
   // Lightning cascades between enemies; no melee contact. A powerful spell ends stealth.
   p.invisible=0;let from={x:p.x,y:p.y-70},unused=s.enemies.filter(e=>e.hp>0);for(let i=0;i<6;i++){
     const inReach=unused.filter(e=>Math.hypot(e.x-from.x,e.y-50-from.y)<(i?310:460)).sort((a,b)=>Math.hypot(a.x-from.x,a.y-50-from.y)-Math.hypot(b.x-from.x,b.y-50-from.y));if(!inReach.length)break;
     const e=inReach[0];castLine(s,from.x,from.y,e.x,e.y-50,'#e0b0ff');hurt(s,e,damage*1.55*(1+.30*perk(s,'stormFocus'))*Math.pow(.92,i),540,300,sign(e.x-from.x||p.dir),'power');e.stun=Math.max(.75,e.stun);from={x:e.x,y:e.y-50};unused=unused.filter(o=>o!==e);
   }
 }
 fx(s,p.x,p.y-45,h.color,18,290);s.shake=Math.max(s.shake,8);emit(s,'power',{id:h.id});return true;
}
function updateKit(s,dt){
 const p=s.p,h=s.hero,defT=defenseTime(s);
 for(const k of ['invisible','jet','defenseCd','windHeal'])p[k]=Math.max(0,(p[k]||0)-dt);
 if(p.windHeal>0){p.hp=Math.min(p.maxHp,p.hp+dt*12*(1+.5*perk(s,'secondWind')));fx(s,p.x,p.y-25,'#a5e4a0',1,50)}
 if(defT)p.shield=100*(1-p.defenseCd/defT);
 if(p.portal){
   const q=p.portal;q.t+=dt;
   if(q.t<.24){p.x=lerp(q.sx,q.sx+q.dir*36,q.t/.24);p.y=q.sy;p.vx=q.dir*150}
   else{p.x=lerp(q.tx-q.dir*30,q.tx,clamp((q.t-.24)/.24,0,1));p.y=q.ty;p.vx=q.dir*125}
   p.vy=0;p.ground=true;p.jumps=0;
   if(q.t>=.48){p.x=q.tx;p.y=q.ty;p.vx=0;p.portal=null}
 }
 if(p.rush){const q=p.rush;q.t+=dt;let e=s.enemies.find(e=>e.id===q.target&&e.hp>0);
   if(!e){e=s.enemies.filter(e=>e.hp>0&&Math.hypot(e.x-p.x,e.y-p.y)<430).sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0];q.target=e?.id}
   if(e&&q.t<.25){const d=sign(e.x-p.x||p.dir);p.dir=d;p.x=lerp(p.x,clamp(e.x-d*55,36,W-36),.36);p.y=lerp(p.y,e.y,.33);p.vx=0;p.vy=0;p.inv=.3;p.attackAnim=.17;p.attackMax=.17;}
   else if(q.hits<q.max&&e&&q.t>=q.hitTime){q.hitTime=q.t+.09;q.hits++;p.dir=sign(e.x-p.x||p.dir);p.x=clamp(e.x-p.dir*53,36,W-36);p.y=e.y;p.vx=0;p.vy=0;p.inv=.21;p.attackAnim=.12;p.attackMax=.12;hurt(s,e,q.damage,130,60,p.dir,'power');s.hitstop=Math.min(s.hitstop,.025);castLine(s,p.x,p.y-65,e.x,e.y-52,'#ffdc38');emit(s,'swing',{finisher:false})}
   else if(q.hits>=q.max||!e||q.t>1.35){burst(s,p.x,p.y,240,18+perk(s,'surge')*5,1090,390,'#ffdc38');p.rush=null;p.inv=.23;p.atk=.20}
 }
 for(const g of s.grenades){const cfg=GRENADE[g.type];g.t-=dt;g.x=clamp(g.x+g.vx*dt,24,W-24);g.y+=g.vy*dt;g.vy+=1050*dt;const gap=gaps[s.stage];if(g.y>FLOOR-8&&!(gap&&g.x>gap[0]&&g.x<gap[1])){g.y=FLOOR-8;g.vy*=-.27;g.vx*=.56}if(g.t<=0){burst(s,g.x,Math.min(FLOOR,g.y),g.radius,g.damage,cfg.force*(1+.35*perk(s,'impact')),400,cfg.color,cfg.stun);emit(s,'boom',{type:g.type});if(g.type==='cluster'){for(const di of [-1,1])burst(s,clamp(g.x+di*130,24,W-24),Math.min(FLOOR,g.y),113,g.damage*.60,710,280,cfg.color)}}}
 s.grenades=s.grenades.filter(g=>g.t>0);
}
function activateDefense(s){const p=s.p,h=s.hero;if(p.defenseCd>0)return;
 if(h.id==='morkk'){p.defenseCd=defenseTime(s);p.windHeal=2;emit(s,'secondWind',{x:p.x,y:p.y-40});}
 else if(h.id==='kreia'){p.defenseCd=defenseTime(s);burst(s,p.x,p.y,132,12,750,270,'#d7a4ff',.2,'proc');p.atk=.22;emit(s,'repulse',{x:p.x,y:p.y-45})}
}
// Every hazard telegraphs before its harmful phase. Physics and visuals consume the same state.
function updateHazards(s,dt){
 for(const h of s.hazards||[]){
  h.contactCd=Math.max(0,h.contactCd-dt);const now=s.stageTime+h.offset,cycle=Math.floor(now/h.period),t=now%h.period;
  if(s.clear){h.phase='open';continue}
  if(h.kind==='door'){h.phase=t<2.3?'open':t<3.15?'warning':t<h.period-.4?'closed':'open';continue}
  if(h.kind==='edge'){
   h.phase=t<2.4?'open':t<3.3?'warning':'active';
   if(h.phase==='active'&&h.contactCd<=0&&s.p.x>h.a&&s.p.x<h.b&&Math.abs(s.p.y-h.y)<30){enemyHit(s,{x:(h.a+h.b)/2},9,sign(s.p.x-(h.a+h.b)/2),220,true);h.contactCd=.9;emit(s,'hazardHit',{kind:'edge'})}
   continue;
  }
  if(h.kind==='turret'){
   // A fixed horizontal shot, not a homing hazard: the player can read and duck/jump the firing line.
   if(t<1.45){h.phase='open';h.aim=sign(s.p.x-h.x)}
   else if(t<2.45){h.phase='warning'}
   else {h.phase='active';if(h.lastShot!==cycle){h.lastShot=cycle;fire(s,h.x+h.aim*22,h.y,h.aim,830,13,'enemy','turret',h.range,0,0);emit(s,'hazardShot',{kind:'turret',x:h.x,y:h.y})}}
  }
 }
}
const doorCross=(s,x0,x1,y)=> (s.hazards||[]).find(h=>h.kind==='door'&&h.phase==='closed'&&y>h.bottom-h.height&&y<h.bottom+8&&Math.min(x0,x1)<=h.x+12&&Math.max(x0,x1)>=h.x-12);
function pitRecovery(s,b,isPlayer,gap){
 const middle=(gap[0]+gap[1])/2,dir=b.x<middle?-1:1,edge=dir<0?gap[0]-36:gap[1]+36;
 if(isPlayer){
  // The tractor beam still rescues the character, but falling now actually costs health.
  const amount=14;b.hp=Math.max(0,b.hp-amount);emit(s,'hurt',{amount});if(!b.hp){s.mode='lost';emit(s,'lost')}
  Object.assign(b,{x:edge,y:FLOOR-2,vx:dir*90,vy:-330,inv:1.0,jumps:0});s.combo=0;s.comboTimer=0;emit(s,'hazardHit',{kind:'pit'});s.shake=8;
 }else {
  // Knockback into an open shaft is a genuine ring-out for enemies.
  hurt(s,b,b.hp+100,600,280,dir,'power');b.x=edge;b.y=FLOOR+28;
 }
 fx(s,edge,FLOOR+8,'#ffbe78',12,245);emit(s,'beam',{x:edge,y:FLOOR});
}
function physics(s,b,dt,isPlayer=false){
 const old=b.y,oldX=b.x;b.vy+=GRAV*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.ground=false;
 const margin=isPlayer?32:24;
 const door=doorCross(s,oldX,b.x,b.y);if(door){let d=sign(oldX-door.x);b.x=door.x+d*(isPlayer?34:26);b.vx=0;if(!isPlayer&&b.ground)b.vy=-730;}
 // Exposed roof edges punish being thrown past the deck rail, without off-screen instant deaths.
 if(s.stage===4&&isPlayer&&b.vx&&Math.abs(b.vx)>400&&(b.x<margin||b.x>W-margin)&&b.inv<=0){enemyHit(s,{x:b.x},8,b.x<margin?1:-1,200,true);emit(s,'hazardHit',{kind:'edge'})}

 if(b.x<margin||b.x>W-margin){const speed=Math.abs(b.vx);b.x=clamp(b.x,margin,W-margin);if(!isPlayer&&speed>470&&b.impact>0){b.vx=-b.vx*.42;b.vy=Math.min(-145,b.vy);b.stun=.52;fx(s,b.x,b.y-45,'#ffd0ac',12,240);s.score+=50;if(has(s,'collision'))hurt(s,b,14,360,150,sign(b.vx),'proc');emit(s,'wall')}else b.vx=0;}
 let ground=FLOOR;const gap=gaps[s.stage];
 if(gap&&b.x>gap[0]&&b.x<gap[1])ground=Infinity;
 if(b.vy>=0){for(const [x1,y,x2] of stages[s.stage].platforms)if(b.x>x1&&b.x<x2&&old<=y+8&&b.y>=y)ground=Math.min(ground,y);
 if(b.y>=ground){b.y=ground;b.vy=0;b.ground=true;if(isPlayer)b.jumps=0;}}
 // A visible shaft is now a hazard; the rescue beam costs health, enemies ring out.
 if(gap&&b.y>FLOOR+43)pitRecovery(s,b,isPlayer,gap);
 if(b.y<-120){b.y=-120;b.vy=50}
}
function updateEnemy(s,e,dt){
 if(e.hp<=0)return;const p=s.p,t=types[e.type],hidden=(p.invisible||0)>0;
 const target=hidden?(e.lastKnown||{x:e.x,y:e.y}):p;if(!hidden)e.lastKnown={x:p.x,y:p.y};
 const dx=target.x-e.x,dy=target.y-e.y,dist=Math.abs(dx);
 e.arrival=Math.max(0,e.arrival-dt);e.active=e.active||s.stageTime>1.0||dist<500;
 e.flash=Math.max(0,e.flash-dt);e.impact=Math.max(0,e.impact-dt);e.cd=Math.max(0,e.cd-dt);e.stun=Math.max(0,e.stun-dt);
 if(e.stun>0){e.vx*=Math.pow(.26,dt);physics(s,e,dt);return}
 if(!e.active||e.arrival>0){physics(s,e,dt);return}
 if(e.flight){const f=e.flight;f.t+=dt;const a=Math.min(1,f.t/.72);e.x=lerp(f.x,f.tx,a);e.y=lerp(f.y,f.ty,a)-Math.sin(a*Math.PI)*104;e.ground=false;
 if(a>=1){e.flight=null;e.y=f.ty;e.vx=0;e.vy=0;e.stun=.42;e.cd=t.cd;emit(s,'pulse',{x:e.x,y:e.y-8,r:81,color:'#ffaa66'});if(Math.abs(p.x-e.x)<81&&Math.abs(p.y-e.y)<55)enemyHit(s,e,t.damage,sign(p.x-e.x),280)}return}
 if(hidden&&e.wind>0){e.wind=0;e.cd=Math.max(e.cd,.4)}
 if(e.wind>0){e.wind-=dt;e.vx*=Math.pow(.006,dt);
 if(e.wind<=0){
  if(e.type==='jet'){e.flight={x:e.x,y:e.y,tx:e.lockX,ty:e.lockY,t:0}}
  else if(e.type==='warden'){fire(s,e.x+30,e.y-11,1,285,t.damage,'enemy','wave',385,0,0);fire(s,e.x-30,e.y-11,-1,285,t.damage,'enemy','wave',385,0,0)}
  else if(t.ranged){const rifle=t.weapon!=='pistol',speed=t.weapon==='heavyRifle'?920:rifle?790:680;fire(s,e.x+e.dir*32,e.y-53,e.dir,speed,t.damage,'enemy',t.weapon==='heavyRifle'?'deathbolt':rifle?'red':'pistol',t.range+180,0,0)}
  else if(dist<t.range+26&&Math.abs(dy)<72&&(dx*e.dir>=-25)){enemyHit(s,e,t.damage,e.dir,t.heavy?330:150,!!e.grabbing);if(t.weapon==='baton'&&p.inv>.5)p.speedStun=Math.max(p.speedStun||0,.4)}
  e.cd=t.cd;emit(s,'enemyAttack',{type:e.type});
 }
 physics(s,e,dt);return}
 e.dir=sign(dx);const reach=t.ranged?t.range-90:t.range-10;
 let move=dist>reach?e.dir:0;
 if(t.ranged&&dist<t.retreat&&Math.abs(dy)<86)move=-e.dir;
 if(hidden)move=dist>50?e.dir:0;
 if(dy>85&&e.ground){const pl=stages[s.stage].platforms.find(([l,y,r])=>Math.abs(e.y-y)<5&&e.x>l&&e.x<r);if(pl)move=Math.abs(e.x-pl[0])<Math.abs(e.x-pl[2])?-1:1}
 if(dy<-65&&dist<450)move=e.dir;
 for(const other of s.enemies){if(other!==e&&other.hp>0&&Math.abs(other.y-e.y)<38&&Math.abs(other.x-e.x)<42)move+=sign(e.x-other.x)*.43}
 const gap=gaps[s.stage],onFloor=e.ground&&e.y>=FLOOR-2,dir=sign(move||dx);
 if(e.ground&&((dy<-55&&dist<380&&e.cd<.65)||(onFloor&&gap&&((dir>0&&e.x<gap[0]&&e.x>gap[0]-75)||(dir<0&&e.x>gap[1]&&e.x<gap[1]+75)))||(move&&doorCross(s,e.x,e.x+dir*85,e.y)))){
  e.vy=-785;e.ground=false;e.cd=Math.max(e.cd,.38);e.vx=dir*t.speed*1.3;
 }
 if(t.ranged&&move&&((e.x<48&&move<0)||(e.x>W-48&&move>0)))move=0;
 e.vx=lerp(e.vx,clamp(move,-1,1)*t.speed,.19);
 if(!hidden&&dist<t.range&&Math.abs(dy)<86&&e.cd<=0&&!doorCross(s,e.x,p.x,e.y-53)){
  e.grabbing=(e.type==='elite'||e.type==='deathMelee')&&p.blocking&&dist<100;e.wind=e.grabbing?.66:t.wind;e.windTotal=e.wind;e.vx*=.2;
  if(e.type==='jet'){const walls=stages[s.stage].platforms.filter(([l,y,r])=>p.x>l&&p.x<r&&y>=p.y-5).map(a=>a[1]);e.lockX=clamp(p.x,35,W-35);e.lockY=Math.min(FLOOR,...walls)}emit(s,'telegraph',{type:e.type,grab:!!e.grabbing})
 }
 physics(s,e,dt);
}
function updateShots(s,dt){
 for(const b of s.shots){if(b.life<=0)continue;b.px=b.x;b.py=b.y;b.x+=b.vx*dt;b.y+=(b.vy||0)*dt;b.life-=dt;
  if(doorCross(s,b.px,b.x,b.y)){b.life=0;fx(s,b.x,b.y,'#ffd18f',5,120);continue}
  const crossed=x=>x>=Math.min(b.px,b.x)-18&&x<=Math.max(b.px,b.x)+18;
  if(b.owner==='player'){
   const candidates=s.enemies.filter(e=>e.hp>0&&!(b.hit||[]).includes(e.id)&&crossed(e.x)&&Math.max(b.py,b.y)>e.y-110&&Math.min(b.py,b.y)<e.y+12).sort((a,c)=>Math.abs(a.x-b.px)-Math.abs(c.x-b.px));
   const target=candidates[0];const prop=s.props.filter(o=>!o.broken&&crossed(o.x)&&b.y>o.y-o.h&&b.y<o.y).sort((a,c)=>Math.abs(a.x-b.px)-Math.abs(c.x-b.px))[0];
   if(prop&&(!target||Math.abs(prop.x-b.px)<Math.abs(target.x-b.px))){if(b.kind==='rocket'){burst(s,prop.x,prop.y,115,b.damage,b.force,b.launch,'#ffc069');emit(s,'boom',{type:'rocket'})}else damageProp(s,prop,b.damage,b.dir);if(b.kind!=='force')b.life=0}
   else if(target){if(b.kind==='rocket'){burst(s,target.x,target.y,115,b.damage,b.force,b.launch,'#ffc069',0,'power');emit(s,'boom',{type:'rocket'})}else{hurt(s,target,b.damage,b.force,b.launch,b.dir);if(b.finisher)arc(s,target)}if(b.pierce>0){b.hit=(b.hit||[]).concat(target.id);b.pierce--}else b.life=0;}
  }else if(crossed(s.p.x)&&b.y>s.p.y-(s.p.crouch?42:95)&&b.y<s.p.y+10){if((s.hero.id==='deech'&&s.p.blocking&&b.kind!=='wave')||(has(s,'rebound')&&s.p.dash>0)){if(s.hero.id==='deech'&&s.p.blocking){s.p.shield=Math.max(0,s.p.shield-b.damage*.8);if(!s.p.shield)breakShield(s)}b.owner='player';b.dir*=-1;b.vx*=-1;b.damage=s.hero.id==='deech'?Math.max(28,b.damage*1.4)*(1+.5*perk(s,'saberReflect')):32;b.force=560;b.launch=185;b.life=.75;b.x=s.p.x+b.dir*23;b.kind='reflected';emit(s,'reflect');castLine(s,s.p.x,s.p.y-64,s.p.x+b.dir*62,s.p.y-48,s.hero.color)}else{enemyHit(s,{x:b.x},b.damage,b.dir,110);b.life=0}}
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
 if(s.mode!=='upgrade'||!s.choice.some(x=>x.id===id)||!canLoot(s,byId[id])||has(s,id))return false;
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
 s.stageTime+=dt;const p=s.p,h=s.hero;updateKit(s,dt);p.liningCd=Math.max(0,(p.liningCd||0)-dt);
 for(const d of s.delays){d.t-=dt;if(d.t<=0)wavePulse(s,d.x,d.y,235,28,570,'#e7a0ff')}s.delays=s.delays.filter(d=>d.t>0);
 for(const k of ['inv','atk','dash','dashCd','specialCd','chainTimer','attackAnim','shieldBroken','shieldDelay','grabAnim','drop','speedStun'])p[k]=Math.max(0,p[k]-dt);
 s.comboTimer=Math.max(0,s.comboTimer-dt);if(!s.comboTimer)s.combo=0;
 const x=clamp(input.x||0,-1,1),y=clamp(input.y||0,-1,1),ax=clamp(input.aimX||0,-1,1),ay=clamp(input.aimY||0,-1,1),aimed=Math.hypot(ax,ay)>.5,dir=attackDirection(aimed?ax:x,aimed?ay:y);
 const roll=!defenseTime(s)&&input.block&&Math.abs(x)>.55&&(!s.prev.block||Math.abs(s.prev.x||0)<=.55||sign(x)!==sign(s.prev.x||0));
 const blocked=p.shieldBroken>0;if(!input.block&&!blocked)p.shieldLock=false;
 if(defenseTime(s)&&input.block&&!s.prev.block&&!p.portal&&!p.rush)activateDefense(s);
 p.blocking=!defenseTime(s)&&!!input.block&&p.ground&&!p.shieldLock&&!blocked&&p.atk<=0&&p.dash<=0&&!p.charging&&p.shield>0;
 p.crouch=p.ground&&y>.5&&!p.blocking&&p.dash<=0&&!blocked&&!p.charging;
 if(p.blocking){p.shield=Math.max(0,p.shield-17*dt);p.shieldDelay=.70;if(!p.shield)breakShield(s)}
 else if(!defenseTime(s)&&!p.shieldDelay&&!p.shieldBroken)p.shield=Math.min(100,p.shield+30*dt);if(!defenseTime(s)&&!p.shieldBroken&&p.shield<1&&!input.block&&p.shieldDelay<=0)p.shield=1;
 if(p.ground||y<=.5)p.fastFalling=false;if(!p.ground&&y>.5&&p.vy>-120&&p.dash<=0){if(!p.fastFalling){emit(s,'fastFall');p.fastFalling=true}p.vy=Math.max(p.vy,720)}

 if(Math.abs(x)>.1&&p.dash<=0)p.dir=sign(x);
 if(((input.dash&&!s.prev.dash)||roll)&&p.dashCd<=0&&!blocked)mobility(s);
 if(input.jump&&!s.prev.jump&&!p.portal&&!p.rush&&!p.blocking&&!blocked&&!p.charging&&(p.ground||p.jumps<2)){p.vy=-(p.ground?(h.id==='maurice'?825:790):h.id==='maurice'?760:640)*(1+s.upgrades.launch*.115);p.ground=false;p.jumps++;p.shockArmed=true;p.airTop=p.y;if(h.id==='maurice'){p.jet=.56;emit(s,'jetpack',{x:p.x,y:p.y-20})}emit(s,'jump')}
 if(p.dash<=0&&!p.portal&&!p.rush){const speed=h.speed*(1+s.upgrades.tempo*.10),target=(p.blocking||p.shieldBroken>0||p.charging?0:p.crouch?x*speed*.27:x*speed);let accel=p.ground?.24:.10;if(p.inv>.52||p.speedStun>0)accel=.07;p.vx=lerp(p.vx,target,accel)}
 else if(!p.portal&&!p.rush){p.vy=Math.min(p.vy,60)}
 s.prevAttackHeld=!!input.attack;
 if(input.heavy&&!s.prev.heavy&&!p.portal&&!p.rush&&p.atk<=0&&!p.blocking&&!blocked&&p.dash<=0){p.charging=true;p.charge=.01;p.attackDir=dir;p.chargeFacing=aimed&&Math.abs(ax)>.5?sign(ax):p.dir;p.attackAir=!p.ground;emit(s,'charge',{direction:dir})}
 if(p.charging){if(input.heavy){p.charge=Math.min(1,p.charge+dt/.85);if(dir!=='neutral'){p.attackDir=dir;if(Math.abs(aimed?ax:x)>.5)p.chargeFacing=sign(aimed?ax:x)}}if(!input.heavy||p.charge>=1){const a=p.charge;const aimDir=p.attackDir;p.dir=p.chargeFacing||p.dir;p.charging=false;p.charge=0;attack(s,true,aimDir,a);p.invisible=0}}
 else if(!p.blocking&&!blocked&&!p.portal&&!p.rush){if(aimed&&Math.abs(ax)>.5&&(input.attack||input.special||input.grab))p.dir=sign(ax);if(input.grab&&!s.prev.grab){if(grab(s,dir))p.invisible=0}else if(input.attack&&!input.heavy){if(attack(s,false,dir))p.invisible=0}if(input.special&&!s.prev.special)special(s,dir)}

 if(!p.portal&&!p.rush)physics(s,p,dt,true);if(!p.dash)p.chargeBody=false;if(p.dash>0&&(has(s,'boots')||p.chargeBody))for(const e of s.enemies)if(e.hp>0&&!p.dashHits.includes(e.id)&&Math.abs(e.x-p.x)<62&&Math.abs(e.y-p.y)<80){p.dashHits.push(e.id);hurt(s,e,p.chargeBody?28:24,p.chargeBody?700:510,230,p.dir,'proc')}
 if(p.shockArmed){p.airTop=Math.min(p.airTop,p.y);if(p.ground){if(has(s,'shock')&&p.y-p.airTop>65)wavePulse(s,p.x,p.y,135,23,430,'#75dca7');p.shockArmed=false}}s.prev={jump:!!input.jump,dash:!!input.dash,special:!!input.special,block:!!input.block,heavy:!!input.heavy,grab:!!input.grab,x,fastFall:y>.5&&!p.ground};
 updateHazards(s,dt);for(const e of s.enemies)updateEnemy(s,e,dt);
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
return {W,H,FLOOR,STEP,heroes,stages,types,upgrades,byId,lootInventory,canLoot,openLift,gaps,reserves,newState,loadStage,tick,attack,special,mobility,specialTime,mobilityTime,defenseTime,choose,hurt,damageProp,clamp,sign};
});
