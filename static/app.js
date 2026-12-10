(() => {
 const search=document.getElementById("gameSearch"), filters=document.getElementById("filters");
 const cards=[...document.querySelectorAll(".game-card")], empty=document.getElementById("noResults"), note=document.getElementById("resultsNote");
 if(!search||!filters)return; let category="all";
 function update(){const q=search.value.trim().toLowerCase();let n=0;cards.forEach(card=>{const ok=(card.dataset.name+" "+card.textContent).toLowerCase().includes(q)&&(category==="all"||card.dataset.category===category);card.hidden=!ok;if(ok)n++;});empty.hidden=n!==0;note.textContent="Showing "+n+" of "+cards.length+" games";}
 search.addEventListener("input",update);
 filters.addEventListener("click",e=>{const b=e.target.closest("button[data-category]");if(!b)return;category=b.dataset.category;filters.querySelectorAll(".filter").forEach(x=>x.classList.toggle("active",x===b));update();});
 update();
})();