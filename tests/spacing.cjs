const fs=require('fs'),assert=require('assert'),src=fs.readFileSync('src/template.html','utf8');
const code=src.slice(src.indexOf('function quizGaps'),src.indexOf('/* Voice check (Q33'));
const justShown=new Set(),mixRnd=Math.random,inRun=()=>{},learner=()=>({sentences:Array.from({length:14},(_,id)=>({id}))}),prog=()=>({}),askedToday=()=>({s:[]});
let order;
function intro(id,[i],done){order+='I';justShown.add(i);done()}
function ask(id,s,p,label,done){order+='S';done(true)}
eval(code+';global.run=drill');
const variants=new Set();
for(let n=0;n<=14;n++)for(let q=0;q<=10;q++)for(let r=0;r<50;r++){
 let left=q;order='';
 run(0,Array.from({length:n},(_,i)=>i),n,()=>{}, {left:()=>left,ask:done=>{left--;order+='Q';done()}},{set:new Set([0,1])});
 assert(!order.includes('IQ'));let a=order.replaceAll('I','');
 assert.equal(a.length,n+q);assert.equal(left,0);assert(Math.max(...a.split('S').map(x=>x.length))<=Math.ceil(q/(n+1)));
 if(n===7&&q===4)variants.add(a)
}
assert(variants.size>1);console.log('8250 drills passed',variants.size)
