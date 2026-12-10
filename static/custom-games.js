(() => {
"use strict";
const $=id=>document.getElementById(id), modal=$("customGameModal"), canvas=$("customGameCanvas"), ctx=canvas.getContext("2d");
const W=720,H=420,keys=new Set();
let game=null,raf=0,last=0,score=0,ended=false,frame=0,cleanupFns=[];
const colors={red:"#ff405b",white:"#f5f5f7",muted:"#9ba4b7",green:"#42d69b",gold:"#ffd166"};
function status(s){$("customGameStatus").textContent=s;}
function setScore(n){score=Math.max(0,Math.floor(n));$("customGameScore").textContent=score;}
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h);}
function circle(x,y,r,c){ctx.save();ctx.shadowColor=c;ctx.shadowBlur=10;ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();ctx.restore();}
function text(t,x,y,size=18,c=colors.white,align="center"){ctx.fillStyle=c;ctx.font="bold "+size+"px Manrope,Arial";ctx.textAlign=align;ctx.fillText(t,x,y);}
function rounded(x,y,w,h,r,c){ctx.save();ctx.shadowColor="#0009";ctx.shadowBlur=9;ctx.shadowOffsetY=3;const g=ctx.createLinearGradient(x,y,x,y+h);g.addColorStop(0,"#ffffff28");g.addColorStop(.22,c);g.addColorStop(1,c);ctx.fillStyle=g;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();ctx.restore();}
function start(id){
 stop(); modal.hidden=false;document.body.style.overflow="hidden";game=id;ended=false;frame=0;setScore(0);
 const data={
 racer:["Street Racer","Arrow keys / buttons to steer. Dodge cars and collect coins."],
 space:["Space Defender","Move with arrows. Press SPACE or ACTION to fire."],
 dungeon:["Dungeon Run","Move with arrows. Find the key, defeat enemies, reach the exit."],
 hoops:["Hoop Dreams","Tap/click the court to shoot. Adjust angle and power with arrows."],
 platformer:["Neon Platformer","A/D or arrows to run. SPACE or UP to jump. Reach the portal."],
 breakout:["Brick Breaker","A/D or arrows to move the paddle. SPACE to launch the ball."],
 tank:["Tank Arena","WASD or arrows to move. SPACE to fire at enemy tanks."],
 flappy:["Sky Hopper","Press SPACE, UP, or W to flap through the pipe gaps."],
 geometry:["Geometry Dash","Tap the game or press SPACE / UP to jump. Avoid spikes and blocks. Your best distance is saved on this device."],
 drift:["Drift Circuit","WASD / arrows to drive. Hold SPACE for a handbrake drift. Stay on the asphalt and build your drift score."],
 zombie:["Zombie Survival","WASD / arrows to move. SPACE or ACTION fires at the nearest zombie. Survive the waves."],
 soccer:["Penalty Pro","Use LEFT / RIGHT to aim, UP / DOWN for power, then SPACE or SHOOT. Beat the moving keeper."], blockblast:["Block Blast","Select one of the three shapes, then tap the board to place it. Fill a full row or column to clear it."],
 survivor:["Survivor Arena","Move with WASD / arrow keys. Your hero automatically fires at nearby monsters. Collect XP gems, level up, and survive as long as you can."]
 }[id];
 $("customGameTitle").textContent=data[0];$("customGameHelp").textContent=data[1];
 $("customGameAction").textContent=id==="space"||id==="soccer"?"FIRE":id==="hoops"?"SHOOT":id==="geometry"?"JUMP":id==="zombie"?"QUICK SHOT":id==="survivor"?"DASH":"BOOST";
 canvas.width=W;canvas.height=H;
 initGame();
 draw(); // Paint the first frame immediately so the game is visible before the animation loop ticks.
 last=performance.now();
 raf=requestAnimationFrame(loop);
}
function stop(){cancelAnimationFrame(raf);cleanupFns.forEach(f=>f());cleanupFns=[];keys.clear();}
function finish(message){ended=true;if(game==="geometry"){try{const best=Number(localStorage.getItem("iig12_geometry_best")||0);if(score>best){localStorage.setItem("iig12_geometry_best",String(score));gameState.best=score;}}catch(e){}}status(message+" Final score: "+score+". Press Restart to play again.");}
function loop(now){if(!game||modal.hidden)return;const dt=Math.min(.04,(now-last)/1000);last=now;frame++;update(dt);draw();raf=requestAnimationFrame(loop);}
function initGame(){
 if(game==="racer"){
  gameState={x:360,lane:1,traffic:[],coins:[],speed:230,spawn:0,coinSpawn:0,dist:0,hit:0};
  status("Stay on the road. Each coin is worth 10 points.");
 }else if(game==="space"){
  gameState={x:360,y:350,shots:[],enemies:[],spawn:0,fire:0,lives:3,level:1};
  status("Destroy the incoming ships. You have 3 lives.");
 }else if(game==="dungeon"){
  const map=[
  "############",
  "#P...#....E#",
  "#.##.#.##..#",
  "#....#.....#",
  "###.####.#.#",
  "#...M....#.#",
  "#.####...#.#",
  "#..K...M...#",
  "############"
  ];
  gameState={map:map.map(r=>r.split("")),x:1,y:1,hp:3,key:false,enemies:[{x:4,y:5,hp:1},{x:7,y:7,hp:1}],won:false};
  status("Find the gold key (K), then reach the green exit (E). Walk into monsters to fight.");
 }else if(game==="platformer"){
  gameState={x:70,y:320,vx:0,vy:0,onGround:false,platforms:[{x:0,y:380,w:720,h:40},{x:150,y:310,w:120,h:14},{x:330,y:245,w:120,h:14},{x:510,y:180,w:120,h:14}],hazards:[{x:285,y:360,w:35,h:20},{x:465,y:360,w:35,h:20}],portal:{x:635,y:125},won:false};status("Jump between platforms and touch the glowing portal.");
 }else if(game==="breakout"){
  gameState={x:360,ball:{x:360,y:330,vx:190,vy:-220,stuck:true},paddle:360,bricks:[],lives:3};for(let r=0;r<4;r++)for(let c=0;c<9;c++)gameState.bricks.push({x:55+c*69,y:55+r*27,w:60,h:17,alive:true});status("Break every brick. You have 3 lives.");
 }else if(game==="tank"){
  gameState={x:360,y:350,dir:0,shots:[],enemies:[],spawn:0,fire:0,lives:3};status("Move around the arena and shoot enemy tanks.");
 }else if(game==="flappy"){
  gameState={y:205,vy:0,pipes:[],spawn:0,started:false,passed:0};status("Press SPACE or UP to start flapping.");
 }else if(game==="geometry"){
  gameState={y:330,vy:0,onGround:true,obstacles:[],spawn:0,speed:285,ground:365,rotation:0,best:0,runTime:0,flash:0};
  try{gameState.best=Number(localStorage.getItem("iig12_geometry_best")||0);}catch(e){}
  status("Tap the game or press SPACE / UP to jump. Avoid the spikes and blocks.");
 }else if(game==="drift"){
  gameState={x:360,y:210,angle:-Math.PI/2,speed:0,skid:0,particles:[],lap:0,checkpoint:0,trackTime:0};status("Drive around the oval. Drift with SPACE to earn points.");
 }else if(game==="zombie"){
  gameState={x:360,y:210,angle:0,zombies:[],shots:[],spawn:0,fire:0,lives:5,wave:1,invuln:0,weaponTier:0,weaponName:"Sidearm"};status("Sidearm equipped. Survive waves to unlock stronger weapons.");
 }else if(game==="blockblast"){
  gameState={grid:Array.from({length:10},()=>Array(10).fill(0)),pieces:[],selected:0,placed:0};
  blockBlastNewPieces();status("Pick a shape below, then tap an open spot. Clear full rows or columns.");
 }else if(game==="survivor"){
  gameState={x:360,y:210,hp:100,maxHp:100,enemies:[],bullets:[],gems:[],spawn:0,fire:0,invuln:0,level:1,xp:0,nextXp:8,damage:1,fireRate:.48,moveSpeed:220,dash:0,kills:0,weaponTier:0,weaponName:"Pulse Blaster"};status("Pulse Blaster equipped. Collect XP to unlock stronger weapons and upgrades.");
 }else if(game==="soccer"){
  gameState={angle:-Math.PI/2,power:.72,ball:null,keeperX:360,keeperDir:1,shots:0,saves:0,goalX:360};status("Aim for the corners. The keeper moves across the goal.");
 }else if(game==="hoops"){
  gameState={angle:-Math.PI/3,power:0.72,ball:null,shots:0,made:0,wait:0,hoopX:555,hoopY:160};
  status("Tap SHOOT or the court. Arrow keys adjust angle and power.");
  const click=e=>{if(game!=="hoops"||ended||gameState.ball)return;const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*W/r.width,y=(e.clientY-r.top)*H/r.height;shootHoop(x,y);};
  canvas.addEventListener("pointerdown",click);cleanupFns.push(()=>canvas.removeEventListener("pointerdown",click));
 }
}
let gameState={};
function update(dt){
 const s=gameState;
 if(game==="racer"){
  s.dist+=dt;s.speed=Math.min(470,230+s.dist*5);
  const laneX=[245,360,475];
  if(keys.has("ArrowLeft")||keys.has("a"))s.x=Math.max(195,s.x-330*dt);
  if(keys.has("ArrowRight")||keys.has("d"))s.x=Math.min(525,s.x+330*dt);
  if(keys.has("Shift"))s.speed=Math.min(540,s.speed+95*dt);
  s.spawn+=dt;s.coinSpawn+=dt;
  if(s.spawn>Math.max(.42,1.05-s.dist*.012)){s.spawn=0;s.traffic.push({x:laneX[Math.floor(Math.random()*3)],y:-70,w:48,h:78});}
  if(s.coinSpawn>1.1){s.coinSpawn=0;s.coins.push({x:laneX[Math.floor(Math.random()*3)],y:-25});}
  s.traffic.forEach(o=>o.y+=s.speed*dt);s.coins.forEach(o=>o.y+=s.speed*dt);
  s.traffic=s.traffic.filter(o=>o.y<H+100);s.coins=s.coins.filter(o=>o.y<H+30);
  for(let i=s.traffic.length-1;i>=0;i--){const o=s.traffic[i];if(Math.abs(o.x-s.x)<40&&o.y>285&&o.y<385){s.traffic.splice(i,1);finish("Crash!");break;}}
  for(let i=s.coins.length-1;i>=0;i--){const o=s.coins[i];if(Math.abs(o.x-s.x)<32&&o.y>310&&o.y<390){s.coins.splice(i,1);setScore(score+10);}}
  if(!ended)setScore(score+Math.floor(dt*2));
 }else if(game==="space"){
  if(keys.has("ArrowLeft")||keys.has("a"))s.x=Math.max(35,s.x-310*dt);
  if(keys.has("ArrowRight")||keys.has("d"))s.x=Math.min(W-35,s.x+310*dt);
  if(keys.has("ArrowUp")||keys.has("w"))s.y=Math.max(35,s.y-260*dt);
  if(keys.has("ArrowDown")||keys.has("s"))s.y=Math.min(H-35,s.y+260*dt);
  s.fire-=dt;s.spawn+=dt;
  if(keys.has(" ")&&s.fire<=0){s.shots.push({x:s.x,y:s.y-20});s.fire=.24;}
  if(s.spawn>Math.max(.35,1.1-score/500)){s.spawn=0;s.enemies.push({x:40+Math.random()*(W-80),y:-30,v:90+Math.random()*70+score/30,hp:1});}
  s.shots.forEach(o=>o.y-=470*dt);s.enemies.forEach(o=>{o.y+=o.v*dt;o.x+=Math.sin((frame+o.y)*.025)*22*dt;});
  for(let i=s.enemies.length-1;i>=0;i--){const e=s.enemies[i];if(e.y>H+20){s.enemies.splice(i,1);s.lives--;status("Base hit! Lives remaining: "+s.lives);if(s.lives<=0)finish("Your ship was overwhelmed.");continue;}
   for(let j=s.shots.length-1;j>=0;j--){const b=s.shots[j];if(Math.abs(b.x-e.x)<25&&Math.abs(b.y-e.y)<25){s.enemies.splice(i,1);s.shots.splice(j,1);setScore(score+25);break;}}
  }
  s.shots=s.shots.filter(o=>o.y>-20);
 }else if(game==="dungeon"){
  if(s.won||s.dead)return;
  if(frame%8!==0)return;
  let dx=0,dy=0;if(keys.has("ArrowLeft")||keys.has("a"))dx=-1;else if(keys.has("ArrowRight")||keys.has("d"))dx=1;else if(keys.has("ArrowUp")||keys.has("w"))dy=-1;else if(keys.has("ArrowDown")||keys.has("s"))dy=1;
  if(dx||dy)dungeonMove(dx,dy);
 }else if(game==="platformer"){
  const left=keys.has("ArrowLeft")||keys.has("a"),right=keys.has("ArrowRight")||keys.has("d");s.vx=(right?230:0)-(left?230:0);s.x=Math.max(8,Math.min(690,s.x+s.vx*dt));if((keys.has(" ")||keys.has("ArrowUp")||keys.has("w"))&&s.onGround){s.vy=-470;s.onGround=false;}const oldY=s.y;s.vy+=1050*dt;s.y+=s.vy*dt;s.onGround=false;for(const p of s.platforms){if(s.vy>=0&&oldY+24<=p.y&&s.y+24>=p.y&&s.x+15>p.x&&s.x-15<p.x+p.w){s.y=p.y-24;s.vy=0;s.onGround=true;}}for(const z of s.hazards){if(s.x+12>z.x&&s.x-12<z.x+z.w&&s.y+20>z.y){s.x=70;s.y=320;s.vy=0;status("Watch the red hazards!");}}if(s.x>s.portal.x-20&&s.y<s.portal.y+30){s.won=true;setScore(score+100);finish("Portal reached!");}
 }else if(game==="breakout"){
  if(keys.has("ArrowLeft")||keys.has("a"))s.paddle=Math.max(45,s.paddle-390*dt);if(keys.has("ArrowRight")||keys.has("d"))s.paddle=Math.min(675,s.paddle+390*dt);if(keys.has(" ")&&s.ball.stuck){s.ball.stuck=false;s.ball.vx=190;s.ball.vy=-220;}const b=s.ball;if(b.stuck){b.x=s.paddle;b.y=330;}else{b.x+=b.vx*dt;b.y+=b.vy*dt;if(b.x<9||b.x>711)b.vx*=-1;if(b.y<8)b.vy=Math.abs(b.vy);if(b.y>H){s.lives--;if(s.lives<=0)finish("Out of lives.");else{b.stuck=true;b.vx=0;b.vy=0;status("Ball lost! Lives: "+s.lives);}}if(b.y>350&&b.y<370&&Math.abs(b.x-s.paddle)<52&&b.vy>0){b.vy=-Math.abs(b.vy);b.vx+=(b.x-s.paddle)*3;}for(const brick of s.bricks){if(brick.alive&&b.x>brick.x&&b.x<brick.x+brick.w&&b.y>brick.y&&b.y<brick.y+brick.h){brick.alive=false;b.vy*=-1;setScore(score+10);break;}}if(s.bricks.every(q=>!q.alive))finish("All bricks cleared!");}
 }else if(game==="tank"){
  let dx=0,dy=0;if(keys.has("ArrowLeft")||keys.has("a"))dx=-1;if(keys.has("ArrowRight")||keys.has("d"))dx=1;if(keys.has("ArrowUp")||keys.has("w"))dy=-1;if(keys.has("ArrowDown")||keys.has("s"))dy=1;if(dx||dy){const len=Math.hypot(dx,dy);s.x=Math.max(25,Math.min(695,s.x+dx/len*190*dt));s.y=Math.max(35,Math.min(385,s.y+dy/len*190*dt));s.dir=Math.atan2(dy,dx);}s.fire-=dt;s.spawn+=dt;if((keys.has(" ")||keys.has("Enter"))&&s.fire<=0){s.shots.push({x:s.x,y:s.y,vx:Math.cos(s.dir)*390,vy:Math.sin(s.dir)*390});s.fire=.35;}if(s.spawn>1.4){s.spawn=0;s.enemies.push({x:40+Math.random()*640,y:30+Math.random()*100,hp:1,phase:Math.random()*6.28,speed:35+Math.random()*28});}
  s.enemies.forEach(e=>{const dx=s.x-e.x,dy=s.y-e.y,d=Math.max(1,Math.hypot(dx,dy));e.x+=dx/d*e.speed*dt;e.y+=dy/d*e.speed*dt+Math.sin(frame*.04+e.phase)*12*dt;});s.shots.forEach(b=>{b.x+=b.vx*dt;b.y+=b.vy*dt;});for(let i=s.enemies.length-1;i>=0;i--){const e=s.enemies[i];if(Math.hypot(e.x-s.x,e.y-s.y)<27){s.enemies.splice(i,1);s.lives--;status("Tank hit! Lives: "+s.lives);if(s.lives<=0)finish("Arena lost.");continue;}for(let j=s.shots.length-1;j>=0;j--){if(Math.hypot(e.x-s.shots[j].x,e.y-s.shots[j].y)<22){s.enemies.splice(i,1);s.shots.splice(j,1);setScore(score+30);break;}}}s.shots=s.shots.filter(b=>b.x>0&&b.x<W&&b.y>0&&b.y<H);
 }else if(game==="flappy"){
  if((keys.has(" ")||keys.has("ArrowUp")||keys.has("w"))&&!s.flapLock){s.vy=-330;s.started=true;s.flapLock=true;}if(!keys.has(" ")&&!keys.has("ArrowUp")&&!keys.has("w"))s.flapLock=false;if(s.started){s.vy+=720*dt;s.y+=s.vy*dt;s.spawn+=dt;if(s.spawn>1.45){s.spawn=0;const gap=135,top=45+Math.random()*170;s.pipes.push({x:750,top,gap:160,passed:false});}s.pipes.forEach(p=>{p.x-=155*dt;if(!p.passed&&p.x+65<75){p.passed=true;setScore(score+1);}});s.pipes=s.pipes.filter(p=>p.x>-80);if(s.y<0||s.y>H||s.pipes.some(p=>75>p.x-18&&75<p.x+65&&(s.y<p.top||s.y>p.top+p.gap)))finish("You hit an obstacle.");}
 }else if(game==="geometry"){
  const jump=keys.has(" ")||keys.has("ArrowUp")||keys.has("w")||keys.has("j");
  if(jump&&s.onGround){s.vy=-590;s.onGround=false;}
  s.runTime+=dt;s.flash=Math.max(0,s.flash-dt);s.speed=Math.min(410,245+s.runTime*2.8);s.spawn+=dt;
  s.vy+=1500*dt;s.y+=s.vy*dt;
  if(s.y>=330){s.y=330;s.vy=0;s.onGround=true;}
  if(s.onGround)s.rotation=Math.round(s.rotation/(Math.PI/2))*(Math.PI/2);else s.rotation+=dt*7;
  if(s.spawn>Math.max(.9,1.4-s.runTime*.004)){s.spawn=0;const block=Math.random()<.28,h=block?42:32+Math.random()*13;s.obstacles.push({x:W+25,w:block?34:31,h,type:block?"block":"spike"});}
  s.obstacles.forEach(o=>o.x-=s.speed*dt);s.obstacles=s.obstacles.filter(o=>o.x>-55);
  for(const o of s.obstacles){const left=112,right=148,bottom=s.y+17,top=s.ground-o.h;
   if(right>o.x+5&&left<o.x+o.w-5&&bottom>top+4){finish("Crashed!");break;}}
  if(!ended)setScore(Math.floor(s.runTime*10));
 }else if(game==="drift"){
  const throttle=keys.has("ArrowUp")||keys.has("w"),brake=keys.has("ArrowDown")||keys.has("s"),left=keys.has("ArrowLeft")||keys.has("a"),right=keys.has("ArrowRight")||keys.has("d"),hand=keys.has(" ");
  s.speed+= (throttle?260:0)-(brake?330:0)-(throttle?0:85)*dt;s.speed=Math.max(0,Math.min(390,s.speed));
  const turn=(right?1:0)-(left?1:0);s.angle+=turn*(.8+Math.abs(s.speed)/210)*dt*(s.speed>0?1:-1);
  const grip=hand?.42:1;s.x+=Math.cos(s.angle)*s.speed*dt*grip;s.y+=Math.sin(s.angle)*s.speed*dt*grip;
  const onRoad=((s.x-360)/245)**2+((s.y-210)/145)**2<1&&((s.x-360)/90)**2+((s.y-210)/48)**2>1;
  if(!onRoad){s.speed*=Math.pow(.91,dt*60);s.x=360+(s.x-360)*.985;s.y=210+(s.y-210)*.985;}
  if(hand&&Math.abs(s.speed)>100){s.skid+=dt*Math.abs(s.speed)*.12;setScore(score+Math.floor(dt*18));for(let i=0;i<2;i++)s.particles.push({x:s.x-Math.cos(s.angle)*18,y:s.y-Math.sin(s.angle)*18,life:.5});}
  s.particles.forEach(p=>p.life-=dt);s.particles=s.particles.filter(p=>p.life>0);s.trackTime+=dt;
  if(s.x<95||s.x>625||s.y<48||s.y>372){s.x=Math.max(95,Math.min(625,s.x));s.y=Math.max(48,Math.min(372,s.y));s.speed*=.65;}
 }else if(game==="zombie"){
  let dx=0,dy=0;if(keys.has("ArrowLeft")||keys.has("a"))dx--;if(keys.has("ArrowRight")||keys.has("d"))dx++;if(keys.has("ArrowUp")||keys.has("w"))dy--;if(keys.has("ArrowDown")||keys.has("s"))dy++;if(dx||dy){const len=Math.hypot(dx,dy);s.x=Math.max(22,Math.min(698,s.x+dx/len*235*dt));s.y=Math.max(22,Math.min(398,s.y+dy/len*235*dt));}
  s.invuln=Math.max(0,s.invuln-dt);s.dash=Math.max(0,s.dash-dt);s.spawn+=dt;s.fire-=dt;const previousTier=s.weaponTier;s.wave=1+Math.floor(score/180);s.weaponTier=Math.min(3,Math.floor((s.wave-1)/2));if(s.weaponTier!==previousTier){s.weaponName=["Sidearm","Burst Rifle","Combat Shotgun","Railgun"][s.weaponTier];status("WEAPON UPGRADE: "+s.weaponName+" unlocked!");}
  if(s.spawn>Math.max(.38,1.15-s.wave*.07)){s.spawn=0;const side=Math.floor(Math.random()*4);s.zombies.push({x:side===0?-15:side===1?735:40+Math.random()*640,y:side===2?-15:side===3?435:30+Math.random()*360,hp:2,speed:30+Math.random()*16+s.wave*2});}
  if(s.fire<=0&&s.zombies.length){let target=s.zombies.reduce((a,b)=>Math.hypot(a.x-s.x,a.y-s.y)<Math.hypot(b.x-s.x,b.y-s.y)?a:b);const a=Math.atan2(target.y-s.y,target.x-s.x);if(s.weaponTier===1){[-.13,0,.13].forEach(off=>s.shots.push({x:s.x,y:s.y,vx:Math.cos(a+off)*540,vy:Math.sin(a+off)*540,damage:1}));s.fire=.34;}else if(s.weaponTier===2){[-.32,-.16,0,.16,.32].forEach(off=>s.shots.push({x:s.x,y:s.y,vx:Math.cos(a+off)*470,vy:Math.sin(a+off)*470,damage:1}));s.fire=.48;}else{s.shots.push({x:s.x,y:s.y,vx:Math.cos(a)*(s.weaponTier===3?760:520),vy:Math.sin(a)*(s.weaponTier===3?760:520),damage:s.weaponTier===3?2:1,rail:s.weaponTier===3});s.fire=s.weaponTier===3?.48:.22;}}
  s.zombies.forEach(z=>{const a=Math.atan2(s.y-z.y,s.x-z.x);z.x+=Math.cos(a)*z.speed*dt;z.y+=Math.sin(a)*z.speed*dt;});s.shots.forEach(b=>{b.x+=b.vx*dt;b.y+=b.vy*dt;});
  for(let i=s.zombies.length-1;i>=0;i--){const z=s.zombies[i];if(Math.hypot(z.x-s.x,z.y-s.y)<24&&s.invuln<=0){s.lives--;s.invuln=1.1;status("Bitten! Health: "+s.lives);if(s.lives<=0)finish("The horde got you.");}
   for(let k=s.shots.length-1;k>=0;k--){const b=s.shots[k];if(Math.hypot(z.x-b.x,z.y-b.y)<(b.rail?24:19)){z.hp-=b.damage||1;if(!b.rail)s.shots.splice(k,1);if(z.hp<=0){s.zombies.splice(i,1);setScore(score+20);}break;}}
  }
  s.shots=s.shots.filter(b=>b.x>-20&&b.x<W+20&&b.y>-20&&b.y<H+20);
 }else if(game==="survivor"){
  let dx=0,dy=0;if(keys.has("ArrowLeft")||keys.has("a"))dx--;if(keys.has("ArrowRight")||keys.has("d"))dx++;if(keys.has("ArrowUp")||keys.has("w"))dy--;if(keys.has("ArrowDown")||keys.has("s"))dy++;
  if(dx||dy){const len=Math.hypot(dx,dy);s.x=Math.max(18,Math.min(W-18,s.x+dx/len*s.moveSpeed*(s.dash>0?2.3:1)*dt));s.y=Math.max(18,Math.min(H-18,s.y+dy/len*s.moveSpeed*(s.dash>0?2.3:1)*dt));}
  s.invuln=Math.max(0,s.invuln-dt);s.dash=Math.max(0,s.dash-dt);s.spawn+=dt;s.fire-=dt;
  if(s.spawn>Math.max(.34,1.05-s.level*.035)){s.spawn=0;const side=Math.floor(Math.random()*4);const x=side===0?-18:side===1?W+18:25+Math.random()*(W-50),y=side===2?-18:side===3?H+18:25+Math.random()*(H-50);s.enemies.push({x,y,hp:s.level>4?3:2,speed:36+Math.random()*20+s.level*2,r:13+(s.level>5?2:0)});}
  if(s.enemies.length&&s.fire<=0){const target=s.enemies.reduce((a,b)=>Math.hypot(a.x-s.x,a.y-s.y)<Math.hypot(b.x-s.x,b.y-s.y)?a:b);const a=Math.atan2(target.y-s.y,target.x-s.x);const tier=s.weaponTier;if(tier===1){[-.2,0,.2].forEach(off=>s.bullets.push({x:s.x,y:s.y,vx:Math.cos(a+off)*460,vy:Math.sin(a+off)*460,damage:s.damage,weapon:"scatter"}));}else{s.bullets.push({x:s.x,y:s.y,vx:Math.cos(a)*(tier===2?760:tier===3?330:480),vy:Math.sin(a)*(tier===2?760:tier===3?330:480),damage:s.damage+(tier===2?1:tier===3?2:0),weapon:tier===2?"laser":tier===3?"rocket":"pulse"});}s.fire=s.fireRate*(tier===1?1.25:tier===3?1.45:1);}
  s.enemies.forEach(z=>{const a=Math.atan2(s.y-z.y,s.x-z.x);z.x+=Math.cos(a)*z.speed*dt;z.y+=Math.sin(a)*z.speed*dt;});
  s.bullets.forEach(b=>{b.x+=b.vx*dt;b.y+=b.vy*dt;});
  for(let i=s.enemies.length-1;i>=0;i--){const z=s.enemies[i];if(Math.hypot(z.x-s.x,z.y-s.y)<z.r+13&&s.invuln<=0){s.hp-=12;s.invuln=.75;status("Ouch! Health: "+Math.max(0,s.hp)+" · Level "+s.level);if(s.hp<=0)finish("You were overwhelmed after "+s.kills+" defeats.");}
   for(let j=s.bullets.length-1;j>=0;j--){const b=s.bullets[j];if(Math.hypot(z.x-b.x,z.y-b.y)<z.r+(b.weapon==="rocket"?12:6)){z.hp-=b.damage;s.bullets.splice(j,1);if(z.hp<=0){s.enemies.splice(i,1);s.gems.push({x:z.x,y:z.y,value:1});s.kills++;setScore(s.kills*10);}break;}}
  }
  for(let i=s.gems.length-1;i>=0;i--){const g=s.gems[i];if(Math.hypot(g.x-s.x,g.y-s.y)<25){s.gems.splice(i,1);s.xp+=g.value;if(s.xp>=s.nextXp){s.xp-=s.nextXp;s.level++;s.nextXp+=4;s.damage=s.level%3===0?2:s.damage;s.fireRate=Math.max(.19,s.fireRate-.025);s.maxHp+=5;s.hp=Math.min(s.maxHp,s.hp+25);s.moveSpeed=Math.min(270,s.moveSpeed+4);const oldTier=s.weaponTier;s.weaponTier=Math.min(3,Math.floor(s.level/2));if(s.weaponTier!==oldTier){s.weaponName=["Pulse Blaster","Scatter Shotgun","Piercing Laser","Rocket Launcher"][s.weaponTier];status("WEAPON UNLOCKED: "+s.weaponName+"! Level "+s.level+" · Health restored.");}else status("LEVEL UP! Faster fire · More damage · Health restored.");}}}
  s.bullets=s.bullets.filter(b=>b.x>-25&&b.x<W+25&&b.y>-25&&b.y<H+25);
 }else if(game==="soccer"){
  if(keys.has("ArrowLeft")||keys.has("a"))s.angle=Math.max(-2.85,s.angle-.012);if(keys.has("ArrowRight")||keys.has("d"))s.angle=Math.min(-.3,s.angle+.012);if(keys.has("ArrowUp")||keys.has("w"))s.power=Math.min(1,s.power+.008);if(keys.has("ArrowDown")||keys.has("s"))s.power=Math.max(.35,s.power-.008);
  s.keeperX+=s.keeperDir*(95+score*.12)*dt;if(s.keeperX>485||s.keeperX<235)s.keeperDir*=-1;
  if((keys.has(" ")||keys.has("Enter"))&&!s.ball&&!s.shotLock){const v=s.power*760;s.ball={x:360,y:350,vx:Math.cos(s.angle)*v,vy:Math.sin(s.angle)*v,scored:false};s.shots++;s.shotLock=true;status("Shot "+s.shots+" — aim for the corners!");}if(!keys.has(" ")&&!keys.has("Enter"))s.shotLock=false;
  if(s.ball){const b=s.ball;b.vy+=520*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;if(b.y<105&&b.y>65){if(Math.abs(b.x-s.keeperX)<48){s.saves++;status("SAVED! Try another corner.");s.ball=null;}else if(b.x>205&&b.x<515){setScore(score+50);status("GOAL! +50 points");s.ball=null;} }else if(b.y<45||b.x<0||b.x>W||b.y>H+20){status("Missed! Adjust your aim.");s.ball=null;}}
 }else if(game==="hoops"){
  if(keys.has("ArrowUp")||keys.has("w"))s.angle=Math.max(-1.42,s.angle-.012);
  if(keys.has("ArrowDown")||keys.has("s"))s.angle=Math.min(-.15,s.angle+.012);
  if(keys.has("ArrowRight")||keys.has("d"))s.power=Math.min(1,s.power+.008);
  if(keys.has("ArrowLeft")||keys.has("a"))s.power=Math.max(.35,s.power-.008);
  if((keys.has(" ")||keys.has("Enter"))&&!s.ball&&!s.keyShot){shootHoop();s.keyShot=true;}
  if(!keys.has(" ")&&!keys.has("Enter"))s.keyShot=false;
  if(s.ball){const b=s.ball;b.vy+=620*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;
   if(!b.scored&&b.vy>0&&b.x>s.hoopX-14&&b.x<s.hoopX+14&&b.y>s.hoopY-4&&b.y<s.hoopY+12){b.scored=true;s.made++;setScore(score+2);status("SWISH! "+s.made+" baskets from "+s.shots+" shots.");}
   if(b.y>H+40||b.x>W+40||b.x< -40){s.ball=null;s.wait=0;}
  }
 }
}
function dungeonMove(dx,dy){
 const s=gameState,nx=s.x+dx,ny=s.y+dy,t=s.map[ny]&&s.map[ny][nx];if(!t||t==="#")return;
 const enemy=s.enemies.find(e=>e.x===nx&&e.y===ny);
 if(enemy){enemy.hp--;if(enemy.hp<=0){s.enemies=s.enemies.filter(e=>e!==enemy);setScore(score+30);status("Monster defeated!");}else{status("You hit a monster. One more hit!");}return;}
 s.x=nx;s.y=ny;
 if(t==="K"){s.key=true;s.map[ny][nx]=".";status("You found the key! Find the exit.");setScore(score+50);}
 if(t==="E"){if(s.key){s.won=true;setScore(score+100);finish("Dungeon escaped!");}else status("The exit is locked. Find the gold key.");}
}
function shootHoop(x,y){
 const s=gameState;if(s.ball||ended)return;
 let angle=s.angle,power=s.power;
 if(x>0&&y>0){const dx=s.hoopX-70,dy=s.hoopY-y;angle=Math.max(-1.42,Math.min(-.15,Math.atan2(dy,s.hoopX-70)));power=Math.max(.35,Math.min(1,.45+(s.hoopY-y)/330));}
 const v=power*650;s.ball={x:70,y:340,vx:Math.cos(angle)*v,vy:Math.sin(angle)*v,scored:false};s.shots++;status("Shot "+s.shots+" · Angle "+Math.round(-angle*180/Math.PI)+"° · Power "+Math.round(power*100)+"%");
}

const blockShapes=[[[1,1,1],[0,1,0]],[[1,1],[1,1]],[[1,1,1,1]],[[1],[1],[1],[1]],[[1,1,1],[1,0,0]],[[1,1,1],[0,0,1]],[[1,1,0],[0,1,1]],[[0,1,1],[1,1,0]],[[1,1,1]],[[1,1],[1,0]],[[1,0],[1,1]],[[1,1,1],[0,1,0],[0,1,0]],[[1,1,1],[1,0,1]],[[1,1,1,1],[1,0,0,0]],[[1,1],[1,1],[1,1]],[[1,1,1],[1,1,1]]];
function blockBlastNewPieces(){gameState.pieces=Array.from({length:3},()=>({shape:blockShapes[Math.floor(Math.random()*blockShapes.length)],used:false,color:["#58d8ff","#ff7186","#b59aff","#ffd166","#62e1b1"][Math.floor(Math.random()*5)]}));gameState.selected=gameState.pieces.findIndex(p=>!p.used);}
function blockBlastCanPlace(shape,row,col){for(let y=0;y<shape.length;y++)for(let x=0;x<shape[y].length;x++)if(shape[y][x]&&(row+y>=10||col+x>=10||row+y<0||col+x<0||gameState.grid[row+y][col+x]))return false;return true;}
function blockBlastCanFit(p){for(let y=0;y<10;y++)for(let x=0;x<10;x++)if(blockBlastCanPlace(p.shape,y,x))return true;return false;}
function blockBlastPlace(row,col){const s=gameState,p=s.pieces[s.selected];if(!p||p.used||!blockBlastCanPlace(p.shape,row,col)){status("That shape doesn't fit there. Try another spot.");return;}p.shape.forEach((line,y)=>line.forEach((v,x)=>{if(v)s.grid[row+y][col+x]=p.color;}));p.used=true;let rows=[],cols=[];for(let y=0;y<10;y++)if(s.grid[y].every(Boolean))rows.push(y);for(let x=0;x<10;x++)if(s.grid.every(row=>row[x]))cols.push(x);const n=rows.length+cols.length;if(n){rows.forEach(y=>s.grid[y].fill(0));cols.forEach(x=>s.grid.forEach(row=>row[x]=0));setScore(score+n*n*10+n*10);status("Cleared "+n+" line"+(n===1?"":"s")+"!");}else setScore(score+p.shape.flat().filter(Boolean).length);if(s.pieces.every(q=>q.used))blockBlastNewPieces();else s.selected=s.pieces.findIndex(q=>!q.used);if(!s.pieces.some(q=>!q.used&&blockBlastCanFit(q)))finish("No more moves!");}
function drawBlockblast(){const s=gameState;rect(0,0,W,H,"#101522");text("BLOCK BLAST",W/2,27,20,"#f5f5f7");const z=27,g=3,l=(W-(z*10+g*9))/2,t=38;for(let y=0;y<10;y++)for(let x=0;x<10;x++){const xx=l+x*(z+g),yy=t+y*(z+g);rounded(xx,yy,z,z,5,s.grid[y][x]||"#202b3c");if(s.grid[y][x])rect(xx+5,yy+5,z-10,3,"#ffffff45");}text("CHOOSE A SHAPE",W/2,350,12,"#aeb8ca");s.pieces.forEach((p,i)=>{const cx=130+i*230,cy=380,cell=18;if(p.used){text("✓",cx,cy+5,24,"#62e1b1");return;}if(i===s.selected){ctx.strokeStyle="#ffffff";ctx.lineWidth=2;ctx.strokeRect(cx-55,cy-40,110,76);}p.shape.forEach((line,y)=>line.forEach((v,x)=>{if(v)rounded(cx-p.shape[0].length*cell/2+x*cell,cy-p.shape.length*cell/2+y*cell,cell-2,cell-2,4,p.color);}));if(i===s.selected)text("SELECTED",cx,cy+34,9,"#58e6ff");});}

function draw(){
 ctx.clearRect(0,0,W,H);if(game==="racer")drawRacer();if(game==="space")drawSpace();if(game==="dungeon")drawDungeon();if(game==="hoops")drawHoops();if(game==="platformer")drawPlatformer();if(game==="breakout")drawBreakout();if(game==="tank")drawTank();if(game==="flappy")drawFlappy();if(game==="geometry")drawGeometry();if(game==="drift")drawDrift();if(game==="zombie")drawZombie();if(game==="survivor")drawSurvivor();if(game==="soccer")drawSoccer();if(game==="blockblast")drawBlockblast();
 if(ended){rect(0,0,W,H,"#05070bc9");text("GAME OVER",W/2,190,38);text("Score: "+score,W/2,232,20,colors.gold);text("Press RESTART to race again",W/2,270,14,colors.white);}
}
function drawRacer(){
 const s=gameState;rect(0,0,W,H,"#15251f");rect(180,0,360,H,"#343a43");rect(190,0,340,H,"#252b34");
 for(let y=-40+(frame* s.speed/60)%80;y<H;y+=80){rect(296,y,5,38,"#d5d8d9");rect(420,y,5,38,"#d5d8d9");}
 rect(175,0,5,H,"#7d8d80");rect(540,0,5,H,"#7d8d80");
 s.coins.forEach(o=>{circle(o.x,o.y,10,colors.gold);circle(o.x,o.y,5,"#fff0a8");});
 s.traffic.forEach(o=>{rounded(o.x-o.w/2,o.y-o.h/2,o.w,o.h,9,"#d94455");rounded(o.x-17,o.y-25,34,27,5,"#9dd7e8");rect(o.x-17,o.y-5,34,3,"#d9f5ff");rect(o.x-18,o.y+o.h/2-12,7,8,"#171b22");rect(o.x+11,o.y+o.h/2-12,7,8,"#171b22");rect(o.x-17,o.y-o.h/2+5,8,5,"#fff2b2");rect(o.x+9,o.y-o.h/2+5,8,5,"#fff2b2");});
 rounded(s.x-22,325,44,70,10,"#168bc5");rounded(s.x-16,333,32,23,5,"#bcefff");rect(s.x-18,365,36,3,"#e8faff");rect(s.x-18,382,9,7,"#151923");rect(s.x+9,382,9,7,"#151923");circle(s.x-15,388,7,"#090c12");circle(s.x+15,388,7,"#090c12");
 text("DISTANCE "+Math.floor(s.dist*10)+" m",20,28,13,"#fff","left");text("SPEED "+Math.floor(s.speed)+" km/h",700,28,13,"#fff","right");
}
function drawSpace(){
 const s=gameState;rect(0,0,W,H,"#080e20");
 for(let i=0;i<65;i++){const x=(i*97)%W,y=(i*53+frame*.65)%H;circle(x,y,1.5,"#9eb4db");}
 s.shots.forEach(b=>{rect(b.x-3,b.y-13,6,19,"#73e7ff");circle(b.x,b.y-12,4,"#d8ffff");});
 s.enemies.forEach(e=>{ctx.save();ctx.translate(e.x,e.y);ctx.fillStyle="#a92e55";ctx.beginPath();ctx.moveTo(0,22);ctx.lineTo(-22,-10);ctx.lineTo(-8,-5);ctx.lineTo(0,-24);ctx.lineTo(8,-5);ctx.lineTo(22,-10);ctx.closePath();ctx.fill();rounded(-12,-7,24,20,6,"#ef5877");circle(-5,-1,3,"#fff");circle(5,-1,3,"#fff");ctx.restore();});
 ctx.fillStyle="#4dbbff";ctx.beginPath();ctx.moveTo(s.x,s.y-25);ctx.lineTo(s.x-23,s.y+22);ctx.lineTo(s.x,s.y+12);ctx.lineTo(s.x+23,s.y+22);ctx.closePath();ctx.fill();circle(s.x,s.y+3,6,"#d6f6ff");
 text("LIVES "+s.lives,18,28,13,"#fff","left");text("WAVE "+(1+Math.floor(score/150)),700,28,13,"#fff","right");
}
function drawDungeon(){
 const s=gameState;rect(0,0,W,H,"#171923");const cell=39,ox=125,oy=32;
 s.map.forEach((row,y)=>row.forEach((t,x)=>{const px=ox+x*cell,py=oy+y*cell;if(t==="#"){rect(px,py,cell-2,cell-2,"#343947");rect(px+5,py+5,cell-12,cell-12,"#252a36");}else{rect(px,py,cell-2,cell-2,"#6a5947");if(t==="K")text("🔑",px+18,py+27,21);if(t==="E")text("🚪",px+18,py+27,21);}}));
 s.enemies.forEach(e=>text("👾",ox+e.x*cell+18,oy+e.y*cell+27,24));
 text("🧙",ox+s.x*cell+18,oy+s.y*cell+27,25);
 text("HEALTH "+ "♥".repeat(s.hp),20,28,15,"#ff6d83","left");text(s.key?"KEY FOUND":"KEY NEEDED",700,28,13,s.key?colors.gold:"#fff","right");
 text("MOVE INTO MONSTERS TO FIGHT",W/2,405,11,"#c4c8d2");
}
function drawPlatformer(){const s=gameState;rect(0,0,W,H,"#101a32");for(let i=0;i<35;i++)circle((i*83)%W,(i*47)%H,2,"#6f8cbb");for(let x=0;x<W;x+=90){rect((x-frame*1.1%90+90)%W,0,1,H,"#ffffff08");}s.platforms.forEach(p=>{rounded(p.x,p.y,p.w,p.h,5,"#187f72");rect(p.x,p.y,p.w,4,"#65f2c0");});s.hazards.forEach(z=>{ctx.fillStyle="#f04c65";ctx.beginPath();ctx.moveTo(z.x,z.y+z.h);ctx.lineTo(z.x+z.w/2,z.y);ctx.lineTo(z.x+z.w,z.y+z.h);ctx.fill();});circle(s.portal.x,s.portal.y,24,"#b66bff");circle(s.portal.x,s.portal.y,14,"#e5c9ff");rounded(s.x-13,s.y-20,26,40,7,"#ff536c");text("PORTAL",s.portal.x,s.portal.y-34,11);}
function drawBreakout(){const s=gameState;rect(0,0,W,H,"#101827");s.bricks.forEach((b,i)=>{if(b.alive){const col=["#ff536c","#eaa84a","#46c99b","#5b9bed"][Math.floor(b.y/27)%4];rounded(b.x,b.y,b.w,b.h,4,col);rect(b.x+5,b.y+4,b.w-10,2,"#ffffff55");}});rounded(s.paddle-48,365,96,12,6,"#f2f4ff");circle(s.ball.x,s.ball.y,9,"#ffd166");text("LIVES "+s.lives,18,28,13,"#fff","left");}
function drawTank(){const s=gameState;rect(0,0,W,H,"#17251f");for(let x=20;x<W;x+=40)for(let y=20;y<H;y+=40){rect(x,y,2,2,"#344b3d");}s.shots.forEach(b=>circle(b.x,b.y,5,"#ffe08a"));s.enemies.forEach(e=>{ctx.save();ctx.translate(e.x,e.y);ctx.rotate(Math.atan2(s.y-e.y,s.x-e.x));rounded(-19,-15,38,30,5,"#a92f3f");rounded(-10,-10,20,20,4,"#e45b62");rect(2,-4,25,8,"#d6a77c");circle(-10,-12,4,"#252b31");circle(10,-12,4,"#252b31");circle(-10,12,4,"#252b31");circle(10,12,4,"#252b31");ctx.restore();});ctx.save();ctx.translate(s.x,s.y);ctx.rotate(s.dir);rounded(-19,-15,38,30,5,"#4cc59a");rect(0,-4,25,8,"#b8f5db");ctx.restore();text("LIVES "+s.lives,18,28,13,"#fff","left");}
function drawFlappy(){const s=gameState;rect(0,0,W,H,"#10223a");for(let i=0;i<7;i++)circle((i*131+frame*.4)%W,45+(i*61)%300,2,"#c9dcff");s.pipes.forEach(p=>{const pipe=(y,h)=>{const g=ctx.createLinearGradient(p.x,0,p.x+65,0);g.addColorStop(0,"#147b55");g.addColorStop(.35,"#57d89a");g.addColorStop(1,"#176b4d");rect(p.x,y,65,h,g);rect(p.x-5,y+h-12,75,12,"#39bd7d");rect(p.x+8,y,5,h,"#ffffff20");};pipe(0,p.top);pipe(p.top+p.gap,H-p.top-p.gap);});ctx.save();ctx.translate(75,s.y);ctx.rotate(Math.max(-.5,Math.min(.65,s.vy/500)));circle(0,0,16,"#ffd166");circle(7,-5,4,"#18202c");ctx.fillStyle="#f28b38";ctx.beginPath();ctx.moveTo(12,2);ctx.lineTo(23,7);ctx.lineTo(12,10);ctx.fill();ctx.restore();if(!s.started)text("PRESS SPACE TO FLY",W/2,200,23);text("SCORE "+score,18,28,13,"#fff","left");}
function drawGeometry(){
 const s=gameState;rect(0,0,W,H,"#101329");
 const pulse=(Math.sin(s.runTime*7)+1)/2;for(let i=0;i<22;i++){const x=(i*79-frame*s.speed*.18)%W;circle((x+W)%W,45+(i*43)%245,1.5+pulse,"#59618f");}
 rect(0,s.ground,W,H-s.ground,"#20243c");rect(0,s.ground,W,5,"#7e82bb");
 for(let x=0;x<W;x+=36){rect((x-frame*s.speed*.35%36+36)%W,s.ground+17,18,2,"#3a4165");}
 s.obstacles.forEach(o=>{if(o.type==="spike"){ctx.fillStyle="#ff496b";ctx.beginPath();ctx.moveTo(o.x,s.ground);ctx.lineTo(o.x+o.w/2,s.ground-o.h);ctx.lineTo(o.x+o.w,s.ground);ctx.closePath();ctx.fill();}else{rounded(o.x,s.ground-o.h,o.w,o.h,3,"#ff496b");rect(o.x+6,s.ground-o.h+6,o.w-12,5,"#ff9bad");}});
 ctx.save();ctx.translate(130,s.y);ctx.rotate(s.rotation);rect(-18,-18,36,36,"#49e3ed");rect(-10,-10,20,20,"#15203b");ctx.restore();
 text("DISTANCE "+score+" m",20,28,13,"#fff","left");text("BEST "+Math.max(s.best,score)+" m",700,28,13,"#ffd166","right");
 if(s.runTime<2&&!ended)text("TAP / SPACE TO JUMP",W/2,205,17,"#c8caff");
}
function drawDrift(){const s=gameState;rect(0,0,W,H,"#17302b");for(let i=0;i<18;i++){const x=(i*47+frame*.25)%W;rect(x,0,2,H,"#ffffff08");}ctx.fillStyle="#68717a";ctx.beginPath();ctx.ellipse(360,210,260,165,0,0,Math.PI*2);ctx.fill();ctx.fillStyle="#244b3d";ctx.beginPath();ctx.ellipse(360,210,165,85,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle="#f4e7b4";ctx.lineWidth=3;ctx.setLineDash([18,15]);ctx.beginPath();ctx.ellipse(360,210,212,125,0,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);s.particles.forEach(p=>{ctx.globalAlpha=Math.max(0,p.life*2);circle(p.x,p.y,5,"#b9d6dc");});ctx.globalAlpha=1;ctx.save();ctx.translate(s.x,s.y);ctx.rotate(s.angle+Math.PI/2);rounded(-13,-24,26,48,7,"#d74755");rounded(-9,-14,18,17,4,"#bde9f2");rect(-17,-16,5,12,"#111820");rect(12,-16,5,12,"#111820");rect(-17,10,5,12,"#111820");rect(12,10,5,12,"#111820");ctx.restore();text("SPEED "+Math.floor(s.speed)+" km/h",18,28,13,"#fff","left");text("DRIFT SCORE "+score,700,28,13,"#ffd166","right");text("HOLD SPACE TO SLIDE",360,395,12,"#d5e4e0");}
function drawZombie(){const s=gameState;rect(0,0,W,H,"#202b25");for(let x=0;x<W;x+=48)for(let y=0;y<H;y+=48){rect(x,y,1,1,"#52634f");}for(let i=0;i<8;i++){circle((i*103+31)%W,(i*61+17)%H,13,"#293a30");}s.shots.forEach(b=>{circle(b.x,b.y,b.rail?8:5,b.rail?"#71f5ff":"#ffe08a");circle(b.x,b.y,2,"#fff");});s.zombies.forEach(z=>{ctx.save();ctx.translate(z.x,z.y);ctx.fillStyle="#6e9b59";ctx.beginPath();ctx.arc(0,0,15,0,Math.PI*2);ctx.fill();rounded(-12,-5,24,22,7,"#526e45");circle(-5,-2,3,"#ff5a68");circle(5,-2,3,"#ff5a68");ctx.restore();});ctx.save();ctx.translate(s.x,s.y);ctx.fillStyle=s.invuln>0&&frame%8<4?"#ffffff":"#4d9ed6";ctx.beginPath();ctx.arc(0,0,15,0,Math.PI*2);ctx.fill();circle(-5,-4,3,"#fff");circle(5,-4,3,"#fff");ctx.restore();text("HEALTH "+s.lives,18,28,13,"#fff","left");text("WAVE "+s.wave+" · "+s.weaponName,700,28,12,"#ffd166","right");}
function drawSurvivor(){const s=gameState;rect(0,0,W,H,"#17251f");for(let x=0;x<W;x+=48)for(let y=0;y<H;y+=48){rect(x,y,1,1,"#536b55");}for(let i=0;i<9;i++){circle((i*91+27)%W,(i*67+19)%H,11,"#263b2c");}s.gems.forEach(g=>{ctx.save();ctx.translate(g.x,g.y);ctx.rotate(Math.PI/4);rect(-6,-6,12,12,"#69e8ff");ctx.restore();});s.bullets.forEach(b=>{const color=b.weapon==="laser"?"#6df5ff":b.weapon==="rocket"?"#ff8b45":b.weapon==="scatter"?"#ffe38a":"#fff0a6";circle(b.x,b.y,b.weapon==="rocket"?9:b.weapon==="laser"?5:6,color);if(b.weapon==="laser"){ctx.strokeStyle="#8ff7ff";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(b.x-b.vx*.035,b.y-b.vy*.035);ctx.lineTo(b.x,b.y);ctx.stroke();}else circle(b.x,b.y,2,"#fff");});s.enemies.forEach(z=>{circle(z.x,z.y,z.r,"#8dbb62");circle(z.x-4,z.y-3,2,"#ed5364");circle(z.x+4,z.y-3,2,"#ed5364");});ctx.save();if(s.invuln>0&&frame%8<4)ctx.globalAlpha=.4;circle(s.x,s.y,15,"#5bc4ff");circle(s.x-5,s.y-4,3,"#fff");circle(s.x+5,s.y-4,3,"#fff");ctx.restore();rounded(18,42,180,11,5,"#3b424c");rounded(18,42,180*Math.max(0,s.hp/s.maxHp),11,5,"#ef5268");text("HP "+Math.max(0,s.hp)+" / "+s.maxHp,20,29,12,"#fff","left");text("LVL "+s.level+" · "+s.weaponName,360,28,13,"#ffe38a");text("KILLS "+s.kills,700,28,13,"#fff","right");rounded(235,390,250,9,4,"#303b49");rounded(235,390,250*(s.xp/s.nextXp),9,4,"#69e8ff");text("XP "+s.xp+" / "+s.nextXp,360,382,11,"#d5f6ff");}
function drawSoccer(){const s=gameState;rect(0,0,W,H,"#174b35");for(let y=0;y<H;y+=70)rect(0,y,W,35,"#ffffff09");ctx.strokeStyle="#d7f2df";ctx.lineWidth=3;ctx.strokeRect(190,45,340,90);ctx.beginPath();ctx.moveTo(360,45);ctx.lineTo(360,135);ctx.stroke();rounded(200,90,320,9,3,"#f5f5f5");rounded(s.keeperX-38,85,76,18,7,"#f2a34c");circle(s.keeperX-25,110,8,"#f2a34c");circle(s.keeperX+25,110,8,"#f2a34c");for(let i=0;i<9;i++){ctx.strokeStyle="#ffffff30";ctx.beginPath();ctx.moveTo(200+i*40,46);ctx.lineTo(200+i*40,134);ctx.stroke();}circle(360,350,18,"#f5f5f5");ctx.strokeStyle="#27323a";ctx.lineWidth=2;ctx.beginPath();ctx.arc(360,350,18,0,Math.PI*2);ctx.stroke();if(s.ball)circle(s.ball.x,s.ball.y,12,"#ffffff");text("AIM "+Math.round(-s.angle*180/Math.PI)+"°",18,28,13,"#fff","left");text("POWER "+Math.round(s.power*100)+"%",700,28,13,"#fff","right");text("SHOTS "+s.shots+" · SAVES "+s.saves,360,395,13,"#fff");}
function drawHoops(){
 const s=gameState;rect(0,0,W,H,"#172536");rect(0,270,W,150,"#b47a4e");rect(0,270,W,5,"#f3d1a1");
 for(let x=30;x<W;x+=55)rect(x,272,2,148,"#d6a77c");
 circle(70,340,23,"#ed8c35");ctx.strokeStyle="#7b3e20";ctx.lineWidth=2;ctx.beginPath();ctx.arc(70,340,23,0,Math.PI*2);ctx.stroke();
 rect(s.hoopX+28,s.hoopY-65,8,90,"#e9edf4");rect(s.hoopX-8,s.hoopY,s.hoopX?43:43,5,"#ef6b4f");ctx.strokeStyle="#f3e6d4";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(s.hoopX-5,s.hoopY+5);ctx.lineTo(s.hoopX+33,s.hoopY+5);ctx.lineTo(s.hoopX+25,s.hoopY+55);ctx.lineTo(s.hoopX+3,s.hoopY+55);ctx.stroke();
 if(s.ball)circle(s.ball.x,s.ball.y,12,"#ed8c35");else circle(70,340,12,"#ed8c35");
 text("ANGLE "+Math.round(-s.angle*180/Math.PI)+"°",20,28,13,"#fff","left");text("POWER "+Math.round(s.power*100)+"%",700,28,13,"#fff","right");text("MADE "+s.made+" / "+s.shots,360,395,14,"#fff");
 if(!s.ball){ctx.strokeStyle="#fff9";ctx.setLineDash([7,7]);ctx.beginPath();ctx.moveTo(70,340);ctx.lineTo(70+Math.cos(s.angle)*s.power*210,340+Math.sin(s.angle)*s.power*210);ctx.stroke();ctx.setLineDash([]);}
}
canvas.addEventListener("pointerdown",e=>{if(game!=="blockblast"||ended)return;const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*W/r.width,y=(e.clientY-r.top)*H/r.height;const z=27,g=3,l=(W-(z*10+g*9))/2,t=38;if(y>=t&&y<t+10*(z+g)){const c=Math.floor((x-l)/(z+g)),row=Math.floor((y-t)/(z+g));if(row>=0&&row<10&&c>=0&&c<10)blockBlastPlace(row,c);return;}if(y>350&&y<420){const i=Math.max(0,Math.min(2,Math.round((x-130)/230)));if(gameState.pieces[i]&&!gameState.pieces[i].used){gameState.selected=i;status("Shape selected. Tap the board to place it.");}}});
canvas.addEventListener("pointerdown",e=>{if(game==="geometry"&&!ended){e.preventDefault();if(gameState.onGround){gameState.vy=-590;gameState.onGround=false;}}});
$("customGameAction").addEventListener("click",()=>{if(!game||ended)return;if(game==="space"){gameState.shots.push({x:gameState.x,y:gameState.y-20});}else if(game==="tank"){const s=gameState;s.shots.push({x:s.x,y:s.y,vx:Math.cos(s.dir)*390,vy:Math.sin(s.dir)*390});}else if(game==="breakout"){gameState.ball.stuck=false;gameState.ball.vx=190;gameState.ball.vy=-220;}else if(game==="flappy"){gameState.vy=-330;gameState.started=true;}else if(game==="hoops")shootHoop();else if(game==="soccer"&&!gameState.ball){const s=gameState,v=s.power*760;s.ball={x:360,y:350,vx:Math.cos(s.angle)*v,vy:Math.sin(s.angle)*v,scored:false};s.shots++;}else if(game==="zombie"&&gameState.zombies.length){const s=gameState,z=s.zombies.reduce((a,b)=>Math.hypot(a.x-s.x,a.y-s.y)<Math.hypot(b.x-s.x,b.y-s.y)?a:b),a=Math.atan2(z.y-s.y,z.x-s.x);s.shots.push({x:s.x,y:s.y,vx:Math.cos(a)*520,vy:Math.sin(a)*520});}else if(game==="geometry"&&gameState.onGround){gameState.vy=-590;gameState.onGround=false;}else if(game==="survivor"){gameState.dash=.45;status("DASH!");}else if(game==="racer"){gameState.speed=Math.min(540,gameState.speed+45);status("Boost!");}});
$("customGameAction").addEventListener("pointerdown",e=>{if(game==="drift"){e.preventDefault();keys.add(" ");}});
$("customGameAction").addEventListener("pointerup",()=>keys.delete(" "));
$("customGameAction").addEventListener("pointerleave",()=>keys.delete(" "));
$("customGameRestart").addEventListener("click",()=>start(game));
$("customGameClose").addEventListener("click",close);
modal.addEventListener("click",e=>{if(e.target===modal)close();});
document.querySelectorAll("[data-custom-game]").forEach(b=>b.addEventListener("click",()=>start(b.dataset.customGame)));

/* Mobile-only analog joystick: Android and iPhone/iPad touch devices. */
const joystick=$("mobileJoystick"),joystickKnob=$("joystickKnob");
const mobileAppleAndroid=/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)&&("ontouchstart" in window||navigator.maxTouchPoints>0);
if(joystick&&mobileAppleAndroid){
 joystick.hidden=false;
 let joyPointer=null;
 const joyKeys=["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"];
 function releaseJoy(){joyPointer=null;joyKeys.forEach(k=>keys.delete(k));joystickKnob.style.transform="translate(0,0)";}
 function moveJoy(e){
  if(joyPointer!==e.pointerId)return;
  const r=joystick.querySelector(".joystick-ring").getBoundingClientRect();
  const cx=r.left+r.width/2,cy=r.top+r.height/2,dx=e.clientX-cx,dy=e.clientY-cy;
  const max=r.width*.34,dist=Math.hypot(dx,dy),scale=dist>max?max/dist:1;
  joystickKnob.style.transform="translate("+(dx*scale)+"px,"+(dy*scale)+"px)";
  joyKeys.forEach(k=>keys.delete(k));
  const dead=r.width*.12;
  if(Math.abs(dx)>dead&&Math.abs(dx)>Math.abs(dy)*.55)keys.add(dx<0?"ArrowLeft":"ArrowRight");
  if(Math.abs(dy)>dead&&Math.abs(dy)>Math.abs(dx)*.55)keys.add(dy<0?"ArrowUp":"ArrowDown");
 }
 joystick.addEventListener("pointerdown",e=>{e.preventDefault();joyPointer=e.pointerId;joystick.setPointerCapture(e.pointerId);moveJoy(e);});
 joystick.addEventListener("pointermove",moveJoy);
 joystick.addEventListener("pointerup",releaseJoy);
 joystick.addEventListener("pointercancel",releaseJoy);
 joystick.addEventListener("lostpointercapture",releaseJoy);
}else if(joystick){joystick.remove();}
document.querySelectorAll("[data-custom-key]").forEach(b=>{const k=b.dataset.customKey;b.addEventListener("pointerdown",e=>{e.preventDefault();keys.add(k);});["pointerup","pointerleave","pointercancel"].forEach(ev=>b.addEventListener(ev,()=>keys.delete(k)));});
window.addEventListener("keydown",e=>{if(modal.hidden)return;const k=e.key.length===1?e.key.toLowerCase():e.key;if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"," "].includes(k))e.preventDefault();keys.add(k);});
window.addEventListener("keyup",e=>keys.delete(e.key));
window.addEventListener("blur",()=>keys.clear());
window.addEventListener("keydown",e=>{if(e.key==="Escape"&&!modal.hidden)close();});
function close(){stop();modal.hidden=true;document.body.style.overflow="";game=null;}
})();
/* Category filtering for original arcade games */
document.addEventListener("DOMContentLoaded",()=>{
 const filters=document.querySelectorAll("[data-custom-filter]");
 const cards=document.querySelectorAll(".custom-game-card[data-category]");
 filters.forEach(button=>button.addEventListener("click",()=>{
  const category=button.dataset.customFilter;
  filters.forEach(item=>item.classList.toggle("active",item===button));
  cards.forEach(card=>{card.hidden=category!=="all"&&card.dataset.category!==category;});
 }));
});
