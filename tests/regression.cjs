const fs = require('node:fs'), assert = require('node:assert/strict'), vm = require('node:vm');
const html = fs.readFileSync('index.html','utf8');
assert.equal(html,fs.readFileSync('admin/index.html','utf8'));
const state = html.match(/id="state">(.+?)<\/script>/)[1];
assert.deepEqual(JSON.parse(state).progress,{});
assert.deepEqual(JSON.parse(state).learners,[]);
const store = new Map([['una-frase-today','2026-12-15']]);
const node = {textContent:state,append(){},classList:{add(){},remove(){}}};
const ctx = vm.createContext({assert,console,addEventListener(){},navigator:{},location:{pathname:'/'},window:{addEventListener(){}},
  document:{addEventListener(){},querySelector:()=>node,createElement:()=>({}),getElementById:()=>node},
  MutationObserver:class{observe(){}},setInterval(){},setTimeout,clearTimeout,
  localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)}});
const code = html.slice(html.indexOf('const $ ='),html.lastIndexOf('boot();'));
vm.runInContext(code,ctx);
vm.runInContext(`(async()=>{
 assert(voiceMatch(['Ho 12 anni'],{it:'Ho dodici anni'}));
 assert(!voiceMatch(['Ho 13 anni'],{it:'Ho dodici anni'}));
 const winter={it:"D'inverno alle cinque è già buio"};
 assert.equal(mark("D'inverno e' gia' buio alle cinque",winter,0),'right');
 assert.equal(mark(winter.it,winter,0),'right');
 assert(voiceMatch(["D'inverno è già buio alle cinque"],winter));
 assert.equal(mark("D'inverno e' gia' buio alle sei",winter,0),'wrong');
 const t=today(), l={id:'a',name:'Test',sentences:Array.from({length:56},(_,i)=>({w:1+Math.floor(i/7),id:'s'+i}))};
 S.learners=[l];
 for(let w=1;w<=5;w++){
   const sample={week:w,mode:'week',weekStart:'2026-12-12',opened:'2026-12-12',introduced:0,days:{},exams:[]};
   const quiz=qprog(sample);quiz.week=w;quiz.weekStart=sample.weekStart;
   for(let d=1;d<=7;d++){
     localStorage.setItem('una-frase-today','2026-12-'+(11+d));
     const set=practiceSet(l,sample);
     assert.equal(set.length,w===1?1:2);
     if(w>1){
       const old=l.sentences[set[1]];
       assert(old.w<w);
       assert(!sample.refreshHistory?.some(h=>h.id===old.id));
       assert(rememberRefresh(sample,l.sentences[set[0]].id,old.id));
       assert.deepEqual(practiceSet(l,JSON.parse(JSON.stringify(sample))),set);
     }
     assert.equal(practiceSet(l,sample)[0],(w-1)*7+d-1);
     const item=qPending(sample);
     if(w<=4){ assert.equal(item.w,w); assert.equal(item.d,d); }
     assert.equal(qPlanIds(sample).length,1);
     qRecord(sample,item,d%2===0);
     assert(!qPending(sample));assert(quizOk(sample,today()));
   }
   assert(qWeekDone(sample));assert.equal(qAheadList(sample).length,0);
 }
 localStorage.setItem('una-frase-today',t);
 for(const week of [2,7]){
   const progress={week,mode:'week'};
   qprog(progress).week=week;
   const seen=new Map();
   for(let d=0;d<80;d++){
     localStorage.setItem('una-frase-today',new Date(Date.UTC(2026,0,d+1)).toISOString().slice(0,10));
     const [main,i]=lessonSet(l,progress,(week-1)*7+d%7);
     assert(i<(week-1)*7);
     if(seen.has(i)) assert(d-seen.get(i)>=(week===2?7:30));
     seen.set(i,d);
     assert(rememberRefresh(progress,l.sentences[main].id,l.sentences[i].id));
     assert(!rememberRefresh(progress,l.sentences[main].id,l.sentences[i].id));
   }
 }
 localStorage.setItem('una-frase-today',t);
 const track={exams:[false,true,true].map((pass,i)=>({date:t,week:1,type:'week',pass,score:i,total:2}))};
 track.exams.push({date:t,week:2,type:'week',pass:false},{date:t,week:1,type:'month',pass:false});
 assert.equal(studentTests(track).length,3);
 assert.equal(studentTests(track)[0].score,2);
 assert.equal(track.exams.length,5);
 const p=prog('a');
 p.week=5; p.opened=t; p.started='2026-11-01'; p.introduced=7;
 p.exams=[{type:'month',pass:true,week:4,date:t,score:28,total:28}];
 p.days[t]=true; p.dayWeek={[t]:4};
 const q=qprog(p); q.week=5; q.opened=t;
 assert.equal(prog('a').week,5);
 assert.equal(monthPct(p),0);
 assert.equal(testParts(l,p).s.length,14);
 assert.equal(testParts(l,p).qs.length,0);
 applyExam('a','week',14,14,[],true,2);
 assert.equal(sentLocked(p),false);
 assert.equal(q.week,6); assert.equal(q.tests.length,0);
 q.week=4; assert.equal(sentLocked(p),true);
 p.week=q.week=3; p.introduced=0;
 q.days[t]={plan:[QZ.questions[0].id],ans:{[QZ.questions[0].id]:true},week:2};
 assert.equal(qPending(p).w,3);
 q.days[t]={week:3,plan:QZ.questions.slice(0,4).map(x=>x.id),ans:{[QZ.questions[0].id]:false}};
 assert(!qPending(p));assert(quizOk(p,t));delete q.days[t];
 assert(calWeek().every((d,i)=>dotState(p,d,t)==='w'&&!dayOpen(p,i+1)));
 p.introduced=1; assert(dayOpen(p,4));assert(!dayOpen(p,1));assert.equal(lessonNumber(p,t),1);
 p.dayWeek[t]=3; assert(!dayDone(p,t));
 while(qPending(p)) qRecord(p,qPending(p),true);
 rememberDay(p,t); assert(dayDone(p,t)); assert.equal(p.lessons[3][1].date,t);
 p.exams=[{tid:7,week:2,score:13,total:14}];q.tests=[{tid:7,week:2,score:7,total:7}];
 assert.equal(myTests(p)[0].score,20); assert.equal(myTests(p)[0].total,21);
 let server=null, release, calls=0, offline=false;
 sb={from:()=>({
   insert:write, update:write,
   select(){return this},eq(){return this},maybeSingle(){return {data:server}}
 })};
 function write(row){
   let stamp=null;
   return {eq(k,v){if(k==='updated_at')stamp=v;return this},async select(){
     if(offline) throw Error('offline');
     if(++calls===1) await new Promise(resolve=>release=resolve);
     if(server && server.updated_at!==stamp)return {data:[]};
     server=row; return {data:[{updated_at:row.updated_at}]};
   }};
 }
 const task=save();await Promise.resolve();assert(release);p.updated++;save();release();await task;
 assert.equal(calls,2);assert.equal(server.data.updated,p.updated);assert(!dirty);
 offline=true;p.updated++;await save();assert(dirty);assert(localStorage.getItem(pendingKey('a')));
 offline=false;await save();assert(!dirty);
 server.updated_at='2030-01-01T00:00:00Z'; p.updated++;await save();
 assert(conflicts.has('a'));assert(dirty);assert.notEqual(server.data.updated,p.updated);
 const remoteVersion=server.data.updated;
 S.progress.a=server.data; revisions.a=server.updated_at; savedAt.a=remoteVersion;
 conflicts.clear();mergeLocal();await save();
 assert(conflicts.has('a'));assert.equal(server.data.updated,remoteVersion);
 sb={from:()=>({select(){return this},order(){return this},range(i){return {data:[i],count:3}}})};
 assert.equal((await readPages('sentences',['id'])).data.length,3);
 const daily=S.progress.a={week:2,weekStart:t,started:t,mode:'week',introduced:0,days:{},exams:[]};
 qprog(daily).week=2;
 const events=[];
 inRun=()=>{}; save=()=>{};
 intro=(id,[i],done)=>{events.push('intro');justShown.add(i);done()};
 ask=(id,s,frac,kind,next)=>{events.push(kind);assert.equal(s.w,kind==='Practice'?2:1);next(true)};
 finishPractice=(id,total,missed,score)=>{assert.equal(total,2);assert.equal(score,1);events.push('done')};
 practice('a');
 assert.deepEqual(events,['intro','Practice','Refresh sentence','done']);
 assert.equal(daily.refreshHistory.length,1);
 console.log('Build, week transitions, quiz, scores, save queue, offline, conflict and pagination checks passed');
})()`,ctx).catch(e=>{console.error(e);process.exitCode=1});
