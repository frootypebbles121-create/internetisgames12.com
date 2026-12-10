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
function updatePreview(){const html=$('htmlEditor').value.replace(/<script[\s\S]*?<\/script>/gi,'');const css=$('cssEditor').value.replace(/<\/style/gi,'');$('codePreview').srcdoc='<!doctype html><html><head><meta charset="utf-8"><style>'+css+'</style></head><body>'+html+'</body></html>'}
$('runPreview').addEventListener('click',updatePreview);
$('resetCode').addEventListener('click',()=>{$('htmlEditor').value=defaultHTML;$('cssEditor').value=defaultCSS;updatePreview()});
updatePreview();

// Calculator: only arithmetic tokens are accepted; no eval.
$('calcKeys').addEventListener('click',e=>{const b=e.target.closest('button[data-calc]');if(!b)return;const v=b.dataset.calc;if(v==='clear')$('calcDisplay').value='';else $('calcDisplay').value+=v});
function calculate(expr){if(!/^[0-9+*/().\s-]+$/.test(expr)||!expr.trim())throw Error('Use numbers and + − × ÷ only.');const tokens=expr.match(/\d+(?:\.\d+)?|[()+*/-]/g)||[];let i=0;function factor(){if(tokens[i]==='+'||tokens[i]==='-'){const sign=tokens[i++];return(sign==='-'?-1:1)*factor()}if(tokens[i]==='('){i++;const v=expression();if(tokens[i++]!==')')throw Error('Missing closing bracket.');return v}const n=Number(tokens[i++]);if(!Number.isFinite(n))throw Error('Check your expression.');return n}function term(){let v=factor();while(tokens[i]==='*'||tokens[i]==='/'){const op=tokens[i++],n=factor();v=op==='*'?v*n:v/n}return v}function expression(){let v=term();while(tokens[i]==='+'||tokens[i]==='-'){const op=tokens[i++],n=term();v=op==='+'?v+n:v-n}return v}const result=expression();if(i!==tokens.length||!Number.isFinite(result))throw Error('Invalid calculation.');return result}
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

  // Random arcade game picker
  const gameChoices=['Street Racer','Space Defender','Dungeon Run','Hoop Dreams','Neon Platformer','Brick Breaker','Tank Arena','Sky Hopper','Geometry Dash'];
  $('pickGame').addEventListener('click',()=>{$('pickerResult').textContent=gameChoices[Math.floor(Math.random()*gameChoices.length)];$('pickerResult').classList.add('picked')});

  // Session timer
  let sessionElapsed=0,sessionStarted=0,sessionInterval=null;
  function drawSession(){const total=sessionElapsed+(sessionStarted?Date.now()-sessionStarted:0);const s=Math.floor(total/1000),h=Math.floor(s/3600),m=Math.floor((s%3600)/60),sec=s%60;$('sessionClock').textContent=[h,m,sec].map(n=>String(n).padStart(2,'0')).join(':')}
  $('sessionStart').addEventListener('click',()=>{if(sessionStarted)return;sessionStarted=Date.now();profileStats.sessions=(profileStats.sessions||0)+1;write('iig12_stats',profileStats);if(typeof drawStats==='function')drawStats();sessionInterval=setInterval(drawSession,250);$('sessionStatus').textContent='Session running.'});
  $('sessionPause').addEventListener('click',()=>{if(!sessionStarted)return;sessionElapsed+=Date.now()-sessionStarted;profileStats.minutes=Math.floor((Number(profileStats.minutes)||0)+(Date.now()-sessionStarted)/60000);profileStats.minutes=Math.round(profileStats.minutes*10)/10;write('iig12_stats',profileStats);if(typeof drawStats==='function')drawStats();sessionStarted=0;clearInterval(sessionInterval);drawSession();$('sessionStatus').textContent='Session paused.'});
  $('sessionReset').addEventListener('click',()=>{sessionElapsed=0;sessionStarted=0;clearInterval(sessionInterval);drawSession();$('sessionStatus').textContent='Timer reset.'});

  // Browser-generated arcade tones
  let audioContext;
  function playTone(kind){const AC=window.AudioContext||window.webkitAudioContext;if(!AC){$('soundStatus').textContent='Audio is not supported in this browser.';return}audioContext=audioContext||new AC();if(audioContext.state==='suspended')audioContext.resume();const now=audioContext.currentTime;const notes={coin:[660,990],laser:[520,180],power:[330,660,990],win:[523,659,784,1047]}[kind]||[440];notes.forEach((freq,i)=>{const osc=audioContext.createOscillator(),gain=audioContext.createGain();osc.type=kind==='laser'?'sawtooth':'sine';osc.frequency.setValueAtTime(freq,now+i*.11);gain.gain.setValueAtTime(.0001,now+i*.11);gain.gain.exponentialRampToValueAtTime(.12,now+i*.11+.015);gain.gain.exponentialRampToValueAtTime(.0001,now+i*.11+.12);osc.connect(gain);gain.connect(audioContext.destination);osc.start(now+i*.11);osc.stop(now+i*.11+.14)});$('soundStatus').textContent='Playing '+kind+' sound.'}
  document.querySelectorAll('[data-tone]').forEach(b=>b.addEventListener('click',()=>playTone(b.dataset.tone)));

  // Crosshair preview designer
  function drawCrosshair(){const size=Number($('crosshairSize').value),thick=Number($('crosshairThickness').value),color=$('crosshairColor').value;const mark=$('crosshairPreview');mark.style.fontSize=size+'px';mark.style.fontWeight='900';mark.style.color=color;mark.style.webkitTextStroke=thick*.12+'px '+color;mark.style.textShadow='0 0 8px '+color}
  ['crosshairSize','crosshairThickness','crosshairColor'].forEach(id=>$(id).addEventListener('input',drawCrosshair));drawCrosshair();
  $('copyCrosshair').addEventListener('click',async()=>{const settings='Size: '+$('crosshairSize').value+'px | Thickness: '+$('crosshairThickness').value+' | Color: '+$('crosshairColor').value;try{await navigator.clipboard.writeText(settings);$('crosshairStatus').textContent='Settings copied.'}catch{$('crosshairStatus').textContent=settings}});

  // Daily quests; claim each completed quest once per local calendar day
  const todayKey=new Date().toLocaleDateString('en-CA'),questKey='iig12_quests_'+todayKey;
  let quests=read(questKey,[]);
  function drawQuests(){questBoxes().forEach(box=>box.checked=quests.includes(box.dataset.quest));$('questXp').textContent=(quests.length*10)+' / 30';$('questStatus').textContent=quests.length===3?'All daily quests complete!':'Complete quests to earn up to 30 XP.'}
  function questBoxes(){return Array.from(document.querySelectorAll('input[data-quest]'))}
  questBoxes().forEach(box=>box.addEventListener('change',()=>{if(box.checked&&!quests.includes(box.dataset.quest)){quests.push(box.dataset.quest);profile.xp=(Number(profile.xp)||0)+10;write('iig12_hub_profile',profile);renderProfile()}else if(!box.checked){box.checked=true}write(questKey,quests);drawQuests()}));
  $('resetQuests').addEventListener('click',()=>{$('questStatus').textContent='Your daily quests refresh automatically tomorrow.'});
  drawQuests();


  // Account-backed command center: profile, achievements, favorites, recent games and stats.
  const avatar=$('profileAvatar'),banner=$('profileBanner');
  const profileStats=read('iig12_stats',{sessions:0,minutes:0});
  let favorites=read('iig12_favorites',[]);
  let recent=read('iig12_recent',[]);
  if(avatar){avatar.value=profile.avatar||'👾';avatar.addEventListener('change',()=>{profile.avatar=avatar.value;document.querySelector('.profile-avatar').textContent=avatar.value;write('iig12_hub_profile',profile);});}
  if(banner){banner.value=profile.banner||'#d93655';banner.addEventListener('input',()=>{profile.banner=banner.value;write('iig12_hub_profile',profile);document.querySelector('.profile-avatar').style.background=profile.banner+'33';});}
  if(profile.avatar&&document.querySelector('.profile-avatar'))document.querySelector('.profile-avatar').textContent=profile.avatar;if(profile.banner&&document.querySelector('.profile-avatar'))document.querySelector('.profile-avatar').style.background=profile.banner+'33';
  function renderAchievements(){
    const xp=Number(profile.xp)||0, unlocked=['🏁 First steps'];
    if(Number(localStorage.getItem('iig12_aim_best'))>0)unlocked.push('🎯 Sharpshooter');
    if(xp>=400)unlocked.push('⭐ Level 5');
    if(recent.length>=10)unlocked.push('🏆 Arcade legend');
    $('achievementRow').innerHTML=['🏁 First steps','🎯 Sharpshooter','⭐ Level 5','🏆 Arcade legend'].map(x=>'<span class="'+(unlocked.includes(x)?'unlocked':'locked')+'">'+x+'</span>').join('');
  }
  const allGames=['Street Racer','Space Defender','Dungeon Run','Hoop Dreams','Neon Platformer','Brick Breaker','Tank Arena','Sky Hopper','Geometry Dash','Drift Circuit','Zombie Survival','Penalty Pro','Survivor Arena'];
  function renderSavedGames(){
    const make=(items,kind)=>items.length?items.map(name=>'<div class="saved-game"><span>'+name.replace(/[&<>"]/g,'')+'</span><button class="hub-button" data-'+kind+'="'+name.replace(/"/g,'')+'">'+(kind==='favorite'?'♥':'Play')+'</button></div>').join(''):'<p class="tool-feedback">Nothing here yet.</p>';
    $('favoriteGames').innerHTML='<b>FAVORITES</b>'+make(favorites,'favorite');
    $('recentGames').innerHTML='<b>RECENTLY PLAYED</b>'+make(recent,'recent');
  }
  $('favoriteGames').addEventListener('click',e=>{const b=e.target.closest('[data-favorite]');if(!b)return;favorites=favorites.filter(x=>x!==b.dataset.favorite);write('iig12_favorites',favorites);renderSavedGames();$('favoriteGames').appendChild(favoritePicker);drawStats();});
  $('recentGames').addEventListener('click',()=>{location.href='/arcade#custom-games';});
  function drawStats(){$('statSessions').textContent=profileStats.sessions||0;$('statMinutes').textContent=profileStats.minutes||0;$('statFavorites').textContent=favorites.length;}
  renderSavedGames();renderAchievements();drawStats();
  $('refreshLeaderboard').addEventListener('click',loadLeaderboard);
  async function loadLeaderboard(){
    const list=$('leaderboardList');list.innerHTML='<li>Loading…</li>';
    try{const res=await fetch('/api/leaderboard',{credentials:'same-origin'});if(!res.ok)throw Error();const data=await res.json();list.innerHTML=data.players.length?data.players.slice(0,10).map((p,i)=>'<li><span>'+(i+1)+'. '+String(p.avatar||'👾')+' '+String(p.username).replace(/[&<>"]/g,'')+'</span><b>LVL '+p.level+' · '+p.xp+' XP</b></li>').join(''):'<li>No players yet — earn XP to get on the board.</li>';}catch{list.innerHTML='<li>Leaderboard unavailable. Try again.</li>';}
  }
  loadLeaderboard();
  const favoritePicker=document.createElement('div');favoritePicker.className='favorite-picker';
  favoritePicker.innerHTML='<b>ADD A GAME TO FAVORITES</b><div>'+allGames.map(n=>'<button class="hub-button" type="button" data-add-favorite="'+n+'">＋ '+n+'</button>').join('')+'</div>';
  $('favoriteGames').appendChild(favoritePicker);
  favoritePicker.addEventListener('click',e=>{const b=e.target.closest('[data-add-favorite]');if(!b)return;const n=b.dataset.addFavorite;if(!favorites.includes(n))favorites.push(n);write('iig12_favorites',favorites);renderSavedGames();$('favoriteGames').appendChild(favoritePicker);drawStats();});
  let musicCtx=null,musicNodes=[],musicOn=false,musicTimer=null;
  function musicStop(){musicNodes.forEach(n=>{try{n.stop();}catch{}});musicNodes=[];clearInterval(musicTimer);musicOn=false;$('musicToggle').textContent='▶ Start music';$('musicStatus').textContent='Music paused.';}
  function musicTick(){if(!musicCtx)return;const notes=[130.81,164.81,196,261.63],freq=notes[Math.floor(Math.random()*notes.length)],osc=musicCtx.createOscillator(),gain=musicCtx.createGain();osc.type='sine';osc.frequency.value=freq;gain.gain.setValueAtTime(.0001,musicCtx.currentTime);gain.gain.linearRampToValueAtTime(Number($('musicVolume').value)/1000,musicCtx.currentTime+.2);gain.gain.exponentialRampToValueAtTime(.0001,musicCtx.currentTime+1.8);osc.connect(gain);gain.connect(musicCtx.destination);osc.start();osc.stop(musicCtx.currentTime+1.9);musicNodes.push(osc);musicNodes=musicNodes.slice(-8);}
  $('musicToggle').addEventListener('click',()=>{if(musicOn){musicStop();return;}const AC=window.AudioContext||window.webkitAudioContext;if(!AC){$('musicStatus').textContent='Audio unavailable in this browser.';return;}musicCtx=musicCtx||new AC();musicCtx.resume();musicOn=true;$('musicToggle').textContent='Ⅱ Pause music';$('musicStatus').textContent='Playing original ambient tones.';musicTick();musicTimer=setInterval(musicTick,650);});
  $('musicVolume').addEventListener('input',()=>{if(musicOn){musicStop();$('musicToggle').click();}});
  window.addEventListener('iig12:played',e=>{const name=String(e.detail||'').slice(0,50);if(!name)return;recent=[name,...recent.filter(x=>x!==name)].slice(0,12);write('iig12_recent',recent);renderSavedGames();renderAchievements();});

  // Sync this browser's game/profile saves to the signed-in account.
  async function syncAccountSaves(){
    if(!window.fetch)return;
    try{
      const response=await fetch('/api/saves',{credentials:'same-origin'});
      if(response.status===401)return;
      if(!response.ok)return;
      const cloud=(await response.json()).saves||{};
      const local={};
      for(let i=0;i<localStorage.length;i++){
        const key=localStorage.key(i);
        if(key&&(key.startsWith('iig12_')||key.startsWith('iig-')))local[key]=localStorage.getItem(key);
      }
      Object.entries(cloud).forEach(([key,value])=>{if(!(key in local))localStorage.setItem(key,value)});
      const merged={...cloud,...local};
      await fetch('/api/saves',{method:'PUT',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({saves:merged})});
      $('notesStatus').textContent='Account sync is on.';
    }catch(e){$('notesStatus').textContent='Saved on this device. Account sync unavailable.'}
  }
  const originalSetItem=Storage.prototype.setItem;
  Storage.prototype.setItem=function(key,value){
    originalSetItem.call(this,key,value);
    if(this===localStorage&&(String(key).startsWith('iig12_')||String(key).startsWith('iig-'))){
      clearTimeout(window.iig12CloudSaveTimer);
      window.iig12CloudSaveTimer=setTimeout(async()=>{
        try{
          const saves={};
          for(let i=0;i<localStorage.length;i++){
            const k=localStorage.key(i);
            if(k&&(k.startsWith('iig12_')||k.startsWith('iig-')))saves[k]=localStorage.getItem(k);
          }
          await fetch('/api/saves',{method:'PUT',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({saves})});
        }catch(e){}
      },700);
    }
  };
  syncAccountSaves();
})();