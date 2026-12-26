// Standard Xbox / PlayStation mapping, separate menu and fighting actions.
(function(root,factory){const api=factory();if(typeof module==='object')module.exports=api;else root.SpirePad=api})(globalThis,()=>{
'use strict';
// One primary physical button per in-combat action. A/B also confirm/cancel in menus.
const buttons=Object.freeze({jump:0,dash:1,attack:2,special:3,block:6,grab:5,heavy:7,pause:9,up:12,down:13,left:14,right:15,confirm:0,back:1});
const buttonNames=Object.freeze({0:'A',1:'B',2:'X',3:'Y',5:'RB',6:'LT',7:'RT',9:'Menu'});
const label=action=>buttonNames[buttons[action]]||'';
const reference=Object.freeze([['Direction','Stick / D-pad'],['Jump',label('jump')],['Attack',label('attack')],['Special',label('special')],['Defense',label('block')],['Grab',label('grab')],['Smash · hold/release',label('heavy')+' / R Stick'],['Mobility',label('dash')],['Pause / Controls',label('pause')],['Confirm / Back',label('confirm')+' / '+label('back')]]);
const down=(pad,i)=>!!(pad?.buttons?.[i]?.pressed||(pad?.buttons?.[i]?.value??0)>.55);
function stick(x=0,y=0,dead=.21){const m=Math.hypot(x,y);if(m<=dead)return {x:0,y:0};const n=Math.min(1,(m-dead)/(1-dead));return{x:x/m*n,y:y/m*n}}
function sample(pad){if(!pad)return {connected:false,x:0,y:0,aimX:0,aimY:0,held:{},pressed:{},active:false};
 const a=stick(pad.axes?.[0]||0,pad.axes?.[1]||0),r=stick(pad.axes?.[2]||0,pad.axes?.[3]||0,.27),held={};
 for(const [k,i] of Object.entries(buttons))held[k]=down(pad,i);
 const rightHeavy=Math.hypot(r.x,r.y)>.48;held.heavy ||= rightHeavy;
 const dx=Number(held.right)-Number(held.left),dy=Number(held.down)-Number(held.up);
 return {connected:true,index:pad.index,id:pad.id,mapping:pad.mapping,x:dx||a.x,y:dy||a.y,aimX:rightHeavy?r.x:0,aimY:rightHeavy?r.y:0,held,active:Math.hypot(a.x,a.y)>.035||rightHeavy||Object.values(held).some(Boolean)};
}
function poll(previous,pads){const list=Array.from(pads||[]).filter(p=>p?.connected!==false&&p&&p.buttons?.length>=16).map(sample);
 const old=list.find(p=>p.index===previous?.index),current=(old?.active?old:list.find(p=>p.active)||old||list[0])||sample(null);
 const changed=current.connected&&current.index!==previous?.index,prior=changed?{}:previous?.held||{};
 current.pressed=Object.fromEntries(Object.keys(buttons).map(k=>[k,!!current.held[k]&&!prior[k]]));current.disconnected=!!previous?.connected&&!current.connected;
 return current;
}
function actions(p,blocked=new Set()){const h=p?.held||{},on=k=>!!h[k]&&!blocked.has(k);return{x:p?.x||0,y:p?.y||0,aimX:on('heavy')?p.aimX||0:0,aimY:on('heavy')?p.aimY||0:0,jump:on('jump'),attack:on('attack'),special:on('special'),dash:on('dash'),block:on('block'),heavy:on('heavy'),grab:on('grab')}}
function navigation(p){if(Math.abs(p.x||0)<.48&&Math.abs(p.y||0)<.48)return 0;return Math.abs(p.x||0)>=Math.abs(p.y||0)?Math.sign(p.x):Math.sign(p.y)}
return{stick,sample,poll,actions,navigation,buttons,label,reference};
});
