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
 geometry:["Geometry Dash","Tap the game or press SPACE / UP to jump. Avoid spikes and blocks. Your best distance is saved on this device."]
 }[id];
 $("customGameTitle").textContent=data[0];$("customGameHelp").textContent=data[1];
 $("customGameAction").textContent=id==="space"?"FIRE":id==="hoops"?"SHOOT":id==="geometry"?"JUMP":"BOOST";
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
  if((keys.has(" ")||keys.has("ArrowUp")||keys.has("w"))&&!s.flapLock){s.vy=-330;s.started=true;s.flapLock=true;}if(!keys.has(" ")&&!keys.has("ArrowUp")&&!keys.has("w"))s.flapLock=false;if(s.started){s.vy+=850*dt;s.y+=s.vy*dt;s.spawn+=dt;if(s.spawn>1.45){s.spawn=0;const gap=135,top=45+Math.random()*170;s.pipes.push({x:750,top,gap,passed:false});}s.pipes.forEach(p=>{p.x-=190*dt;if(!p.passed&&p.x+65<75){p.passed=true;setScore(score+1);}});s.pipes=s.pipes.filter(p=>p.x>-80);if(s.y<0||s.y>H||s.pipes.some(p=>75>p.x-18&&75<p.x+65&&(s.y<p.top||s.y>p.top+p.gap)))finish("You hit an obstacle.");}
 }else if(game==="geometry"){
  const jump=keys.has(" ")||keys.has("ArrowUp")||keys.has("w")||keys.has("j");
  if(jump&&s.onGround){s.vy=-590;s.onGround=false;}
  s.runTime+=dt;s.flash=Math.max(0,s.flash-dt);s.speed=Math.min(500,285+s.runTime*4.5);s.spawn+=dt;
  s.vy+=1500*dt;s.y+=s.vy*dt;
  if(s.y>=330){s.y=330;s.vy=0;s.onGround=true;}
  if(s.onGround)s.rotation=Math.round(s.rotation/(Math.PI/2))*(Math.PI/2);else s.rotation+=dt*7;
  if(s.spawn>Math.max(.72,1.22-s.runTime*.006)){s.spawn=0;const block=Math.random()<.28,h=block?42:32+Math.random()*13;s.obstacles.push({x:W+25,w:block?34:31,h,type:block?"block":"spike"});}
  s.obstacles.forEach(o=>o.x-=s.speed*dt);s.obstacles=s.obstacles.filter(o=>o.x>-55);
  for(const o of s.obstacles){const left=112,right=148,bottom=s.y+17,top=s.ground-o.h;
   if(right>o.x+5&&left<o.x+o.w-5&&bottom>top+4){finish("Crashed!");break;}}
  if(!ended)setScore(Math.floor(s.runTime*10));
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
function draw(){
 ctx.clearRect(0,0,W,H);if(game==="racer")drawRacer();if(game==="space")drawSpace();if(game==="dungeon")drawDungeon();if(game==="hoops")drawHoops();if(game==="platformer")drawPlatformer();if(game==="breakout")drawBreakout();if(game==="tank")drawTank();if(game==="flappy")drawFlappy();if(game==="geometry")drawGeometry();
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
function drawHoops(){
 const s=gameState;rect(0,0,W,H,"#172536");rect(0,270,W,150,"#b47a4e");rect(0,270,W,5,"#f3d1a1");
 for(let x=30;x<W;x+=55)rect(x,272,2,148,"#d6a77c");
 circle(70,340,23,"#ed8c35");ctx.strokeStyle="#7b3e20";ctx.lineWidth=2;ctx.beginPath();ctx.arc(70,340,23,0,Math.PI*2);ctx.stroke();
 rect(s.hoopX+28,s.hoopY-65,8,90,"#e9edf4");rect(s.hoopX-8,s.hoopY,s.hoopX?43:43,5,"#ef6b4f");ctx.strokeStyle="#f3e6d4";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(s.hoopX-5,s.hoopY+5);ctx.lineTo(s.hoopX+33,s.hoopY+5);ctx.lineTo(s.hoopX+25,s.hoopY+55);ctx.lineTo(s.hoopX+3,s.hoopY+55);ctx.stroke();
 if(s.ball)circle(s.ball.x,s.ball.y,12,"#ed8c35");else circle(70,340,12,"#ed8c35");
 text("ANGLE "+Math.round(-s.angle*180/Math.PI)+"°",20,28,13,"#fff","left");text("POWER "+Math.round(s.power*100)+"%",700,28,13,"#fff","right");text("MADE "+s.made+" / "+s.shots,360,395,14,"#fff");
 if(!s.ball){ctx.strokeStyle="#fff9";ctx.setLineDash([7,7]);ctx.beginPath();ctx.moveTo(70,340);ctx.lineTo(70+Math.cos(s.angle)*s.power*210,340+Math.sin(s.angle)*s.power*210);ctx.stroke();ctx.setLineDash([]);}
}
canvas.addEventListener("pointerdown",e=>{if(game==="geometry"&&!ended){e.preventDefault();if(gameState.onGround){gameState.vy=-590;gameState.onGround=false;}}});
$("customGameAction").addEventListener("click",()=>{if(!game||ended)return;if(game==="space"){gameState.shots.push({x:gameState.x,y:gameState.y-20});}else if(game==="tank"){const s=gameState;s.shots.push({x:s.x,y:s.y,vx:Math.cos(s.dir)*390,vy:Math.sin(s.dir)*390});}else if(game==="breakout"){gameState.ball.stuck=false;gameState.ball.vx=190;gameState.ball.vy=-220;}else if(game==="flappy"){gameState.vy=-330;gameState.started=true;}else if(game==="hoops")shootHoop();else if(game==="geometry"&&gameState.onGround){gameState.vy=-590;gameState.onGround=false;}else if(game==="racer"){gameState.speed=Math.min(540,gameState.speed+45);status("Boost!");}});
$("customGameAction").addEventListener("pointerup",()=>keys.delete(" "));
$("customGameAction").addEventListener("pointerleave",()=>keys.delete(" "));
$("customGameRestart").addEventListener("click",()=>start(game));
$("customGameClose").addEventListener("click",close);
modal.addEventListener("click",e=>{if(e.target===modal)close();});
document.querySelectorAll("[data-custom-game]").forEach(b=>b.addEventListener("click",()=>start(b.dataset.customGame)));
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
