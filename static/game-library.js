(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const types = [
    ["memory","Memory Match","Brain","🧠","Find every matching pair."],
    ["math","Math Sprint","Brain","➗","Solve as many math questions as you can."],
    ["scramble","Word Scramble","Puzzle","🔤","Unscramble the mixed-up word."],
    ["hangman","Hangman","Puzzle","🎯","Guess the hidden word before tries run out."],
    ["rps","Rock Paper Scissors","Arcade","✊","Challenge the computer."],
    ["simon","Simon Says","Skill","🎨","Repeat the growing color sequence."],
    ["whack","Whack-a-Mole","Action","🐹","Hit the target before it moves."],
    ["number","Number Memory","Brain","🔢","Remember the number you see."],
    ["mines","Mini Mines","Puzzle","💣","Reveal safe tiles and avoid mines."],
    ["maze","Maze Runner","Action","🧭","Find your way to the exit."]
  ];
  const modes=["Warm Up","Easy","Chill","Classic","Quick Play","Level Up","Speed Run","Hard Mode","Expert","Survival","Pro","Master","No Hints","Time Attack","Brain Boost","Turbo","Nightmare","Legend","Insane","Ultimate"];
  const extraGames=[["memory","Gem Vault","Puzzle","🧠","Find matching pairs."],["memory","Monster Match","Puzzle","🧠","Find matching pairs."],["memory","Emoji Pairs","Puzzle","🧠","Find matching pairs."],["memory","Space Memory","Puzzle","🧠","Find matching pairs."],["memory","Pixel Pairs","Puzzle","🧠","Find matching pairs."],["math","Math Blaster","Brain","➗","Solve equations against the clock."],["math","Number Ninja","Brain","➗","Solve equations against the clock."],["math","Quick Calculus","Brain","➗","Solve equations against the clock."],["math","Times Table Titan","Brain","➗","Solve equations against the clock."],["math","Fraction Frenzy","Brain","➗","Solve equations against the clock."],["scramble","Word Wizard","Puzzle","🔤","Unscramble the mixed-up words."],["scramble","Jungle Jumble","Puzzle","🔤","Unscramble the mixed-up words."],["scramble","Cyber Cipher","Puzzle","🔤","Unscramble the mixed-up words."],["scramble","Food Scramble","Puzzle","🔤","Unscramble the mixed-up words."],["scramble","Space Speller","Puzzle","🔤","Unscramble the mixed-up words."],["hangman","Mystery Words","Puzzle","🎯","Guess the hidden word."],["hangman","Animal Guess","Puzzle","🎯","Guess the hidden word."],["hangman","Gamer Lingo","Puzzle","🎯","Guess the hidden word."],["hangman","Movie Mystery","Puzzle","🎯","Guess the hidden word."],["hangman","Wild Words","Puzzle","🎯","Guess the hidden word."],["rps","Element Clash","Arcade","✊","Outsmart the computer in a duel."],["rps","Battle Hands","Arcade","✊","Outsmart the computer in a duel."],["rps","Ninja Duel","Arcade","✊","Outsmart the computer in a duel."],["rps","Monster Showdown","Arcade","✊","Outsmart the computer in a duel."],["rps","Arena Rumble","Arcade","✊","Outsmart the computer in a duel."],["simon","Neon Sequence","Skill","🎨","Repeat the growing sequence."],["simon","Beat Memory","Skill","🎨","Repeat the growing sequence."],["simon","Color Circuit","Skill","🎨","Repeat the growing sequence."],["simon","Signal Sync","Skill","🎨","Repeat the growing sequence."],["simon","Prism Pulse","Skill","🎨","Repeat the growing sequence."],["whack","Bug Bouncer","Action","🐹","Hit targets before they move."],["whack","Mole Mayhem","Action","🐹","Hit targets before they move."],["whack","Alien Pop","Action","🐹","Hit targets before they move."],["whack","Target Tap","Action","🐹","Hit targets before they move."],["whack","Fruit Frenzy","Action","🐹","Hit targets before they move."],["number","Digit Dash","Brain","🔢","Memorize the number before it disappears."],["number","Flash Recall","Brain","🔢","Memorize the number before it disappears."],["number","Code Keeper","Brain","🔢","Memorize the number before it disappears."],["number","Memory Vault","Brain","🔢","Memorize the number before it disappears."],["number","Rocket Recall","Brain","🔢","Memorize the number before it disappears."],["mines","Minefield Pro","Puzzle","💣","Reveal safe squares and avoid mines."],["mines","Crystal Field","Puzzle","💣","Reveal safe squares and avoid mines."],["mines","Deep Sea Mines","Puzzle","💣","Reveal safe squares and avoid mines."],["mines","Volcano Grid","Puzzle","💣","Reveal safe squares and avoid mines."],["mines","Shadow Squares","Puzzle","💣","Reveal safe squares and avoid mines."],["maze","Neon Labyrinth","Action","🧭","Find your way to the exit."],["maze","Temple Escape","Action","🧭","Find your way to the exit."],["maze","Cyber Maze","Action","🧭","Find your way to the exit."],["maze","Forest Paths","Action","🧭","Find your way to the exit."],["maze","Ice Cavern","Action","🧭","Find your way to the exit."]];
  const games=[
    ...types.flatMap((t,ti)=>modes.map((m,i)=>({id:t[0]+"-"+i,type:t[0],name:t[1]+" — "+m,category:t[2],icon:t[3],desc:t[4],level:i+1,seed:ti*29+i*13+5}))),
    ...extraGames.map((g,i)=>({id:"bonus-"+i,type:g[0],name:g[1],category:g[2],icon:g[3],desc:g[4],level:1+(i%10),seed:900+i}))
  ];
  const catalog=$("gameCatalog"),search=$("librarySearch"),modal=$("gameModal"),content=$("modalGameContent");
  let filter="all",cleanups=[];
  const rand=n=>Math.floor(Math.random()*n);
  const shuffle=a=>a.slice().sort(()=>Math.random()-.5);
  const later=(fn,ms)=>{const id=setTimeout(fn,ms);cleanups.push(()=>clearTimeout(id));return id;};
  const every=(fn,ms)=>{const id=setInterval(fn,ms);cleanups.push(()=>clearInterval(id));return id;};
  function cleanup(){cleanups.forEach(f=>f());cleanups=[];}
  function render(){
    const q=search.value.trim().toLowerCase();
    const list=games.filter(g=>(filter==="all"||g.category===filter)&&(!q||(g.name+" "+g.category+" "+g.desc).toLowerCase().includes(q)));
    catalog.innerHTML=list.map(g=>'<button class="library-game" data-id="'+g.id+'"><span class="lib-icon">'+g.icon+'</span><b>'+g.name+'</b><small>'+g.category+' · MODE '+g.level+'/20</small></button>').join("");
    $("gameCount").textContent=list.length;$("libraryEmpty").hidden=!!list.length;
  }
  search.addEventListener("input",render);
  document.querySelectorAll(".library-filter").forEach(b=>b.addEventListener("click",()=>{filter=b.dataset.filter;document.querySelectorAll(".library-filter").forEach(x=>x.classList.toggle("active",x===b));render();}));
  catalog.addEventListener("click",e=>{const b=e.target.closest("[data-id]");if(b){const g=games.find(x=>x.id===b.dataset.id);if(g)launch(g);}});
  function launch(g){
    cleanup();modal.hidden=false;document.body.style.overflow="hidden";
    content.innerHTML='<div class="modal-game-head"><div class="eyebrow">'+g.category.toUpperCase()+' · CHALLENGE '+g.level+'/20</div><h2 id="modalGameTitle">'+g.icon+' '+g.name+'</h2><p>'+g.desc+'</p></div><div class="modal-play-area" id="playArea"></div><p class="modal-status" id="modalStatus" aria-live="polite">Ready!</p><div class="modal-options"><button class="modal-btn primary" id="restartGame">Restart game</button></div>';
    $("restartGame").addEventListener("click",()=>launch(g));
    const area=$("playArea"),say=t=>$("modalStatus").textContent=t,level=g.level;
    const button=(label,fn,primary=false)=>{const b=document.createElement("button");b.className="modal-btn"+(primary?" primary":"");b.textContent=label;b.addEventListener("click",fn);return b;};
    const input=placeholder=>{const i=document.createElement("input");i.className="modal-input";i.placeholder=placeholder;i.autocomplete="off";return i;};
    const answerRow=(items,fn)=>{const d=document.createElement("div");d.className="answer-grid";items.forEach(v=>d.appendChild(button(v,()=>fn(v),true)));return d;};
    function run(){
      cleanup();area.innerHTML="";
      switch(g.type){
        case "memory": memory();break;case "math": math();break;case "scramble": scramble();break;
        case "hangman": hangman();break;case "rps": rps();break;case "simon": simon();break;
        case "whack": whack();break;case "number": number();break;case "mines": mines();break;case "maze": maze();break;
      }
    }
    function memory(){
      const icons=["🍒","🍋","🍇","🍉","⭐","🌙","🔥","💎","🎲","🚀"];
      const pairs=Math.min(10,3+Math.ceil(level/2)),deck=shuffle([...icons.slice(0,pairs),...icons.slice(0,pairs)]);
      let opened=[],found=0,moves=0,locked=false;
      const grid=document.createElement("div");grid.className="memory-grid";grid.style.gridTemplateColumns="repeat(4,minmax(0,1fr))";area.appendChild(grid);
      function draw(){grid.innerHTML="";deck.forEach((v,i)=>{const b=button(foundIndex.has(i)||opened.includes(i)?v:"?",()=>flip(i));b.className="memory-card"+(opened.includes(i)?" flipped":"")+(foundIndex.has(i)?" matched":"");grid.appendChild(b);});}
      const foundIndex=new Set();
      function flip(i){if(locked||foundIndex.has(i)||opened.includes(i))return;opened.push(i);draw();if(opened.length===2){moves++;if(deck[opened[0]]===deck[opened[1]]){opened.forEach(x=>foundIndex.add(x));opened=[];say("Pairs: "+foundIndex.size/2+" / "+pairs+" · Moves: "+moves);draw();if(foundIndex.size===deck.length)say("Board cleared in "+moves+" moves!");}else{locked=true;later(()=>{opened=[];locked=false;draw();},650);}}}
      draw();say("Find "+pairs+" matching pairs.");
    }
    function math(){
      let correct=0,total=0,time=30;const q=document.createElement("div");q.className="big-number";area.appendChild(q);const row=document.createElement("div");row.className="answer-grid";area.appendChild(row);const clock=document.createElement("p");area.appendChild(clock);
      function next(){let a=1+rand(5+level*3),b=1+rand(5+level*2),ops=level<5?["+","−"]:["+","−","×"],op=ops[rand(ops.length)],value=op==="+"?a+b:op==="−"?a-b:a*b;q.textContent=a+" "+op+" "+b+" = ?";row.innerHTML="";shuffle([value,value+1+rand(7),value-1-rand(7),value+2+rand(5)]).forEach(v=>row.appendChild(button(v,()=>{total++;if(v===value)correct++;say("Correct: "+correct+" / "+total);next();},true)));}
      next();every(()=>{time--;clock.textContent=time+" seconds";if(time<=0){cleanup();say("Time! "+correct+" correct out of "+total+".");}},1000);
    }
    function scramble(){
      const words=["planet","rocket","garden","puzzle","dragon","silver","castle","button","window","jungle","orange","thunder","diamond","journey","rainbow","computer","keyboard","volcano","adventure","waterfall"];
      const word=words[rand(words.length)],mixed=shuffle(word.split("")).join(""),display=document.createElement("div");display.className="big-number";display.textContent=mixed.toUpperCase();area.appendChild(display);
      const inp=input("Type the unscrambled word");area.appendChild(inp);const check=button("Check answer",()=>{if(inp.value.trim().toLowerCase()===word){say("Correct! You solved "+word+".");check.disabled=true;}else say("Not quite — try again.");},true);area.appendChild(check);say("Unscramble these letters.");
    }
    function hangman(){
      const words=["planet","castle","rocket","turtle","silver","jungle","dragon","puzzle","window","guitar","rainbow","diamond","thunder","volcano","penguin"],word=words[rand(words.length)],used=new Set();let misses=0;
      const display=document.createElement("div");display.className="big-number";area.appendChild(display);const row=document.createElement("div");row.className="answer-grid";area.appendChild(row);
      function draw(){display.textContent=word.split("").map(c=>used.has(c)?c:"_").join(" ");row.innerHTML="";"abcdefghijklmnopqrstuvwxyz".split("").forEach(c=>{const b=button(c.toUpperCase(),()=>{if(used.has(c)||misses>=6||word.split("").every(x=>used.has(x)))return;used.add(c);if(!word.includes(c))misses++;draw();if(word.split("").every(x=>used.has(x)))say("You guessed it! The word was "+word+".");else if(misses>=6)say("Out of tries! The word was "+word+".");else say("Wrong guesses: "+misses+" / 6");});b.disabled=used.has(c);row.appendChild(b);});}
      draw();say("Guess the hidden word, one letter at a time.");
    }
    function rps(){
      let wins=0,losses=0,ties=0;const score=document.createElement("div");score.className="big-number";area.appendChild(score);
      function draw(){score.textContent=wins+" wins · "+ties+" ties · "+losses+" losses";}
      answerRow(["✊ Rock","✋ Paper","✌️ Scissors"],pick=>{const p=pick.split(" ")[1],c=["Rock","Paper","Scissors"][rand(3)];if(p===c)ties++;else if((p==="Rock"&&c==="Scissors")||(p==="Paper"&&c==="Rock")||(p==="Scissors"&&c==="Paper"))wins++;else losses++;draw();say("You: "+p+" · Computer: "+c);});draw();say("Choose your move.");
    }
    function simon(){
      const names=["Red","Green","Blue","Yellow"],seq=[],grid=document.createElement("div");grid.className="simon-grid";area.appendChild(grid);let pos=0,playing=false;
      const pads=names.map((name,i)=>{const b=button(name,()=>{if(playing)return;if(seq[pos]!==i){say("Wrong sequence! Restart to try again.");playing=true;return;}pos++;if(pos===seq.length){playing=true;say("Correct! Next level…");later(add,700);}else say("Good — "+pos+" / "+seq.length);});b.className="simon-pad";grid.appendChild(b);return b;});
      function flash(i){pads[i].classList.add("lit");later(()=>pads[i].classList.remove("lit"),300);}
      function add(){seq.push(rand(4));pos=0;playing=true;seq.forEach((v,i)=>later(()=>flash(v),i*520+200));later(()=>{playing=false;say("Your turn — repeat "+seq.length+" colors.");},seq.length*520+300);}
      add();
    }
    function whack(){
      let score=0,left=15,active=-1;const grid=document.createElement("div");grid.className="whack-grid";area.appendChild(grid);const cells=[];
      for(let i=0;i<9;i++){const b=button("·",()=>{if(i===active){score++;active=-1;say("Score: "+score+" · Time: "+left);draw();}});b.className="whack-cell";grid.appendChild(b);cells.push(b);}
      function draw(){cells.forEach((b,i)=>b.textContent=i===active?"🐹":"·");}
      const tick=every(()=>{left--;active=rand(9);draw();say("Time: "+left+" · Score: "+score);if(left<=0){cleanup();active=-1;draw();say("Time up! Final score: "+score);}},Math.max(300,1050-level*35));
    }
    function number(){
      const digits=String(1+rand(9))+Array.from({length:Math.min(2+Math.floor(level/2),10)},()=>rand(10)).join("");
      const display=document.createElement("div");display.className="big-number";display.textContent=digits;area.appendChild(display);
      const inp=input("Enter the number you saw");area.appendChild(inp);const delay=Math.max(900,4000-level*130);
      later(()=>{display.textContent="Type it from memory";inp.focus();},delay);
      area.appendChild(button("Check",()=>say(inp.value.trim()===digits?"Perfect memory!":"The number was "+digits+"."),true));
      say("Memorize the number before it disappears.");
    }
    function mines(){
      const n=5,count=Math.min(10,3+Math.floor(level/3)),locations=new Set();while(locations.size<count)locations.add(rand(n*n));let opened=0,over=false;
      const grid=document.createElement("div");grid.className="mine-grid";area.appendChild(grid);
      for(let i=0;i<n*n;i++){const b=button("?",()=>{if(over||b.classList.contains("revealed"))return;b.classList.add("revealed");if(locations.has(i)){b.textContent="💣";over=true;say("Boom! You hit a mine. Restart to try again.");return;}let around=0;for(const j of locations)if(Math.abs(Math.floor(j/n)-Math.floor(i/n))<=1&&Math.abs(j%n-i%n)<=1)around++;b.textContent=around||"✓";opened++;say("Safe tiles: "+opened);if(opened===n*n-count){over=true;say("You found every safe tile! You win.");}});b.className="mine-cell";grid.appendChild(b);}
      say("Find the safe squares. There are "+count+" mines.");
    }
    function maze(){
      const n=9,wall=Array.from({length:n},()=>Array(n).fill(false));
      for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(r>0&&c<n-1&&!(r===n-2)&&Math.random()<(0.12+level*.012))wall[r][c]=true;
      for(let c=0;c<n;c++)wall[n-2][c]=false;for(let r=0;r<n;r++)wall[r][n-2]=false;
      let px=0,py=n-2;const board=document.createElement("div");board.className="maze-board";board.style.gridTemplateColumns="repeat("+n+",1fr)";area.appendChild(board);
      function draw(){board.innerHTML="";for(let r=0;r<n;r++)for(let c=0;c<n;c++){const d=document.createElement("div");d.className="maze-cell"+(wall[r][c]?" wall":"")+(r===py&&c===px?" player":"")+(r===0&&c===n-2?" exit":"");board.appendChild(d);}}
      function move(dx,dy){const x=px+dx,y=py+dy;if(x<0||y<0||x>=n||y>=n||wall[y][x])return;px=x;py=y;draw();if(px===n-2&&py===0)say("You escaped the maze!");}
      const key=e=>{const m={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};if(m[e.key]){e.preventDefault();move(...m[e.key]);}};
      window.addEventListener("keydown",key);cleanups.push(()=>window.removeEventListener("keydown",key));
      answerRow(["↑","↓","←","→"],v=>{const m={"↑":[0,-1],"↓":[0,1],"←":[-1,0],"→":[1,0]};move(...m[v]);});
      draw();say("Reach the green exit using arrow keys or the buttons.");
    }
    run();
  }
  function close(){cleanup();modal.hidden=true;document.body.style.overflow="";}
  $("modalClose").addEventListener("click",close);
  modal.addEventListener("click",e=>{if(e.target===modal)close();});
  window.addEventListener("keydown",e=>{if(e.key==="Escape"&&!modal.hidden)close();});
  render();
})();