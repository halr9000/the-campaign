// Standard-mapped gamepads: Xbox A/B/X/Y and PlayStation cross/circle/square/triangle.
// Device samples are separate from gameplay actions; no direct engine coupling.
(function(root,factory){const api=factory();if(typeof module==='object')module.exports=api;else root.SpirePad=api})(globalThis,()=>{
'use strict';
const buttons={jump:0,dash:1,attack:2,special:3,pause:9,up:12,down:13,left:14,right:15};
const down=(pad,i)=>!!(pad?.buttons?.[i]?.pressed||(pad?.buttons?.[i]?.value??0)>.55);
function stick(x=0,y=0,dead=.21){const m=Math.hypot(x,y);if(m<=dead)return {x:0,y:0};const n=Math.min(1,(m-dead)/(1-dead));return{x:x/m*n,y:y/m*n}}
function sample(pad){if(!pad)return {connected:false,x:0,y:0,held:{},pressed:{},active:false};
 const a=stick(pad.axes?.[0]||0,pad.axes?.[1]||0),held={};for(const [k,i] of Object.entries(buttons))held[k]=down(pad,i);
 const dx=Number(held.right)-Number(held.left),dy=Number(held.down)-Number(held.up);
 return {connected:true,index:pad.index,id:pad.id,mapping:pad.mapping,x:dx||a.x,y:dy||a.y,held,active:Math.hypot(a.x,a.y)>.035||Object.values(held).some(Boolean)};
}
function poll(previous,pads){const list=Array.from(pads||[]).filter(p=>p?.connected!==false&&p&&p.buttons?.length>=16).map(sample);
 const old=list.find(p=>p.index===previous?.index),current=(old?.active?old:list.find(p=>p.active)||old||list[0])||sample(null);
 const changed=current.connected&&current.index!==previous?.index,prior=changed?{}:previous?.held||{};
 current.pressed=Object.fromEntries(Object.keys(buttons).map(k=>[k,!!current.held[k]&&!prior[k]]));current.disconnected=!!previous?.connected&&!current.connected;
 return current;
}
function actions(p,blocked=new Set()){const h=p?.held||{};return{x:p?.x||0,jump:!!h.jump&&!blocked.has('jump'),attack:!!h.attack&&!blocked.has('attack'),special:!!h.special&&!blocked.has('special'),dash:!!h.dash&&!blocked.has('dash')}}
function navigation(p){if(Math.abs(p.x||0)<.48&&Math.abs(p.y||0)<.48)return 0;return Math.abs(p.x||0)>=Math.abs(p.y||0)?Math.sign(p.x):Math.sign(p.y)}
return{stick,sample,poll,actions,navigation,buttons};
});
