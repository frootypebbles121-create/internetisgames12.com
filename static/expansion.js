(()=>{
 const $=id=>document.getElementById(id), read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}}, write=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
 const profile=read("iig12_hub_profile",{}), getCoins=()=>Number(read("iig12_coins",0))||0;
 function setCoins(n){write("iig12_coins",Math.max(0,n));if($("coinBalance"))$("coinBalance").textContent=Math.max(0,n)}
 setCoins(getCoins());
 // Reward shop: cosmetics are virtual and never require payment.
 const items=[{id:"frame",name:"Neon avatar frame",price:40,emoji:"💠"},{id:"title",name:"Elite player title",price:75,emoji:"👑"},{id:"trail",name:"Crimson profile glow",price:100,emoji:"🔥"},{id:"theme",name:"Violet profile theme",price:60,emoji:"🟣"}];
 let owned=read("iig12_owned_cosmetics",[]);
 function drawShop(){if(!$("rewardShop"))return;$("rewardShop").innerHTML=items.map(x=>'<div class="shop-item"><span>'+x.emoji+' '+x.name+'</span><b>'+x.price+' 🪙</b><button class="hub-button" data-buy="'+x.id+'" '+(owned.includes(x.id)?"disabled":"")+'>'+(owned.includes(x.id)?"Owned":"Buy")+'</button></div>').join("")}
 $("rewardShop")?.addEventListener("click",e=>{const b=e.target.closest("[data-buy]");if(!b)return;const item=items.find(x=>x.id===b.dataset.buy);if(!item||owned.includes(item.id))return;if(getCoins()<item.price){$("shopStatus").textContent="Not enough coins yet. Complete daily quests.";return}setCoins(getCoins()-item.price);owned.push(item.id);write("iig12_owned_cosmetics",owned);drawShop();$("shopStatus").textContent="Purchased "+item.name+"!"});
 drawShop();
 // Ranked divisions based on XP.
 const xp=Math.max(0,Number(profile.xp)||0), ranks=[["BRONZE III",0],["BRONZE II",100],["BRONZE I",200],["SILVER III",400],["SILVER II",600],["SILVER I",800],["GOLD III",1100],["GOLD II",1400],["GOLD I",1700],["PLATINUM",2200],["DIAMOND",3000],["CHAMPION",4000]];
 let idx=0;for(let i=0;i<ranks.length;i++)if(xp>=ranks[i][1])idx=i;
 if($("rankDisplay")){$("rankDisplay").textContent=ranks[idx][0];const next=ranks[idx+1];const pct=next?Math.min(100,((xp-ranks[idx][1])/(next[1]-ranks[idx][1]))*100):100;$("rankProgress").style.width=pct+"%";$("rankDetails").textContent=xp+" XP · "+(next?(next[1]-xp)+" XP to "+next[0]:"Top division reached");}
 // Mini-game concept creator, saved in account cloud-sync local storage.
 let projects=read("iig12_projects",[]);
 function drawProjects(){if(!$("projectList"))return;$("projectList").innerHTML=projects.map((p,i)=>'<div class="social-entry"><span style="color:'+p.color+'">■</span><b>'+safe(p.name)+'</b><small>'+safe(p.rules)+'</small><button class="hub-button" data-delete-project="'+i+'">Delete</button></div>').join("")||'<p class="tool-feedback">No saved projects yet.</p>'}
 function safe(s){return String(s||"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
 $("saveProject")?.addEventListener("click",()=>{const name=$("projectName").value.trim(),rules=$("projectRules").value.trim();if(!name||!rules){$("projectList").textContent="Add a project name and game rules first.";return}projects.unshift({name,rules,color:$("projectColor").value});projects=projects.slice(0,20);write("iig12_projects",projects);$("projectName").value="";$("projectRules").value="";drawProjects()});
 $("projectList")?.addEventListener("click",e=>{const b=e.target.closest("[data-delete-project]");if(!b)return;projects.splice(Number(b.dataset.deleteProject),1);write("iig12_projects",projects);drawProjects()});drawProjects();
 // Account-backed friends and private friend-to-friend chat.
 async function api(url,options={}){const r=await fetch(url,{credentials:"same-origin",headers:{"Content-Type":"application/json",...(options.headers||{})},...options});const data=await r.json().catch(()=>({}));if(!r.ok)throw Error(data.error||"Request failed");return data}
 async function loadFriends(){if(!$("friendList"))return;try{const data=await api("/api/friends");$("friendList").innerHTML=data.friends.map(f=>'<div class="social-entry"><b>'+safe(f.username)+'</b><small>'+safe(f.status)+(f.incoming?" · incoming request":"")+'</small>'+(f.incoming?'<button class="hub-button" data-accept="'+safe(f.username)+'">Accept</button>':f.status==="accepted"?'<button class="hub-button" data-chat="'+safe(f.username)+'">Chat</button>':"")+'</div>').join("")||'<p class="tool-feedback">No friends yet.</p>';$("friendStatus").textContent="Friends loaded."}catch(e){$("friendStatus").textContent=e.message+" — log in to use community features."}}
 $("addFriend")?.addEventListener("click",async()=>{try{const data=await api("/api/friends",{method:"POST",body:JSON.stringify({username:$("friendUsername").value.trim()})});$("friendStatus").textContent=data.status==="accepted"?"Friend added!":"Friend request sent.";loadFriends()}catch(e){$("friendStatus").textContent=e.message}});
 $("friendList")?.addEventListener("click",async e=>{const accept=e.target.closest("[data-accept]"),chat=e.target.closest("[data-chat]");try{if(accept){await api("/api/friends/accept",{method:"POST",body:JSON.stringify({username:accept.dataset.accept})});loadFriends()}if(chat){$("chatWith").value=chat.dataset.chat;loadChat()}}catch(err){$("friendStatus").textContent=err.message}});
 async function loadChat(){const name=$("chatWith").value.trim();if(!name)return;try{const data=await api("/api/chat?with="+encodeURIComponent(name));$("chatMessages").innerHTML=data.messages.map(m=>'<p><b>'+safe(m.sender)+':</b> '+safe(m.message)+' <small>'+safe(m.created_at)+'</small></p>').join("")||'<p class="tool-feedback">No messages yet.</p>'}catch(e){$("chatMessages").textContent=e.message}}
 $("sendChat")?.addEventListener("click",async()=>{try{await api("/api/chat",{method:"POST",body:JSON.stringify({with:$("chatWith").value.trim(),message:$("chatMessage").value.trim()})});$("chatMessage").value="";loadChat()}catch(e){$("friendStatus").textContent=e.message}});
 $("chatWith")?.addEventListener("change",loadChat);loadFriends();
 // Weekly score board. Best submitted score is retained per account.
 $("submitTournament")?.addEventListener("click",async()=>{try{const data=await api("/api/tournament-score",{method:"POST",body:JSON.stringify({event:"weekly_arcade",score:$("tournamentScore").value})});$("tournamentStatus").textContent="Score submitted!";$("tournamentBoard").innerHTML=data.leaderboard.map((p,i)=>'<div class="social-entry"><b>#'+(i+1)+' '+safe(p.username)+'</b><small>'+p.score+' points</small></div>').join("")}catch(e){$("tournamentStatus").textContent=e.message}});
 // Persistent accent theme.
 const accent=localStorage.getItem("iig12_theme")||"#d93655";
 function setTheme(color){document.documentElement.style.setProperty("--red",color);document.documentElement.style.setProperty("--accent",color);localStorage.setItem("iig12_theme",color)}
 setTheme(accent);document.querySelectorAll("[data-theme]").forEach(b=>b.addEventListener("click",()=>setTheme(b.dataset.theme)));
 // Keyboard and gamepad input tester; gamepad polling starts only while page is open.
 const tester=$("controllerTest");if(tester){window.addEventListener("keydown",e=>{if(!e.repeat){tester.textContent="Keyboard: "+e.key;}});window.addEventListener("gamepadconnected",e=>{tester.textContent="Controller connected: "+e.gamepad.id.slice(0,55)});function poll(){const pads=navigator.getGamepads?.()||[];for(const pad of pads){if(pad){const pressed=pad.buttons.findIndex(b=>b.pressed);if(pressed>=0){tester.textContent="Controller: Button "+(pressed+1);break}}}requestAnimationFrame(poll)}if(navigator.getGamepads)requestAnimationFrame(poll)}
 // Daily quest completions also award coins. XP itself is handled by the quest board.
 document.querySelectorAll("input[data-quest]").forEach(box=>box.addEventListener("change",()=>{if(box.checked){setCoins(getCoins()+5)}}));
 // Claim-practice button grants modest, capped daily rewards.
 $("practiceXp")?.addEventListener("click",()=>{const key="iig12_practice_claim_"+new Date().toISOString().slice(0,10);if(localStorage.getItem(key))return;localStorage.setItem(key,"1");setCoins(getCoins()+5)});

 // Gaming setup planner: saved locally per game/platform and exportable as text.
 const setupKey="iig12_setup_plans";
 let setupPlans=read(setupKey,{});
 const setupGame=$("setupGame"), setupPlatform=$("setupPlatform");
 function setupId(){return (setupGame?.value||"General setup")+"::"+(setupPlatform?.value||"PlayStation")}
 function currentSetup(){return setupPlans[setupId()]||[]}
 function saveSetup(){setupPlans[setupId()]=currentSetup();write(setupKey,setupPlans)}
 function drawSetup(){
   if(!$("setupList"))return;
   const items=currentSetup();
   $("setupList").innerHTML=items.map((item,i)=>'<label class="setup-entry"><input type="checkbox" data-setup-done="'+i+'" '+(item.done?"checked":"")+'><span class="'+(item.done?"is-done":"")+'">'+safe(item.name)+'</span><button type="button" class="hub-button" data-setup-delete="'+i+'">Remove</button></label>').join("")||'<p class="tool-feedback">No gear added yet. Start your checklist above.</p>';
 }
 $("setupAdd")?.addEventListener("click",()=>{
   const name=$("setupItem").value.trim();if(!name){$("setupStatus").textContent="Type an item first.";return}
   const items=currentSetup();if(items.length>=40){$("setupStatus").textContent="This list is full (40 items).";return}
   items.push({name,done:false});saveSetup();$("setupItem").value="";drawSetup();$("setupStatus").textContent="Item added and saved.";
 });
 $("setupItem")?.addEventListener("keydown",e=>{if(e.key==="Enter")$("setupAdd").click()});
 $("setupList")?.addEventListener("change",e=>{
   const box=e.target.closest("[data-setup-done]");if(!box)return;
   const items=currentSetup(),i=Number(box.dataset.setupDone);if(items[i])items[i].done=box.checked;saveSetup();drawSetup();
 });
 $("setupList")?.addEventListener("click",e=>{
   const b=e.target.closest("[data-setup-delete]");if(!b)return;
   const items=currentSetup();items.splice(Number(b.dataset.setupDelete),1);saveSetup();drawSetup();
 });
 [setupGame,setupPlatform].forEach(el=>el?.addEventListener("change",drawSetup));
 $("setupClear")?.addEventListener("click",()=>{setupPlans[setupId()]=[];write(setupKey,setupPlans);drawSetup();$("setupStatus").textContent="Current checklist cleared."});
 $("setupCopy")?.addEventListener("click",async()=>{
   const list=currentSetup(),textOut="Gaming setup — "+setupGame.value+" / "+setupPlatform.value+"\n"+list.map(x=>(x.done?"[x] ":"[ ] ")+x.name).join("\n");
   try{await navigator.clipboard.writeText(textOut);$("setupStatus").textContent="Checklist copied."}
   catch{$("setupStatus").textContent="Copy isn't available in this browser. You can still view your checklist here."}
 });
 drawSetup();
})();
