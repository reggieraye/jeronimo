const vis=(e)=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0};
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
const all=(sel)=>[...document.querySelectorAll(sel)].filter(vis);
const click=async(text,sel='button,a,[role=button],label,.tile,li')=>{const e=all(sel).find(e=>(e.innerText||e.getAttribute('aria-label')||'').trim().startsWith(text));if(!e)return 'NO '+text;e.click();await sleep(400);return 'ok '+text};
const type=async(el,val)=>{const proto=el.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,'value').set.call(el,val);el.dispatchEvent(new Event('input',{bubbles:true}));await sleep(100)};
const look=()=>{const ctl=all('button,a,input,select,textarea,[role=button]').map(e=>(e.tagName.toLowerCase()+(e.disabled?'[off]':'')+':'+(e.innerText||e.getAttribute('aria-label')||e.placeholder||e.value||'').trim().slice(0,40)));const heads=all('h1,h2,h3').map(e=>e.innerText.trim().slice(0,60));return JSON.stringify({heads,ctl:ctl.slice(0,70),text:document.body.innerText.replace(/\s+/g,' ').slice(0,600)})};
const at=(e)=>{const r=e.getBoundingClientRect();return [Math.round(r.x+r.width/2),Math.round(r.y+r.height/2)]};
const find=(text,sel='button,a,[role=button],li,label,[role=option]')=>all(sel).find(e=>(e.innerText||e.getAttribute('aria-label')||'').trim().startsWith(text));
const press=async(text,sel)=>{const e=find(text,sel);if(!e)return {out:'NO '+text};e.scrollIntoView({block:'center'});await sleep(150);const p=at(e);const top=document.elementFromPoint(p[0],p[1]);return (top&&(e.contains(top)||top.contains(e)))?{click:p}:{out:'COVERED '+text+' at '+p+' win '+innerWidth+'x'+innerHeight}};
