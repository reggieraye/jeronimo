const lines=[]; let last='';
for(let i=0;i<70;i++){
  await sleep(350);
  const main=document.querySelector('main')||document.body;
  const heads=all('h1,h2,h3').map(e=>e.innerText.trim().slice(0,40)).join(' / ');
  const btn=all('button').map(e=>(e.innerText||e.getAttribute('aria-label')||'?').trim().slice(0,22)+(e.disabled?'[off]':''));
  const nav=btn.filter(b=>/^(Back|Continue|Next|Finish|Begin|Start|Take|Contents)/.test(b));
  const other=[...new Set(btn.filter(b=>!/^(Back|Continue)/.test(b)))].slice(-6);
  const sig=heads+'|'+main.innerText.length+'|'+main.innerText.slice(-80);
  const scroll=[...document.querySelectorAll('*')].some(e=>e.scrollHeight>e.clientHeight+40&&getComputedStyle(e).overflowY!=='visible'&&e.clientHeight>300);
  lines.push(i+' '+heads.slice(0,90)+' || nav:'+nav.join(',')+' || '+other.join(',')+(scroll?' [scrolls]':''));
  if(sig===last){lines.push('STUCK: Continue changed nothing');break}
  last=sig;
  const c=all('button').find(e=>e.innerText.trim()==='Continue'&&!e.disabled);
  if(!c){lines.push('NO enabled Continue here');break}
  c.click();
}
return lines.join('\n');
