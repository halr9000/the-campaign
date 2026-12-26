'use strict';
const G=Spire,$=id=>document.getElementById(id),canvas=$('canvas'),ctx=canvas.getContext('2d',{alpha:false}),qa=new URLSearchParams(location.search).has('qa');
const imgs={},city=new Image();city.src='city.webp';for(const h of G.heroes){imgs[h.id]={};for(const f of ['idle','attack','walk-0','walk-1','walk-2','walk-3']){const im=new Image();im.src='assets/'+h.id+'/'+f+'.png';imgs[h.id][f]=im}}
// Optional frames are declared by the packager, so partial packs fall back silently.
for(const h of G.heroes)for(const f of (window.SPIRE_ACTION_FRAMES||{})[h.id]||[]){const im=new Image();im.src='assets/'+h.id+'/'+f+'.png';imgs[h.id][f]=im}
const armor={};for(const name of ['white','tech','elite']){armor[name]={};for(const part of ['helmet','torso','upper','fore','thigh','shin']){const im=new Image();im.src='armor/'+name+'-'+part+'.png';armor[name][part]=im}}
let selected=G.heroes[0],s=null,paused=false,modalMode='',mute=false,audio=null,acc=0,last=0,camX=0,camY=0,viewW=G.W,viewH=G.H,scale=1,oy=0,ox=0,reduced=matchMedia('(prefers-reduced-motion: reduce)').matches,uiTime=0,best=0,liftFlash=0;
try{best=Number(localStorage.getItem('imeici-spire-best'))||0;mute=localStorage.getItem('imeici-spire-mute')==='1'}catch{}
const keys=new Set(),touch=new Map(),pending=new Set(),eventFx=[],digits=n=>String(n).padStart(3,'0');
const isKey=(...a)=>a.some(k=>keys.has(k)),active=k=>[...touch.values()].includes(k);
let pad=SpirePad.sample(null),padBlocked=new Set(),lastDevice=matchMedia('(pointer:coarse)').matches?'touch':'keyboard',menuDir=0,menuNext=0,padStatus='',expanded=false;
function fullscreenUI(){
 const on=document.fullscreenElement===$('app')||expanded,button=$('fullscreen'),label=on?(expanded?'Exit expanded view':'Exit fullscreen'):'Fullscreen';
 $('app').classList.toggle('fullscreen-layout',on);$('app').classList.toggle('expanded-view',expanded);document.body.classList.toggle('fullscreen-body',on);
 button.setAttribute('aria-label',label);button.setAttribute('aria-pressed',String(on));button.title=label;button.querySelector('span').textContent=on?'Exit full':'Fullscreen';
 button.querySelector('path').setAttribute('d',on?'M3 9h6V3M21 9h-6V3M15 21v-6h6M9 21v-6H3':'M9 3H3v6M15 3h6v6M21 15v6h-6M3 15v6h6');
 requestAnimationFrame(()=>{if(s){resize();if(s.mode==='run'&&!paused)canvas.focus({preventScroll:true})}});
}
async function toggleFullscreen(){
 if(document.fullscreenElement===$('app')){try{await document.exitFullscreen()}catch{} fullscreenUI();return}
 if(expanded){expanded=false;fullscreenUI();return}
 try{if(!$('app').requestFullscreen)throw Error('not available');await $('app').requestFullscreen()}catch{expanded=true}
 fullscreenUI();
}
$('fullscreen').onclick=toggleFullscreen;document.addEventListener('fullscreenchange',fullscreenUI);
function setDevice(device){if(lastDevice===device)return;lastDevice=device;document.documentElement.dataset.input=device;renderControls();if(device!=='gamepad')document.querySelectorAll('.pad-focused').forEach(b=>b.classList.remove('pad-focused'))}
function blockPad(){padBlocked=new Set(Object.keys(pad.held||{}).filter(k=>pad.held[k]));menuDir=Math.abs(pad.x)>=Math.abs(pad.y)?Math.sign(pad.x):2*Math.sign(pad.y);menuNext=performance.now()+400}
function readInput(){const gamepad=SpirePad.actions(pad,padBlocked),digital=Number(isKey('KeyD','ArrowRight')||active('right'))-Number(isKey('KeyA','ArrowLeft')||active('left'));const dy=Number(isKey('KeyS','ArrowDown')||active('down'))-Number(isKey('KeyW','ArrowUp')||active('up')),held=(action,...codes)=>isKey(...codes)||active(action)||pending.has(action)||gamepad[action];const o={x:digital||gamepad.x,y:dy||gamepad.y,aimX:gamepad.aimX,aimY:gamepad.aimY,jump:held('jump','Space'),attack:held('attack','KeyJ'),special:held('special','KeyF','KeyK'),dash:held('dash','ShiftLeft','ShiftRight'),block:held('block','ControlLeft','ControlRight','KeyZ'),heavy:held('heavy','KeyL'),grab:held('grab','KeyI')};if(!s||s.hitstop<=0)pending.clear();return o}
function clearInput(){keys.clear();touch.clear();pending.clear();blockPad();document.querySelectorAll('#touch button').forEach(b=>b.classList.remove('pressed'))}
function padFocus(el){document.querySelectorAll('.pad-focused').forEach(b=>b.classList.remove('pad-focused'));if(el){el.classList.add('pad-focused');el.focus({preventScroll:true});if(!s||!$('modal').hidden)el.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'})}}
function enabledModalButtons(){return [...$('modal-buttons').querySelectorAll('button:not(:disabled)'),...(!$('modal').hidden&&paused?[$('controls').querySelector('summary')]:[])]}
function menuNavigate(dx,dy,fromPad=true){
 const choosing=!$('select').hidden,items=choosing?[...$('roster').children]:enabledModalButtons();if(!items.length)return;
 const current=choosing?items.find(b=>b.dataset.id===selected.id):(items.includes(document.activeElement)?document.activeElement:items[0]);
 const center=el=>{const r=el.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}};
 const c=center(current);let best=null,score=Infinity;
 for(const el of items){if(el===current)continue;const pt=center(el),x=pt.x-c.x,y=pt.y-c.y,forward=dx?x*dx:y*dy,cross=dx?Math.abs(y):Math.abs(x);if(forward<=4)continue;const d=forward+cross*3;if(d<score){score=d;best=el}}
 // At an edge, preserve the previous wrapping behaviour for one-dimensional menus.
 if(!best){const i=items.indexOf(current);best=items[(i+((dx||dy)>0?1:-1)+items.length)%items.length]}
 if(choosing)heroSelect(G.heroes.find(h=>h.id===best.dataset.id));if(fromPad)padFocus(best);else best.focus({preventScroll:true});
}
function pollPad(now){
 let pads=[];try{pads=navigator.getGamepads?.()||[]}catch{}
 const previous=pad;pad=SpirePad.poll(previous,pads);
 for(const k of [...padBlocked])if(!pad.held[k])padBlocked.delete(k);
 if(pad.disconnected&&lastDevice==='gamepad'&&s?.mode==='run'&&!paused){pauseGame();$('modal-text').textContent='Controller disconnected';$('announcement').textContent='Controller disconnected. Game paused.'}
 const label=pad.connected?'Controller connected':'Press any button to connect a controller.';
 if(label!==padStatus){$('pad-status').textContent=label;padStatus=label}
 if(!pad.connected||document.hidden||!document.hasFocus())return;
 const first=lastDevice!=='gamepad';if(pad.active){setDevice('gamepad');if(first){if(!$('select').hidden)padFocus([...$('roster').children].find(b=>b.dataset.id===selected.id));else if(!$('modal').hidden)padFocus(enabledModalButtons()[0])}}
 if(pad.pressed.pause&&!padBlocked.has('pause')){if(s?.mode==='run'){togglePause();return}if(!$('select').hidden){$('controls').open=!$('controls').open;if($('controls').open)$('controls').scrollIntoView({block:'nearest'});return}}
 if(!$('select').hidden||!$('modal').hidden){
   const dx=Math.abs(pad.x)>=Math.abs(pad.y)&&Math.abs(pad.x)>=.48?Math.sign(pad.x):0,dy=!dx&&Math.abs(pad.y)>=.48?Math.sign(pad.y):0,d=dx||dy*2;
   if(d&&(d!==menuDir||now>=menuNext)){menuNavigate(dx,dy);menuNext=now+(d!==menuDir?380:145)}
   menuDir=d;
   if(pad.pressed.confirm&&!padBlocked.has('confirm')){if(!$('select').hidden){if($('controls').open){$('controls').open=false;return}initSound();start()}else{const b=enabledModalButtons();const current=b.includes(document.activeElement)?document.activeElement:b[0];current?.click()}return}
   if(pad.pressed.back&&!padBlocked.has('back')){if($('controls').open){$('controls').open=false;return}if(paused)resume();else if(s?.mode==='lost'||s?.mode==='won')selectMenu()}
   return;
 }
 if(!paused&&s?.mode==='run')for(const k of ['jump','attack','special','dash','block','heavy','grab'])if(pad.pressed[k]&&!padBlocked.has(k))pending.add(k);
}
const controlKeys=new Set(['KeyA','KeyD','ArrowLeft','ArrowRight','KeyW','ArrowUp','KeyS','ArrowDown','Space','KeyJ','KeyF','KeyK','ShiftLeft','ShiftRight','ControlLeft','ControlRight','KeyZ','KeyL','KeyI','Escape','KeyP']);
const actionKey={Space:'jump',KeyJ:'attack',KeyF:'special',KeyK:'special',ShiftLeft:'dash',ShiftRight:'dash',ControlLeft:'block',ControlRight:'block',KeyZ:'block',KeyL:'heavy',KeyI:'grab'};
addEventListener('keydown',e=>{if(e.code==='Escape'&&expanded){expanded=false;fullscreenUI();e.preventDefault();return}if(controlKeys.has(e.code)||e.code==='Tab'||e.code==='Enter')setDevice('keyboard');if(!$('game').hidden&&controlKeys.has(e.code)&&!e.altKey&&!e.metaKey){if(e.target instanceof HTMLButtonElement&&(e.code==='Space'||e.code==='Enter'))return;if(e.code==='Escape'||e.code==='KeyP'){if(!e.repeat)togglePause();e.preventDefault();return;}if(!paused&&s?.mode==='run'){e.preventDefault();keys.add(e.code);if(actionKey[e.code]&&!e.repeat)pending.add(actionKey[e.code])}}});
addEventListener('keydown',e=>{if($('select').hidden&&$('modal').hidden)return;const dx=Number(e.code==='ArrowRight')-Number(e.code==='ArrowLeft'),dy=Number(e.code==='ArrowDown')-Number(e.code==='ArrowUp');if(!dx&&!dy)return;if(e.target.closest('details[open]'))return;if(!$('select').hidden&&e.target!==document.body&&!e.target.closest('#roster'))return;setDevice('keyboard');e.preventDefault();menuNavigate(dx,dy,false)});
addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>{clearInput();if(s?.mode==='run'&&!paused)pauseGame()});document.addEventListener('visibilitychange',()=>{if(document.hidden){clearInput();if(s?.mode==='run'&&!paused)pauseGame()}});
addEventListener('pointerdown',e=>setDevice(e.pointerType==='touch'?'touch':'keyboard'),{capture:true});
const controlDefs=[
 ['left','Move left','M15 5 8 12l7 7'],['up','Aim up','M5 15l7-7 7 7'],['right','Move right','M9 5l7 7-7 7'],['down','Crouch / aim down','M5 9l7 7 7-7'],
 ['dash','Mobility','M3 8h10M1 13h9m0-10 9 9-9 9'],['block','Defense','M12 2 21 6v6c0 5-4 8-9 10-5-2-9-5-9-10V6Z'],['grab','Grab','M5 12V7m4 5V4m4 7V3m4 9V6m0 6 3-2v5c0 4-3 6-7 6h-2c-3 0-5-2-7-5l-2-4 2-1 4 4'],
 ['jump','Jump','M12 20V4m-6 6 6-6 6 6M4 21h16'],['heavy','Heavy (hold / release)','M5 3h12v8H5zM9 11v10h4V11M19 5h3m-1-3v6'],['special','Special','M13 2 5 13h6l-1 9 9-13h-7Z'],['attack','Attack','M5 19 19 5l1-2-2 1L4 17m8-6 4 4M3 21l4-4']
];
function controlIcon(path){return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round" stroke-linecap="round"><path d="'+path+'"/></svg>'}
for(const [id,label,path] of controlDefs){const b=document.createElement('button');b.type='button';b.dataset.key=id;b.title=label;b.setAttribute('aria-label',label);b.innerHTML=controlIcon(path);document.querySelector(id==='left'||id==='up'||id==='right'||id==='down'?'#touch .move':'#touch .actions').append(b)}
for(const b of document.querySelectorAll('#touch button')){b.addEventListener('pointerdown',e=>{if(s?.mode!=='run'||paused)return;e.preventDefault();initSound();b.setPointerCapture(e.pointerId);touch.set(e.pointerId,b.dataset.key);pending.add(b.dataset.key);b.classList.add('pressed');});const up=e=>{touch.delete(e.pointerId);b.classList.toggle('pressed',active(b.dataset.key))};b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);b.addEventListener('lostpointercapture',up)}
function initSound(){if(mute)return;try{audio??=new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume().catch(()=>{})}catch{}}
function play(k,kind=''){
 if(mute||!audio||audio.state!=='running')return;
 const t=audio.currentTime;const o=audio.createOscillator(),g=audio.createGain();o.connect(g);g.connect(audio.destination);
 let start=120,end=35,dur=.10,volume=.06,type='triangle';
 if(k==='shot'){start=kind==='force'||kind==='lightning'?480:420;end=85;dur=.11;volume=.035;type='sawtooth';if(kind==='cannon'){start=95;end=25;dur=.32;volume=.22;type='triangle'}if(kind==='rocket'){start=195;end=42;dur=.23;volume=.067;type='triangle'}}
 if(k==='boom'){start=115;end=19;dur=.38;volume=.19;type='triangle'}
 if(k==='jetpack'){start=85;end=220;dur=.26;volume=.055;type='sawtooth'}
 if(k==='portal'){start=155;end=880;dur=.36;volume=.035;type='sine'}
 if(k==='reflect'){start=1050;end=270;dur=.13;volume=.045;type='triangle'}
 if(k==='ray'){start=260;end=960;dur=.28;volume=.05;type='square'}
 if(k==='veil'||k==='secondWind'){start=330;end=170;dur=.25;volume=.03;type='sine'}
 if(k==='swing'){start=175;end=70;dur=.08;volume=.027}
 if(k==='power'){start=190;end=28;dur=.34;volume=.11;type='sine'}
 if(k==='break'){start=970;end=130;dur=.13;volume=.04;type='square'}
 if(k==='hurt'){start=115;end=40;volume=.09;type='sawtooth'}
 if(k==='ko'){start=90;end=25;dur=.16;volume=.09}
 if(k==='dash'||k==='jump'){start=230;end=400;dur=.08;volume=.022}
 if(k==='clear'||k==='won'||k==='lift'){start=360;end=650;dur=.22;volume=.045;type='sine'}
 o.type=type;o.frequency.setValueAtTime(start,t);o.frequency.exponentialRampToValueAtTime(end,t+dur);g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(volume,t+.008);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.start(t);o.stop(t+dur+.015);
}
function soundLabel(){$('mute').textContent=mute?'Sound off':'Sound on';$('mute').setAttribute('aria-pressed',String(mute))}
$('mute').onclick=()=>{mute=!mute;soundLabel();try{localStorage.setItem('imeici-spire-mute',mute?'1':'0')}catch{}if(!mute)initSound()};soundLabel();$('pause').onclick=togglePause;
const heroChoices={morkk:'Axe · Grenades',deech:'Saber · Force rush',dax:'Rifle · Portals','dv-8':'Spectrum ray · EMP',maurice:'Cannon · Rockets',kreia:'Lightning · Invisibility'};
function heroSelect(h){selected=h;for(const b of $('roster').children)b.setAttribute('aria-pressed',String(b.dataset.id===h.id));$('feature').src='assets/'+h.id+'/attack.png';$('hero-name').textContent=h.name;$('hero-desc').textContent=heroChoices[h.id];$('start').setAttribute('aria-label','Play as '+h.name);$('start').textContent='Play';renderControls()}
for(const h of G.heroes){const b=document.createElement('button');b.type='button';b.dataset.id=h.id;b.setAttribute('aria-label','Select '+h.name);b.setAttribute('aria-pressed','false');b.innerHTML='<img alt="" src="assets/'+h.id+'/idle.png"><strong>'+h.name+'</strong>';b.onclick=()=>heroSelect(h);$('roster').append(b)}
heroSelect(selected);document.documentElement.dataset.input=lastDevice;renderControls();$('start').disabled=false;$('start').onclick=()=>start();
function start(){initSound();s=G.newState(selected.id,qa?314159:(Date.now()>>>0));paused=false;modalMode='';clearInput();eventFx.length=0;camX=0;camY=0;liftFlash=0;$('select').hidden=true;$('game').hidden=false;$('app').classList.add('playing');$('pause').disabled=false;$('portrait').src='assets/'+selected.id+'/idle.png';$('name').textContent=selected.name;closeModal();resize();sync();canvas.focus({preventScroll:true});scrollTo({top:0,behavior:'instant'})}
function selectMenu(){paused=false;s=null;clearInput();closeModal();$('game').hidden=true;$('select').hidden=false;$('app').classList.remove('playing');$('pause').disabled=true;$('start').focus({preventScroll:true})}
function closeModal(){$('modal').hidden=true;modalMode='';$('pause').textContent='Pause';$('controls').open=false;$('controls-home').append($('controls'))}
const iconPaths={
 impact:'M3 12h14m-5-5 5 5-5 5M3 6h5M3 18h5M20 3v18',
 tempo:'M12 3a9 9 0 1 0 9 9M12 6v6l4 2M17 3h5v5',
 launch:'M5 15l7-9 7 9M5 21l7-9 7 9',
 armor:'M12 3 21 7v5c0 5-4 8-9 10-5-2-9-5-9-10V7zM9 12h6m-3-3v6',
 edge:'M12 2v5m0 10v5M2 12h5m10 0h5M12 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12z',
 surge:'M13 2 5 13h6l-1 9 9-13h-7z',
 boots:'M9 3v9l6 4h5v5H3v-6l3-3V3zM3 17h16',
 lining:'M12 2 21 6v6c0 5-4 8-9 10-5-2-9-5-9-10V6zM12 7l-4 6h4l-1 5 5-7h-4z',
 siphon:'M4 10l8-5 8 5v9l-8 3-8-3zM4 10l8 4 8-4m-8 4v8M12 1v7m-3-3 3 3 3-3',
 collision:'M5 4h14v16H5zM3 9l9 3-9 3M21 7l-5 5 5 5',
 shock:'M12 2v12m-4-4 4 4 4-4M3 21l4-5 5 5 5-5 4 5',
 rally:'M12 20S3 15 3 9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c0 6-9 11-9 11zM7 12h3l2-4 2 7 2-3h2',
 chain:'M3 7l5-4 4 3-4 5M12 18l4 3 5-4-4-4M8 15l8-6',
 tractor:'M12 3a9 9 0 1 0 9 9M4 3l5 5M20 3l-5 5M2 12h7m6 0h7M9 12l3 3 3-3',
 glass:'M3 3h18v18H3zM14 3l-4 7 5 3-6 8M3 16l6-3m6 0 6-3',
 rebound:'M4 4l7 7M9 4v6H3M20 20l-7-7m2 7v-6h6',
 echo:'M5 9a4 4 0 1 0 0 6m3-10a8 8 0 1 1 0 14m4-17a12 12 0 0 1 0 22',
 clutch:'M12 3 21 7v5c0 5-4 8-9 10-5-2-9-5-9-10V7zM8 13l3 3 5-7',
 surplus:'M7 3h10v4l3 3v11H4V10l3-3zM12 11v7m-3-3h6',
 grenadeFrag:'M9 6V3h5l2 3m-8 2-2 3 1 8 5 3 5-3 1-8-2-3zM8 11l8 7m-9-3 10-4m-7-4 4 15',
 grenadeIon:'M7 7l5-3 5 3 3 6-3 6-5 2-5-2-3-6zM13 6l-5 8h5l-2 5 6-8h-5zM4 12H1m22 0h-3',
 grenadeThermal:'M7 8h10l2 3v8l-3 3H8l-3-3v-8zM9 8V3h6v5M7 12h10M9 20l3-7 3 7',
 grenadeCluster:'M12 2l5 4-2 5H9L7 6zM5 12l4 3-1 6H2l-1-6zM19 12l4 3-1 6h-6l-1-6zM12 10v5m-3 1 3-1 3 1',
 grenadeSize:'M8 2l2 7-7-2 4 6-5 4 8-1 2 6 3-7 7 2-4-5 4-6-7 2-3-6M9 12h6m-3-3v6',
 grenadeFuse:'M6 7h12v4l2 3v7H4v-7l2-3zM9 7V3h6M15 3l4-2m-8 12 5 3-5 3z',
 secondWind:'M12 21S3 16 3 9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c0 6-9 12-9 12zM5 11h4l2-4 3 9 2-5h3',
 saberRush:'M3 20l3-3 3 3-3 3zM6 17l13-14 3-1-1 4L9 20M3 13l7-7M11 3l4-2M12 22l8-7',
 saberReflect:'M3 20l4-4 3 3-4 4zM7 16 19 3l3-1-1 4-11 13M2 3l6 5-4 6m4-6 5-1m2 2 6 5m0-4v4h-4',
 portalSurge:'M12 2c6 0 10 4 10 10s-4 10-10 10S2 18 2 12 6 2 12 2zM12 5c4 0 6 3 6 7s-2 7-6 7-6-3-6-7 2-7 6-7zM8 12h9m-4-4 4 4-4 4',
 marksman:'M5 4l14 1 3 7-3 7-14 1-3-8zM12 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM12 2v6m0 8v6M2 12h6m8 0h6',
 techRay:'M3 8l9-5 9 5v9l-9 5-9-5zM3 8l9 5 9-5M12 13v9M9 7l6-3m-3 9 3-2m3 0 5-3m-6 7 4 1',
 overclock:'M6 4h12v16H6zM2 7h4M2 12h4M2 17h4M18 7h4m-4 5h4m-4 5h4m-8-11-5 7h4l-1 5 5-7h-4z',
 rocketRack:'M5 5l3-4 3 4v13l-3 4-3-4zM13 5l3-4 3 4v13l-3 4-3-4zM5 9h6m2 0h6M5 15h6m2 0h6M2 11h3m14 0h3',
 jetFuel:'M7 2h10v4l3 4v11H4V10l3-4zM7 7h10M7 15h10m-5-3v6M5 21l-2 1m16-1 2 1',
 shadowVeil:'M12 2l8 8 2 10-6-3-4 4-4-4-6 3 2-10zM6 10q6-5 12 0M7 12l3-1m4 0 3 1m-8 5 3 4 3-4',
 stormFocus:'M3 20l4-8 4 3 5-8 5 1M12 2l-5 7h5l-4 6 9-9h-5l2-4M3 20l6-3m-6 3 6 2',
 Grenade:'M8 6V3h7v4l4 4v7l-4 4H9l-4-4v-7zM6 11h12M6 16h12M9 8v13m6-13v13',
 Technique:'M12 3v5m0 8v5M3 12h5m8 0h5M6 6l3 3m6 6 3 3M18 6l-3 3m-6 6-3 3',
 Rig:'M12 2 21 6v6c0 5-4 8-9 10-5-2-9-5-9-10V6z',
 Tool:'M14 4a5 5 0 0 0-6 6L3 15l6 6 5-5a5 5 0 0 0 6-6l-4 3-4-4z',
 Supply:'M7 3h10v4l3 3v11H4V10l3-3zM12 11v7m-3-3h6'
};
// Faceted, original vector item art; use the identical glyph in all three
// views. Shape and metal/energy accents distinguish loot independently of rarity.
const iconFacets={
 impact:'M2 9h10V5l8 7-8 7v-4H2z',tempo:'M12 2a10 10 0 1 0 10 10H12z',launch:'M3 21l9-20 9 20-9-5z',
 armor:'M12 2l9 5v8l-9 8-9-8V7z',edge:'M12 3l7 4 3 5-3 5-7 4-7-4-3-5 3-5z',
 surge:'M14 1 3 14h8l-2 9 12-15h-8z',boots:'M8 2h7v9l5 3 2 6H2v-7l6-4z',
 lining:'M12 1l9 4v10l-9 8-9-8V5z',siphon:'M3 10l9-6 9 6v10l-9 3-9-3z',collision:'M5 3h14v19H5z',
 shock:'M12 2l4 8-4 4-4-4zM2 21l4-6 6 4 6-4 4 6z',rally:'M12 22 3 14 2 7 7 3l5 3 5-3 5 4-1 7z',
 chain:'M2 7l5-5 6 4-4 6zM12 18l5-7 5 5-5 6z',tractor:'M12 1l10 5v12l-10 5-10-5V6z',
 glass:'M3 2h18l-2 20H5z',rebound:'M2 2h8v8H2zM14 14h8v8h-8z',
 echo:'M2 12l5-7 6 2v10l-6 2zM15 3q8 5 8 9t-8 9z',clutch:'M12 1l9 5v9l-9 8-9-8V6z',
 surplus:'M7 2h10v5l4 3v12H3V10l4-3z',grenadeFrag:'M9 2h6l3 5 2 5-2 8-6 3-6-3-2-8 2-5z',
 grenadeIon:'M12 2l8 5 3 6-4 7-7 3-7-3-4-7 3-6z',grenadeThermal:'M8 2h8v5l4 4v9l-4 3H8l-4-3v-9l4-4z',
 grenadeCluster:'M12 1l6 6-3 5H9L6 7zM5 11l5 5-3 7H2l-2-7zM19 11l5 5-2 7h-5l-3-7z',
 grenadeSize:'M12 1l4 7 7-2-3 7 3 6-7-1-4 5-4-5-7 1 3-6-3-7 7 2z',
 grenadeFuse:'M6 6h12l3 7v9H3v-9z',secondWind:'M12 22 3 14 2 7 7 3l5 3 5-3 5 4-1 7z',
 saberRush:'M3 21l3-6L19 1l4 1-1 4L9 20l-4 3zM1 13l8-9 2 2-8 9z',
 saberReflect:'M3 21l3-6L19 1l4 1-1 4L9 20l-4 3zM1 1l7 6-2 3-5-3z',
 portalSurge:'M12 1a11 11 0 1 0 0 22 11 11 0 0 0 0-22zM12 6a6 6 0 1 1 0 12 6 6 0 0 1 0-12z',
 marksman:'M12 2l8 2 3 8-3 8-8 2-8-2-3-8 3-8z',techRay:'M12 1l10 6v11l-10 5-10-5V7z',
 overclock:'M5 3h14v18H5z',rocketRack:'M4 6l4-5 4 5v12l-4 5-4-5zM12 6l4-5 4 5v12l-4 5-4-5z',
 jetFuel:'M6 2h12v5l3 4v11H3V11l3-4z',shadowVeil:'M12 1 21 9l2 13-7-4-4 4-4-4-7 4L3 9z',
 stormFocus:'M15 1 6 10h6l-9 13 18-16h-7z',Technique:'M12 1l3 8 8 3-8 3-3 8-3-8-8-3 8-3z',
 Rig:'M12 1 22 6v8l-3 5-7 4-7-4-3-5V6z',Tool:'M15 2l7 3-5 7h-4l-9 10-4-5 10-9 1-5z',
 Supply:'M7 2h10v5l4 3v12H3V10l4-3z',Grenade:'M8 2h8v5l4 5v8l-4 3H8l-4-3v-8l4-5z'
};
const iconTones={
 impact:'#ffb870',tempo:'#9ddac7',launch:'#b6defa',armor:'#a4df9f',edge:'#ffd48a',surge:'#8be8ff',boots:'#d0b08a',lining:'#9bcdf8',siphon:'#91dfb0',collision:'#ffb783',shock:'#f5cb8e',rally:'#e6a0a8',chain:'#b0e2ff',tractor:'#92c9ff',glass:'#adf6ec',rebound:'#acebc6',echo:'#ceb4ff',clutch:'#a7d4ff',surplus:'#a6ebca',
 grenadeFrag:'#e6b575',grenadeIon:'#6edcff',grenadeThermal:'#ff8662',grenadeCluster:'#dfafff',grenadeSize:'#f6b967',grenadeFuse:'#ffa35c',secondWind:'#ffaba9',
 saberRush:'#ffe057',saberReflect:'#ffd765',portalSurge:'#78dcff',marksman:'#83e2e4',techRay:'#b6c5ff',overclock:'#ffb66d',rocketRack:'#f3b98a',jetFuel:'#ffc78c',shadowVeil:'#c2b3ff',stormFocus:'#dc9dff',
 Technique:'#d6eaff',Rig:'#94bffd',Tool:'#e7bf90',Supply:'#a5e1be',Grenade:'#e5b57e'
};
// Individual highlights give the token a recognizable physical silhouette at
// small HUD size, rather than just a generic outline in a different colour.
const iconAccents={
 impact:'M4 10h9V7l5 5-5 5v-3H4z',tempo:'M12 3a9 9 0 0 1 9 9h-9z',launch:'M12 3l4 10-4-2-4 2z',
 armor:'M10 8h4v3h3v4h-3v3h-4v-3H7v-4h3z',edge:'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10z',
 surge:'M13 2 5 13h6l-1 9 9-13h-7z',boots:'M8 3h5v8l5 4h3v3H4v-4l4-4z',
 lining:'M13 6 8 13h4l-1 5 6-8h-4z',siphon:'M4 11l8 4v5l-8-3zM13 15l7-4v5l-7 3z',
 collision:'M6 4h12v4H6zM6 16h12v4H6z',shock:'M12 3l3 7-3 4-3-4zM6 18l5 3H3zM18 18l3 3h-8z',
 rally:'M12 20 3 12 4 6 7 5l5 3 5-3 3 1 1 6z',chain:'M3 7l4-4 3 2-4 5zM14 17l4-4 3 3-4 5z',
 tractor:'M12 5l7 3v4h-4l-3-3-3 3H5V8z',glass:'M5 4h13l-5 6-7 3zM15 14l5-2-1 8h-6z',
 rebound:'M3 3h7v3H6v4H3zM14 18h4v-4h3v7h-7z',echo:'M3 9l5-3 4 3v6l-4 3-5-3zM15 5q7 7 0 14l3 2q8-9 0-18z',
 clutch:'M8 12l3 3 6-7 2 2-8 10-5-6z',surplus:'M9 11h6v3h3v4h-3v3H9v-3H6v-4h3z',
 grenadeFrag:'M7 9l3-2 5 1 2 3-4 3-6-2zM6 15l6 1-1 5-4-2zM14 15l4-2-1 6-4 2z',
 grenadeIon:'M12 4l6 4 2 6-3 5-5 2-5-2-3-5 2-6zM13 6l-5 8h5l-2 5 6-8h-5z',
 grenadeThermal:'M8 4h8v4H8zM6 12h12v3H6zM7 18l3-3 1 3 3-5 3 5-1 3H8z',
 grenadeCluster:'M12 3l4 4-2 3h-4L8 7zM5 14l3 3-2 4H3l-1-4zM19 14l3 3-1 4h-3l-2-4z',
 grenadeSize:'M12 5l2 5 5-2-3 4 3 4-5-1-2 5-2-5-5 1 3-4-3-4 5 2z',
 grenadeFuse:'M7 7h10v3H7zM9 12l7 4-7 4z',secondWind:'M12 20 4 12 5 7l3-2 4 3 4-3 3 2 1 5z',
 saberRush:'M5 17l4 3L21 4l1-2-3 2zM2 12l6-7 2 2-7 8z',
 saberReflect:'M6 16l4 3L22 3l-3 1zM3 4l5 4-2 2-4-4zM15 11l6 5-2 2-5-5z',
 portalSurge:'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 5a7 7 0 1 1 0 14 7 7 0 0 1 0-14z',
 marksman:'M12 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12z',techRay:'M12 3 20 8l-8 5-8-5zM13 14l7-5v8l-7 4z',
 overclock:'M8 5h8v3H8zM13 9l-5 6h4l-1 4 5-6h-4z',rocketRack:'M5 8h6v4H5zM13 8h6v4h-6zM5 16h6v3H5zM13 16h6v3h-6z',
 jetFuel:'M8 3h8v5H8zM6 11h12v3H6zM6 17h12v3H6z',shadowVeil:'M12 3l7 7 1 7-4-3-4 4-4-4-4 3 1-7z',
 stormFocus:'M15 2 8 10h5L5 20l14-12h-6z',Technique:'M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2z',
 Rig:'M12 3 19 7v7l-7 6-7-6V7z',Tool:'M5 17l4 3 9-10-3-3z',Supply:'M10 10h4v4h4v4h-4v3h-4v-3H6v-4h4z',
 Grenade:'M6 11h12v3H6zM6 17h12v3H6z'
};
const toneShade=(hex,amount)=>'#'+hex.slice(1).match(/../g).map(x=>Math.round(parseInt(x,16)*amount).toString(16).padStart(2,'0')).join('');
function glyph(id,cls){
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
 svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('class',cls);svg.setAttribute('aria-hidden','true');svg.dataset.icon=id;
 const add=(d,fill,stroke,width,opacity=1)=>{const p=document.createElementNS(ns,'path');p.setAttribute('d',d);p.setAttribute('fill',fill);p.setAttribute('stroke',stroke);p.setAttribute('stroke-width',width);p.setAttribute('stroke-linecap','round');p.setAttribute('stroke-linejoin','round');p.setAttribute('opacity',opacity);p.setAttribute('fill-rule','evenodd');svg.append(p)};
 const tone=iconTones[id]||'#d3e4f4',facet=iconFacets[id]||iconFacets.Technique,path=iconPaths[id]||iconPaths.Technique;
 add(facet,'#0a1420','#02070e',1.8);add(facet,toneShade(tone,.38),toneShade(tone,.68),.7);if(iconAccents[id])add(iconAccents[id],tone,'none',0,.65);add(path,'none','#0c1521',2.6,.86);add(path,'none',tone,1.42);return svg;
}
function lootToken(item,status='active'){
 const el=document.createElement('span');el.className='loot-token';el.dataset.loot=item.id;el.dataset.group=item.group;el.dataset.status=status;el.style.setProperty('--rarity',item.color);
 const desc=item.name+' · '+item.rarity+' · '+item.group+' · '+item.desc+(status==='active'?'':status==='spent'?' · Used':' · Replaced');
 el.title=desc;el.setAttribute('aria-label',desc);el.setAttribute('role','listitem');el.append(glyph(item.id,'loot-icon'));return el;
}
function syncLoot(){
 const strip=$('loot-hud'),items=G.lootInventory(s),key=items.map(x=>x.item.id).join(',');
 if(strip.dataset.key===key)return;strip.dataset.key=key;
 strip.replaceChildren(...items.map(x=>lootToken(x.item,x.status)));strip.hidden=!items.length;
}
function resultLoot(){
 const entries=G.lootInventory(s,true);if(!entries.length)return;
 const strip=document.createElement('div');strip.className='result-loot';strip.setAttribute('role','list');strip.setAttribute('aria-label','Run loot');strip.append(...entries.map(x=>lootToken(x.item,x.status)));$('modal-body').insertBefore(strip,$('modal-buttons'));
}
function showModal(mode,title,description,buttons){
 if(modalMode===mode)return;modalMode=mode;$('modal').dataset.mode=mode;clearInput();$('modal-title').textContent=title;$('modal-title').classList.toggle('sr',mode==='pause');$('modal-text').textContent=description;$('modal-buttons').replaceChildren();$('modal-extras').replaceChildren();$('modal-body').querySelector('.result-stats')?.remove();$('modal-body').querySelector('.result-loot')?.remove();
 for(const entry of buttons){const b=document.createElement('button');b.type='button';if(entry.primary)b.className='primary';
 if(entry.reward){const r=entry.reward;b.className='reward-card';b.style.setProperty('--rarity',r.color);b.dataset.rarity=r.tier;b.dataset.reward=r.id;
 const art=document.createElement('div');art.className='reward-art';art.append(glyph(r.id,'reward-icon'));const marks=document.createElement('div');marks.className='reward-marks';marks.append(glyph(r.group,'reward-type'));const pips=document.createElement('div');pips.className='rarity-pips';for(let i=0;i<4;i++){const pip=document.createElement('i');if(i<=r.tier)pip.className='lit';pips.append(pip)}marks.append(pips);art.append(marks);b.append(art);
 const label=document.createElement('b');label.textContent=entry.label;const desc=document.createElement('span');desc.className='reward-desc';desc.textContent=entry.desc;b.append(label,desc);
 if(entry.effect){const sub=document.createElement('em');sub.textContent='Replaces '+entry.effect;b.append(sub)}
 const accessible=[r.name,r.rarity,r.group,r.desc,entry.effect?'Replaces '+entry.effect:''].filter(Boolean).join('. ');b.setAttribute('aria-label',accessible);b.title=r.rarity+' · '+r.group;
 }else if(entry.desc){let title=document.createElement('b');title.textContent=entry.label;let desc=document.createElement('span');desc.textContent=entry.desc;b.append(title,desc);if(entry.color)b.style.borderLeft='5px solid '+entry.color}else b.textContent=entry.label;
 b.onclick=entry.cb;$('modal-buttons').append(b)}
 $('modal').hidden=false;const first=$('modal-buttons').querySelector('button');lastDevice==='gamepad'?padFocus(first):first?.focus({preventScroll:true});
}
function pauseGame(){if(!s||s.mode!=='run')return;paused=true;s.p.charging=false;s.p.charge=0;$('pause').textContent='Resume';showModal('pause','Paused','',[{label:'Resume',primary:true,cb:resume},{label:'Restart',cb:start},{label:'Change fighter',cb:selectMenu}]);$('modal-extras').append($('controls'));$('controls').open=false;renderControls()}
function resume(){paused=false;closeModal();clearInput();canvas.focus({preventScroll:true})}
function togglePause(){if(!s||s.mode!=='run')return;paused?resume():pauseGame()}
document.addEventListener('keydown',e=>{if($('modal').hidden||e.key!=='Tab')return;const all=enabledModalButtons();if(!all.length)return;const first=all[0],last=all.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}});
function sync(){if(!s)return;const p=s.p,st=G.stages[s.stage];$('health').setAttribute('aria-valuemax',p.maxHp);$('health').setAttribute('aria-valuenow',Math.ceil(p.hp));$('health').firstElementChild.style.width=(p.hp/p.maxHp*100)+'%';$('hp').textContent=Math.ceil(p.hp)+'/'+p.maxHp;$('floor').textContent=digits(st.level);$('stage-name').textContent=st.name;$('score').textContent=Math.round(s.score).toLocaleString();$('combo').textContent=s.combo>1?s.combo+' hit combo':'';$('remaining').textContent=s.clear?'Lift open':s.reinforce>0?'Reinforcements':s.enemies.filter(e=>e.hp>0).length+' left · '+(s.wave+1)+'/2';const meter=$('special-meter'),total=G.specialTime(s),charge=G.clamp(1-p.specialCd/total,0,1),charged=p.specialCd<=0;meter.style.setProperty('--charge',Math.round(charge*100)+'%');meter.dataset.ready=String(charged);const specialButton=document.querySelector('#touch [data-key=special]');specialButton.style.setProperty('--charge',Math.round(charge*100)+'%');specialButton.dataset.ready=String(charged);specialButton.title=s.hero.power+' · '+Math.round(charge*100)+'%';specialButton.setAttribute('aria-label','Special: '+s.hero.power+' · '+Math.round(charge*100)+'%');meter.setAttribute('aria-valuenow',Math.round(charge*100));meter.setAttribute('aria-label',s.hero.power+' charge');meter.title=s.hero.power;$('special-status').textContent=charged?'Charged':Math.round(charge*100)+'%';const shield=$('shield');if(shield){const v=Math.max(0,Math.min(100,p.shield??100));shield.firstElementChild.style.width=v+'%';shield.setAttribute('aria-valuenow',Math.round(v));shield.setAttribute('aria-label',s.hero.defense+(G.defenseTime(s)?' cooldown':' capacity'));shield.title=s.hero.defense;const icon=document.querySelector('.shield-icon path');const paths={morkk:'M12 21 3 12C-1 7 5 2 9 5L12 8 15 5C19 2 25 7 21 12Z',deech:'M4 20 8 16M7 13 11 17M10 14 21 3',kreia:'M4 21 9 13H4l9-10v8h7l-9 10v-7Z','dv-8':'M12 2 21 7V17L12 22 3 17V7Z',maurice:'M12 2 21 6v6c0 5-4.5 8.2-9 10-4.5-1.8-9-5-9-10V6Z',dax:'M12 2 21 6v6c0 5-4.5 8.2-9 10-4.5-1.8-9-5-9-10V6Z'};if(icon&&icon.getAttribute('d')!==paths[s.hero.id])icon.setAttribute('d',paths[s.hero.id]);const def=document.querySelector('#touch [data-key=block]'),mob=document.querySelector('#touch [data-key=dash]');if(def){def.setAttribute('aria-label',s.hero.defense);def.title=s.hero.defense}if(mob){mob.setAttribute('aria-label',s.hero.mobility);mob.title=s.hero.mobility}}if($('shield-status'))$('shield-status').textContent=Math.round(p.shield??100)+'/100';shield.dataset.broken=String(p.shieldBroken>0);
 $('steps').setAttribute('aria-label','Floor '+(s.stage+1)+' of '+G.stages.length);if($('steps').dataset.stage!==String(s.stage)){$('steps').dataset.stage=String(s.stage);$('steps').replaceChildren(...G.stages.map((f,i)=>{const a=document.createElement('i');a.className=i<s.stage?'done':i===s.stage?'current':'';return a}))}
 syncLoot();
 if(s.mode==='upgrade'){showModal('upgrade','Pick one','',s.choice.map(x=>({label:x.name,desc:x.desc,reward:x,effect:(x.group==='Rig'||x.group==='Tool')&&s.gear[x.group]?G.byId[s.gear[x.group]].name:'',cb:()=>{G.choose(s,x.id);closeModal();liftFlash=1;canvas.focus({preventScroll:true})}})))}
 if((s.mode==='won'||s.mode==='lost')&&modalMode!==s.mode){
  if(s.score>best){best=Math.round(s.score);try{localStorage.setItem('imeici-spire-best',String(best))}catch{}}
  showModal(s.mode,s.mode==='won'?'Extracted':'Defeated','',[{label:'Retry',primary:true,cb:start},{label:'Change fighter',cb:selectMenu}]);
  const stats=document.createElement('dl');stats.className='result-stats';
  const points=Math.round(s.score),newBest=points>=best,entries=[['Score',points.toLocaleString()]];
  if(best>points)entries.push(['Best',best.toLocaleString()]);entries.push(['KOs',s.ko],['Combo',s.bestCombo+'×']);
  for(const [name,value] of entries){const box=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=name;dd.textContent=value;if(name==='Score'){box.className='result-main';if(newBest){const badge=document.createElement('span');badge.className='best-mark';badge.title='Personal best';badge.setAttribute('aria-label','Personal best');badge.innerHTML=controlIcon('M7 3h10v8c0 4-2 6-5 6s-5-2-5-6zM7 5H3v3c0 3 2 5 5 5m9-8h4v3c0 3-2 5-5 5M12 17v4m-5 0h10');dd.append(badge)}}box.append(dd,dt);stats.append(box)}$('modal-body').insertBefore(stats,$('modal-buttons'));resultLoot();
 }
}
function consume(){if(!s)return;for(const e of s.events.splice(0)){if(['hit','shot','break','power','hurt','ko','swing','dash','jump','clear','won','lift','heavy','grab','shieldBreak','boom','jetpack','portal','reflect','ray','veil','secondWind'].includes(e.k))play(e.k,e.kind);if(e.k==='pulse')eventFx.push({...e,ring:true,life:.33,max:.33});if(e.k==='arc')eventFx.push({...e,arc:true,life:.18,max:.18,color:e.color||'#94e7ff'});if(e.k==='saberArc')eventFx.push({...e,arc:true,saber:true,life:.16,max:.16,color:'#ffdc38'});if(e.k==='ray')eventFx.push({...e,arc:true,ray:true,life:.30,max:.30});if(e.k==='portal')eventFx.push({...e,portal:true,life:.72,max:.72,color:'#53dfff'});if(e.k==='secondWind'||e.k==='veil'||e.k==='repulse')eventFx.push({...e,ring:true,r:75,life:.4,max:.4,color:e.k==='secondWind'?'#a5e4a0':s.hero.color});if(e.k==='block')eventFx.push({x:e.x,y:e.y-38,ring:true,r:66,life:.22,max:.22,color:'#a5efff'});if(e.k==='power'){eventFx.push({x:s.p.x,y:s.p.y-48,ring:true,life:.45,max:.45,color:s.hero.color});}if(e.k==='clear')$('announcement').textContent='Floor clear. Move to the lift at the right.';if(e.k==='floor')$('announcement').textContent='Floor '+G.stages[s.stage].level+': '+G.stages[s.stage].name;}
 if(eventFx.length>48)eventFx.splice(0,eventFx.length-48);
}
function resize(){if($('game').hidden)return;const r=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);if(r.width<1||r.height<1)return;canvas.width=Math.round(r.width*dpr);canvas.height=Math.round(r.height*dpr);const base=Math.min(canvas.height/G.H,canvas.width/Math.min(G.W,420));scale=Math.max(base,Math.min(canvas.width/G.W,canvas.height/365));viewW=Math.min(G.W,canvas.width/scale);viewH=Math.min(G.H,canvas.height/scale);ox=Math.max(0,(canvas.width-G.W*scale)/2);oy=Math.max(0,(canvas.height-G.H*scale)/2);camX=G.clamp(s?s.p.x-viewW*.5:0,0,Math.max(0,G.W-viewW));camY=G.clamp(s?s.p.y-viewH*.80:0,0,Math.max(0,G.H-viewH))}
new ResizeObserver(()=>{if(s)resize()}).observe($('arena'));
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
function line(x1,y1,x2,y2,c,w=1){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke()}
function poly(pts,fill,stroke=null,w=1){ctx.beginPath();for(let i=0;i<pts.length;i++)i?ctx.lineTo(...pts[i]):ctx.moveTo(...pts[i]);ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=w;ctx.stroke()}}
function glow(x,y,r,color){let g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'transparent');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2)}
function platform(x1,y,x2,main=false){const h=main?45:16;rect(x1,y,x2-x1,h,'#141e2d');rect(x1,y,x2-x1,4,'#bcc8d0');rect(x1,y+5,x2-x1,4,'#455b77');rect(x1,y+h-4,x2-x1,4,'#202b3e');for(let x=x1+14;x<x2-7;x+=41){line(x,y+10,x+12,y+h-5,'#2e4057',2)}if(!main){line(x1,y-40,x2,y-40,'#7e96aa88',3);for(let x=x1;x<=x2;x+=42)line(x,y-40,x,y-3,'#7793ad77',3)}}
function hazardArt(h){
 // Hazard cues are geometry and animated state, never prose.
 const active=h.phase==='active'||h.phase==='closed',warn=h.phase==='warning',ink=active?'#ff7567':warn?'#ffce78':'#718d9d';
 if(h.kind==='door'){
  const x=h.x,y=h.bottom-h.height;
  rect(x-26,y-20,52,22,'#27394b');rect(x-22,y-17,44,4,'#9baeb7');
  for(let i=0;i<3;i++)rect(x-17+i*14,y-9,9,6,ink);
  if(h.phase==='closed'){
   rect(x-18,y,36,h.height,'#242f40');rect(x-12,y+6,24,h.height-11,'#526578');rect(x-3,y+8,6,h.height-16,'#a5b5bb');
   for(let i=9;i<h.height-18;i+=24)poly([[x-15,y+i],[x+14,y+i+12],[x+14,y+i+19],[x-15,y+i+7]],'#c88b4c');line(x-18,y,x-18,h.bottom,'#ffad8f',3);line(x+18,y,x+18,h.bottom,'#ffad8f',3);
  }else if(warn){ctx.save();ctx.setLineDash([9,8]);line(x,y,x,h.bottom,'#ffce78',3);ctx.restore();poly([[x-19,y+4],[x+19,y+4],[x,y+22]],'#ffce78')}
  rect(x-24,h.bottom-4,48,5,'#7d8791');return;
 }
 if(h.kind==='turret'){
  const x=h.x,y=h.y,dir=h.aim||1;
  rect(x-20,y+20,40,11,'#1a2737');rect(x-10,y+4,20,23,'#4d6272');poly([[x-24,y-8],[x-13,y-18],[x+13,y-18],[x+24,y-8],[x+17,y+12],[x-17,y+12]],'#39495c','#8399a8',2);
  rect(x-7,y-10,14,10,ink);line(x,y,x+dir*31,y,'#0e1823',12);line(x+dir*19,y-2,x+dir*32,y-2,ink,4);if(warn){ctx.save();ctx.setLineDash([12,10]);line(x+dir*40,y,x+dir*h.range,y,'#ffce78c0',2.5);ctx.restore();glow(x+dir*33,y,22,'#ffce7844')}return;
 }
 if(h.kind==='edge'){
  rect(h.a,h.y-7,h.b-h.a,8,'#4e5963');
  for(let x=h.a+4;x<h.b-7;x+=13)line(x,h.y-7,x+6,h.y-1,ink,3);
  if(warn||active){ctx.strokeStyle=ink;ctx.lineWidth=active?4:2;ctx.beginPath();for(let x=h.a;x<=h.b;x+=6){const y=h.y-17+Math.sin(s.time*32+x)*6;ctx.lineTo(x,y)}ctx.stroke()}if(active)glow((h.a+h.b)/2,h.y-16,26,'#ff756744');
 }
}
function background(st){
 const w=G.W,h=G.H,floor=G.FLOOR;
 if(city.complete&&city.naturalWidth){const imgW=city.naturalWidth,imgH=city.naturalHeight,k=Math.max(w/imgW,h/imgH);ctx.drawImage(city,(w-imgW*k)*.5-camX*.025,(h-imgH*k)*.5-st.level*.04,imgW*k+camX*.025,imgH*k+st.level*.05)}else rect(0,0,w,h,'#222b51');
 rect(0,0,w,h,'#0e162c60');const v=ctx.createLinearGradient(0,0,0,h);v.addColorStop(0,'#080f1eea');v.addColorStop(.28,'#0c162245');v.addColorStop(.75,'#0c14282e');v.addColorStop(1,'#080f1ef0');rect(0,0,w,h,v);
 // Distinct architecture on each deck: loading gantry, windows, lab conduits, security vault, open rooftop.
 if(s.stage<4){for(let x=18;x<w;x+=(s.stage===0?285:s.stage===1?205:255)){const tall=floor-61;rect(x,61,s.stage===0?20:11,tall,'#142136dc');rect(x+2,61,2,tall,'#8ba3bd77');line(x,80,x+195,80,'#28394f',5)}
 rect(0,58,w,24,'#18283b');rect(0,58,w,3,'#63788d');for(let x=20;x<w;x+=110){rect(x,81,60,5,st.tint);glow(x+30,85,37,st.tint+'30')}}
 if(s.stage===0){for(let x=140;x<w;x+=400){line(x,84,x+95,180,'#604f48',8);line(x+95,180,x+210,84,'#604f48',8);rect(x+92,180,8,66,'#22384c');rect(x+75,245,40,14,'#85706a')}}
 if(s.stage===1){for(let x=100;x<w;x+=300){poly([[x,125],[x+160,91],[x+222,176],[x+196,445],[x+42,470]],'#61c8ed0c','#91cbd32c',2);line(x+42,470,x+160,91,'#7fbfd928',4)}}
 if(s.stage===2){for(let x=160;x<w;x+=340){line(x,92,x,292,'#315b68',12);line(x,292,x+185,292,'#315b68',12);line(x+185,292,x+185,470,'#315b68',12);line(x+4,94,x+4,289,'#73dccd44',3);rect(x+144,410,80,60,'#112d3b');rect(x+152,420,64,27,'#539d9360');for(let j=0;j<4;j++)rect(x+158+j*14,427,8,8,'#74dabb75')}}
 if(s.stage===3){for(let x=100;x<w;x+=390){poly([[x,95],[x+220,95],[x+260,138],[x+260,470],[x,470]],'#10162396','#495163',6);line(x+16,120,x+16,465,'#8a4d62',3);line(x+241,143,x+241,465,'#8a4d62',3);rect(x+25,140,213,5,'#e07b8b50')}}
 if(s.stage===4){for(let x=12;x<w;x+=48)line(x,floor-78,x,floor-1,'#677e9a',3);line(0,floor-76,w,floor-76,'#536d87',5);line(0,floor-46,w,floor-46,'#63788d',2);rect(26,158,18,floor-158,'#1d2d40');rect(w-65,200,18,floor-200,'#1d2d40');line(0,190,120,100,'#34475c',7);for(let x=320;x<w;x+=410){line(x,190,x,315,'#6c8098',5);line(x-27,216,x+27,216,'#6c8098',3);glow(x,190,25,'#ffcc8950')}}
 for(const [x1,y,x2] of st.platforms){line(x1,y+15,x1+52,y+71,'#29384e',6);line(x2,y+15,x2-52,y+71,'#26394e',6);platform(x1,y,x2)}
 const gap=G.gaps[s.stage];if(gap){platform(0,floor,gap[0],true);platform(gap[1],floor,w,true)}else platform(0,floor,w,true);
 rect(0,floor+46,w,h-floor-46,'#0d1423');for(let x=20;x<w;x+=180){rect(x,floor+55,123,9,'#1a2c46');rect(x,floor+55,39,2,st.tint+'c8')}
 if(gap){const [a,b]=gap;let g=ctx.createLinearGradient(a,0,b,0);g.addColorStop(0,'#541c2617');g.addColorStop(.5,'#050811');g.addColorStop(1,'#541c2617');rect(a,floor,b-a,h-floor,g);
 for(let i=0;i<4;i++){let y=floor+7+(i*22-s.time*49%22+22)%88;line(a+5,y,b-5,y,'#c07a7266',2)}
 rect(a-5,floor-7,11,28,'#f7c363');rect(b-6,floor-7,11,28,'#f7c363');for(const x of [a+9,b-17])for(let i=0;i<4;i++)line(x,floor+8+i*17,x+7,floor+15+i*17,'#ef956d',3)}
 for(let x=6;x<w;x+=165){if(gap&&x>gap[0]-20&&x<gap[1]+20)continue;poly([[x,floor+7],[x+20,floor+7],[x+12,floor+15],[x-7,floor+15]],'#ffc18080')}
 for(const h of s.hazards||[])hazardArt(h);
 const lx=w-108,ly=floor-218,lc=s.clear?'#b9f3a1':'#eb727b';
 rect(lx,ly,104,218,'#0b1422e8');rect(lx+4,ly+4,96,214,'#33485b');rect(lx+8,ly+9,88,194,'#111d2c');rect(lx+14,ly+17,36,176,'#293d53');rect(lx+54,ly+17,36,176,'#293d53');line(lx+52,ly+10,lx+52,ly+207,'#0a101b',3);rect(lx+7,ly-20,90,18,lc);glow(lx+52,ly-10,45,lc+'3d');if(s.clear){line(lx+43,ly-7,lx+52,ly-14,'#132318',3);line(lx+52,ly-14,lx+61,ly-7,'#132318',3)}else{ctx.fillStyle='#2c1017';ctx.fillRect(lx+46,ly-12,12,9);ctx.strokeStyle='#2c1017';ctx.lineWidth=2;ctx.beginPath();ctx.arc(lx+52,ly-12,4,Math.PI,0);ctx.stroke()}
 if(s.clear){ctx.strokeStyle=lc;ctx.lineWidth=3;ctx.strokeRect(lx+3,ly+3,98,213);ctx.fillStyle=lc;ctx.beginPath();ctx.moveTo(lx+52,ly-42);ctx.lineTo(lx+41,ly-27);ctx.lineTo(lx+63,ly-27);ctx.fill()}
}
function prop(o){if(o.broken)return;const x=o.x-o.w/2,y=o.y-o.h;
 if(o.type==='crate'){rect(x,y,o.w,o.h,'#504e4a');rect(x+3,y+3,o.w-6,o.h-6,'#786e61');poly([[x+6,y+7],[x+o.w-6,y+7],[x+o.w-19,y+15],[x+19,y+15]],'#a28d73');rect(x+6,y+12,o.w-12,o.h-17,'#524d49');line(x+7,y+o.h-6,x+o.w-7,y+13,'#9e8666',5);line(x+7,y+13,x+o.w-7,y+o.h-6,'#9e8666',5);rect(x+o.w/2-7,y+15,14,5,'#f5b461')}
 else if(o.type==='glass'){rect(x-3,y-5,o.w+6,o.h+5,'#223851');rect(x+1,y,o.w-2,o.h,'#58c4e04d');rect(x+4,y+3,3,o.h-6,'#b9f6ffcb');line(x+3,y+o.h-10,x+o.w-4,y+10,'#d4fdff99',2)}
 else{rect(x+5,y+25,o.w-10,o.h-25,'#314557');poly([[x,y+15],[x+o.w-7,y],[x+o.w,y+25],[x+7,y+30]],'#5b8197','#98b8c3',2);poly([[x+10,y+15],[x+o.w-11,y+4],[x+o.w-7,y+17],[x+13,y+23]],'#50e8c3');rect(x+8,y+36,o.w-16,4,'#48cc9d');rect(x+3,o.y-4,o.w-6,4,'#8aa2af')}
}
function enemyNodes(e){const moving=Math.min(1,Math.abs(e.vx)/110),t=s.time*12+e.id,step=Math.sin(t)*14*moving,opp=-step,w=e.wind>0,st=e.stun>0;let head=[0,-82],sh=[0,-62],hip=[0,-36];const lean=st?G.clamp(e.vx/30,-13,13):w?-e.dir*8:e.dir*moving*5;head[0]=lean;sh[0]=lean*.65;const arm=w?e.dir*31:e.dir*19;
 return [[head[0],head[1]],[sh[0],sh[1]],[0,-36],[-16,-48],[-24+(w?arm:step*.4),-31-(w?12:0)],[16,-48],[24+(w?arm:opp*.4),-31-(w?12:0)],[-11+step*.45,-18],[-16+step,0],[11+opp*.45,-18],[16+opp,0]].map(([x,y])=>({x:e.x+x*(G.types[e.type]?.heavy?1.14:1),y:e.y+y*(G.types[e.type]?.heavy?1.14:1)}))}
function tube(a,b,color,outline,w){line(a.x,a.y,b.x,b.y,outline,w+5);line(a.x,a.y,b.x,b.y,color,w);line(a.x-1,a.y-1,b.x-1,b.y-1,'#ffffff35',2)}
function boneImage(im,a,b,w,pad=4,dir=1,shade=0){if(!im.complete||!im.naturalWidth)return false;const dx=b.x-a.x,dy=b.y-a.y,l=Math.hypot(dx,dy);ctx.save();ctx.translate(a.x,a.y);ctx.rotate(Math.atan2(dy,dx)-Math.PI/2);ctx.scale(dir,1);if(shade)ctx.filter='brightness('+shade+')';ctx.drawImage(im,-w/2,-pad,w,l+pad*2);ctx.restore();return true}
function drawRig(n,type,alpha=1,dir=1,flash=0,rag=false){ctx.save();ctx.globalAlpha=alpha;ctx.lineCap='round';const spec=G.types[type]||{},isElite=!!spec.heavy,isTech=type==='tech'||type==='warden',isOfficer=type==='guard'||type==='captain',color=flash>0?'#fff0cb':isElite?'#303a48':isOfficer?(type==='captain'?'#596d69':'#636a79'):isTech?'#b38755':'#dce4e9',dark='#10141f',trim=isElite?'#67cfa6':isOfficer?'#899e98':isTech?'#ddbf8c':'#6a8599',z=isElite?1.16:1,art=armor[isElite?'elite':isTech?'tech':'white'];
 const drawBone=(part,a,b,w,pad=3,shade=1)=>{if(isOfficer){
  const u=n[a],v=n[b],dx=v.x-u.x,dy=v.y-u.y,L=Math.hypot(dx,dy),lw=(part==='torso'?w*.92:w*.78);ctx.save();ctx.translate(u.x,u.y);ctx.rotate(Math.atan2(dy,dx)-Math.PI/2);
  const c=ctx.createLinearGradient(-lw/2,0,lw/2,0);c.addColorStop(0,'#28323e');c.addColorStop(.25,type==='captain'?'#596c64':'#596574');c.addColorStop(.60,type==='captain'?'#7d8e83':'#788495');c.addColorStop(1,'#343f4d');
  poly([[-lw*.47,-pad],[lw*.47,-pad],[lw*.52,L*.30],[lw*.39,L+2],[-lw*.4,L+2],[-lw*.52,L*.30]],c,'#151e29',1.9);
  line(-lw*.24,1,-lw*.19,L-1,'#b5c0cb55',1);line(lw*.22,L*.72,lw*.25,L-1,'#26333e',1.4);
  if(part==='fore'){rect(-lw*.34,L-3,lw*.68,7,'#252f3b')}if(part==='shin'){rect(-lw*.39,L-9,lw*.78,11,'#273039');rect(-lw*.51,L-2,lw*1.02,5,'#202832');}
  if(part==='torso'&&type==='captain'){poly([[-lw*.49,3],[lw*.49,3],[lw*.36,L*.65],[-lw*.36,L*.65]],'#6b7c73','#b1baad',1.25);line(-lw*.35,8,lw*.32,8,'#313d3b',2)}
  ctx.restore();return
 }if(!boneImage(art[part],n[a],n[b],w*z,pad*z,dir,flash>0?1.38:isElite?shade*.60:shade))tube(n[a],n[b],color,dark,w*z)};
 // The same linked armor pieces are used for walking, attacks and physically simulated ragdolls.
 drawBone('thigh',2,9,18,3,.75);drawBone('shin',9,10,18,3,.76);drawBone('upper',1,5,13,3,.76);drawBone('fore',5,6,13,3,.78);
 drawBone('thigh',2,7,18);drawBone('shin',7,8,18);
 drawBone('torso',1,2,isOfficer?29:35,5);if(isOfficer){const x=n[1].x,y=n[1].y;poly([[x-15,y-6],[x-8,y-10],[x,y-5],[x+8,y-10],[x+15,y-6],[x+10,y+1],[x-10,y+1]],type==='captain'?'#73857a':'#455264','#202a33',1.2);rect(x-13,y+20,26,5,'#252e37');rect(x-2,y+20,5,4,'#9ca7aa');rect(x+3,y+3,7,4,type==='captain'?'#ffbe74':'#8cb6bc');if(type==='captain')rect(x+5,y+3,3,3,'#f0ead5');}
 drawBone('upper',1,3,14);drawBone('fore',3,4,14);
 const mid=n[1],top=n[0];ctx.save();ctx.translate(top.x,top.y);ctx.rotate(Math.atan2(top.y-mid.y,top.x-mid.x)+Math.PI/2);ctx.scale(dir,1);
 if(isOfficer){poly([[-10,-9],[-9,-15],[8,-15],[12,-10],[10,7],[4,13],[-5,13],[-10,6]],'#bda28c',dark,1.7);poly([[-11,-5],[-7,-2],[-4,7],[0,12],[-5,13],[-10,6]],'#806c60');poly([[-13,-15],[-8,-20],[8,-20],[14,-15],[14,-10],[-12,-10]],type==='captain'?'#556a66':'#485567','#202a33',1.5);rect(-10,-10,23,3,'#293746');line(-10,-16,8,-16,'#83929a',1);rect(5,-3,3,2,'#302c2d');line(3,5,8,5,'#8a6e5e',1)}
 else if(art.helmet.complete&&art.helmet.naturalWidth){if(flash>0)ctx.filter='brightness(1.4)';else if(isElite)ctx.filter='brightness(.55)';ctx.drawImage(art.helmet,-17*z,-19*z,34*z,34*z);ctx.filter='none'}
 else poly([[-13*z,-10*z],[-8*z,-17*z],[9*z,-17*z],[14*z,-9*z],[14*z,9*z],[9*z,14*z],[-9*z,14*z],[-14*z,8*z]],color,dark,3);
 if(isElite){line(-10*z,-2,-3*z,-2,'#70eab9',2.8);line(3*z,-2,10*z,-2,'#70eab9',2.8);glow(0,0,18,'#56d5ad55')}
 ctx.restore();if(!rag){const hand=dir>0?n[6]:n[4],x=hand.x,y=hand.y-7;
 if(spec.ranged){const len=spec.weapon==='pistol'?15:spec.weapon==='heavyRifle'?44:34;line(x-dir*9,y,x+dir*len,y,'#080d17',spec.weapon==='heavyRifle'?13:spec.weapon==='pistol'?8:11);line(x+dir*7,y-2,x+dir*len,y-2,'#62758c',3);line(x,y+2,x-dir*4,y+12,'#111823',6)}
 else if(spec.weapon==='vibro'){line(x-dir*7,y+13,x+dir*28,y-36,'#0a1420',8);line(x+dir*15,y-18,x+dir*40,y-57,'#a4c2c8',6);line(x+dir*19,y-24,x+dir*39,y-56,'#87e3d0',2)}
 else if(spec.weapon==='baton'){line(x-dir*5,y+10,x+dir*25,y-31,'#0b1724',8);line(x+dir*12,y-13,x+dir*26,y-32,'#6ed9ff',4)}
 }
 ctx.restore();
}
function enemyKit(e,n){const x=e.x,y=e.y,d=e.dir,hand=d>0?n[6]:n[4];ctx.save();
 if(G.types[e.type]?.shield){const xx=x+d*28;poly([[xx-d*8,y-86],[xx+d*14,y-78],[xx+d*15,y-36],[xx+d*5,y-16],[xx-d*8,y-25]],'#244e65');line(xx+d*13,y-76,xx+d*14,y-38,'#83f4ff',5);line(xx-d*3,y-63,xx+d*13,y-61,'#b5f7ff',3)}
 if(e.type==='jet'){rect(x-d*23-7,y-69,14,35,'#74452e');rect(x-d*23-8,y-69,16,6,'#ffbe72');if(e.flight||e.wind>0){poly([[x-d*23-6,y-34],[x-d*23+6,y-34],[x-d*23,y-8+Math.sin(s.time*32)*5]],'#ffa45e')}line(x-9,y-90,x+9,y-90,'#ffba6b',4)}
 if(e.type==='warden'){const xx=hand.x+d*7;line(xx,hand.y-19,xx,hand.y+25,'#28243e',8);ctx.strokeStyle='#cb9dff';ctx.lineWidth=4;ctx.beginPath();ctx.arc(xx,hand.y-21,9,0,7);ctx.stroke();line(x-10,y-73,x+10,y-60,'#bb7ce7',4)}
 ctx.restore()}
function enemy(e){if(e.hp<=0)return;if(e.arrival>0){glow(e.x,e.y-40,58,'#ff784e40');ctx.strokeStyle='#f3936488';ctx.lineWidth=2;ctx.strokeRect(e.x-35,e.y-101,70,104)}if(e.wind>0){const t=G.types[e.type];ctx.strokeStyle='#ff7f6199';ctx.lineWidth=3;ctx.beginPath();ctx.arc(e.x,e.y-48,53,0,Math.PI*2*Math.max(0,1-e.wind/(e.windTotal||t.wind)));ctx.stroke();if(e.grabbing){for(let d of [-1,1]){line(e.x+d*3,e.y-125,e.x+d*12,e.y-136,'#ffae73',3);line(e.x+d*12,e.y-136,e.x+d*17,e.y-125,'#ffae73',3)}}else{line(e.x,e.y-137,e.x,e.y-119,'#ffae73',5);rect(e.x-2,e.y-114,4,4,'#ffae73')}if(e.type==='jet'){const xx=e.lockX,yy=e.lockY;line(xx-77,yy-3,xx+77,yy-3,'#ffae69',3);line(xx-9,yy-9,xx+9,yy+3,'#fff0ce',3);line(xx+9,yy-9,xx-9,yy+3,'#fff0ce',3);}
 if(e.type==='warden'){const t=1-e.wind/G.types.warden.wind;line(e.x-75-t*63,e.y-6,e.x+75+t*63,e.y-6,'#d194fa',3);for(const d of [-1,1])line(e.x,e.y-142,e.x+d*11,e.y-130,'#ecd0ff',4)}
 if(G.types[e.type]?.ranged){line(e.x,e.y-53,e.x+e.dir*G.types[e.type].range,e.y-53,'#ec627255',2)}}
 const n=enemyNodes(e);drawRig(n,e.type,1,e.dir,e.flash);enemyKit(e,n);const w=G.types[e.type]?.heavy?65:43;rect(e.x-w/2,e.y-102,w,5,'#111a27');rect(e.x-w/2,e.y-102,w*Math.max(0,e.hp/e.maxHp),5,G.types[e.type]?.heavy?'#f4678c':'#f3bc80');
}
function player(){const p=s.p,h=s.hero;const pack=imgs[h.id],ready=k=>pack[k]?.complete&&pack[k]?.naturalWidth>0;
 let pose='idle';if(p.charge>0&&ready('windup'))pose='windup';else if(p.attackAnim>0||p.grabAnim>0){const phase=1-p.attackAnim/(p.attackMax||.3);pose=p.attackType==='power'&&ready('special')?'special':phase>.42&&ready('follow')?'follow':'attack'}else if(!p.ground&&ready('air'))pose='air';else if(Math.abs(p.vx)>35&&p.ground)pose='walk-'+Math.floor(s.time*12)%4;if(p.attackAnim>0&&p.attackType!=='power'&&s.prevAttackHeld&&p.attackAnim<.065&&ready('windup'))pose='windup';const im=pack[pose];const size=h.size*1.29;
 if(p.dash>0&&h.id!=='maurice'&&h.id!=='dv-8'){for(let i=3;i>=1;i--){ctx.save();ctx.globalAlpha=.12+i*.028;ctx.translate(p.x-p.dir*i*21,p.y);ctx.scale(p.dir,1);if(im.complete&&im.naturalWidth)ctx.drawImage(im,-size/2,-size*234/256,size,size);ctx.restore()}}
 if(p.jet>0&&h.id==='maurice'){const l=24+Math.min(60,p.jet*110);for(const dx of [-13,11]){const x=p.x-p.dir*31+dx,y=p.y-39;poly([[x-6,y],[x+6,y],[x+2-p.vx*.045,y+l],[x-4-p.vx*.045,y+l*.7]],'#fc883c');poly([[x-3,y],[x+3,y],[x-p.vx*.023,y+l*.75]],'#fdf3b5');glow(x,y+14,22,'#ff9f4666')}}
 ctx.save();ctx.translate(p.x,p.y);ctx.scale(p.dir,p.crouch?.65:1);if(!p.ground)ctx.rotate(G.clamp(p.vx/1600,-.14,.14)*p.dir);if(p.attackAnim>0&&h.kind==='melee')ctx.rotate((1-p.attackAnim/(p.attackMax||.3))*.055);if(p.inv>0&&p.dash<=0&&Math.floor(s.time*17)%2===0)ctx.globalAlpha=.77;
 if(p.invisible>0)ctx.globalAlpha=.18+.08*Math.sin(s.time*6);if(p.portal){const t=p.portal.t;ctx.globalAlpha=.15+.85*Math.min(1,Math.abs(t-.24)/.19)}
 if(im.complete&&im.naturalWidth)ctx.drawImage(im,-size/2,-size*234/256,size,size);else{ctx.fillStyle=h.color;ctx.fillRect(-20,-90,40,90)}ctx.restore();
 if(p.invisible>0){ctx.strokeStyle='#c9a0f355';ctx.lineWidth=2;ctx.setLineDash([5,7]);ctx.beginPath();ctx.ellipse(p.x,p.y-57,33,54,0,0,Math.PI*2);ctx.stroke();ctx.setLineDash([])}
 if(p.windHeal>0){const q=p.windHeal;glow(p.x,p.y-45,46,'#80d48b55');line(p.x-8,p.y-73-q*6,p.x+8,p.y-73-q*6,'#a5e4a0',4);line(p.x,p.y-81-q*6,p.x,p.y-65-q*6,'#a5e4a0',4)}
 if(p.blocking){
  const r=39+Math.max(0,p.shield??100)*.2;ctx.save();
  if(h.id==='deech'){ctx.lineCap='round';line(p.x+p.dir*23,p.y-29,p.x+p.dir*72,p.y-111,'#ffc92f',10);line(p.x+p.dir*23,p.y-29,p.x+p.dir*72,p.y-111,'#fff1a2',3);ctx.beginPath();ctx.strokeStyle='#ffdc38';ctx.lineWidth=2;ctx.arc(p.x+p.dir*13,p.y-60,67,-.85-Math.PI*(p.dir<0),.85-Math.PI*(p.dir<0));ctx.stroke()}
  else if(h.id==='maurice'||h.id==='dv-8'){const x=p.x+p.dir*43;const c=h.id==='maurice'?'#f3cf83':'#67e3fd';ctx.fillStyle=c+'30';ctx.strokeStyle=c;ctx.lineWidth=h.id==='maurice'?5:3;ctx.beginPath();for(let i=0;i<6;i++){const a=Math.PI/6+i*Math.PI/3,xx=x+Math.cos(a)*r*.52,yy=p.y-56+Math.sin(a)*r*1.15;i?ctx.lineTo(xx,yy):ctx.moveTo(xx,yy)}ctx.closePath();ctx.fill();ctx.stroke();line(x,p.y-90,x,p.y-20,c,2)}
  else{ctx.fillStyle='#69bbef18';ctx.strokeStyle='#8de8ff'+(p.shield<25?'a0':'ed');ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(p.x,p.y-56,r,r*1.11,0,0,Math.PI*2);ctx.fill();ctx.stroke()}ctx.restore()
 }if(p.charge>0){const q=Math.min(1,p.charge);ctx.save();ctx.strokeStyle='#ffd370';ctx.lineWidth=5;ctx.beginPath();ctx.arc(p.x,p.y-60,61,-Math.PI/2,-Math.PI/2+Math.PI*2*q);ctx.stroke();ctx.restore()}if(p.attackAnim>0&&h.kind==='melee'&&p.attackType!=='power'){
  const t=1-p.attackAnim/(p.attackMax||.4);ctx.save();ctx.translate(p.x,p.y-48);ctx.scale(p.dir,1);ctx.strokeStyle=h.color;ctx.globalAlpha=(1-t)*.85;ctx.lineWidth=p.finisher?12:7;ctx.beginPath();const vertical=p.attackDir==='up'||p.attackDir==='down';ctx.ellipse(vertical?12:26,p.attackDir==='up'?-56:p.attackDir==='down'?32:0,p.finisher||p.attackType==='heavy'?125:102,63,vertical?(p.attackDir==='up'?-1.05:1.05):-.24,-1.22+t*1.35,.90+t*1.4);ctx.stroke();ctx.strokeStyle='#fff9d8';ctx.lineWidth=2.4;ctx.stroke();ctx.restore();
 }
 if(p.attackAnim>0&&h.kind!=='melee'&&p.attackType!=='grab'){const yy=p.attackDir==='up'?-108:p.attackDir==='down'?-25:-69;glow(p.x+p.dir*(p.attackDir==='up'?12:58),p.y+yy,p.finisher?47:29,h.color+'65')}
}
function render(){if(!s||$('game').hidden)return;const target=G.clamp(s.p.x-viewW*.48,0,Math.max(0,G.W-viewW));camX=reduced?target:G.clamp(camX+(target-camX)*.13,0,Math.max(0,G.W-viewW));const ty=G.clamp(s.p.y-viewH*.80,0,Math.max(0,G.H-viewH));camY=reduced?ty:G.clamp(camY+(ty-camY)*.22,0,Math.max(0,G.H-viewH));ctx.setTransform(1,0,0,1,0,0);rect(0,0,canvas.width,canvas.height,'#0c1420');ctx.save();ctx.translate(ox,oy);ctx.scale(scale,scale);ctx.beginPath();ctx.rect(0,0,Math.min(viewW,G.W),viewH);ctx.clip();const shake=reduced?0:s.shake;ctx.translate(-camX+Math.sin(s.time*147)*shake*.45,-camY+Math.sin(s.time*174)*shake*.35);
 background(G.stages[s.stage]);
 for(const o of s.props)prop(o);
 for(const f of s.debris){ctx.save();ctx.translate(f.x,f.y);ctx.rotate(f.a);ctx.globalAlpha=Math.min(1,f.life);rect(-f.w/2,-f.h/2,f.w,f.h,f.c);ctx.restore()}
 for(const r of s.ragdolls)drawRig(r.nodes,r.type,Math.min(1,r.life/.55),1,0,true);
 for(const e of s.enemies)enemy(e);
 for(const g of s.grenades||[]){const colors={standard:'#f8a75b',frag:'#ffdb86',ion:'#81dfff',thermal:'#ff6b42',cluster:'#c5a5ed'},c=colors[g.type];ctx.save();ctx.translate(g.x,g.y);ctx.rotate(g.t*8);rect(-7,-9,14,18,'#273340');rect(-5,-6,10,12,c);line(-8,0,8,0,'#10202f',3);glow(0,0,15,c+'77');ctx.restore()}
 for(const b of s.shots){if(b.kind==='rocket'){ctx.save();ctx.translate(b.x,b.y);ctx.rotate(Math.atan2(b.vy||0,b.vx||1));poly([[-13,-6],[7,-6],[19,0],[7,6],[-13,6]],'#d8c9aa');rect(-6,-6,5,12,'#ac673f');poly([[-13,-4],[-13,4],[-34,0]],'#ffb855');glow(-17,0,15,'#ff8b5355');ctx.restore();continue}if(b.kind==='wave'){ctx.strokeStyle='#deafff';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(b.x-b.dir*22,b.y+8);ctx.lineTo(b.x-b.dir*12,b.y-16);ctx.lineTo(b.x,b.y+8);ctx.stroke();continue}const c=b.owner==='enemy'?(b.kind==='turret'?'#ffb374':b.kind==='deathbolt'?'#99efba':'#ff5b5b'):s.hero.color,trail=b.kind==='force'?26:b.kind==='cannon'?52:b.kind==='pistol'?25:b.kind==='deathbolt'?62:47;ctx.lineCap='round';line(b.x-b.dir*trail,b.y-(b.vy||0)*trail/(Math.abs(b.vx)||1),b.x,b.y,c,b.kind==='force'?10:b.kind==='cannon'?11:5);line(b.x-b.dir*trail*.72,b.y,b.x,b.y,'#fff6e8',2.5);glow(b.x,b.y,b.kind==='force'?23:16,c+'66');ctx.lineCap='butt'}
 player();
 for(const f of s.particles){ctx.globalAlpha=G.clamp(f.life/f.max,0,1);rect(f.x,f.y,f.sz,f.sz,f.color)}ctx.globalAlpha=1;
 for(const f of eventFx){ctx.save();ctx.globalAlpha=Math.min(1,f.life/f.max*1.4);if(f.portal){for(const [xx,yy] of [[f.x,f.y],[f.x2,f.y2]]){ctx.save();ctx.translate(xx,yy);const k=Math.min(1,f.life*5);ctx.strokeStyle='#4edbff';ctx.lineWidth=4;ctx.beginPath();ctx.ellipse(0,0,23*k,55*k,0,0,Math.PI*2);ctx.stroke();ctx.strokeStyle='#e5ffff';ctx.lineWidth=1.4;ctx.beginPath();ctx.ellipse(0,0,16*k,48*k,0,0,Math.PI*2);ctx.stroke();glow(0,0,33,'#54dfff44');ctx.restore()}}
 else if(f.ring){const r=(1-f.life/f.max)*(f.r||220);ctx.strokeStyle=f.color;ctx.lineWidth=8*f.life/f.max+1;ctx.beginPath();ctx.ellipse(f.x,f.y,r,r*.48,0,0,Math.PI*2);ctx.stroke();}else if(f.arc){if(f.saber){ctx.lineCap='round';ctx.strokeStyle='#ffdc38';ctx.lineWidth=8;ctx.beginPath();ctx.moveTo(f.x,f.y+25);ctx.quadraticCurveTo((f.x+f.x2)*.5,f.y-70,f.x2,f.y2);ctx.stroke();ctx.strokeStyle='#fff3a1';ctx.lineWidth=2.5;ctx.stroke();ctx.lineCap='butt'}else if(f.ray){line(f.x,f.y,f.x2,f.y2,'#fdb3d7',15);line(f.x,f.y,f.x2,f.y2,'#fff5a1',5);line(f.x,f.y+4,f.x2,f.y2+4,'#53dfff',2)}
 else{let x=f.x,y=f.y;for(let j=1;j<=5;j++){const t=j/5,nx=f.x+(f.x2-f.x)*t,ny=f.y+(f.y2-f.y)*t+(j===5?0:Math.sin(j*21+f.life*16)*17);line(x,y,nx,ny,f.color,5);line(x,y,nx,ny,'#f5e9ff',1.5);x=nx;y=ny;}}}ctx.restore()}
 if(s.clear&&s.p.x<G.W-115&&camX+viewW<G.W-60){const xx=camX+viewW-32;poly([[xx-27,camY+104],[xx+7,camY+104],[xx+7,camY+95],[xx+24,camY+112],[xx+7,camY+129],[xx+7,camY+120],[xx-27,camY+120]],'#b9f3a1')}
 if(s.combo>=3&&s.comboTimer>1.4){const x=G.clamp(s.p.x,camX+28,camX+viewW-28),y=Math.max(camY+34,s.p.y-s.hero.size-26);ctx.save();ctx.globalAlpha=Math.min(1,(s.comboTimer-1.4)*3);ctx.font="850 24px system-ui";ctx.strokeStyle="#091522";ctx.lineWidth=4;ctx.textAlign="center";ctx.strokeText(s.combo+"×",x,y);ctx.fillStyle="#ffd17e";ctx.fillText(s.combo+"×",x,y);ctx.restore()}
 if(s.mode==='lift'){const t=1-s.transition/1.05,alpha=Math.sin(t*Math.PI);rect(camX,camY,viewW,viewH,'rgba(7,12,23,'+G.clamp(alpha*.93,0,.93)+')');const cx=camX+viewW/2,cy=camY+viewH*.50;for(let i=0;i<2;i++){let y=cy-20+i*20-t*24;line(cx-19,y+14,cx,y,'#ffcd86',5);line(cx,y,cx+19,y+14,'#ffcd86',5)};}
 ctx.restore();
}
function ageEffects(dt){for(const f of eventFx){f.life-=dt;if(!f.ring&&!f.arc&&!f.portal)f.y-=dt*55}for(let i=eventFx.length-1;i>=0;i--)if(eventFx[i].life<=0)eventFx.splice(i,1)}
function renderControls(){
 const modes={
 keyboard:[['Direction','W A S D / ↑ ← ↓ →'],['Jump','Space'],['Attack','J'],['Special','K / F'],['Defense','Ctrl / Z'],['Grab','I'],['Heavy · hold/release','L'],['Mobility','Shift'],['Pause','Esc / P']],
 gamepad:SpirePad.reference,
 touch:[['Direction','left'],['Jump','jump'],['Attack','attack'],['Special','special'],['Defense','block'],['Grab','grab'],['Heavy · hold/release','heavy'],['Mobility','dash']]
 };
 const grid=$('control-grid');if(!grid)return;grid.replaceChildren();
 for(const [action,binding] of modes[lastDevice]||modes.keyboard){const row=document.createElement('div');row.className='control-row';const key=document.createElement('kbd');if(lastDevice==='touch'){const def=controlDefs.find(c=>c[0]===binding);key.innerHTML=controlIcon(def[2]);if(binding==='left')key.innerHTML=controlDefs.slice(0,4).map(c=>controlIcon(c[2])).join('')}else key.textContent=binding;const label=document.createElement('span');const h=s?.hero||selected;label.textContent=({Defense:h.defense,Mobility:h.mobility,Special:h.power})[action]||action;row.append(key,label);grid.append(row)}
 $('controls-key').hidden=lastDevice!=='gamepad';
}
function gamepadLabels(){if(!s)return;const key=lastDevice==='gamepad'?SpirePad.label('special'):lastDevice==='touch'?'':'K';$('special-label').textContent=key+(key?' · ':'')+s.hero.power;}
function frame(now){const dt=Math.min(.06,Math.max(0,(now-last)/1000));last=now;if(!(qa&&window.SPIREQA?.manual))pollPad(now);if(s&&!(qa&&window.SPIREQA?.manual)){if(!paused&&s.mode!=='lost'&&s.mode!=='won'){acc+=dt;while(acc>=G.STEP){G.tick(s,G.STEP,readInput());acc-=G.STEP;consume()}ageEffects(dt)}render();uiTime+=dt;if(uiTime>.07){sync();gamepadLabels();uiTime=0}}requestAnimationFrame(frame)}
requestAnimationFrame(frame);
if(qa)window.SPIREQA={engine:G,get state(){return s},imgs,armor,city,start,render,sync,consume,select:heroSelect,resize,pauseGame,resume,readInput,manual:false,ageEffects};
