const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');const D='/mnt/project-files/design-prototype/';
const vc=new VirtualConsole();let errs=[];vc.on('jsdomError',e=>{if(!/Not implemented|Could not parse CSS/.test(e.message))errs.push(e.detail?.stack||e.message)});
const html=fs.readFileSync(D+'index.html','utf8').replace(/<script src[^>]*><\/script>/g,'').replace(/<link[^>]*>/g,'');
const dom=new JSDOM(html,{runScripts:'outside-only',virtualConsole:vc,pretendToBeVisual:true,url:'https://x.test/'});const w=dom.window;
const vib=[];w.navigator.vibrate=x=>{vib.push(x);return true};
w.matchMedia=()=>({matches:false,addEventListener(){}});w.Element.prototype.setPointerCapture=()=>{};
w.Element.prototype.animate=function(){return{finished:new Promise(r=>setTimeout(r,3))}};
Object.defineProperty(w.HTMLElement.prototype,'clientHeight',{get(){return this.id==='page'?500:700}});
w.addEventListener('error',e=>errs.push(e.error?.stack||e.message));process.on('unhandledRejection',e=>{console.log('UR',e.stack.slice(0,400));process.exit(1)});
w.eval(fs.readFileSync(D+'glide.js','utf8'));w.eval(fs.readFileSync(D+'app.js','utf8'));
const $=s=>w.document.querySelector(s),$$=s=>[...w.document.querySelectorAll(s)],W=ms=>new Promise(r=>setTimeout(r,ms));
const click=s=>{const n=typeof s==='string'?$(s):s;if(!n){errs.push('missing '+s);return}n.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
const txt=s=>($(s)?.textContent||'').replace(/\s+/g,' ').trim();const {S}=w.__dw;const f=h=>{const m=Math.round(h*60);return Math.floor(m/60)+(m%60?':'+String(m%60).padStart(2,'0'):'')};
const boxes=()=>[...S.boxes].sort((a,b)=>a.s-b.s).map(b=>`${f(b.s)}-${f(b.e)} ${b.t}${b.deep?'*':''}`).join(', ');
const pg=()=>w.__dw.page().geometry();
const gy=v=>{const L=pg().lines,i=Math.min(23,Math.floor(v));return L[i]+(L[i+1]-L[i])*(v-i)};
const pe=(t,n,y,x=200)=>{const e=new w.MouseEvent(t,{bubbles:true,clientX:x,clientY:y,button:0});e.pointerId=1;Object.defineProperty(e,'pointerId',{value:1});n.dispatchEvent(e)};
async function glide(a,b,ms=300,hold=0){const p=$('#page'),y0=gy(a),y1=gy(b);pe('pointerdown',p,y0);if(hold)await W(hold);const n=Math.max(1,ms/16|0);for(let i=1;i<=n;i++){pe('pointermove',p,y0+(y1-y0)*i/n);await W(16)}pe('pointerup',p,y1);await W(30)}
// hold to a start: quarter q, then optional five k
async function start(h,q,k,cancel){
 const p=$('#page');let y=gy(h+.5);pe('pointerdown',p,y);await W(560);
 const go=async t=>{const a=y;for(let i=1;i<=12;i++){y=a+(t-a)*i/12;pe('pointermove',p,y);await W(16)}};
 const cell=async()=>{await W(260);const g=pg(),i=g.oh;return[g.lines[i],g.lines[i+1]-g.lines[i],g.mk]};
 let c=await cell();await go(c[0]+c[1]*(c[2][q*3]+c[2][q*3+3])/2);await W(40);console.log('  say',txt('#say'));
 if(k!=null){await W(850);c=await cell();await go(c[0]+c[1]*(c[2][q*3+k]+c[2][q*3+k+1])/2);await W(60);console.log('  say',txt('#say'),'| cells',$$('.ce.on').map(x=>x.textContent).join(' '))}
 pe(cancel?'pointercancel':'pointerup',p,y);await W(400);console.log('  pend',pg().pend&&f(pg().pend.s),'bar hidden',$('#pend').hidden)}
async function longer(hrs){const p=$('#page'),s=pg().pend.s,y0=gy(s+.5),y1=gy(Math.min(24,s+.5+hrs));pe('pointerdown',p,y0);for(let i=1;i<=16;i++){pe('pointermove',p,y0+(y1-y0)*i/16);await W(16)}await W(40);console.log('  say',txt('#say'));pe('pointerup',p,y1);await W(30)}
const which=process.argv[2];
(async()=>{
 if(which==='tour'){
  console.log('hello',txt('#welcome').slice(0,120));click('[data-w=tour]');await W(30);console.log(txt('#coach'));
  await glide(9.5,10.5);console.log(boxes(),'|',txt('#sheet').slice(0,60));await W(450);console.log(txt('#coach'));click('#sheet [data-id=web]');await W(450);console.log(txt('#coach'));
  click('#pad [data-d="1"]');click('#sheet [data-a=ok]');await W(480);console.log(txt('#coach'),'|',boxes());
  await glide(11.5,11.5,10);console.log('whole hour try',boxes());click('#sheet [data-id=calls]');await W(20);click('#sheet [data-a=ok]');await W(480);console.log(txt('#coach'));
  await start(12,2,1);await W(300);console.log(txt('#coach'));click('[data-pe=no]');await W(400);console.log('cancel ->',txt('#coach').slice(0,60));
  await start(12,1,2);await W(300);await longer(1);console.log(boxes());click('#sheet [data-id=break]');await W(500);console.log(txt('#coach'));
  const n=$$('#page button.bx').find(x=>/Client calls/.test(x.textContent));const a=gy(11.5),z=gy(15.5);pe('pointerdown',n,a);for(let i=1;i<=10;i++){pe('pointermove',$('#page'),a+(z-a)*i/10);await W(10)}pe('pointerup',$('#page'),z);console.log('moved',boxes());await W(1400);console.log(txt('#coach'));
  click('#dot');await W(10);click('#fan [data-f=on]');await W(900);console.log(txt('#coach'),'|',txt('#ask'));click('#ask [data-q=p]');click('#ask [data-q=n]');$('#q1').value='At page two';click('#ask [data-q=n]');click('#ask [data-q=done]');await W(500);console.log(txt('#coach'),'|',txt('#pane'));
  click('[data-c=next]');console.log(txt('#coach'));click('[data-c=next]');await W(30);console.log('end',S.tour,boxes());
 }
 if(which==='show'){ click('[data-w=tour]');await W(50);let seen=[];const t0=Date.now();while(S.tour>=0&&Date.now()-t0<60000){const i=S.tour;if(seen.at(-1)!==i)seen.push(i);const b=$('[data-c=show]')||$('[data-c=next]');if(i>=5&&$('[data-c=next]')&&i!==5)click('[data-c=next]');else if(i===5){click('[data-c=show]');await W(50);click('#sheet [data-a=ok]')}else click(b);await W(i===3?4200:i===4?1900:1500)}console.log('show me path',seen.join(),S.tour,boxes());
  // fast tapper: picks and saves before the guide catches up
  click('[data-m=menu]');click('#sheet [data-a=tour]');await W(30);await glide(9.5,10.5,200);click('#sheet [data-id=prop]');click('#sheet [data-a=ok]');await W(900);console.log('fast tapper at step',S.tour+1);
  await glide(12.5,12.5,10);click('#sheet [data-id=lunch]');await W(500);console.log('rest box whole',S.tour+1,txt('#coach p'));click('[data-c=skip]');await W(20);console.log('skipped',S.tour,boxes());}
 if(which==='page'){
  click('[data-w=skip]');await W(20);S.boxes=[];w.__dw.page().sync();await W(300);const p=$('#page');
  for(const t of [60,200,350]){await glide(16.6,18.4,300,t);console.log('rest',t,boxes());click('#sheet [data-a=x]');S.boxes=[];w.__dw.page().sync();await W(400)}
  await start(16,2,1);await longer(2);console.log(boxes());click('#sheet [data-id=web]');click('#sheet [data-a=ok]');await W(500);
  await glide(16.2,16.2,10);console.log('tap before 16:35',boxes());click('#sheet [data-a=x]');await W(400);
  await glide(19.5,20.5);console.log('glide after the box',boxes());click('#sheet [data-a=x]');await W(500);
  await start(9,1,0);let y=gy(14.5);pe('pointerdown',p,y);pe('pointerup',p,y);await W(30);console.log('tap elsewhere keeps waiting',f(pg().pend.s));
  await start(11,3,2);console.log('second hold',boxes());y=gy(pg().pend.s+.2);pe('pointerdown',p,y);pe('pointerup',p,y);await W(30);console.log('tap on it',boxes());click('#sheet [data-a=x]');await W(400);
  await start(13,0,0,true);await start(13,0,1);click('[data-pe=ok]');await W(20);console.log('keep',boxes());click('#sheet [data-a=x]');await W(400);
  await start(14,3,null);await longer(4);console.log('stops at the next box',boxes());console.log('toast',txt('#toast'));click('#sheet [data-a=x]');await W(400);
  const n=$$('#page button.bx')[0],a=gy(12),z=gy(9);pe('pointerdown',n,a);for(let i=1;i<=10;i++){pe('pointermove',p,a+(z-a)*i/10);await W(10)}pe('pointerup',p,z);await W(20);console.log('drag',boxes(),txt('#toast'));
  const k=(key,shiftKey)=>$('#page').querySelector(`[data-b="${S.boxes.slice().sort((a,b)=>a.s-b.s)[0].id}"]`).dispatchEvent(new w.KeyboardEvent('keydown',{key,shiftKey,bubbles:true}));
  k('ArrowDown');k('ArrowDown',true);k('ArrowUp');k('ArrowUp');console.log('keys',boxes());
  await start(21,1,null);click('[data-m=add]');console.log('by hand drops',pg().pend,$('#s').value);await W(20)}
 if(which==='stop'){
  click('[data-w=skip]');await W(20);const p=$('#page');const line=()=>pg().fy|0;
  const run=async(a,path)=>{let y=gy(a);pe('pointerdown',p,y);for(const [b,ms] of path){const z=gy(b),y0=y,n=ms/16|0;for(let i=1;i<=n;i++){y=y0+(z-y0)*i/n;pe('pointermove',p,y);await W(16)}await W(80);console.log('  finger',y|0,'pointer',line(),'|',txt('#say'),'| buzz 28s:',vib.filter(x=>x===28).length,$('#sel').className)}pe('pointerup',p,y);await W(30)};
  S.boxes=S.boxes.filter(b=>b.s<11.4||b.s>=15);w.__dw.page().sync();await W(300);
  await run(12.5,[[14.5,200],[16,200],[20,300],[13.5,300],[17,200]]);console.log(boxes());click('#sheet [data-a=x]');S.boxes=S.boxes.filter(b=>b.t);w.__dw.page().sync();await W(500);
  await run(13.5,[[8,400]]);console.log(boxes());click('#sheet [data-a=x]');S.boxes=S.boxes.filter(b=>b.t);w.__dw.page().sync();await W(500);
  await start(12,2,1);await run(12.9,[[14,200],[18,300],[19,200]]);console.log(boxes());click('#sheet [data-a=x]');S.boxes=S.boxes.filter(b=>b.t);w.__dw.page().sync();await W(500);
  const n=$$('#page button.bx').find(x=>/Break/.test(x.textContent)),a=gy(11.25);pe('pointerdown',n,a);const z=gy(15.6);for(let i=1;i<=20;i++){pe('pointermove',p,a+(z-a)*i/20);await W(16)}await W(200);console.log('drag onto a box: finger',z|0,'pointer',line(),txt('#say'),'28s',vib.filter(x=>x===28).length);pe('pointerup',p,z);await W(20);console.log(boxes());
  delete w.navigator.vibrate;w.navigator.vibrate=undefined;await W(500);await run(12.5,[[17,300]]);console.log('no vibration',boxes())}
 if(which==='app'){ click('[data-w=skip]');await W(20);console.log(boxes(),'|',txt('#sums'));
  await glide(17.5,18.5);console.log('glide',boxes(),txt('#sheet').slice(0,70));click('#sheet [data-a=new]');$('#nt').value='<i>x</i>';click('#sheet [data-c=slate]');click('#sheet [data-a=ok]');await W(10);click('#pad [data-d="1"]');click('#sheet [data-a=ok]');await W(20);console.log(boxes(),txt('#sums'),$$('#page .bx').at(-1).innerHTML);
  await glide(11.75,12.2);console.log('on box = move/none',boxes());
  const n=$$('#page button.bx').find(x=>/Invoices/.test(x.textContent));pe('pointerdown',n,gy(16.7));pe('pointerup',$('#page'),gy(16.7));await W(20);console.log('edit',txt('#sheet'));click('#sheet [data-a=len][data-v="1"]');click('#sheet [data-a=s][data-v="1"]');console.log(boxes());click('#sheet [data-a=s][data-v="-1"]');click('#sheet [data-a=s][data-v="-1"]');console.log('clash',txt('#clash'),boxes());$('#s').value='17:07';$('#s').onchange();console.log('typed',boxes(),$('#s').value);click('#sheet [data-a=rm]');await W(10);console.log('rm',boxes());click('#toast button');console.log('undo',boxes());
  click('[data-m=add]');await W(5);console.log(txt('#sheet'));click('#sheet [data-a=ok]');click('#sheet [data-a=x]');await W(20);console.log(boxes());
  click('[data-u=now]');console.log(txt('#pane'));click('[data-o=over]');await W(5);for(const v of ['1','1.5']){click(`#sheet [data-v="${v}"]`);console.log(txt('#sheet'))}click('#sheet [data-a=tom]');await W(20);console.log(boxes());
  click('[data-u=journal]');console.log(txt('#pane'));
  for(const i of [0,1,2,3,4]){click('[data-m=menu]');click(`#sheet [data-a=try][data-i="${i}"]`);await W(850);
   if(i===0){console.log('card',txt('#card'));click('#card [data-a=else]');click('#card [data-a=t]');click('#card [data-v="0.16666666666666666"]');click('#card [data-a=ok]');await W(60);console.log(txt('#pane').slice(-220))}
   if(i===1){click('#dot');click('#fan [data-f=brk]');await W(60);console.log(txt('#pane'))}
   if(i===2){console.log(txt('#ask'));click('#ask [data-q=n]');click('#ask [data-q=n]');click('#ask [data-q=still]');await W(60);console.log(txt('#sheet'));click('#sheet [data-a=tom]');await W(20);console.log(boxes())}
   if(i===3)console.log(txt('#sheet').slice(0,150));
   if(i===4){const q=[];while($('#ask').classList.contains('on')&&q.length<12){q.push(txt('#ask h2'));click($('#ask .q [data-q=n]')||$('#ask .q .opt'));await W(10)}console.log(q.join(' / '));await W(60);console.log(txt('#fold'));click('#fold [data-x]');await W(20)}}
  for(const [t,us] of [['week',['hours','review','next']],['month',['goals','ahead']],['goals',['season','projects']]]){click(`[data-t=${t}]`);for(const u of us){click(`[data-u=${u}]`);console.log(t,u,txt('#pane').slice(0,230));click('[data-m=help]');if(!txt('#sheet h2'))errs.push('no help');click('#sheet [data-a=x]')}}
  click('#pane [data-s="1"]');console.log(txt('#sheet'));click('#sheet [data-a=pz]');console.log(txt('#pane'));click('[data-u=season]');click('#pane [data-s="3"]');click('[data-t=week]');click('[data-u=next]');click('#pane [data-j="0"][data-d="1"]');click('[data-t=month]');click('[data-u=ahead]');click('#pane [data-i="3"]');
 }
 console.log('ERR',errs.length,errs.slice(0,5));process.exit()
})();
