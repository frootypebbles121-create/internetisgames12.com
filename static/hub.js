(()=>{'use strict';
const $=id=>document.getElementById(id);
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}};
const write=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value))}catch{}};
let profile=read('iig12_hub_profile',{tag:'',xp:0});
function renderProfile(){ $('gamerTag').value=profile.tag||'';const xp=Number(profile.xp)||0;$('playerLevel').textContent=1+Math.floor(xp/100);$('playerXp').textContent=xp%100;$('xpBar').style.width=(xp%100)+'%';}
$('gamerTag').addEventListener('input',e=>{profile.tag=e.target.value.slice(0,20);write('iig12_hub_profile',profile)});
$('practiceXp').addEventListener('click',()=>{profile.xp=(Number(profile.xp)||0)+10;write('iig12_hub_profile',profile);renderProfile();$('practiceXp').textContent='+10 XP added!';setTimeout(()=>$('practiceXp').textContent='Claim practice XP',1200)});
renderProfile();

// Aim trainer
let aimCount=0,aimStart=0,aimBest=Number(localStorage.getItem('iig12_aim_best'))||0;
function showAimBest(){$('aimBest').textContent=aimBest?((aimBest/1000).toFixed(2)+'s'):'—'}showAimBest();
function spawnAim(){const arena=$('aimArena'),target=$('aimTarget');const maxX=Math.max(0,arena.clientWidth-48),maxY=Math.max(0,arena.clientHeight-48);target.style.left=(8+Math.random()*Math.max(0,maxX-16))+'px';target.style.top=(8+Math.random()*Math.max(0,maxY-16))+'px';target.hidden=false}
$('aimStart').addEventListener('click',()=>{aimCount=0;aimStart=performance.now();$('aimHits').textContent='0/20';$('aimIntro').hidden=true;$('aimFeedback').textContent='Go! Hit the targets.';spawnAim()});
$('aimTarget').addEventListener('click',()=>{if($('aimTarget').hidden)return;aimCount++;$('aimHits').textContent=aimCount+'/20';if(aimCount>=20){$('aimTarget').hidden=true;const elapsed=performance.now()-aimStart;if(!aimBest||elapsed<aimBest){aimBest=elapsed;localStorage.setItem('iig12_aim_best',String(aimBest));showAimBest()}$('aimIntro').hidden=false;$('aimIntro').textContent='Finished in '+(elapsed/1000).toFixed(2)+' seconds!';$('aimFeedback').textContent='Great run — try to beat your best.';profile.xp=(Number(profile.xp)||0)+15;write('iig12_hub_profile',profile);renderProfile()}else spawnAim()});

// Reaction lab
let reactionState='idle',reactionTimer=0,reactionStart=0,bestReaction=Number(localStorage.getItem('iig12_reaction_best'))||0;
function showReactionBest(){$('reactionLabBest').textContent=bestReaction?bestReaction+' ms':'—'}showReactionBest();
$('reactionLab').addEventListener('click',()=>{const pad=$('reactionLab');if(reactionState==='idle'||reactionState==='done'){reactionState='wait';pad.className='reaction-lab wait';pad.textContent='Wait for green...';$('reactionLabMessage').textContent='Stay ready.';clearTimeout(reactionTimer);reactionTimer=setTimeout(()=>{reactionState='go';reactionStart=performance.now();pad.className='reaction-lab go';pad.textContent='TAP NOW!'},1000+Math.random()*2500)}else if(reactionState==='wait'){clearTimeout(reactionTimer);reactionState='done';pad.className='reaction-lab';pad.textContent='Too early!';$('reactionLabMessage').textContent='False start. Tap to try again.'}else if(reactionState==='go'){const ms=Math.round(performance.now()-reactionStart);reactionState='done';pad.className='reaction-lab';pad.textContent=ms+' ms';$('reactionLabMessage').textContent=ms+' ms — tap to try again.';if(!bestReaction||ms<bestReaction){bestReaction=ms;localStorage.setItem('iig12_reaction_best',String(ms));showReactionBest()}profile.xp=(Number(profile.xp)||0)+5;write('iig12_hub_profile',profile);renderProfile()}});
$('reactionBestReset').addEventListener('click',()=>{bestReaction=0;localStorage.removeItem('iig12_reaction_best');showReactionBest()});

// Sandboxed HTML/CSS preview
const defaultHTML='<main class="card"><h1>Hello, gamer!</h1><p>I built this page.</p><button>Let\'s play</button></main>';
const defaultCSS='body { background: #101522; color: white; font-family: Arial; text-align: center; padding: 30px; }\n.card { border: 1px solid #ff405b; border-radius: 14px; padding: 25px; }\nbutton { background: #ff405b; color: white; border: 0; padding: 12px 20px; border-radius: 8px; }';
function updatePreview(){const html=$('htmlEditor').value.replace(/<script[\\s\\S]*?<\\/script>/gi,'');const css=$('cssEditor').value.replace(/<\\/style/gi,'');$('codePreview').srcdoc='<!doctype html><html><head><meta charset="utf-8"><style>'+css+'</style></head><body>'+html+'</body></html>'}
$('runPreview').addEventListener('click',updatePreview);
$('resetCode').addEventListener('click',()=>{$('htmlEditor').value=defaultHTML;$('cssEditor').value=defaultCSS;updatePreview()});
updatePreview();

// Calculator: only arithmetic tokens are accepted; no eval.
$('calcKeys').addEventListener('click',e=>{const b=e.target.closest('button[data-calc]');if(!b)return;const v=b.dataset.calc;if(v==='clear')$('calcDisplay').value='';else $('calcDisplay').value+=v});
function calculate(expr){if(!/^[0-9+*/().\\s-]+$/.test(expr)||!expr.trim())throw Error('Use numbers and + − × ÷ only.');const tokens=expr.match(/\\d+(?:\\.\\d+)?|[()+*/-]/g)||[];let i=0;function factor(){if(tokens[i]==='+'||tokens[i]==='-'){const sign=tokens[i++];return(sign==='-'?-1:1)*factor()}if(tokens[i]==='('){i++;const v=expression();if(tokens[i++]!==')')throw Error('Missing closing bracket.');return v}const n=Number(tokens[i++]);if(!Number.isFinite(n))throw Error('Check your expression.');return n}function term(){let v=factor();while(tokens[i]==='*'||tokens[i]==='/'){const op=tokens[i++],n=factor();v=op==='*'?v*n:v/n}return v}function expression(){let v=term();while(tokens[i]==='+'||tokens[i]==='-'){const op=tokens[i++],n=term();v=op==='+'?v+n:v-n}return v}const result=expression();if(i!==tokens.length||!Number.isFinite(result))throw Error('Invalid calculation.');return result}
$('calcEquals').addEventListener('click',()=>{try{$('calcDisplay').value=String(calculate($('calcDisplay').value));$('calcMessage').textContent='Calculated.'}catch(err){$('calcMessage').textContent=err.message}});
$('calcDisplay').addEventListener('keydown',e=>{if(e.key==='Enter')$('calcEquals').click()});

// Notes
$('gamerNotes').value=localStorage.getItem('iig12_gamer_notes')||'';
let noteSaveTimer=0;
$('gamerNotes').addEventListener('input',()=>{clearTimeout(noteSaveTimer);$('notesStatus').textContent='Saving...';noteSaveTimer=setTimeout(()=>{try{localStorage.setItem('iig12_gamer_notes',$('gamerNotes').value);$('notesStatus').textContent='Saved on this device.'}catch{$('notesStatus').textContent='Could not save storage.'}},300)});
$('saveNotes').addEventListener('click',()=>{localStorage.setItem('iig12_gamer_notes',$('gamerNotes').value);$('notesStatus').textContent='Saved on this device.'});

// Palette
const colors=['colorOne','colorTwo','colorThree','colorFour'];
function renderPalette(){const values=colors.map((id,i)=>{const v=$(id).value.toUpperCase();$('hex'+['One','Two','Three','Four'][i]).textContent=v;return v});$('palettePreview').style.background='linear-gradient(90deg,'+values.map((v,i)=>v+' '+(i*25)+'% '+((i+1)*25)+'%').join(',')+')';return values}
colors.forEach(id=>$(id).addEventListener('input',renderPalette));renderPalette();
$('copyPalette').addEventListener('click',async()=>{const value=renderPalette().join(', ');try{await navigator.clipboard.writeText(value);$('paletteStatus').textContent='Palette copied!'}catch{$('paletteStatus').textContent=value}});
})();