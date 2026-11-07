const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {webcrypto}=require('node:crypto');
globalThis.crypto ??= webcrypto;
const p=require('../web/picker.js');
const changedBy=(a,b)=>a.filter(n=>!b.includes(n)).length;
for(const count of [6,7,8])for(const max of [55,58])for(const style of ['lucky','model','low','high','balanced','creative'])for(const locks of [[],[1,max],Array.from({length:count},(_,i)=>i+1)])for(let i=0;i<10;i++){
 const ticket=p.generate(max,style,locks,[3,9,17,24,41,52],count);
 assert.equal(ticket.length,count);assert.equal(new Set(ticket).size,count);assert(ticket.every(n=>n>=1&&n<=max));assert(locks.every(n=>ticket.includes(n)));
 if(style==='low')assert(ticket.filter(n=>!locks.includes(n)).every(n=>n<=Math.floor(max/2)));
 if(style==='high')assert(ticket.filter(n=>!locks.includes(n)).every(n=>n>Math.floor(max/2)));
 const ideas=p.suggestions(ticket,max,locks);
 assert.equal(ideas.length===0,locks.length===count);assert(ideas.length<=3);assert.equal(new Set(ideas.map(s=>s.numbers.join())).size,ideas.length);
 for(const idea of ideas){assert.equal(idea.numbers.length,count);assert.equal(new Set(idea.numbers).size,count);assert(idea.numbers.every(n=>n>=1&&n<=max));assert(locks.every(n=>idea.numbers.includes(n)));assert.equal(changedBy(ticket,idea.numbers),1);}
}
// Suggestion aims: dates moves a number above 31, spread widens the closest gap.
const dated=p.suggestions([1,2,3,10,20,30],58,[]);
assert(dated.find(s=>s.id==='dates').numbers.filter(n=>n<=31).length===5);
const spread=dated.find(s=>s.id==='spread');assert(Math.min(...spread.numbers.slice(1).map((n,i)=>n-spread.numbers[i]))>1);
assert(!p.suggestions([5,15,25,35,45,55],58,[]).some(s=>s.id==='dates'||s.id==='spread'));
assert.equal(p.comb(55,6),28989675);assert.equal(p.comb(58,6),40475358);assert.equal(p.comb(8,6),28);
assert.equal(p.sumPercentile([1,2,3,4,5,6],55,500),0);assert.equal(p.sumPercentile([50,51,52,53,54,55],55,500),100);
assert.deepEqual([[1,2,3,4],[1,1,2,3],[1,1,2,2],[1,1,1,2],[7,7,7,7]].map(p.permutations),[24,12,6,4,1]);
// 4D digits may repeat, locks are positions, and a 4D Jackpot pair must be two different numbers.
for(const length of [4,8])for(const style of ['lucky','model','low','high','balanced','creative'])for(const locks of [[],[0],[1,2,3]])for(let i=0;i<15;i++){
 const current=[7,7,0,1,2,3,4,5];const digits=p.generateDigits(length,style,locks,current);
 assert.equal(digits.length,length);assert(digits.every(d=>Number.isInteger(d)&&d>=0&&d<=9));assert(locks.every(i=>digits[i]===current[i]));assert(p.distinctPair(digits));
 if(style==='low'||style==='high')assert(digits.filter((_,i)=>!locks.includes(i)).every(d=>style==='low'?d<=4:d>=5));
 for(const idea of p.digitSuggestions(digits,locks)){assert.equal(idea.numbers.filter((d,i)=>d!==digits[i]).length,1);assert(locks.every(i=>idea.numbers[i]===digits[i]));assert(p.distinctPair(idea.numbers));}
}
assert.equal(p.distinctPair([1,2,3,4,1,2,3,4]),false);
assert.deepEqual(p.digitSuggestions([1,2,3,4,1,2,3,5],[0,1,2,3,4,5,6]).map(s=>s.numbers[7]).includes(4),false);
const repeated=p.digitSuggestions([7,7,7,7],[]);assert(repeated.some(s=>s.id==='repeats'));assert(repeated.some(s=>s.id==='arrangements'));
assert(!p.digitSuggestions([1,2,3,4],[]).some(s=>s.id==='repeats'||s.id==='arrangements'));
assert.deepEqual(p.digitSuggestions([1,2,3,4],[0,1,2,3]),[]);

const html=fs.readFileSync('web/index.html','utf8');
const nodes=new Map([...html.matchAll(/id="([^"]+)"/g)].map(m=>[m[1],{value:'',innerHTML:'',textContent:'',disabled:false}]));
assert(!nodes.has('challenge')&&!nodes.has('support'));
let stored='[]',historyStore='[]';
let phone='';
const storage={getItem:key=>key==='toto-whatsapp'?phone:key==='toto-history'?historyStore:stored,setItem:(key,value)=>{if(key==='toto-whatsapp')phone=value;else if(key==='toto-history')historyStore=value;else stored=value;},removeItem:()=>{phone='';}};
let confirmAnswer=true;
const anchor={click(){this.clicked=true;}};
const ctx=vm.createContext({localStorage:storage,Picker:p,document:{getElementById:id=>{assert(nodes.has(id),id);return nodes.get(id);},createElement:()=>anchor},URL:{createObjectURL:blob=>(anchor.blob=blob,'blob:picks'),revokeObjectURL:()=>{}},Blob:class{constructor(parts){this.text=parts.join('');}},setTimeout:f=>f(),confirm:()=>confirmAnswer,navigator:{clipboard:{writeText:async()=>{}}},fetch:async()=>({ok:true,json:async()=>({ticket:[3,9,17,24,41,52],draws:51,after:'2026-09-23'})})});
vm.runInContext(fs.readFileSync('web/app.js','utf8'),ctx);
const read=expr=>JSON.parse(vm.runInContext(`JSON.stringify(${expr})`,ctx));
const click=(id,key,value)=>nodes.get(id).onclick({target:{closest:()=>({dataset:{[key]:String(value)},disabled:false})}});
const row=(id,action)=>nodes.get('selections').onclick({target:{closest:()=>({dataset:{entry:String(id),action}})}});
const useIdea=i=>click('suggestions','suggestion',i);
const lock=n=>{click('ticket','ball',n);nodes.get('lock-ball').onclick();};
(async()=>{
 assert.equal((nodes.get('board').innerHTML.match(/data-number=/g)||[]).length,58);
 for(const n of [1,2,3,4,5,58])click('board','number',n);
 click('board','number',7);assert.equal(read('selected').length,6);
 // Completing or generating a set does not save it; Add to list does, once.
 assert.equal(read('entries.length'),0);assert.equal(nodes.get('add').disabled,false);
 lock(58);assert.deepEqual(read('locks'),[58]);
 nodes.get('game').value='55';nodes.get('game').onchange();assert.equal(read('selected').length,5);assert.deepEqual(read('locks'),[]);
 nodes.get('undo').onclick();assert.equal(read('max'),58);assert.deepEqual(read('locks'),[58]);
 await nodes.get('generate').onclick();assert(read('selected').includes(58));assert.equal(read('entries.length'),0);
 // Refine shows insights and suggestions without changing the numbers; using one changes a single unlocked number.
 const before=read('selected');nodes.get('refine').onclick();assert.deepEqual(read('selected'),before);
 const insight=nodes.get('review-body').innerHTML;for(const label of ['Balance','Total','Spacing','Spread','Shared prize','Odds'])assert(insight.includes(`<strong>${label}</strong>`),label);
 assert(insight.includes('1 in 40,475,358'));assert(!/NaN|undefined/.test(insight+nodes.get('suggestions').innerHTML));
 const ideas=read('ideas');assert(ideas.length>=1&&ideas.length<=3);assert.equal((nodes.get('suggestions').innerHTML.match(/data-suggestion=/g)||[]).length,ideas.length);
 useIdea(0);assert.deepEqual(read('selected'),ideas[0].numbers);assert.equal(changedBy(before,read('selected')),1);assert(read('selected').includes(58));assert.equal(read('entries.length'),0);
 nodes.get('undo').onclick();assert.deepEqual(read('selected'),before);assert.equal(read('ideas.length'),0);
 nodes.get('game').value='55';nodes.get('game').onchange();click('styles','style','model');await nodes.get('generate').onclick();assert(nodes.get('review-body').textContent.includes('51 supplied draws'));
 for(const n of read('selected'))lock(n);assert.equal(nodes.get('generate').disabled,true);assert.equal(nodes.get('refine').disabled,false);
 nodes.get('refine').onclick();assert.equal(read('ideas.length'),0);assert(nodes.get('suggestions').innerHTML.includes('locked'));
 nodes.get('clear').onclick();assert.equal(read('selected').length,0);assert(nodes.get('copy').disabled);assert(nodes.get('refine').disabled);assert(nodes.get('add').disabled);
 ctx.fetch=async()=>{throw Error('Network unavailable')};vm.runInContext('model=null',ctx);await nodes.get('generate').onclick();assert.equal(nodes.get('status').textContent,'Network unavailable');assert.equal(nodes.get('generate').disabled,false);
 ctx.fetch=async()=>({ok:true,json:async()=>({ticket:[3,9,17,24,41,52],draws:51,after:'2026-09-23'})});
 vm.runInContext("entries=[];selected=[];locks=[];style='lucky';max=58;previous=null;render()",ctx);
 assert.equal(nodes.get('whatsapp').hidden,true);
 await nodes.get('generate').onclick();assert.equal(read('entries.length'),0);
 nodes.get('add').onclick();assert.equal(read('entries.length'),1);assert.equal(nodes.get('add').disabled,true);assert.equal(nodes.get('add').title,'Already in your list');assert(nodes.get('add').className.includes('in-list'));
 nodes.get('add').onclick();assert.equal(read('entries.length'),1);
 const first=read('entries[0]');assert.deepEqual(first.numbers,read('selected'));
 nodes.get('refine').onclick();useIdea(0);assert.equal(read('entries.length'),1);assert.equal(nodes.get('add').disabled,false);
 nodes.get('add').onclick();assert.equal(read('entries.length'),2);assert.deepEqual(read('entries[0].numbers'),first.numbers);
 row(first.id,'select');assert.deepEqual(read('selected'),first.numbers);
 row(first.id,'refine');assert.deepEqual(read('selected'),first.numbers);assert(nodes.get('review-title').textContent.includes(first.numbers.map(n=>String(n).padStart(2,'0')).join(' ')));
 row(first.id,'final');assert.equal(nodes.get('whatsapp').hidden,true);
 nodes.get('whatsapp-number').value='invalid';nodes.get('save-whatsapp').onclick();assert.equal(phone,'');
 nodes.get('whatsapp-number').value='+1 202 555 0100';nodes.get('save-whatsapp').onclick();assert.equal(phone,'12025550100');assert.equal(nodes.get('whatsapp').hidden,false);
 const url=new URL(nodes.get('whatsapp').href);
 assert.equal(url.hostname,'wa.me');assert.equal(url.pathname,'/12025550100');
 assert.equal(url.searchParams.get('text'),nodes.get('message-preview').textContent);
 assert.equal(url.searchParams.get('text'),`Supreme - System 6\n${first.numbers.map(n=>String(n).padStart(2,'0')).join(' ')}`);
 row(first.id,'delete');assert.equal(nodes.get('whatsapp').hidden,true);assert(!read('entries').some(e=>e.id===first.id));assert.deepEqual(read('selected'),first.numbers);
 nodes.get('undo').onclick();assert.equal(nodes.get('whatsapp').hidden,false);assert(read('entries').some(e=>e.id===first.id));
 row(first.id,'final');assert.equal(nodes.get('whatsapp').hidden,true);
 assert.deepEqual(JSON.parse(stored),read('entries'));
 for(const count of [7,8]){
  nodes.get('system').value=String(count);nodes.get('system').onchange();
  assert.equal(read('selected.length'),0);
  for(let n=1;n<=count+1;n++)click('board','number',n);
  assert.equal(read('selected.length'),count);
  await nodes.get('generate').onclick();assert.equal(read('selected.length'),count);
  nodes.get('refine').onclick();assert(nodes.get('review-body').innerHTML.includes(`System ${count} plays ${p.comb(count,6)} six-number combinations`));
  nodes.get('add').onclick();
  const savedSet=read('entries.at(-1)');assert.deepEqual(savedSet.numbers,read('selected'));
  row(savedSet.id,'final');
  const preview=nodes.get('message-preview').textContent;
  assert(preview.includes(`Supreme - System ${count}\n${savedSet.numbers.map(n=>String(n).padStart(2,'0')).join(' ')}`));
  assert(!preview.includes('·'));
  nodes.get('system').value='6';nodes.get('system').onchange();
  nodes.get('undo').onclick();assert.equal(read('count'),count);
  nodes.get('system').value='6';nodes.get('system').onchange();
  row(savedSet.id,'select');assert.equal(read('count'),count);assert.equal(nodes.get('system').value,String(count));
 }
 vm.runInContext("entries=entries.filter(e=>!e.final);render()",ctx);
 nodes.get('game').value='4d';nodes.get('game').onchange();
 assert.equal(read('count'),4);assert.equal(nodes.get('system').disabled,true);assert.equal((nodes.get('board').innerHTML.match(/data-number=/g)||[]).length,11);
 for(const d of [0,0,7,9,5])click('board','number',d);assert.deepEqual(read('selected'),[0,0,7,9]);
 click('board','number',-1);assert.deepEqual(read('selected'),[0,0,7]);click('board','number',9);
 nodes.get('add').onclick();const fourD=read('entries.at(-1)');assert.equal(fourD.game,'4d');assert.equal(fourD.max,undefined);
 lock(1);assert.deepEqual(read('locks'),[1]);
 nodes.get('refine').onclick();const digitInsight=nodes.get('review-body').innerHTML;
 assert(digitInsight.includes('<strong>0079</strong>'));assert(digitInsight.includes('12 different arrangements'));assert(digitInsight.includes('1 in 10,000'));
 assert(read('ideas').some(s=>s.id==='repeats'));useIdea(0);assert.equal(read('selected[1]'),0);assert.equal(read('selected').filter((d,i)=>d!==[0,0,7,9][i]).length,1);
 row(fourD.id,'final');assert(nodes.get('message-preview').textContent.includes('4D\n0 0 7 9'));
 nodes.get('game').value='4dj';nodes.get('game').onchange();assert.equal(read('count'),8);assert.equal(read('selected.length'),0);
 for(const d of [1,2,3,4,1,2,3])click('board','number',d);click('board','number',4);assert.equal(read('selected.length'),7);assert(nodes.get('status').textContent.includes('different'));
 click('board','number',5);nodes.get('refine').onclick();assert(nodes.get('review-body').innerHTML.includes('share 3 digits'));assert(nodes.get('review-body').innerHTML.includes('16,665,000'));
 await nodes.get('generate').onclick();const pair=read('selected');assert.equal(pair.length,8);assert(p.distinctPair(pair));
 nodes.get('add').onclick();const jackpot=read('entries.at(-1)');row(jackpot.id,'final');
 assert(nodes.get('message-preview').textContent.includes(`4D Jackpot\n${pair.slice(0,4).join(' ')} - ${pair.slice(4).join(' ')}`));
 nodes.get('game').value='58';nodes.get('game').onchange();assert.equal(read('count'),6);assert.equal(read('digitGame'),null);assert.equal(nodes.get('system').disabled,false);
 nodes.get('undo').onclick();assert.equal(read('digitGame'),'4dj');assert.deepEqual(read('selected'),pair);
 row(fourD.id,'select');assert.equal(read('digitGame'),'4d');assert.equal(read('count'),4);
 const grouped=[{game:'4dj',numbers:[1,2,3,4,5,6,7,8]},{game:'58',max:58,numbers:[1,2,3,4,5,6]},{game:'55',max:55,numbers:[3,9,17,24,41,52]},{game:'4d',numbers:[0,0,7,9]},{game:'55',max:55,numbers:[1,2,3,4,5,6]},{game:'55',max:55,numbers:[1,2,3,4,5,6,7]}];
 assert.equal(vm.runInContext(`messageText(${JSON.stringify(grouped)})`,ctx),'Power - System 6\n03 09 17 24 41 52\n01 02 03 04 05 06\n\nPower - System 7\n01 02 03 04 05 06 07\n\nSupreme - System 6\n01 02 03 04 05 06\n\n4D\n0 0 7 9\n\n4D Jackpot\n1 2 3 4 - 5 6 7 8');
 const savedBefore=read('entries.length');confirmAnswer=false;nodes.get('delete-all').onclick();assert.equal(read('entries.length'),savedBefore);
 confirmAnswer=true;nodes.get('delete-all').onclick();assert.equal(read('entries.length'),0);assert.equal(nodes.get('delete-all').disabled,true);assert.equal(nodes.get('whatsapp').hidden,true);
 nodes.get('undo').onclick();assert.equal(read('entries.length'),savedBefore);
 // Manual replacement: tap a ball, then a board number or digit. Undo reverts; tapping the ball again or Cancel closes it.
 assert.deepEqual(read('selected'),[0,0,7,9]);assert.equal(nodes.get('ball-actions').hidden,true);
 click('ticket','ball',2);assert.equal(read('swap'),2);assert.equal(nodes.get('ball-actions').hidden,false);assert(nodes.get('swap-text').textContent.includes('digit 3 (7)'));
 click('board','number',3);assert.deepEqual(read('selected'),[0,0,3,9]);assert.equal(read('swap'),null);assert.equal(nodes.get('ball-actions').hidden,true);
 nodes.get('undo').onclick();assert.deepEqual(read('selected'),[0,0,7,9]);
 click('ticket','ball',2);click('ticket','ball',2);assert.equal(read('swap'),null);
 click('ticket','ball',0);nodes.get('cancel-swap').onclick();assert.equal(read('swap'),null);click('board','number',5);assert.deepEqual(read('selected'),[0,0,7,9]);assert(nodes.get('status').textContent.includes('replace'));
 nodes.get('game').value='4dj';nodes.get('game').onchange();for(const d of [1,2,3,4,1,2,3,5])click('board','number',d);
 click('ticket','ball',7);click('board','number',4);assert.equal(read('selected[7]'),5);assert.equal(read('swap'),7);assert(nodes.get('status').textContent.includes('different'));
 click('board','number',6);assert.deepEqual(read('selected'),[1,2,3,4,1,2,3,6]);
 nodes.get('game').value='58';nodes.get('game').onchange();for(const n of [1,2,3,4,5,6])click('board','number',n);
 lock(3);click('ticket','ball',3);assert.equal(nodes.get('lock-ball').textContent,'Unlock');assert(nodes.get('board').innerHTML.includes('swap'));
 click('board','number',2);assert.deepEqual(read('selected'),[1,2,3,4,5,6]);assert(nodes.get('status').textContent.includes('already'));
 click('board','number',40);assert.deepEqual(read('selected'),[1,2,4,5,6,40]);assert.deepEqual(read('locks'),[40]);
 click('ticket','ball',1);click('board','number',58);assert.deepEqual(read('selected'),[2,4,5,6,40,58]);assert.equal(read('entries.length'),savedBefore);
 click('ticket','ball',2);nodes.get('game').value='55';nodes.get('game').onchange();assert.equal(read('swap'),null);
 click('ticket','ball',2);await nodes.get('generate').onclick();assert.equal(read('swap'),null);assert(read('selected').includes(40));
 // Pick history records each added set with its date, survives deletion, and shows in the metrics and Refine.
 const day=vm.runInContext('today()',ctx),fresh=JSON.stringify(read('selected'));assert(/^\d{4}-\d{2}-\d{2}$/.test(day));assert(!nodes.get('metrics').innerHTML.includes('pick history'));
 nodes.get('add').onclick();assert.deepEqual(read(`findPick('55',${fresh}).dates`),[day]);assert(nodes.get('metrics').innerHTML.includes(`last added ${day}`));assert.deepEqual(JSON.parse(historyStore),read('picks'));
 row(read('entries.at(-1).id'),'delete');assert(read(`!!findPick('55',${fresh})`));nodes.get('refine').onclick();assert(nodes.get('review-body').innerHTML.includes(`<strong>History</strong> You added this set before on ${day}`));
 nodes.get('add').onclick();assert.deepEqual(read(`findPick('55',${fresh}).dates`),[day]);
 // Export and import round-trip: import merges new sets and history, skips duplicates, can be undone, and rejects other files.
 nodes.get('export').onclick();assert(anchor.clicked);assert.equal(anchor.download,`toto-picks-${day}.json`);
 const exported=JSON.parse(anchor.blob.text);assert.equal(exported.app,'toto-number-studio');assert.equal(exported.entries.length,read('entries.length'));assert(!('id' in exported.entries[0]));assert.deepEqual(exported.history,read('picks'));
 const importFile=async text=>{nodes.get('import-file').files=[{text:async()=>text}];await nodes.get('import-file').onchange();};
 await importFile(JSON.stringify(exported));assert.equal(read('entries.length'),exported.entries.length);assert(nodes.get('status').textContent.includes('Imported 0 new sets and 0 new history records'));
 const extra={...exported,entries:[...exported.entries,{game:'4d',numbers:[4,3,2,1],style:'lucky',final:true},{game:'58',max:58,numbers:[1,1,2,3,4,5]}],history:[...exported.history,{game:'4dj',numbers:[1,2,3,4,5,6,7,8],dates:['2025-01-05']},{game:'55',numbers:JSON.parse(fresh),dates:['2025-02-01']},{game:'4dj',numbers:[1,2,3,4,1,2,3,4],dates:[]}]};
 await importFile(JSON.stringify(extra));assert.equal(read('entries.length'),exported.entries.length+1);assert(read('entries.at(-1).final'));assert(nodes.get('status').textContent.includes('Imported 1 new set and 1 new history record'));
 assert.deepEqual(read(`findPick('55',${fresh}).dates`),['2025-02-01',day]);assert(read("!!findPick('4dj',[1,2,3,4,5,6,7,8])&&!!findPick('4d',[4,3,2,1])"));assert.equal(nodes.get('import-file').value,'');
 nodes.get('undo').onclick();assert.equal(read('entries.length'),exported.entries.length);assert(!read("!!findPick('4dj',[1,2,3,4,5,6,7,8])"));
 for(const bad of ['not json','{"hello":1}']){await importFile(bad);assert.equal(read('entries.length'),exported.entries.length);assert(nodes.get('status').textContent.includes('not a Toto Number Studio export'));}
 // Game names: the board and saved rows say Power and Supreme, while saved data keeps its 55/58 keys.
 assert(html.includes('<option value="55">Power</option>')&&html.includes('<option value="58">Supreme</option>'));assert(!/6 ?\/ ?5[58]/.test(html));
 nodes.get('game').value='58';nodes.get('game').onchange();assert.equal(nodes.get('status').textContent.startsWith('Switched to Supreme'),true);nodes.get('game').value='55';nodes.get('game').onchange();assert.equal(nodes.get('status').textContent.startsWith('Switched to Power'),true);assert.equal(read('gameKey()'),'55');
 assert(nodes.get('selections').innerHTML.includes('Power · Standard 6'));
 // Feeling lucky iterations: digits only, blank or zero runs once, other styles ignore the field, and changing the selection stops a run.
 const field=nodes.get('iterations'),type=v=>{field.value=v;field.oninput();},realGenerate=p.generate,realDigits=p.generateDigits;let runs=0;p.generate=(...a)=>{runs++;return realGenerate(...a);};p.generateDigits=(...a)=>{runs++;return realDigits(...a);};
 const runWith=async v=>{type(v);runs=0;await nodes.get('generate').onclick();return runs;};
 click('styles','style','lucky');assert.equal(nodes.get('iterations-row').hidden,false);
 type('1a2b,3 ');assert.equal(field.value,'123');type('abc');assert.equal(field.value,'');type('99999999');assert.equal(field.value,'10000000');assert(nodes.get('status').textContent.includes('10,000,000'));
 assert.equal(await runWith(''),1);assert(nodes.get('status').textContent.startsWith('New numbers ready'));assert.equal(await runWith('0'),1);
 const beforeRun=read('selected'),lockedBefore=read('locks');assert.equal(await runWith('45000'),45000);assert.equal(read('selected.length'),6);assert(lockedBefore.every(n=>read('selected').includes(n)));assert(nodes.get('status').textContent.includes('Last of 45,000 iterations'));assert(nodes.get('review-body').textContent.includes('do not change the odds'));assert.equal(nodes.get('generate').disabled,false);assert.equal(read('busy'),false);
 nodes.get('undo').onclick();assert.deepEqual(read('selected'),beforeRun);
 click('styles','style','low');assert.equal(nodes.get('iterations-row').hidden,true);assert.equal(await runWith('45000'),1);click('styles','style','lucky');
 ctx.setTimeout=f=>{ctx.setTimeout=g=>g();nodes.get('clear').onclick();f();};assert.equal(await runWith('45000'),read('iterationChunk'));assert.deepEqual(read('selected'),[]);assert(nodes.get('status').textContent.includes('changed while generating'));assert.equal(read('busy'),false);
 nodes.get('game').value='4d';nodes.get('game').onchange();assert.equal(await runWith('25000'),25000);assert.equal(read('selected.length'),4);
 p.generate=realGenerate;p.generateDigits=realDigits;type('');
 // Reload checks rebind the shared fake DOM handlers to new contexts, so they run last.
 const reloaded=vm.createContext({localStorage:storage,Picker:p,document:{getElementById:id=>nodes.get(id)}});
 vm.runInContext(fs.readFileSync('web/app.js','utf8'),reloaded);
 assert.deepEqual(JSON.parse(vm.runInContext('JSON.stringify(entries.map(e=>[e.game,e.numbers,e.final]))',reloaded)),read('entries.map(e=>[e.game,e.numbers,e.final])'));
 assert.deepEqual(JSON.parse(vm.runInContext('JSON.stringify(picks)',reloaded)),read('picks'));
 assert.equal(vm.runInContext('whatsappNumber',reloaded),'12025550100');
 nodes.get('forget-whatsapp').onclick();assert.equal(phone,'');assert.equal(nodes.get('whatsapp').hidden,true);assert.equal(nodes.get('whatsapp').href,'');
 console.log('Algorithm checks passed: 2,160 generation and suggestion cases, suggestion aims, odds, sum percentiles, 4D arrangements.');
 console.log('Picker checks passed: manual entry, ball replacement, locks, game switch, undo, explicit Add to list, Refine insights and suggestions, model load and errors.');
 console.log('Saved-list checks passed: add, select, refine, lock in, delete, delete all with confirmation, undo, persistence, WhatsApp format and destination, pick history, export and import.');
 console.log('4D checks passed: keypad entry, delete, position locks, distinct jackpot pairs, digit insights, messages, game switching.');
})().catch(e=>{console.error(e);process.exitCode=1;});
