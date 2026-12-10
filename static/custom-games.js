(() => {
"use strict";
const $=id=>document.getElementById(id), modal=$("customGameModal"), canvas=$("customGameCanvas"), ctx=canvas.getContext("2d");
const W=720,H=420,keys=new Set();
let game=null,raf=0,last=0,score=0,ended=false,frame=0,cleanupFns=[];
const colors={red:"#ff405b",white:"#f5f5f7",muted:"#9ba4b7",green:"#42d69b",gold:"#ffd166"};
function status(s){$("customGameStatus").textContent=s;}
function setScore(n){score=Math.max(0,Math.floor(n));$("customGameScore").textContent=score;}
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h);}
function circle(x,y,r,c){ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();}
function text(t,x,y,size=18,c=colors.white,align="center"){ctx.fillStyle=c;ctx.font="bold "+size+"px Manrope,Arial";ctx.textAlign=align;ctx.fillText(t,x,y);}
function rounded(x,y,w,h,r,c){ctx.fillStyle=c;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();}
function start(id){
 stop(); modal.hidden=false;document.body.style.overflow="hidden";game=id;ended=false;frame=0;setScore(0);
 const data={
 racer:["Street Racer","Arrow keys / buttons to steer. Dodge cars and collect coins."],
 space:["Space Defender","Move with arrows. Press SPACE or ACTION to fire."],
 dungeon:["Dungeon Run","Move with arrows. Find the key, defeat enemies, reach the exit."],
 hoops:["Hoop Dreams","Tap/click the court to shoot. Adjust angle and power with arrows."]
 }[id];
 $("customGameTitle").textContent=data[0];$("customGameHelp").textContent=data[1];
 $("customGameAction").textContent=id==="space"?"FIRE":id==="hoops"?"SHOOT":"BOOST";
 initGame();last=performance.now();raf=requestAnimationFrame(loop);
}
function stop(){cancelAnimationFrame(raf);cleanupFns.forEach(f=>f());cleanupFns=[];keys.clear();}
function finish(message){ended=true;status(message+" Final score: "+score+". Press Restart to play again.");}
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
  s.shots.forEach(o=>o.y-=470*dt);s.enemies.forEach(o=>o.y+=o.v*dt);
  for(let i=s.enemies.length-1;i>=0;i--){const e=s.enemies[i];if(e.y>H+20){s.enemies.splice(i,1);s.lives--;status("Base hit! Lives remaining: "+s.lives);if(s.lives<=0)finish("Your ship was overwhelmed.");continue;}
   for(let j=s.shots.length-1;j>=0;j--){const b=s.shots[j];if(Math.abs(b.x-e.x)<25&&Math.abs(b.y-e.y)<25){s.enemies.splice(i,1);s.shots.splice(j,1);setScore(score+25);break;}}
  }
  s.shots=s.shots.filter(o=>o.y>-20);
 }else if(game==="dungeon"){
  if(s.won||s.dead)return;
  if(frame%8!==0)return;
  let dx=0,dy=0;if(keys.has("ArrowLeft")||keys.has("a"))dx=-1;else if(keys.has("ArrowRight")||keys.has("d"))dx=1;else if(keys.has("ArrowUp")||keys.has("w"))dy=-1;else if(keys.has("ArrowDown")||keys.has("s"))dy=1;
  if(dx||dy)dungeonMove(dx,dy);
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
 ctx.clearRect(0,0,W,H);if(game==="racer")drawRacer();if(game==="space")drawSpace();if(game==="dungeon")drawDungeon();if(game==="hoops")drawHoops();
 if(ended){rect(0,0,W,H,"#05070bc9");text("GAME OVER",W/2,190,38);text("Score: "+score,W/2,232,20,colors.gold);text("Press RESTART to race again",W/2,270,14,colors.white);}
}
function drawRacer(){
 const s=gameState;rect(0,0,W,H,"#15251f");rect(180,0,360,H,"#343a43");rect(190,0,340,H,"#252b34");
 for(let y=-40+(frame* s.speed/60)%80;y<H;y+=80){rect(296,y,5,38,"#d5d8d9");rect(420,y,5,38,"#d5d8d9");}
 rect(175,0,5,H,"#7d8d80");rect(540,0,5,H,"#7d8d80");
 s.coins.forEach(o=>{circle(o.x,o.y,10,colors.gold);circle(o.x,o.y,5,"#fff0a8");});
 s.traffic.forEach(o=>{rounded(o.x-o.w/2,o.y-o.h/2,o.w,o.h,9,"#e45a63");rect(o.x-16,o.y-23,32,18,"#a9dce4");rect(o.x-18,o.y+27,36,8,"#7c2838");});
 rounded(s.x-22,325,44,70,10,"#45b8ef");rect(s.x-15,338,30,17,"#c6f0ff");circle(s.x-15,388,7,"#111");circle(s.x+15,388,7,"#111");
 text("DISTANCE "+Math.floor(s.dist*10)+" m",20,28,13,"#fff","left");text("SPEED "+Math.floor(s.speed)+" km/h",700,28,13,"#fff","right");
}
function drawSpace(){
 const s=gameState;rect(0,0,W,H,"#080e20");
 for(let i=0;i<65;i++){const x=(i*97)%W,y=(i*53+frame*.65)%H;circle(x,y,1.5,"#9eb4db");}
 s.shots.forEach(b=>{rect(b.x-3,b.y-13,6,19,"#73e7ff");circle(b.x,b.y-12,4,"#d8ffff");});
 s.enemies.forEach(e=>{circle(e.x,e.y,17,"#f15b73");circle(e.x-6,e.y-3,4,"#fff");circle(e.x+6,e.y-3,4,"#fff");rect(e.x-12,e.y+12,24,5,"#a22c51");});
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
function drawHoops(){
 const s=gameState;rect(0,0,W,H,"#172536");rect(0,270,W,150,"#b47a4e");rect(0,270,W,5,"#f3d1a1");
 for(let x=30;x<W;x+=55)rect(x,272,2,148,"#d6a77c");
 circle(70,340,23,"#ed8c35");ctx.strokeStyle="#7b3e20";ctx.lineWidth=2;ctx.beginPath();ctx.arc(70,340,23,0,Math.PI*2);ctx.stroke();
 rect(s.hoopX+28,s.hoopY-65,8,90,"#e9edf4");rect(s.hoopX-8,s.hoopY,s.hoopX?43:43,5,"#ef6b4f");ctx.strokeStyle="#f3e6d4";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(s.hoopX-5,s.hoopY+5);ctx.lineTo(s.hoopX+33,s.hoopY+5);ctx.lineTo(s.hoopX+25,s.hoopY+55);ctx.lineTo(s.hoopX+3,s.hoopY+55);ctx.stroke();
 if(s.ball)circle(s.ball.x,s.ball.y,12,"#ed8c35");else circle(70,340,12,"#ed8c35");
 text("ANGLE "+Math.round(-s.angle*180/Math.PI)+"°",20,28,13,"#fff","left");text("POWER "+Math.round(s.power*100)+"%",700,28,13,"#fff","right");text("MADE "+s.made+" / "+s.shots,360,395,14,"#fff");
 if(!s.ball){ctx.strokeStyle="#fff9";ctx.setLineDash([7,7]);ctx.beginPath();ctx.moveTo(70,340);ctx.lineTo(70+Math.cos(s.angle)*s.power*210,340+Math.sin(s.angle)*s.power*210);ctx.stroke();ctx.setLineDash([]);}
}
$("customGameAction").addEventListener("click",()=>{if(!game||ended)return;if(game==="space"){gameState.shots.push({x:gameState.x,y:gameState.y-20});}else if(game==="hoops")shootHoop();else if(game==="racer"){gameState.speed=Math.min(540,gameState.speed+45);status("Boost!");}});
$("customGameAction").addEventListener("pointerup",()=>keys.delete(" "));
$("customGameRestart").addEventListener("click",()=>start(game));
$("customGameClose").addEventListener("click",close);
modal.addEventListener("click",e=>{if(e.target===modal)close();});
document.querySelectorAll("[data-custom-game]").forEach(b=>b.addEventListener("click",()=>start(b.dataset.customGame)));
document.querySelectorAll("[data-custom-key]").forEach(b=>{const k=b.dataset.customKey;b.addEventListener("pointerdown",e=>{e.preventDefault();keys.add(k);});["pointerup","pointerleave","pointercancel"].forEach(ev=>b.addEventListener(ev,()=>keys.delete(k)));});
window.addEventListener("keydown",e=>{if(modal.hidden)return;const k=e.key.length===1?e.key.toLowerCase():e.key;if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"," "].includes(k))e.preventDefault();keys.add(k);});
window.addEventListener("keyup",e=>keys.delete(e.key));
function close(){stop();modal.hidden=true;document.body.style.overflow="";game=null;}
})();