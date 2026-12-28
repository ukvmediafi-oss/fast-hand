const l=await (await fetch('http://localhost:9222/json')).json(),ws=new WebSocket(l.find(x=>x.type==='page').webSocketDebuggerUrl);await new Promise((k,n)=>{ws.onopen=k;ws.onerror=n})
let id=0;const ev=x=>new Promise((k,n)=>{const i=++id;const h=e=>{const m=JSON.parse(e.data);if(m.id===i){ws.removeEventListener('message',h);m.result?.exceptionDetails?n(Error(JSON.stringify(m.result.exceptionDetails).slice(0,500))):k(m.result.result.value)}};ws.addEventListener('message',h);ws.send(JSON.stringify({id:i,method:'Runtime.evaluate',params:{expression:`(async()=>{const S=q=>document.querySelector(q),W=async(f,t=90)=>{for(let i=0;i<t*5;i++){if(f())return true;await new Promise(r=>setTimeout(r,200))}return false};${x}})()`,awaitPromise:true,returnByValue:true}}))})
let bad=0;const ok=(n,v)=>{console.log('E2E',v?'OK':'FAIL',n);if(!v)bad=1}
console.log('E2E info',await ev('return navigator.userAgent+" native="+!!window.FHN'))
if(process.argv[2]==='first'){
  ok('empty archive opens',await ev(`return W(()=>S('[data-a=tryEx]'),20)`))
  console.log('E2E ocr',await ev(`const c=document.createElement('canvas');c.width=1000;c.height=420;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,1000,420);g.fillStyle='#000';g.font='36px sans-serif';['Testikatu 5 A 12   37 m2','Keittiö, Hana - Kunnostettava (): Hana vaihdetaan','Huoneisto, Seinät - Kunnostettava (): Seinät maalataan'].forEach((s,i)=>g.fillText(s,30,80+i*90));const b=await new Promise(r=>c.toBlob(r)),d=new DataTransfer();d.items.add(new File([b],'a.png',{type:'image/png'}));S('#pics').files=d.files;const t=performance.now();S('#pics').dispatchEvent(new Event('change',{bubbles:true}));await W(()=>S('.rt')||S('.err'),120);return Math.round(performance.now()-t)+'ms '+[...document.querySelectorAll('#dlgIn input')].map(x=>x.value).join(' | ')+(S('.err')?.textContent||'')`))
  ok('picture read on the phone',await ev(`return document.querySelectorAll('.rt').length===2`))
  await ev(`S('[data-a=saveDraft]').click();await new Promise(r=>setTimeout(r,1500))`)
  await ev(`S('[data-a=tick]').click();await new Promise(r=>setTimeout(r,1500))`)
  ok('not kept in browser storage',await ev(`return localStorage.getItem('waraq1')===null`))
}else{
  ok('archive survives restart, offline',await ev(`return await W(()=>S('.card'),20)&&document.querySelectorAll('.card').length===1`))
  ok('done task kept',await ev(`S('.card').click();await new Promise(r=>setTimeout(r,500));return document.querySelectorAll('.task.done').length===1`))
  ok('no storage warning',await ev(`return !S('#list').textContent.includes('لا يحفظ')`))
}
ws.close();process.exit(bad)
