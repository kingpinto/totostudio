const $=id=>document.getElementById(id);
const styles=[['lucky','✦','Feeling lucky','A fresh random set. Every available number gets an equal chance; locked numbers stay.'],['model','⌘','Historical / pattern',''],['low','↙','Low numbers','Explore the lower half of the board. Locked favorites can sit outside this range.'],['high','↗','High numbers','Explore the upper half of the board. Locked favorites can sit outside this range.'],['balanced','◒','Balanced','Look for an even mix of odd and even numbers, and a spread across both halves. Locks may limit the balance.'],['creative','〰','Creative series','Play with evenly spaced sequences. With locks, explore a repeating-step pattern.']];
// 4D games store digit arrays; digitGame is null while Power (max 55) or Supreme (max 58) is active.
// swap is the ball picked for replacement: a number in Power and Supreme, a digit position in 4D.
const digitGames=Object.assign(Object.create(null),{'4d':['4D',4],'4dj':['4D Jackpot',8]}),lottoNames={55:'Power',58:'Supreme'};
const ideaText={balance:['More balanced','Evens out odd/even and low/high.'],dates:['Fewer date numbers','Moves one number above 31.'],spread:['Wider spacing','Pulls apart your closest numbers.'],repeats:['Fewer repeats','Replaces a repeated digit.'],arrangements:['More arrangements','Gives your digits more distinct orderings.'],wildcard:['Wildcard','A random one-number change for a fresh look.']};
let count=6,max=58,digitGame=null,style='lucky',selected=[],locks=[],swap=null,previous=null,model=null,busy=false,revision=0;
let entries=[],picks=[],ideas=[],nextId=1,whatsappNumber='';
function normalizePhone(value){const number=value.replace(/[\s()+-]/g,'');return /^[1-9][0-9]{7,14}$/.test(number)?number:'';}
try{whatsappNumber=normalizePhone(localStorage.getItem('toto-whatsapp')||'');}catch{}
function validEntry(e){if(!e||!Array.isArray(e.numbers))return false;if(digitGames[e.game])return e.numbers.length===digitGames[e.game][1]&&e.numbers.every(n=>Number.isInteger(n)&&n>=0&&n<=9)&&Picker.distinctPair(e.numbers);return [55,58].includes(e.max)&&[6,7,8].includes(e.numbers.length)&&new Set(e.numbers).size===e.numbers.length&&e.numbers.every(n=>Number.isInteger(n)&&n>=1&&n<=e.max);}
const normalizedNumbers=(game,numbers)=>digitGames[game]?[...numbers]:[...numbers].sort((a,b)=>a-b);
function toEntry(e){return {id:nextId++,...(digitGames[e.game]?{game:e.game}:{game:String(e.max),max:e.max}),numbers:normalizedNumbers(e.game,e.numbers),style:styles.some(s=>s[0]===e.style)?e.style:'lucky',final:e.final===true};}
try {
 const saved=JSON.parse(localStorage.getItem('toto-selections')||'[]');
 if(Array.isArray(saved)) for(const e of saved.filter(validEntry).map(toEntry)){const old=entries.find(x=>x.game===e.game&&x.numbers.join()===e.numbers.join());if(old)old.final ||= e.final;else entries.push(e);}
} catch {}
// Pick history: every set ever added to the list, with the local dates it was added. Deleting a saved set keeps its history.
function validPick(h){return !!h&&typeof h.game==='string'&&Array.isArray(h.dates)&&h.dates.every(d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d)&&validEntry(digitGames[h.game]?{game:h.game,numbers:h.numbers}:{max:Number(h.game),numbers:h.numbers});}
function findPick(game,numbers){return picks.find(h=>h.game===game&&h.numbers.join(',')===normalizedNumbers(game,numbers).join(','));}
function mergePick(h){const old=findPick(h.game,h.numbers),dates=[...new Set([...(old?.dates||[]),...h.dates])].sort();if(old)old.dates=dates;else picks.push({game:h.game,numbers:normalizedNumbers(h.game,h.numbers),dates});return !old;}
function seedPicks(){for(const e of entries)if(!findPick(e.game,e.numbers))picks.push({game:e.game,numbers:[...e.numbers],dates:[]});}
try{const saved=JSON.parse(localStorage.getItem('toto-history')||'[]');if(Array.isArray(saved))for(const h of saved.filter(validPick))mergePick(h);}catch{}
seedPicks();
const gameKey=()=>digitGame||String(max);
const fmt=n=>n.toLocaleString('en-US');
const pad=n=>String(n).padStart(2,'0');
const today=()=>{const d=new Date();return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;};
function gameLabel(game){return digitGames[game]?.[0]??lottoNames[game];}
function formatNumbers(numbers,game){return digitGames[game]?(numbers.length>4?[numbers.slice(0,4),numbers.slice(4)]:[numbers]).map(g=>g.join(' ')).join(' - '):numbers.map(pad).join(' ');}
// Messages group sets under one heading per game and size: Power, Supreme, 4D, then 4D Jackpot.
function messageText(list){const order=e=>digitGames[e.game]?(e.game==='4d'?1000:1001):e.max*10+e.numbers.length;const heading=e=>digitGames[e.game]?gameLabel(e.game):`${gameLabel(e.max)} - System ${e.numbers.length}`;const groups=new Map();for(const e of [...list].sort((a,b)=>order(a)-order(b)))groups.set(heading(e),[...(groups.get(heading(e))||[]),formatNumbers(e.numbers,e.game)]);return [...groups].map(([title,lines])=>[title,...lines].join('\n')).join('\n\n');}
function setLabel(e){return digitGames[e.game]?gameLabel(e.game):`${gameLabel(e.max)} · ${systemLabel(e.numbers.length)}`;}
function saveEntries(){try{localStorage.setItem('toto-selections',JSON.stringify(entries));localStorage.setItem('toto-history',JSON.stringify(picks));}catch{notice('Browser storage is unavailable. Keep this page open to retain your list.');}}
function currentEntry(){return selected.length===count?entries.find(e=>e.game===gameKey()&&e.numbers.join(',')===selected.join(',')):undefined;}
// Replacing a dynamic control must not drop keyboard focus.
function focusToken(){const el=document.activeElement;if(!el||!el.dataset)return null;for(const key of ['number','style','ball','entry','suggestion'])if(el.dataset[key]!==undefined)return {key,value:el.dataset[key],action:el.dataset.action};return null;}
function restoreFocus(token){if(!token||!document.querySelector)return;const action=token.action?'[data-action="'+token.action+'"]':'';const el=document.querySelector('[data-'+token.key+'="'+token.value+'"]'+action);if(el&&!el.disabled)el.focus({preventScroll:true});else if(token.key==='entry')$('delete-all').disabled?$('saved-count').focus?.():$('delete-all').focus?.();else if(token.key==='ball')$('generate').focus?.();}
function renderEntries(){const token=focusToken();
 const activeId=currentEntry()?.id;
 $('saved-count').textContent=`${entries.length} saved`;
 $('selections').innerHTML=entries.length?entries.map(e=>`<div class="saved-row ${e.id===activeId?'active':''}"><button class="select-set" data-entry="${e.id}" data-action="select" aria-pressed="${e.id===activeId}"><small>${setLabel(e)} · ${styles.find(s=>s[0]===e.style)[2]}${e.final?' · Locked in':''}</small><strong>${formatNumbers(e.numbers,e.game)}</strong></button><div class="row-actions">${[['refine','View insights'],['final',e.final?'Unlock set':'Lock in'],['delete','Delete']].map(([action,label])=>`<button data-entry="${e.id}" data-action="${action}" ${action==='final'?`aria-pressed="${e.final}"`:''} ${busy?'disabled':''}>${label}</button>`).join('')}</div></div>`).join(''):'<p class="hint">Save your current set to start your list.</p>';
 const finalized=entries.filter(e=>e.final);
 const message=messageText(finalized);$('delete-all').disabled=!entries.length||busy;$('export').disabled=!entries.length&&!picks.length||busy;$('import').disabled=busy;
 $('message-preview').textContent=finalized.length?message:'Lock in a set above to prepare your message.';
 $('whatsapp').hidden=!finalized.length||!whatsappNumber;
 $('whatsapp').href=finalized.length&&whatsappNumber?`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`:'';
 restoreFocus(token);
}
function pickNote(){const h=selected.length===count&&findPick(gameKey(),selected);return h?`<span class="seen">In your pick history${h.dates.length?` · last added ${h.dates.at(-1)}${h.dates.length>1?` · ${h.dates.length} times`:''}`:''}</span>`:'';}
function pickInsight(){const h=findPick(gameKey(),selected);return ['History',h?`You added this set before${h.dates.length?` on ${h.dates.join(', ')}`:''}. Picking it again does not change its odds.`:'You have not added this set to your list before.'];}
function systemLabel(size){return size===6?'Standard 6':`System ${size}`;}
function digitNoun(){return digitGame==='4dj'?'4D pair':'4D number';}
function notice(text){$('status').textContent=text;}
function modelNote(){return digitGame?'Pattern style: odd/even and low/high digits with fewer repeats. No 4D draw data is used.':max===55?'Historical preset: uses a dated Sports Toto Power snapshot if available; otherwise clearly labeled supplied history. No predictive advantage. See Number Lab for coverage.':'Pattern style: odd/even balance, sum, and spacing. See Number Lab for separately sourced statistics.';}
function snapshot(){swap=null;previous={count,max,digitGame,selected:[...selected],locks:[...locks],entries:entries.map(e=>({...e,numbers:[...e.numbers]})),picks:picks.map(h=>({...h,numbers:[...h.numbers],dates:[...h.dates]}))};revision++;}
function resetReview(){ideas=[];$('review-title').textContent='Understand your numbers.';$('review-body').textContent='Complete a set and choose View insights to see what shapes it, how it compares with random sets, and a few one-number changes to try.';$('suggestions').innerHTML='';}
function render(){const token=focusToken();
if(swap!==null&&(digitGame?swap>=selected.length:!selected.includes(swap)))swap=null;const digits=!!digitGame,saved=currentEntry();
renderEntries();if(!digits)$('system').value=String(count);$('system').disabled=digits;$('pick-hint').textContent=digits?`Tap digits in order to build ${digitGame==='4dj'?'two different 4D numbers':'your 4D number'}. Digits can repeat.`:`Tap to pick or remove a number. Choose up to ${count}.`;$('selection-title').textContent=digits?`Your ${digitNoun()}.`:`Your ${count} possibilities.`;$('game').value=gameKey();$('count').textContent=`${selected.length} / ${count} ${digits?'digits':'selected'}`;
$('board').className=digits?'board digits':'board';
$('board').innerHTML=digits?Picker.range(10).map(n=>`<button class="number" data-number="${n-1}" aria-label="Digit ${n-1}">${n-1}</button>`).join('')+`<button class="number back" data-number="-1" aria-label="Delete last digit" ${selected.length?'':'disabled'}>⌫ Delete last digit</button>`:Picker.range(58).map(n=>`<button class="number ${selected.includes(n)?'selected':''} ${locks.includes(n)?'locked':''} ${swap===n?'swap':''}" data-number="${n}" aria-label="Number ${n}${locks.includes(n)?', locked':''}${n>max?', unavailable for Power':''}" aria-pressed="${selected.includes(n)}" ${n>max?'disabled':''}>${pad(n)}</button>`).join('');
$('styles').innerHTML=styles.map(([id,icon,label])=>`<button class="style ${style===id?'active':''}" data-style="${id}" aria-pressed="${style===id}"><span aria-hidden="true">${icon}</span><strong>${label}</strong></button>`).join('');
$('style-note').textContent=style==='model'?modelNote():styles.find(s=>s[0]===style)[3];
$('ticket').className=digits?`balls digits${count===8?' pair':''}`:'balls';
$('ticket').innerHTML=digits?Array.from({length:count},(_,i)=>{const d=selected[i];return d!==undefined?`<button class="ball ${locks.includes(i)?'locked':''} ${swap===i?'swap':''}" data-ball="${i}" aria-label="Digit ${i+1} (${d})${locks.includes(i)?', locked':''}. Tap to replace or lock." aria-pressed="${swap===i}">${d}${locks.includes(i)?'<small>LOCKED</small>':''}</button>`:'<span class="ball empty" aria-label="Empty slot">·</span>';}).join(''):Array.from({length:count},(_,i)=>{const n=selected[i];return n?`<button class="ball ${locks.includes(n)?'locked':''} ${swap===n?'swap':''}" data-ball="${n}" aria-label="Number ${n}${locks.includes(n)?', locked':''}. Tap to replace or lock." aria-pressed="${swap===n}">${pad(n)}${locks.includes(n)?'<small>LOCKED</small>':''}</button>`:'<span class="ball empty" aria-label="Empty slot">·</span>';}).join('');
if(digits){const s=Picker.digitStats(selected);$('metrics').innerHTML=selected.length?`<span>${s.odd} odd / ${selected.length-s.odd} even digits</span><span>${s.low} low (0–4) / ${selected.length-s.low} high</span><span>Digit sum ${s.sum}</span>`:'';}
else{const s=Picker.stats(selected,max);$('metrics').innerHTML=selected.length?`<span>${s.odd} odd / ${selected.length-s.odd} even</span><span>${s.low} low / ${selected.length-s.low} high</span><span>Sum ${s.sum}</span>`:'';}
$('metrics').innerHTML+=pickNote();
for(const id of ['refine','copy'])$(id).disabled=selected.length!==count||busy;
$('add').disabled=selected.length!==count||!!saved||busy;$('add').className=saved?'save-action in-list':'save-action';$('add').title=saved?'Already in your list':'Save set';$('add').textContent=saved?'Saved ✓':'Save set';
$('generate').disabled=locks.length===count||busy;$('generate').innerHTML=busy?'Finding your numbers…':`Generate my ${digits?digitNoun():count} <span>↗</span>`;$('undo').disabled=!previous||busy;
$('ball-actions').hidden=swap===null;if(swap!==null){$('swap-text').textContent=digits?`Replace digit ${swap+1} (${selected[swap]}): tap a digit on the board.`:`Replace ${pad(swap)}: tap a free number on the board.`;$('lock-ball').textContent=locks.includes(swap)?'Unlock':'Lock';$('lock-ball').setAttribute?.('aria-pressed',String(locks.includes(swap)));}
restoreFocus(token);
}
$('board').onclick=e=>{const b=e.target.closest('[data-number]');if(!b||b.disabled)return;const n=Number(b.dataset.number);if(swap!==null&&n>=0){replaceWith(n);return;}
 if(digitGame){if(n<0){if(!selected.length)return;snapshot();selected=selected.slice(0,-1);locks=locks.filter(i=>i<selected.length);}else{if(selected.length===count){notice('Your number is complete. Tap a digit in your selection to replace it, or delete a digit.');return;}const next=[...selected,n];if(!Picker.distinctPair(next)){notice('Choose two different 4D numbers for the jackpot.');return;}snapshot();selected=next;}resetReview();notice(`${selected.length} of ${count} digits entered.`);render();return;}
 if(!selected.includes(n)&&selected.length===count){notice('Your set is full. Tap a ball in your selection to replace it, or remove a number first.');return;}snapshot();if(selected.includes(n)){selected=selected.filter(x=>x!==n);locks=locks.filter(x=>x!==n);}else selected.push(n);selected.sort((a,b)=>a-b);resetReview();notice(`${selected.length} of ${count} selected.`);render();};
// Manual replacement: pick a ball, then tap the board. A replaced lotto number keeps its lock; 4D locks are positions anyway.
function replaceWith(n){const old=swap,was=digitGame?selected[old]:old;if(n===was){swap=null;notice('Replacement cancelled.');render();return;}
 if(digitGame){const next=selected.map((d,i)=>i===old?n:d);if(!Picker.distinctPair(next)){notice('Choose two different 4D numbers for the jackpot.');return;}snapshot();selected=next;notice(`Digit ${old+1}: ${was} → ${n}.`);}
 else{if(selected.includes(n)){notice(`${pad(n)} is already in your set. Choose a free number.`);return;}snapshot();selected=selected.map(x=>x===old?n:x).sort((a,b)=>a-b);locks=locks.map(x=>x===old?n:x);notice(`Replaced ${pad(old)} with ${pad(n)}.`);}
 resetReview();render();}
$('ticket').onclick=e=>{const b=e.target.closest('[data-ball]');if(!b)return;const n=Number(b.dataset.ball);swap=swap===n?null:n;notice(swap===null?'Replacement cancelled.':`${digitGame?`Digit ${n+1}`:pad(n)} picked. Tap ${digitGame?'a digit':'a free number'} on the board to replace it, or lock it.`);render();};
$('cancel-swap').onclick=()=>{const n=swap;swap=null;notice('Replacement cancelled.');render();restoreFocus({key:'ball',value:n});};
$('lock-ball').onclick=()=>{if(swap===null)return;const n=swap;snapshot();locks=locks.includes(n)?locks.filter(x=>x!==n):[...locks,n];resetReview();notice(`${digitGame?`Digit ${n+1}`:n} ${locks.includes(n)?'locked':'unlocked'}. ${locks.length===count?`Unlock ${digitGame?'a digit':'a number'} to generate or see suggested changes.`:''}`);render();restoreFocus({key:'ball',value:n});};
$('styles').onclick=e=>{const b=e.target.closest('[data-style]');if(b){style=b.dataset.style;revision++;render();}};
$('game').onchange=()=>{const value=$('game').value,next=digitGames[value]?value:null;snapshot();
 if(next||digitGame){digitGame=next;if(!next)max=Number(value);count=next?digitGames[next][1]:6;selected=[];locks=[];resetReview();notice(`Switched to ${gameLabel(gameKey())}. ${next?`Enter or generate your ${digitNoun()}.`:'Choose or generate six numbers.'} Your saved sets are kept.`);render();return;}
 max=Number(value);const removed=selected.filter(n=>n>max);selected=selected.filter(n=>n<=max);locks=locks.filter(n=>n<=max);resetReview();notice(removed.length?`Switched to ${gameLabel(max)}. Removed out-of-range numbers: ${removed.join(', ')}.`:`Switched to ${gameLabel(max)}.`);render();};
$('system').onchange=()=>{snapshot();count=Number($('system').value);selected=[];locks=[];resetReview();notice(`${systemLabel(count)} selected. Choose or generate ${count} numbers. Your saved sets are kept.`);render();};
$('clear').onclick=()=>{snapshot();selected=[];locks=[];resetReview();notice('Selection cleared.');render();};
$('undo').onclick=()=>{if(!previous)return;const old=previous;previous=null;swap=null;count=old.count;max=old.max;digitGame=old.digitGame;selected=old.selected;locks=old.locks;entries=old.entries;picks=old.picks;saveEntries();revision++;resetReview();notice('Last change undone.');render();};
async function getModel(){if(model)return model;const response=await fetch('/api/model');if(!response.ok)throw Error('The historical model could not load. Check the Python server or choose another style.');const data=await response.json();if(!Array.isArray(data.ticket)||data.ticket.length!==6||new Set(data.ticket).size!==6||data.ticket.some(n=>!Number.isInteger(n)||n<1||n>55))throw Error('The historical model returned invalid numbers.');model=data;return data;}
async function generateNumbers(){const version=revision,restoreGenerate=document.activeElement===$('generate');busy=true;render();try{const data=style==='model'&&!digitGame&&max===55?await getModel():null;if(version!==revision){notice('Selection changed while loading. Try again with your current settings.');return;}const next=digitGame?Picker.generateDigits(count,style,locks,selected):Picker.generate(max,style,locks,data?.ticket,count);snapshot();selected=next;resetReview();const source=data?(data.source==='official'?`Exploratory historical preset: ${data.draws} official Sports Toto Power draws through ${data.after}. Snapshot, not live. This does not improve the odds.`:`Historical ensemble: ${data.draws} supplied draws through ${data.after}. Official snapshot unavailable; supplied history is not live or independently verified.`):style==='model'?modelNote():styles.find(s=>s[0]===style)[3];$('review-title').textContent=digitGame?`Your ${digitNoun()} is ready.`:`Your ${count} numbers are ready.`;$('review-body').textContent=`${source}\nSave your set, or choose View insights to explore its properties.`;notice('New numbers ready. Choose Save set to keep them.');}catch(error){notice(error.message);}finally{busy=false;render();if(restoreGenerate&&document.activeElement===document.body&&!$('generate').disabled)$('generate').focus?.({preventScroll:true});}}
$('generate').onclick=generateNumbers;
function lottoInsights(){const s=Picker.stats(selected,max),n=count,half=Math.floor(max/2),dates=selected.filter(x=>x<=31).length,gaps=selected.slice(1).map((x,i)=>x-selected[i]),endings=Object.entries(selected.reduce((a,x)=>({...a,[x%10]:(a[x%10]||0)+1}),{})).sort((a,b)=>b[1]-a[1]),groups=new Set(selected.map(x=>Math.floor(x/10))).size,total=Picker.comb(max,6),covered=Picker.comb(n,6);
 return [['Balance',`${s.odd} odd and ${n-s.odd} even; ${s.low} in 01–${half} and ${n-s.low} in ${half+1}–${max}.`],
 ['Total',`${s.sum} is at the midrank of ${Picker.sumPercentile(selected,max)}% of the exact sum distribution for uniformly random ${n}-number sets. The average total is ${n*(max+1)/2}.`],
 ['Spacing',`${pad(selected[0])} to ${pad(selected[n-1])}, with a largest gap of ${Math.max(...gaps)} and ${s.adjacent?`${s.adjacent} consecutive pair${s.adjacent===1?'':'s'}`:'no consecutive numbers'}.`],
 ['Spread',`Uses ${groups} of the 6 number groups (01–09, 10–19 … 50–${max})${endings[0][1]>=3?`; ${endings[0][1]} numbers end in ${endings[0][0]}`:''}.`],
 ['Calendar numbers',`${dates} of ${n} numbers fall in 01–31. This is a descriptive feature only; no player-selection data is supplied to estimate prize sharing.`],
 ['Odds',n===6?`1 in ${fmt(total)} for the jackpot.`:`System ${n} plays ${covered} six-number combinations, so the jackpot odds are 1 in ${fmt(Math.round(total/covered))} instead of 1 in ${fmt(total)}.`]];}
function digitPattern(g){const t=g.join(''),steps=g.slice(1).map((d,i)=>d-g[i]),perms=Picker.permutations(g);
 if(perms===1)return 'all four digits are the same';if(steps.every(x=>x===1)||steps.every(x=>x===-1))return 'a straight run of digits';if(/^(19|20)\d\d$/.test(t))return 'it reads like a year';if(t===[...t].reverse().join(''))return 'it reads the same backwards';
 const dd=Number(t.slice(0,2)),mm=Number(t.slice(2));if(dd>=1&&dd<=31&&mm>=1&&mm<=12)return 'it could be a date (DDMM)';return {24:'four different digits',12:'one digit appears twice',6:'two pairs of digits',4:'one digit appears three times'}[perms];}
// Odds assume 23 different, uniformly drawn winning numbers: 3 top prizes, 10 Starter, 10 Consolation.
function digitInsights(){const s=Picker.digitStats(selected),n=selected.length,parts=n>4?[selected.slice(0,4),selected.slice(4)]:[selected],jackpot=digitGame==='4dj';
 const lines=parts.map(g=>{const perms=Picker.permutations(g);return [g.join(''),`${digitPattern(g)[0].toUpperCase()+digitPattern(g).slice(1)}. ${perms===1?'There is only one way to arrange these digits.':`These digits have ${perms} different arrangements, so a permutation bet would cover ${perms} numbers.`}`];});
 lines.push(['Balance',`${s.odd} odd, ${n-s.odd} even; ${s.low} low (0–4), ${n-s.low} high (5–9).`]);
 if(jackpot){const [a,b]=parts,shared=[...new Set(a)].filter(d=>b.includes(d)).length;lines.push(['Pair',[...a].sort().join('')===[...b].sort().join('')?'Your two numbers use the same digits in a different order.':shared?`Your two numbers share ${shared} digit${shared===1?'':'s'}.`:'Your two numbers share no digits.']);}
 lines.push(['Odds',jackpot?'Jackpot 1 (both numbers among the 1st, 2nd and 3rd prizes) is 1 in 16,665,000; Jackpot 2 (one top-three and one Starter prize) is 1 in 1,666,500.':'1 in 10,000 for 1st prize, and 23 in 10,000 to match any of the 23 winning numbers.']);
 return lines;}
function describeChange(numbers){if(digitGame){const i=numbers.findIndex((d,j)=>d!==selected[j]);return `Digit ${i+1}: ${selected[i]} → ${numbers[i]}`;}return `${selected.filter(n=>!numbers.includes(n)).map(pad).join(', ')} → ${numbers.filter(n=>!selected.includes(n)).map(pad).join(', ')}`;}
function refineSet(){if(selected.length!==count)return;ideas=digitGame?Picker.digitSuggestions(selected,locks):Picker.suggestions(selected,max,locks);
 $('review-title').textContent=`Insights for ${formatNumbers(selected,gameKey())}`;
 $('review-body').innerHTML=`<ul class="insights">${[...(digitGame?digitInsights():lottoInsights()),pickInsight()].map(([label,text])=>`<li><strong>${label}</strong> ${text}</li>`).join('')}</ul><p class="hint">These describe your numbers. No pattern changes the odds of a fair draw.</p>`;
 $('suggestions').innerHTML=ideas.length?'<h3>Try one change</h3>'+ideas.map((idea,i)=>`<div class="suggestion"><div><strong>${ideaText[idea.id][0]}</strong><span>${formatNumbers(idea.numbers,gameKey())}</span><small>${describeChange(idea.numbers)} · ${ideaText[idea.id][1]}</small></div><button data-suggestion="${i}">Use this</button></div>`).join(''):`<p class="hint">Every ${digitGame?'digit':'number'} is locked, so there are no changes to suggest.</p>`;
 notice('Insights ready. Your numbers have not changed.');}
$('refine').onclick=()=>{refineSet();$('review-title').scrollIntoView?.({block:'start'});$('review-title').focus?.({preventScroll:true});};
$('suggestions').onclick=e=>{const b=e.target.closest('[data-suggestion]');const idea=b&&ideas[Number(b.dataset.suggestion)];if(!idea||busy)return;snapshot();selected=[...idea.numbers];refineSet();notice('Change applied. Choose Save set to keep it in your list, or Undo to go back.');render();};
$('add').onclick=()=>{if(selected.length!==count||currentEntry()||busy)return;snapshot();entries.push({id:nextId++,game:gameKey(),...(digitGame?{}:{max}),numbers:[...selected],style,final:false});const h=findPick(gameKey(),selected);if(!h)picks.push({game:gameKey(),numbers:[...selected],dates:[today()]});else if(!h.dates.includes(today()))h.dates.push(today());saveEntries();notice('Added to your selection list. Lock it in to include it in your WhatsApp message.');render();};
$('copy').onclick=async()=>{const text=messageText([{game:gameKey(),max,numbers:selected}]);try{await navigator.clipboard.writeText(text);notice('Selection copied.');}catch{notice(`Copy manually: ${text}`);}};
$('selections').onclick=e=>{
 const button=e.target.closest('[data-entry]');if(!button||busy)return;
 const entry=entries.find(item=>item.id===Number(button.dataset.entry));if(!entry)return;
 const action=button.dataset.action;
 if(action==='delete'){snapshot();entries=entries.filter(item=>item.id!==entry.id);saveEntries();notice('Set deleted. Undo is available.');render();return;}
 if(action==='final'){snapshot();entry.final=!entry.final;saveEntries();notice(entry.final?'Set locked in and added to your WhatsApp message.':'Set removed from your WhatsApp message.');render();return;}
 if(currentEntry()?.id!==entry.id){snapshot();digitGame=digitGames[entry.game]?entry.game:null;if(!digitGame)max=entry.max;count=entry.numbers.length;style=entry.style;selected=[...entry.numbers];locks=[];resetReview();}
 render();
 if(action==='refine'){refineSet();$('review-title').scrollIntoView?.({block:'start'});$('review-title').focus?.({preventScroll:true});}
 else { $('current-set').scrollIntoView?.({block:'start'}); $('selection-title').focus?.({preventScroll:true}); notice('Saved set loaded. Choose View insights to explore it.');}
};
$('delete-all').onclick=()=>{if(!entries.length||busy||!confirm(`Delete all ${entries.length} saved set${entries.length===1?'':'s'}? This also clears your WhatsApp message. Your pick history is kept.`))return;snapshot();entries=[];saveEntries();notice('All saved sets deleted. Undo is available.');render();};
// Export saves the list and pick history to a file on this device; Import merges a file back in, skipping sets already saved.
function exportText(){return JSON.stringify({app:'toto-number-studio',version:2,exported:new Date().toISOString(),entries:entries.map(({id,...e})=>e),history:picks},null,2);}
function importText(text){let data;try{data=JSON.parse(text);}catch{data=null;}if(!data||data.app!=='toto-number-studio'||!Array.isArray(data.entries))throw Error('That file is not a Toto Number Studio export.');
 snapshot();let sets=0,records=0;for(const e of data.entries.filter(validEntry)){const next=toEntry(e);if(!entries.some(x=>x.game===next.game&&x.numbers.join(',')===next.numbers.join(','))){entries.push(next);sets++;}}
 for(const h of (Array.isArray(data.history)?data.history:[]).filter(validPick)){if(mergePick(h))records++;}
 seedPicks();saveEntries();render();return `Imported ${sets} new set${sets===1?'':'s'} and ${records} new history record${records===1?'':'s'}. Sets already in your list were skipped.`;}
$('export').onclick=()=>{const name=`toto-picks-${today()}.json`;try{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([exportText()],{type:'application/json'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);notice(`Saved ${name} to this device. Import it later to restore your list and pick history.`);}catch{notice('This browser could not save the file.');}};
$('import').onclick=()=>$('import-file').click();
$('import-file').onchange=async()=>{const file=$('import-file').files?.[0];if(!file)return;try{notice(importText(await file.text()));}catch(error){notice(error.message);}finally{$('import-file').value='';}};
$('whatsapp-number').value=whatsappNumber;
$('save-whatsapp').onclick=()=>{
 const number=normalizePhone($('whatsapp-number').value);
 if(!number){notice('Enter a valid international number including country code.');return;}
 whatsappNumber=number;
 try{localStorage.setItem('toto-whatsapp',number);notice('WhatsApp number saved in this browser only.');}catch{notice('Storage is unavailable. Your number will last only until this page closes.');}
 renderEntries();
};
$('forget-whatsapp').onclick=()=>{
 whatsappNumber='';$('whatsapp-number').value='';
 try{localStorage.removeItem('toto-whatsapp');notice('WhatsApp number removed from this browser.');}catch{notice('Number cleared for this page. Clear browser site data to remove any previously saved number.');}
 renderEntries();
};
$('whatsapp').onclick=()=>notice('WhatsApp opened with your prepared message. Press Send there to deliver it.');
render();

