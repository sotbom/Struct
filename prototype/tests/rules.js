require('/mnt/project-files/design-prototype/glide.js');let bad=0,ok=0;
const f=h=>{const m=Math.round(h*60);return Math.floor(m/60)+':'+String(m%60).padStart(2,'0')};
const say=r=>!r?'blocked':r.kind==='box'?f(r.s)+'-'+f(r.e):r.kind==='start'?'start '+f(r.s):'none '+r.why;
function check(g,name,last){const L=g.lines(),M=g.stage==='quarters'||g.stage==='fives'?g.marks():null;
 for(let i=1;i<25;i++)if(L[i]<L[i-1]-1e-6){bad++;console.log('ORDER',name,i)}
 if(Math.abs(L[0])>.01||Math.abs(L[24]-g.P)>.01){bad++;console.log('EDGE',name,L[0],L[24])}
 if(M){for(let i=1;i<13;i++)if(M[i]<M[i-1]){bad++;console.log('MARKS',name)}
  const s=g.sel().s,k=Math.round((s-g.R)*12),n=g.stage==='fives'?1:3,h=L[g.R+1]-L[g.R],a=L[g.R]+M[k]*h,z=L[g.R]+M[k+n]*h;
  if(g.y<a-3&&k>0||g.y>z+3&&k+n<12){bad++;console.log('NOT UNDER FINGER',name,g.stage,f(s),g.y|0,a|0,z|0,'R',g.R,'q',g.q)}}}
function run(name,o,script,want){const g=new Glide({P:o.P||520,boxes:o.boxes||[]});let t=1000;const val=x=>typeof x==='function'?x(g):x;let y=val(script[0]);
 if(!g.down(y,t)){const r=want==='blocked';r?ok++:bad++;if(!r)console.log('FAIL',name,'blocked');return}
 for(const s of script.slice(1)){if(s[0]==='wait'){for(let e=t+s[1];t<e;t+=11){g.tick(t);check(g,name)}continue}
  if(s[0]==='jit'){for(let e=t+s[1];t<e;t+=11){g.move(y+(Math.random()-.5)*2*s[2],t);g.tick(t);check(g,name)}continue}
  const to=val(s[0]),d=Math.sign(to-y);while(Math.abs(to-y)>.01){y+=d*Math.min(Math.abs(to-y),s[1]*.011);t+=11;g.move(y,t);g.tick(t);check(g,name)}}
 const got=say(g.up());if(got===want)ok++;else{bad++;console.log('FAIL',name,'got',got,'want',want)}}
const at=v=>g=>g.pos(v),Q=q=>g=>g.top+g.Q*(q+.5),K=k=>g=>g.top+g.q*g.N+g.F*(k+.5);
run('tap',{},[at(16.6)],'16:00-17:00');
for(const v of[16.05,16.3,16.5,16.7,16.95])for(const w of[0,60,120,200,300,400])run('rest '+w+' ms at '+v+' then glide',{},[at(v),['wait',w],[at(18.4),600]],'16:00-19:00');
for(const w of[100,250,420])run('shaky rest '+w+' then glide',{},[at(16.6),['jit',w,6],[at(18.4),700]],'16:00-19:00');
run('slow glide 40 px/s',{},[at(16.6),[at(18.4),40]],'16:00-19:00');
run('stop mid glide 2 s',{},[at(9.4),[at(11.5),600],['wait',2000]],'9:00-12:00');
run('stop, go, stop',{},[at(9.4),[at(11.5),600],['wait',900],[at(13.2),300],['wait',900]],'9:00-14:00');
run('glide up with a stop',{},[at(15.5),[at(13.5),600],['wait',900]],'13:00-16:00');
run('there and back',{},[at(9.5),[at(12),600],[at(9.5),600]],'9:00-10:00');
run('past the bottom',{},[at(20.5),[900,900]],'20:00-24:00');run('past the top',{},[at(3.5),[-300,900]],'0:00-4:00');
for(let q=0;q<4;q++)run('hold, quarter '+q,{},[at(16.5),['wait',500],[Q(q),150]],'start 16:'+String(q*15).padStart(2,'0'));
for(let q=0;q<4;q++)for(let k=0;k<3;k++)for(const h of[0,4,9,16,23])run(`hold ${h} q${q} k${k}`,{},[at(h+.5),['wait',500],[Q(q),150],['wait',700],[K(k),120]],h===23&&q*15+k*5>30?'none midnight':`start ${h}:${String(q*15+k*5).padStart(2,'0')}`);
run('hold with a shaky finger',{},[at(16.6),['jit',1300,3]],(()=>{const g=new Glide({P:520});g.down(g.pos(16.6),0);g.tick(460);g.tick(1100);return'start '+f(g.sel().s)})());
run('slide out of 5-minute steps',{},[at(16.5),['wait',500],[Q(1),150],['wait',700],[g=>g.top+g.q*g.N+g.F*3+8,150]],'start 16:30');
run('slide up out of them',{},[at(16.5),['wait',500],[Q(2),150],['wait',700],[g=>g.top+g.q*g.N-8,150]],'start 16:15');
run('no room below: stays on the last quarter',{},[at(16.5),['wait',500],[g=>g.top+g.Q*4+10,200]],'start 16:45');
run('slide on to the next hour',{},[at(10.5),['wait',500],[g=>g.top+g.Q*4+10,200]],'start 11:00');
run('slide back an hour',{},[at(16.5),['wait',500],[g=>g.top-10,200]],'start 15:45');
const bx=[{s:r5(16+35/60),e:r5(17+5/60)}];
run('glide into a box at 16:35',{boxes:bx},[at(14.5),[at(18),600]],'14:00-16:30');
run('tap before it',{boxes:bx},[at(16.2)],'16:00-16:30');
run('tap after it',{boxes:bx},[at(17.5)],'17:05-18:05');
run('glide on after it',{boxes:bx},[at(17.5),[at(19.5),600]],'17:05-20:05');
run('glide up to it',{boxes:bx},[at(19.5),[at(15),600]],'17:05-19:35');
run('up from just before it',{boxes:bx},[at(16.2),[at(14.5),600]],'14:00-16:30');
run('press on it',{boxes:bx},[at(16.8)],'blocked');
const t2=[{s:15,e:r5(16+20/60)},{s:r5(16+35/60),e:18}];
run('15 free minutes',{boxes:t2},[at(16.45)],'none tight');run('hold in 15 free minutes',{boxes:t2},[at(16.45),['wait',500],[Q(1),150],['wait',700],[K(1),100]],'none tight');
run('10 minutes left in the line',{boxes:[{s:r5(16+10/60),e:17}]},[at(16.08)],'15:40-16:10');
run('start 25 before a box',{boxes:bx},[at(16.4),['wait',500],[Q(0),150],['wait',700],[K(2),100]],'none tight');
run('start on a taken quarter',{boxes:bx},[at(16.2),['wait',500],[Q(3),150]],'none taken');
for(const P of[380,440,680])run('page '+P,{P},[at(16.5),['wait',500],[Q(2),150],['wait',700],[K(1),120]],'start 16:35');
// the second glide
function st(name,o,s,y0,y1,want){const g=new Stretch({P:520,boxes:o,s:r5(s)});const a=typeof y0==='function'?y0(g):y0;g.down(a,0);const b=y1(g,a);for(let i=1;i<=20;i++)g.move(a+(b-a)*i/20);const got=f(g.s)+'-'+f(g.end())+(g.stop?' stop':'');got===want?ok++:(bad++,console.log('FAIL',name,got,want))}
const S=16+35/60,ed=h=>g=>g.pos(h);
st('30 more',[],S,ed(17),(g)=>g.pos(17.5),'16:35-17:35');st('to 3 h',[],S,ed(S+.5),g=>g.pos(S+3),'16:35-19:35');
st('pressed far below',[],S,ed(20),g=>g.pos(21),'16:35-18:05');st('pressed above',[],S,ed(S-.4),g=>g.pos(S+.1),'16:35-17:35');
st('up stays 30',[],S,ed(17),(g)=>g.pos(12),'16:35-17:05');st('a tap',[],S,ed(17),(g,a)=>a+3,'16:35-17:05');
st('box at 18:20',[{s:r5(18+20/60),e:19}],S,ed(17),g=>g.pos(20),'16:35-18:05 stop');
st('midnight',[],22+50/60,ed(23.3),g=>g.P+300,'22:50-23:50 stop');st('23:30',[],23.5,ed(23.6),g=>g.P+300,'23:30-24:00 stop');
{const g=new Stretch({P:520,s:9});g.down(100,0);console.log('hold again asks for a new start',g.held(400)===false&&g.held(460)===true)}
// the stop: pointer stays with the box, one stop per push, sliding back frees it
function stop(name,g,from,to,back,want){let y=from,t=0,n=0,was=0;g.down(y,t);const go=z=>{const a=y;for(let i=1;i<=60;i++){y=a+(z-a)*i/60+(Math.random()-.5)*4;t+=11;g.move(y,t);if(g.stop&&!was)n++;was=g.stop}};
 go(to);const e=g.pos(g.stop<0?g.sel().s:g.end?g.end():g.sel().e),still=Math.abs(g.py-e)<.6,s1=g.stop;for(let i=0;i<40;i++){y=to+(Math.random()-.5)*6;t+=11;g.move(y,t);if(g.stop&&!was)n++;was=g.stop}
 const n1=n;go(back);const got=[s1,still,n1,g.stop,!!g.end||Math.abs(g.py-g.y)<.01].join();if(got===want)ok++;else{bad++;console.log('FAIL stop',name,got,'want',want,g.py,e)}}
{const o={P:520,boxes:[{s:r5(16+35/60),e:r5(17+5/60)}]},g=()=>new Glide(o),q=g();
stop('down',g(),q.pos(13.5),q.pos(20),q.pos(14.5),'1,true,1,0,true');stop('up',g(),q.pos(20.5),q.pos(9),q.pos(19.5),'-1,true,1,0,true');
stop('one line past',g(),q.pos(13.5),q.pos(16.5)+16,q.pos(14.5),'1,true,1,0,true');
const z=()=>new Stretch({P:520,boxes:[{s:r5(18+20/60),e:19}],s:r5(14+35/60)}),x=z();stop('longer',z(),x.pos(15),x.pos(20),x.pos(15.6),'1,true,1,0,true');stop('longer, pressed low',z(),x.pos(16.5),x.pos(21.5),x.pos(16.8),'1,true,1,0,true');
stop('midnight',new Glide({P:520}),q.pos(21.5),560,q.pos(22.5),'1,true,1,0,true');}
// random fingers
let n=0,kinds={};for(let r=0;r<4000;r++){const boxes=[];if(r%2){let c=Math.random()*3;while(c<23){const s=r5(c),e=r5(s+.5*(1+Math.floor(Math.random()*4)));if(e<=24)boxes.push({s,e});c=e+Math.random()*3}}
 const g=new Glide({P:380+Math.random()*320,boxes});let t=0,y=Math.random()*g.P;if(!g.down(y,t))continue;const still=Math.random()<.6;for(let i=0;i<50;i++){t+=8+Math.random()*(still?120:30);if(Math.random()<.5){g.tick(t)}else{y=Math.min(g.P,Math.max(0,y+(Math.random()-.5)*(still&&Math.random()<.8?10:110)));g.move(y,t)}check(g,'random');n++}
 const st=g.stage,u=g.up();kinds[u.kind]=(kinds[u.kind]||0)+1;const five=x=>Math.abs(x*12-Math.round(x*12))<1e-9;let e=u.e;
 if(u.kind==='start'){const z=new Stretch({P:g.P,boxes,s:u.s});let yy=Math.random()*g.P;z.down(yy,0);for(let i=0;i<9;i++){yy+=(Math.random()-.3)*90;z.move(yy)}e=z.end()}
 if(u.kind!=='none'){const len=(e-u.s)*2;if(!five(u.s)||!five(e)||Math.abs(len-Math.round(len))>1e-6||len<1-1e-6||u.s<0||e>24||boxes.some(b=>u.s<b.e-1e-9&&e>b.s+1e-9)){bad++;console.log('BAD BOX',st,f(u.s),f(e))}}}
for(let r=0;r<3000;r++){const g=new Glide({P:380+Math.random()*320});let y=Math.random()*g.P,t=0;g.down(y,t);g.tick(t=460);let last=g.sel().s;const d=Math.random()<.5?1:-1;while(y>0&&y<g.P){y+=d*4;t+=11;g.move(y,t);const s=g.sel().s;if(Math.abs(s-last)>.2501){bad++;console.log('SKIP',f(last),f(s));break}last=s}}
console.log('ok',ok,'bad',bad,'random steps',n,JSON.stringify(kinds));
