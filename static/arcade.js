(() => {
  const $ = (id) => document.getElementById(id);
  const choices = document.querySelectorAll(".arcade-choice");
  const panels = document.querySelectorAll(".mini-game");
  choices.forEach((button) => button.addEventListener("click", () => {
    choices.forEach((item) => item.classList.toggle("active", item === button));
    panels.forEach((panel) => panel.classList.toggle("active", panel.id === "game-" + button.dataset.game));
  }));

  // SNAKE
  const canvas = $("snakeCanvas"), ctx = canvas.getContext("2d"), cell = 20;
  let snake, food, snakeDir, nextDir, snakeTimer, snakeScore = 0, snakeRunning = false, snakePaused = false;
  function resetSnake() {
    snake = [{x:10,y:10},{x:9,y:10},{x:8,y:10}]; snakeDir = {x:1,y:0}; nextDir = {x:1,y:0};
    snakeScore = 0; $("snakeScore").textContent = "0"; placeFood(); drawSnake();
  }
  function placeFood() {
    do { food = {x:Math.floor(Math.random()*20),y:Math.floor(Math.random()*20)}; }
    while (snake.some(part => part.x === food.x && part.y === food.y));
  }
  function drawSnake() {
    ctx.fillStyle = "#0d1118"; ctx.fillRect(0,0,400,400);
    ctx.strokeStyle = "#171e29"; for(let i=0;i<=20;i++){ctx.beginPath();ctx.moveTo(i*cell,0);ctx.lineTo(i*cell,400);ctx.stroke();ctx.beginPath();ctx.moveTo(0,i*cell);ctx.lineTo(400,i*cell);ctx.stroke();}
    const fx=food.x*cell+10,fy=food.y*cell+10;ctx.save();ctx.shadowColor="#ff405b";ctx.shadowBlur=18;const fg=ctx.createRadialGradient(fx-2,fy-3,1,fx,fy,9);fg.addColorStop(0,"#fff1f3");fg.addColorStop(.35,"#ff7184");fg.addColorStop(1,"#c91f42");ctx.fillStyle=fg;ctx.beginPath();ctx.arc(fx,fy,8,0,Math.PI*2);ctx.fill();ctx.restore();
    snake.forEach((part,i)=>{const x=part.x*cell+2,y=part.y*cell+2;const g=ctx.createLinearGradient(x,y,x+16,y+16);g.addColorStop(0,i===0?"#c8fff0":"#8dffd0");g.addColorStop(.45,i===0?"#23c98b":"#36a979");g.addColorStop(1,i===0?"#087b59":"#176a4d");ctx.fillStyle=g;ctx.beginPath();ctx.roundRect(x,y,16,16,5);ctx.fill();ctx.fillStyle="#ffffff35";ctx.fillRect(x+3,y+3,10,2);if(i===0){ctx.fillStyle="#082b25";const ex=snakeDir.x===1?x+12:snakeDir.x===-1?x+4:x+5,ey=snakeDir.y===1?y+12:snakeDir.y===-1?y+4:y+5;ctx.beginPath();ctx.arc(ex,ey,1.5,0,Math.PI*2);ctx.arc(ex+(snakeDir.x?0:6),ey+(snakeDir.y?0:6),1.5,0,Math.PI*2);ctx.fill();}});
    if(!snakeRunning){ctx.fillStyle="#ffffff";ctx.font="bold 18px Manrope,Arial";ctx.textAlign="center";ctx.fillText("PRESS START TO PLAY",200,215);}
    if(snakePaused){ctx.fillStyle="#ffffff";ctx.font="bold 22px Manrope,Arial";ctx.textAlign="center";ctx.fillText("PAUSED",200,215);}
  }
  function snakeStep() {
    if(!snakeRunning || snakePaused) return;
    snakeDir = nextDir; const head = {x:snake[0].x+snakeDir.x,y:snake[0].y+snakeDir.y};
    if(head.x<0||head.y<0||head.x>=20||head.y>=20||snake.some((p,i)=>i<snake.length-1&&p.x===head.x&&p.y===head.y)){
      snakeRunning=false; clearInterval(snakeTimer); drawSnake(); ctx.fillStyle="#ff7184";ctx.font="bold 20px Manrope,Arial";ctx.textAlign="center";ctx.fillText("GAME OVER",200,250);return;
    }
    snake.unshift(head);
    if(head.x===food.x&&head.y===food.y){snakeScore+=10;$("snakeScore").textContent=snakeScore;placeFood();}
    else snake.pop();
    drawSnake();
  }
  function setSnakeDir(dir) {
    const map={up:{x:0,y:-1},down:{x:0,y:1},left:{x:-1,y:0},right:{x:1,y:0}};
    const d=map[dir]; if(d && !(d.x===-snakeDir.x&&d.y===-snakeDir.y)) nextDir=d;
  }
  $("snakeStart").addEventListener("click",()=>{clearInterval(snakeTimer);resetSnake();snakeRunning=true;snakePaused=false;$("snakePause").textContent="Pause";snakeTimer=setInterval(snakeStep,115);drawSnake();});
  $("snakePause").addEventListener("click",()=>{if(!snakeRunning)return;snakePaused=!snakePaused;$("snakePause").textContent=snakePaused?"Resume":"Pause";drawSnake();});
  document.querySelectorAll("[data-dir]").forEach(b=>b.addEventListener("click",()=>setSnakeDir(b.dataset.dir)));
  window.addEventListener("keydown",e=>{const map={ArrowUp:"up",w:"up",ArrowDown:"down",s:"down",ArrowLeft:"left",a:"left",ArrowRight:"right",d:"right"};if(map[e.key]&&$("game-snake").classList.contains("active")){e.preventDefault();setSnakeDir(map[e.key]);}});
  resetSnake();

  // 2048
  let tiles, tileScore=0, touchStart=null;
  function newTiles(){tiles=Array(16).fill(0);tileScore=0;addTile();addTile();$("tileMessage").textContent="Use arrow keys or swipe.";renderTiles();}
  function addTile(){const empty=tiles.map((v,i)=>v===0?i:-1).filter(i=>i>=0);if(empty.length)tiles[empty[Math.floor(Math.random()*empty.length)]]=Math.random()<.9?2:4;}
  function renderTiles(){$("tileBoard").innerHTML="";tiles.forEach(v=>{const el=document.createElement("div");el.className="tile"+(v?" v"+Math.min(v,2048):"");el.textContent=v||"";$("tileBoard").appendChild(el);});$("tileScore").textContent=tileScore;}
  function moveTiles(dir){
    const before=tiles.join(","), next=Array(16).fill(0);
    for(let line=0;line<4;line++){
      let ids=[];for(let p=0;p<4;p++){let r=dir==="up"?p:dir==="down"?3-p:line,c=dir==="left"?p:dir==="right"?3-p:line;ids.push(r*4+c);}
      let vals=ids.map(i=>tiles[i]).filter(Boolean), merged=[];
      for(let i=0;i<vals.length;i++){if(vals[i]===vals[i+1]){merged.push(vals[i]*2);tileScore+=vals[i]*2;i++;}else merged.push(vals[i]);}
      ids.forEach((id,i)=>next[id]=merged[i]||0);
    }
    tiles=next;if(before!==tiles.join(",")){addTile();renderTiles();if(!tiles.includes(2048)&&!canMove())$("tileMessage").textContent="No moves left — start a new game!";else if(tiles.includes(2048))$("tileMessage").textContent="You made 2048! Keep going!";}
  }
  function canMove(){if(tiles.includes(0))return true;for(let r=0;r<4;r++)for(let c=0;c<4;c++){let i=r*4+c;if(c<3&&tiles[i]===tiles[i+1]||r<3&&tiles[i]===tiles[i+4])return true;}return false;}
  $("tileNew").addEventListener("click",newTiles);
  window.addEventListener("keydown",e=>{if(!$("game-2048").classList.contains("active"))return;const m={ArrowLeft:"left",ArrowRight:"right",ArrowUp:"up",ArrowDown:"down"};if(m[e.key]){e.preventDefault();moveTiles(m[e.key]);}});
  $("tileBoard").addEventListener("touchstart",e=>{touchStart={x:e.changedTouches[0].clientX,y:e.changedTouches[0].clientY};},{passive:true});
  $("tileBoard").addEventListener("touchend",e=>{if(!touchStart)return;let dx=e.changedTouches[0].clientX-touchStart.x,dy=e.changedTouches[0].clientY-touchStart.y;if(Math.max(Math.abs(dx),Math.abs(dy))>25)moveTiles(Math.abs(dx)>Math.abs(dy)?(dx>0?"right":"left"):(dy>0?"down":"up"));touchStart=null;},{passive:true});
  newTiles();

  // TIC TAC TOE
  let board, tttOver=false;
  function renderTtt(){$("tttBoard").innerHTML="";board.forEach((v,i)=>{const b=document.createElement("button");b.className="ttt-cell"+(v?" filled":"");b.textContent=v;b.setAttribute("aria-label","Square "+(i+1)+(v?", "+v:""));b.addEventListener("click",()=>playTtt(i));$("tttBoard").appendChild(b);});}
  const wins=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
  function winner(b){for(const line of wins){const [a,c,d]=line;if(b[a]&&b[a]===b[c]&&b[a]===b[d])return b[a];}return b.every(Boolean)?"tie":null;}
  function finishTtt(w){tttOver=true;$("tttMessage").textContent=w==="X"?"You win!":w==="O"?"Computer wins!":"It's a tie!";}
  function playTtt(i){if(tttOver||board[i])return;board[i]="X";renderTtt();let w=winner(board);if(w){finishTtt(w);return;}$("tttMessage").textContent="Computer's turn…";setTimeout(()=>{if(tttOver)return;let move=-1;for(const mark of ["O","X"]){for(let j=0;j<9;j++){if(board[j])continue;let test=board.slice();test[j]=mark;if(winner(test)===mark){move=j;break;}}if(move>=0)break;}if(move<0){let empty=board.map((v,j)=>v? -1:j).filter(j=>j>=0);move=empty[Math.floor(Math.random()*empty.length)];}if(move>=0)board[move]="O";renderTtt();w=winner(board);if(w)finishTtt(w);else $("tttMessage").textContent="Your turn — you're X.";},300);}
  function newTtt(){board=Array(9).fill("");tttOver=false;$("tttMessage").textContent="Your turn — you're X.";renderTtt();}
  $("tttNew").addEventListener("click",newTtt);newTtt();

  // REACTION TEST
  const safeGet=(key,fallback="0")=>{try{return localStorage.getItem(key)??fallback;}catch(e){return fallback;}};
  const safeSet=(key,value)=>{try{localStorage.setItem(key,String(value));}catch(e){}};
  let reactionState="idle", reactionTimer=null, reactionStart=0, best=Number(safeGet("iig-reaction-best","0"))||0;
  function showBest(){$("reactionBest").textContent=best?best+" ms":"—";}showBest();
  $("reactionPad").addEventListener("click",()=>{
    if(reactionState==="idle"){reactionState="waiting";$("reactionPad").className="reaction-pad waiting";$("reactionPad").textContent="Wait for green…";$("reactionMessage").textContent="Don't click too early!";reactionTimer=setTimeout(()=>{reactionState="ready";reactionStart=performance.now();$("reactionPad").className="reaction-pad ready";$("reactionPad").textContent="TAP NOW!";},1200+Math.random()*2800);}
    else if(reactionState==="waiting"){clearTimeout(reactionTimer);reactionState="idle";$("reactionPad").className="reaction-pad";$("reactionPad").textContent="Too soon! Try again";$("reactionMessage").textContent="You clicked before it turned green.";}
    else if(reactionState==="ready"){const ms=Math.round(performance.now()-reactionStart);reactionState="idle";$("reactionPad").className="reaction-pad";$("reactionPad").textContent=ms+" ms — try again";$("reactionMessage").textContent=ms+" milliseconds. "+(ms<250?"Super quick!":"Can you beat that?");if(!best||ms<best){best=ms;safeSet("iig-reaction-best",best);showBest();}}
  });
  $("reactionReset").addEventListener("click",()=>{clearTimeout(reactionTimer);reactionState="idle";$("reactionPad").className="reaction-pad";$("reactionPad").textContent="Tap to start";$("reactionMessage").textContent="Ready when you are.";});

  // CLICK RUSH
  let clicks=0, clickSeconds=15, clickInterval=null, clickBest=Number(safeGet("iig-click-best","0"))||0;
  $("clickBest").textContent=clickBest;
  function endClick(){clearInterval(clickInterval);clickInterval=null;$("clickTarget").disabled=true;$("clickTarget").textContent="TIME UP";$("clickMessage").textContent="You got "+clicks+" clicks! Press start to try again.";if(clicks>clickBest){clickBest=clicks;safeSet("iig-click-best",clickBest);$("clickBest").textContent=clickBest;}}
  $("clickStart").addEventListener("click",()=>{clearInterval(clickInterval);clicks=0;clickSeconds=15;$("clickScore").textContent="0";$("clickTime").textContent="15";$("clickTarget").disabled=false;$("clickTarget").textContent="CLICK!";$("clickMessage").textContent="GO GO GO!";clickInterval=setInterval(()=>{clickSeconds--;$("clickTime").textContent=clickSeconds;if(clickSeconds<=0)endClick();},1000);});
  $("clickTarget").addEventListener("click",()=>{if(clickInterval){clicks++;$("clickScore").textContent=clicks;}});
})();
