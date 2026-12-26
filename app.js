/* ---------- helpers ---------- */
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const biz=id=>all("businesses").find(b=>b.id===id);
const param=k=>new URLSearchParams(location.search).get(k);
const vals=f=>Object.fromEntries([...new FormData(f)].map(([k,v])=>[k,typeof v==="string"?v.trim():v]));
const FAIL=`<p class="error" role="alert">That could not be saved. ${CLOUD?"Check your connection and try again.":"Your browser may be in private mode or out of space."}</p>`;
const opts=(list,sel)=>list.map(x=>{const[v,t]=Array.isArray(x)?x:[x,x];return `<option value="${esc(v)}"${v===sel?" selected":""}>${esc(t)}</option>`}).join("");
const plural=(n,w)=>`${n} ${w}${n===1?"":"s"}`;

/* ---------- who is using this browser ---------- */
if(!CLOUD)(mine.helps||[]).forEach(h=>h.id=h.id||uid());
const sentHelps=()=>(mine.helps||[]).filter(h=>!CLOUD||h.user_id===user?.id);
const ROLES={owner:["owners.html","Business owner"],student:["students.html","Student"],neighbor:["neighbors.html","Neighbor"]};
const isPublic=b=>!!b&&(!b.status||b.status==="approved");
const isMine=id=>(mine.businesses||[]).some(b=>b.id===id);
const has=r=>r==="owner"?!!(mine.businesses||[]).length:!!mine.me[r];
const myRoles=()=>Object.keys(ROLES).filter(has);
const helperRole=()=>["student","neighbor"].find(has);

/* ---------- form pieces ---------- */
const fld=(id,name,label,attrs="",val="",hint="")=>`<div class="field"><label for="${id}">${label}</label>${hint?`<span class="hint" id="${id}-h">${hint}</span>`:""}<input id="${id}" name="${name}" value="${esc(val)}"${hint?` aria-describedby="${id}-h"`:""} ${attrs}></div>`;
const txt=(id,name,label,attrs="",val="",hint="")=>`<div class="field"><label for="${id}">${label}</label>${hint?`<span class="hint" id="${id}-h">${hint}</span>`:""}<textarea id="${id}" name="${name}"${hint?` aria-describedby="${id}-h"`:""} ${attrs}>${esc(val)}</textarea></div>`;
const sel=(id,name,label,list,val)=>`<div class="field"><label for="${id}">${label}</label><select id="${id}" name="${name}">${opts(list,val)}</select></div>`;
const checks=(name,legend,list,on=[])=>`<fieldset class="field"><legend>${legend}</legend><div class="picks">${list.map(x=>{const[v,t]=Array.isArray(x)?x:[x,x];return `<label><input type="checkbox" name="${name}" value="${esc(v)}"${on.includes(v)?" checked":""}><span>${esc(t)}</span></label>`}).join("")}</div></fieldset>`;
const err=t=>`<p class="error" role="alert">${t}</p>`;
const ok=t=>`<p class="done" role="status">${t}</p>`;
async function readPhoto(file){
  if(!file||!file.size)return "";
  const im=await createImageBitmap(file),k=Math.min(1,1000/Math.max(im.width,im.height)),c=document.createElement("canvas");
  c.width=im.width*k;c.height=im.height*k;c.getContext("2d").drawImage(im,0,0,c.width,c.height);
  return c.toDataURL("image/jpeg",.78);
}
const BADPHOTO=err("That photo could not be opened. Try a JPG or PNG.");

/* ---------- storefront drawings ---------- */
const ITEMS={
  bread:'<path d="M12 44c0-16 10-22 24-22s24 6 24 22z" fill="#C98A3C"/><path d="M25 27l5 12M36 25l4 13M47 27l3 11" stroke="#F3DDB3" stroke-width="3" stroke-linecap="round"/>',
  wheel:'<g fill="none" stroke="#242D3E" stroke-width="3"><circle cx="36" cy="26" r="18"/><path d="M36 8v36M18 26h36M23 13l26 26M49 13L23 39" stroke-width="1.4"/></g><circle cx="36" cy="26" r="4" fill="#B07D1E"/>',
  plant:'<path d="M36 34C22 32 18 20 20 10c10 2 17 10 16 24zM36 34c0-14 7-22 18-23 1 11-5 21-18 23zM36 34c-5-10-4-20 0-28 5 8 5 18 0 28z" fill="#3F6243"/><path d="M26 32h20l-3 12H29z" fill="#C06A45"/>',
  shirt:'<path d="M26 8l-14 8 5 10 6-3v21h26V23l6 3 5-10-14-8c-4 6-16 6-20 0z" fill="#5F7F86"/><path d="M36 14v28" stroke="#F7F3ED" stroke-width="2" stroke-dasharray="3 4"/>',
  kettle:'<path d="M20 44c-4-10 0-24 16-24s20 14 16 24z" fill="#A3452F"/><path d="M52 32l11-9" stroke="#A3452F" stroke-width="6" stroke-linecap="round"/><path d="M24 22c0-18 24-18 24 0" fill="none" stroke="#242D3E" stroke-width="3"/><circle cx="36" cy="18" r="3" fill="#242D3E"/>',
  vase:'<path d="M30 8h12l-2 8c10 6 12 20 3 28H29c-9-8-7-22 3-28z" fill="#B07D1E"/><path d="M23 29c8 4 18 4 26 0" stroke="#F7F3ED" stroke-width="3" fill="none"/>',
  box:'<path d="M16 20h40v24H16z" fill="#C98A3C"/><path d="M36 20v24M16 28h40" stroke="#F7F3ED" stroke-width="3"/><path d="M36 20c-12 0-12-12-4-10 3 1 4 6 4 10zm0 0c12 0 12-12 4-10-3 1-4 6-4 10z" fill="#A3452F"/>'
};
function shopSvg(b){
  const roof={step:'<path d="M20 60V34h34V18h92v16h34v26z"/>',gable:'<path d="M20 60V46l80-36 80 36v14z"/>',flat:'<path d="M20 60V26h160v34z"/>'}[b.roof]||'';
  const cornice=b.roof==="flat"?'<path d="M14 20h172v9H14z" fill="#242D3E" opacity=".85"/>':b.roof==="step"?'<path d="M50 14h100v7H50z" fill="#242D3E" opacity=".85"/>':'<circle cx="100" cy="37" r="9" fill="#F7F3ED"/>';
  let aw="";for(let i=0;i<8;i++){const x=24+i*19;aw+=`<path d="M${x} 92h19v22a9.5 9.5 0 0 1-19 0z" fill="${i%2?(b.awning==="#F7F3ED"?"#F7F3ED":"#EBE3D5"):b.awning==="#F7F3ED"?"#242D3E":esc(b.awning)}"/>`}
  const words=b.name.length>26?b.name.slice(0,25)+"…":b.name,fs=Math.min(14,250/words.length);
  return `<svg viewBox="0 0 200 224" aria-hidden="true"><g fill="${esc(b.wall)}">${roof}<path d="M20 59h160v165H20z"/></g>${cornice}
  <path d="M24 62h152v24H24z" fill="#242D3E"/><text x="100" y="79" text-anchor="middle" fill="#F7F3ED" font-family="Outfit,sans-serif" font-weight="600" font-size="${fs}">${esc(words)}</text>
  <path d="M34 112h84v76H34z" fill="#F7F3ED"/><path d="M34 112h84v76H34z" fill="none" stroke="#242D3E" stroke-width="4"/>
  <g transform="translate(40 138)" >${ITEMS[b.item]||ITEMS.box}</g><path d="M34 182h84v6H34z" fill="#242D3E"/>
  <path d="M132 112h36v112h-36z" fill="#242D3E"/><path d="M138 128h24v46h-24z" fill="#D5AC56" opacity=".85"/><circle cx="139" cy="190" r="2.5" fill="#D5AC56"/>
  ${aw}<path d="M20 218h112v6H20z" fill="#242D3E" opacity=".25"/></svg>`;
}
const pic=b=>b.photo?`<img src="${esc(b.photo)}" alt="${esc(b.name)}">`:shopSvg(b);
const card=b=>`<a class="card" href="business.html?id=${esc(b.id)}"><div class="art${b.photo?" photo":""}">${pic(b)}</div><h3>${esc(b.name)}</h3><p class="muted">${esc(b.cat)}, run by ${esc(b.owner)}</p></a>`;

/* ---------- offers ---------- */
const DAY=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
const clock=t=>{let[h,m]=t.split(":").map(Number);return `${h%12||12}${m?":"+String(m).padStart(2,"0"):""} ${h<12?"am":"pm"}`};
const mins=t=>{const[h,m]=t.split(":");return h*60+ +m};
const now=()=>{const d=new Date();return{day:d.getDay(),min:d.getHours()*60+d.getMinutes()}};
const isLive=o=>{const n=now();return o.days.includes(n.day)&&n.min>=mins(o.start)&&n.min<mins(o.end)};
const until=o=>{if(isLive(o))return -1;const n=now();for(let i=0;i<8;i++){const d=(n.day+i)%7;if(o.days.includes(d)&&(i||n.min<mins(o.start)))return i*1440+mins(o.start)-n.min}return 1e9};
function whenText(o){
  if(isLive(o))return `On now until ${clock(o.end)}`;
  const n=now(),i=Math.floor((until(o)+n.min)/1440),d=(n.day+i)%7;
  return `Next: ${i===0?"today":i===1?"tomorrow":DAY[d]}, ${clock(o.start)} to ${clock(o.end)}`;
}
const checkUrl=o=>new URL("checkin.html?offer="+encodeURIComponent(o.id),location.href).href;
const offerCard=o=>{const b=biz(o.biz);return b?`<article class="offer"><div><p class="when${isLive(o)?" live":""}">${whenText(o)}</p><h3>${esc(o.title)}</h3><p>${esc(o.detail)}</p>
  <p class="small" style="margin-top:14px"><a href="business.html?id=${esc(b.id)}">${esc(b.name)}</a><br><span class="muted">${[...o.days].sort().map(d=>DAY[d]).join(", ")}</span></p></div>
  <div class="qr">${qrSvg(checkUrl(o))}<a href="checkin.html?offer=${esc(o.id)}">Check in</a></div></article>`:""};
const publicOffers=()=>sortedOffers().filter(o=>isPublic(biz(o.biz)));
const sortedOffers=()=>all("offers").filter(o=>biz(o.biz)).sort((a,b)=>until(a)-until(b));

/* ---------- requests for help ---------- */
const publicReqs=()=>openReqs().filter(r=>isPublic(biz(r.biz)));
const openReqs=()=>all("requests").filter(r=>!r.done&&biz(r.biz));
const myHelp=id=>sentHelps().find(h=>h.req===id);
function reqRow(r){
  const b=biz(r.biz);if(!b)return"";
  const n=CLOUD?helpCounts[r.id]||0:all("helps").filter(h=>h.req===r.id).length,h=myHelp(r.id);
  const act=isMine(b.id)?'<a class="btn line sm" href="owners.html#help">Manage</a>'
    :h?`<a class="btn line sm" href="${ROLES[h.role]?.[0]||"join.html"}">You offered to help</a>`
    :'<button class="btn line sm" data-help aria-expanded="false">I can help</button>';
  return `<article class="req" id="req-${esc(r.id)}" data-id="${esc(r.id)}"><div><h3>${esc(r.title)}</h3><p class="body">${esc(r.body)}</p>
  <p class="meta"><a href="business.html?id=${esc(b.id)}">${esc(b.name)}</a> &nbsp;·&nbsp; ${esc(r.skill)} &nbsp;·&nbsp; ${esc(r.time)}${n?` &nbsp;·&nbsp; ${n===1?"1 person":n+" people"} offered to help`:""}</p></div>${act}</article>`;
}
document.addEventListener("click",ev=>{
  const btn=ev.target.closest("[data-help]");if(!btn)return;
  const row=btn.closest(".req"),k=row.dataset.id,open=$("form,.askjoin",row);
  if(open){open.remove();btn.textContent="I can help";btn.setAttribute("aria-expanded","false");return}
  btn.textContent="Close";btn.setAttribute("aria-expanded","true");
  const role=helperRole();
  if(!role){
    row.insertAdjacentHTML("beforeend",`<div class="askjoin panel stack" style="grid-column:1/-1"><p><strong>Sign up first, so the owner knows who you are.</strong> It takes about a minute.</p><div class="btns"><a class="btn sm" href="students.html?next=${esc(k)}#signup">I'm a student</a><a class="btn line sm" href="neighbors.html?next=${esc(k)}#signup">I'm a neighbor</a></div>${CLOUD&&!user?`<p class="small">Already have an account? <a href="${loginLink("board.html#req-"+k)}">Log in</a></p>`:""}</div>`);
    $(".askjoin a",row).focus();return}
  const f=document.createElement("form"),me=mine.me[role];
  f.innerHTML=`<p>Offering to help as <strong>${esc(me.name)}</strong>, ${role}</p>${txt("m"+k,"note","Note to the owner",'required maxlength="500" placeholder="When you\'re free, or something you\'ve made before"')}<div><button class="btn">Send offer to help</button></div>`;
  f.onsubmit=async e=>{e.preventDefault();
    if(!await add("helps",{id:uid(),req:k,name:me.name,role,skills:me.skills,note:vals(f).note,status:"waiting"})){f.insertAdjacentHTML("beforeend",FAIL);return}
    row.outerHTML=reqRow(all("requests").find(r=>r.id===k));
    $("#req-"+k).insertAdjacentHTML("beforeend",ok(`Sent. You can follow it in <a href="${ROLES[role][0]}">your space</a>.`))};
  row.append(f);$("textarea",f).focus();
});

/* ---------- header + footer ---------- */
const page=document.body.dataset.page;
const NAV=[["businesses","Businesses"],["offers","Offers"],["board","Community board"],["owners","For owners"],["students","For students"],["neighbors","For neighbors"]];
const links=c=>NAV.map(([p,t])=>`<a href="${p}.html"${c&&p===page?' aria-current="page"':""}>${t}</a>`).join("");
const joinLink=()=>{const r=myRoles(),n=isAdmin?all("businesses").filter(b=>b.status==="pending").length:0,out=(isAdmin?`<a href="review.html">Review${n?` (${n})`:""}</a>`:"")+(CLOUD?'<a href="#" id="logout">Log out</a>':"");return r.length?`<a class="btn sm" href="${r.length>1?"join.html":ROLES[r[0]][0]}">${r.length>1?"My spaces":"My space"}</a>${out}`:user?`<a class="btn sm" href="join.html">Choose how to join</a>${out}`:`${CLOUD?'<a href="login.html">Log in</a>':""}<a class="btn sm" href="join.html">Sign up</a>`};
document.body.insertAdjacentHTML("afterbegin",`<a class="skip" href="#main">Skip to content</a>
${CLOUD?"":'<div class="preview"><div class="wrap"><p>Early preview: the businesses, reviews and results here are made-up samples.</p></div></div>'}
<header class="top"><div class="wrap"><a class="logo" href="index.html"><img src="assets/logo-light.png" width="1100" height="189" alt="vocal4local home"></a>
<button class="btn line sm menu" aria-expanded="false" aria-controls="nav">Menu</button><nav id="nav" aria-label="Main">${links(true)}<span id="acct"></span></nav></div></header>`);
$(".menu").onclick=e=>{const o=$("#nav").classList.toggle("open");e.currentTarget.setAttribute("aria-expanded",o)};
document.body.insertAdjacentHTML("beforeend",`<footer><div class="wrap"><div><img src="assets/logo-dark.png" width="1100" height="189" alt="vocal4local"><p class="small">Small businesses, students and neighbors, growing together.</p></div><nav aria-label="Footer">${links()}</nav></div></footer>`);

/* ---------- pages ---------- */
const PAGES={
  index(){
    const list=all("businesses").filter(isPublic).slice(0,6);
    while(list.length<6)list.push({...SEED.businesses[list.length],name:"Your shop here",item:"box",spot:true});
    const say=$("#say"),shops=$("#shops");
    shops.innerHTML=list.map((b,i)=>`<button class="shop" data-i="${i}" aria-label="${b.spot?"An open spot on the street":`Hear from ${esc(b.owner)} at ${esc(b.name)}`}">${shopSvg(b)}</button>`).join("");
    const pick=i=>{const b=list[i];
      $$(".shop").forEach((s,j)=>s.setAttribute("aria-pressed",j===i));
      say.innerHTML=b.spot?`<q>This spot on the street is open.</q><p>Own a local business? <a href="owners.html#signup">Add it here</a></p>`:`<q>“${esc(b.line||(b.story.length>110?b.story.slice(0,110)+"…":b.story))}”</q><p>${esc(b.owner)}, ${esc(b.name)}. <a href="business.html?id=${b.id}">Read the story</a></p>`;
      const w=shops.clientWidth,cell=w/6,sw=Math.min(440,w),flip=i*cell+cell/2+sw>w;
      say.classList.toggle("flip",flip);
      say.style.setProperty("--x",(flip?Math.max(0,(i+.5)*cell-sw):(i+.5)*cell)+"px")};
    let cur=list[1].spot?0:1;pick(cur);
    shops.onclick=e=>{const s=e.target.closest(".shop");if(s)pick(cur=+s.dataset.i)};
    addEventListener("resize",()=>pick(cur));
    $("#reqs").innerHTML=publicReqs().slice(0,3).map(reqRow).join("")||'<p class="empty">No requests right now. Check back soon.</p>';
    $("#offers").innerHTML=publicOffers().slice(0,2).map(offerCard).join("")||'<p class="muted">No offers right now. Check back soon.</p>';
  },
  businesses(){
    const q=$("#q"),c=$("#cats");
    c.innerHTML=["All",...CATS].map((x,i)=>`<label><input type="radio" name="cat" value="${x}"${i?"":" checked"}><span>${x}</span></label>`).join("");
    const draw=()=>{const s=q.value.toLowerCase().trim(),cat=$("input:checked",c).value;
      const r=all("businesses").filter(isPublic).filter(b=>(cat==="All"||b.cat===cat)&&[b.name,b.owner,b.cat,b.story,...b.products.flat()].join(" ").toLowerCase().includes(s));
      $("#list").innerHTML=r.map(card).join("");
      const none=$("#none");none.hidden=!!r.length;if(!all("businesses").some(isPublic))none.innerHTML='No businesses yet. <a href="owners.html#signup">Be the first to add yours</a>'};
    q.oninput=draw;c.onchange=draw;draw();
  },
  business(){
    const b=biz(param("id")),m=$("#main");
    if(!b){m.innerHTML='<div class="wrap page-head"><h1>We can\'t find that business</h1><p>It may have been added in a different browser. <a href="businesses.html">See all businesses</a></p></div>';return}
    document.title=b.name+" | Vocal4Local";
    const posts=[...all("posts").filter(p=>p.biz===b.id),...b.posts.map(p=>({type:p[0],title:p[1]}))];
    const off=sortedOffers().filter(o=>o.biz===b.id),req=openReqs().filter(r=>r.biz===b.id);
    m.innerHTML=`${isPublic(b)?"":`<div class="preview"><div class="wrap"><p>${isMine(b.id)?"Only you and our reviewers can see this page until it's approved.":"This shop isn't public. You can see it because you're a reviewer."}</p></div></div>`}<div style="border-bottom:10px solid var(--navy)"><div class="wrap profile"><div class="txt stack"><h1>${esc(b.name)}</h1><p style="font-size:1.12rem">${esc(b.cat)}, run by ${esc(b.owner)}</p>
      <dl class="facts"><dt>Hours</dt><dd>${esc(b.hours||"Ask the owner")}</dd></dl>
      <div class="btns" style="margin-top:24px">${isMine(b.id)?'<a class="btn" href="owners.html">Manage this page</a>':'<a class="btn" href="#comments">Leave a comment</a>'}${req.length?'<a class="btn line" href="#help">See how to help</a>':""}</div></div>
      <div class="pic${b.photo?" photo":""}">${pic(b)}</div></div></div>
      <section class="section"><div class="wrap cols"><div class="stack"><h2>${esc(b.owner)}'s story</h2><p style="font-size:1.1rem">${esc(b.story)}</p>${b.line?`<div class="quote" style="margin-top:32px">“${esc(b.line)}”</div>`:""}</div>
      ${b.products.length?`<div><h2 style="margin-bottom:12px">What they sell</h2><ul class="items">${b.products.map(p=>`<li><strong>${esc(p[0])}</strong><span>${esc(p[1])}</span><span>${esc(p[2])}</span></li>`).join("")}</ul></div>`:""}</div></section>
      ${off.length?`<section class="wrap" style="padding-bottom:72px"><h2 style="margin-bottom:24px">Offers</h2><div class="offers">${off.map(offerCard).join("")}</div></section>`:""}
      ${posts.length?`<section class="wrap" style="padding-bottom:72px"><h2 style="margin-bottom:24px">Posts and flyers</h2><div class="posts">${posts.map(p=>`<div class="post"><span>${esc(p.type)}</span>${p.photo?`<img src="${esc(p.photo)}" alt="">`:""}<div><strong>${esc(p.title)}</strong>${p.text?`<p style="margin-top:8px">${esc(p.text)}</p>`:""}</div></div>`).join("")}</div></section>`:""}
      ${req.length?`<section class="wrap" id="help" style="padding-bottom:72px"><h2 style="margin-bottom:24px">${esc(b.name)} could use a hand</h2>${req.map(reqRow).join("")}</section>`:""}
      <section class="wrap cols" id="comments" style="padding-bottom:92px"><div><h2 style="margin-bottom:24px">Community comments</h2><div id="clist"></div></div>
      ${isMine(b.id)&&CLOUD?"<p class=\"muted\">Comments from customers show up here.</p>":CLOUD&&!user?`<div class="panel stack"><h3>Add yours</h3><p>Log in to leave a comment.</p><div class="btns"><a class="btn sm" href="${loginLink("business.html?id="+b.id+"#comments")}">Log in</a><a class="btn line sm" href="join.html">Sign up</a></div></div>`:`<form id="cform"><h3>Add yours</h3><div class="field"><label for="cn">Your name</label><input id="cn" name="name" required maxlength="60" autocomplete="name" value="${esc((mine.me.student||mine.me.neighbor||{}).name)}"></div>
      <div class="field"><label for="cs">Rating</label><select id="cs" name="stars">${opts([["5","5 stars"],["4","4 stars"],["3","3 stars"],["2","2 stars"],["1","1 star"]])}</select></div>
      <div class="field"><label for="ct">What would you tell a friend?</label><textarea id="ct" name="text" required maxlength="600"></textarea></div><div><button class="btn">Post comment</button></div><div id="cmsg"></div></form>`}</section>`;
    const draw=()=>{const c=all("comments").filter(c=>c.biz===b.id);
      $("#clist").innerHTML=c.map(c=>{const s=Math.min(5,Math.max(1,+c.stars||5));return `<div class="comment"><p><strong>${esc(c.name)}</strong> &nbsp;<span class="stars" role="img" aria-label="${s} out of 5 stars">${"★".repeat(s)}${"☆".repeat(5-s)}</span></p><p>${esc(c.text)}</p>${CLOUD&&user&&c.user_id===user.id?`<p class="small"><a href="#" data-delc="${esc(c.id)}">Delete my comment</a></p>`:""}</div>`}).join("")||'<p class="muted">No comments yet. </p>'};
    draw();
    $("#clist").onclick=async e=>{const d=e.target.closest("[data-delc]");if(!d)return;e.preventDefault();if(confirm("Delete your comment?")){await drop("comments",d.dataset.delc)||OOPS();draw()}};
    if($("#cform"))$("#cform").onsubmit=async e=>{e.preventDefault();const f=e.target;if(await add("comments",{biz:b.id,...vals(f)})){f.reset();$("#cmsg").innerHTML='<p class="done" role="status">Comment posted.</p>';draw()}else $("#cmsg").innerHTML=FAIL};
    if(location.hash)$(location.hash)?.scrollIntoView();
  },
  offers(){
    $("#live").innerHTML=publicOffers().map(offerCard).join("")||'<p class="muted">No offers right now. Check back soon.</p>';
  },
  board(){
    const c=$("#skills");
    c.innerHTML=["All",...SKILLS].map((x,i)=>`<label><input type="radio" name="skill" value="${x}"${i?"":" checked"}><span>${x}</span></label>`).join("");
    const draw=()=>{const s=$("input:checked",c).value,r=publicReqs().filter(r=>s==="All"||r.skill===s);
      $("#reqs").innerHTML=r.map(reqRow).join("")||`<p class="empty">Nobody needs ${s==="All"?"":esc(s.toLowerCase())+" "}help right now. Check back soon.</p>`};
    c.onchange=draw;draw();
    if(location.hash.startsWith('#req-')){const r=document.getElementById(location.hash.slice(1));r?.scrollIntoView({block:'center'});$('[data-help]',r||document.createElement('i'))?.click()}
  },
  checkin(){
    const o=all("offers").find(o=>o.id===param("offer")),b=o&&biz(o.biz),m=$("#main");
    if(!b){m.innerHTML='<div class="check stack"><h1 style="font-size:2.2rem">We can\'t find that offer</h1><p>It may have ended. <a href="offers.html">See current offers</a></p></div>';return}
    m.innerHTML=`<div class="check"><h1 style="font-size:2.4rem">${esc(o.title)}</h1><p style="margin:10px 0 6px;font-size:1.12rem">at ${esc(b.name)}. ${esc(o.detail)}</p><p class="when${isLive(o)?" live":""}" style="margin-bottom:28px">${whenText(o)}</p>
    <form id="ci"><fieldset class="field"><legend>Is this your first visit?</legend><div class="picks"><label><input type="radio" name="isNew" value="1" required><span>Yes, first time</span></label><label><input type="radio" name="isNew" value="0"><span>I've been before</span></label></div></fieldset>
    <fieldset class="field"><legend>What brought you in?</legend><div class="picks">${SOURCES.map(s=>`<label><input type="radio" name="source" value="${s}" required><span>${s}</span></label>`).join("")}</div></fieldset>
    <div class="field"><label for="cin">Anything to tell the owner? (optional)</label><textarea id="cin" name="note" maxlength="400"></textarea></div><div><button class="btn">Check in</button></div></form></div>`;
    $("#ci").onsubmit=async e=>{e.preventDefault();const v=vals(e.target);
      if(!await add("checkins",{offer:o.id,isNew:v.isNew==="1",source:v.source,note:v.note})){e.target.insertAdjacentHTML("beforeend",FAIL);return}
      $(".check").innerHTML=`<div class="quote" role="status">You're checked in. ${isLive(o)?"Show this at the counter.":"This offer isn't running right now, so check the times before you go."}</div><div class="stack" style="margin-top:28px"><h1 style="font-size:2rem">${esc(o.title)}</h1><p>${esc(b.name)}. ${whenText(o)}</p><p>Your answers help ${esc(b.owner)} see what's working.</p><div class="btns"><a class="btn" href="business.html?id=${esc(b.id)}">Visit ${esc(b.name)}</a></div></div>`};
  },
  join(){
    const row=(r,t,p,go)=>`<div class="who-row"><h2 style="font-size:1.6rem">${t}</h2><p>${p}</p><a class="btn sm${has(r)?" line":""}" href="${ROLES[r][0]}${has(r)?"":"#signup"}">${has(r)?"Open my space":go}</a></div>`;
    $("#main").innerHTML=`<div class="wrap page-head"><h1>${myRoles().length?"Your spaces":"How do you want to join?"}</h1><p>Each one has its own sign-up and its own space. You can join as more than one.</p></div>
    <section class="wrap" style="padding-bottom:92px"><div class="who">
    ${row("owner","I own a business","Make a page for your shop, post updates, run offers and ask for help.","Add my business")}
    ${row("student","I'm a student","Pick projects that fit your skills, work with real owners and keep track of your hours.","Sign up as a student")}
    ${row("neighbor","I'm a neighbor","Support the places you love by lending a hand, leaving comments and catching offers.","Sign up as a neighbor")}
    </div></section>`;
  },

  /* ----- business owners: sign-up, or their own space ----- */
  owners(){
    const m=$("#main"),demo=param("demo"),adding=param("add");
    if(demo){const b=SEED.businesses.find(b=>b.id==="kettle");
      m.innerHTML=`<div class="wrap page-head"><h1>Sample results for ${esc(b.name)}</h1><p>This is what owners see after running an offer. The numbers are made up.</p></div><section class="wrap" style="padding-bottom:92px">${resultsHtml(b,true)}<div class="btns" style="margin-top:44px"><a class="btn" href="owners.html#signup">Add your business</a></div></section>`;return}
    if(!has("owner")||adding){
      m.innerHTML=landing("For business owners","You run the shop. Let the neighborhood help you tell people about it.",[["Your own page","Your story, products, hours and photos in one place. We check each shop before it goes public."],["Posts and offers","Share news and flyers, or run a discount when it's quiet."],["Extra hands","Ask for photos, flyers, captions or advice, then choose who helps."],["Simple results","See who came in, who was new and what brought them."]],bizForm(),'Not ready? <a href="owners.html?demo=1">Look at sample results</a> first.');
      if(CLOUD&&!user)needAccount();else wireBiz($("#sform"),null,()=>location.href="owners.html?welcome=1#post");jump();return}
    let b=biz(sessionStorage.v4lBiz);if(!b||!isMine(b.id))b=mine.businesses[0];
    const draw=()=>{
      const tabs=[["post","Post an update"],["offer","Offers"],["help","Get help"],["results","Results"],["page","Edit my page"]];
      let t=location.hash.slice(1);if(!tabs.some(x=>x[0]===t))t="post";
      const reqs=(mine.requests||[]).filter(r=>r.biz===b.id),waiting=(mine.helps||[]).filter(h=>h.status==="waiting"&&reqs.some(r=>r.id===h.req&&!r.done)).length;
      m.innerHTML=`<div class="wrap page-head"><h1>${esc(b.name)}</h1><p>Your owner space. <a href="business.html?id=${esc(b.id)}">See your page the way customers do</a></p>${mine.businesses.length>1?`<div style="max-width:320px;margin-top:22px">${sel("which","which","Business",mine.businesses.map(x=>[x.id,x.name]),b.id)}</div>`:""}</div>
      <section class="wrap" style="padding-bottom:92px">${reviewNotice(b)}<nav class="tabs" aria-label="Owner tools">${tabs.map(([k,n])=>`<a href="#${k}"${k===t?' aria-current="true"':""}>${n}${k==="help"&&waiting?` (${waiting} new)`:""}</a>`).join("")}</nav><div id="pane"></div></section>`;
      const w=$("#which");if(w)w.onchange=()=>{sessionStorage.v4lBiz=w.value;b=biz(w.value);draw()};
      OWNER[t](b,$("#pane"),draw);
    };
    addEventListener("hashchange",draw);draw();
  },

  students(){helperPage("student")},
  neighbors(){helperPage("neighbor")}
};

/* ---------- shared layout for the three sign-up pages ---------- */
function landing(title,intro,gets,form,foot,below=""){
  return `<div class="wrap page-head"><h1>${title}</h1><p>${intro}</p></div>
  <section class="wrap cols" style="padding-bottom:84px"><div class="panel" id="signup">${form}</div><div><ul class="gets">${gets.map(g=>`<li><h3>${g[0]}</h3><p>${g[1]}</p></li>`).join("")}</ul><p style="margin-top:24px">${foot}</p></div></section>${below}`;
}
const needAccount=()=>wireAuth($("#signup"),"create",()=>location.reload());
const jump=()=>{if(location.hash==="#signup")$("#signup")?.scrollIntoView()};

/* ---------- where a shop is in review ---------- */
const reviewNotice=b=>isPublic(b)?"":b.status==="declined"
  ?`<div class="panel stack" style="margin-bottom:36px"><h2 style="font-size:1.4rem">Your shop needs a change before it can go public</h2>${b.review_note?`<p>Our reviewer wrote: “${esc(b.review_note)}”</p>`:""}<p>Update your details in <a href="#page">Edit my page</a> and we'll look again.</p></div>`
  :`<div class="panel stack" style="margin-bottom:36px"><h2 style="font-size:1.4rem">We're reviewing your shop</h2><p>We check that every business is real. Only you and our reviewers can see your page for now. You can add posts, offers and requests today, and they'll go public when your shop is approved.</p></div>`;

/* ---------- business form (sign-up and edit) ---------- */
function bizForm(b){
  const v=b||{};
  return `<form id="sform"><h2>${b?"Edit my page":"Add your business"}</h2><div class="two">${fld("an","name","Business name",'required maxlength="50"',v.name)}${fld("ao","owner","Your first name",'required maxlength="40" autocomplete="given-name"',v.owner)}</div>
  <div class="two">${sel("ac","cat","Category",CATS,v.cat)}${fld("ah","hours","Hours",'maxlength="80" placeholder="Mon to Fri, 9 am to 5 pm"',v.hours)}</div>
  ${txt("as","story","Your story",'required maxlength="1500"',v.story,"How did you start? What are you proud of?")}
  ${fld("al","line","One sentence you'd say to a new customer",'maxlength="140"',v.line)}
  ${txt("apr","products","Products or services","",(v.products||[]).map(p=>p.filter(Boolean).join(", ")).join("\n"),"One per line: name, price, short description")}
  ${fld("ap","photo","Photo",'type="file" accept="image/*"',"",v.photo?"Leave empty to keep your current photo.":"Optional. We draw you a storefront if you skip it.")}
  ${CLOUD?fld("apf","proof","How can we check your business is real?",'required maxlength="300" placeholder="Website, Instagram or street address"',b?reviewInfo[b.id]?.proof:"","Only our reviewers see this."):""}
  <div><button class="btn">${b?"Save changes":CLOUD?"Send for review":"Create my page"}</button></div><div id="smsg"></div></form>`;
}
function wireBiz(f,b,done){
  f.onsubmit=async e=>{e.preventDefault();const v=vals(f),msg=$("#smsg");let photo;
    try{photo=await readPhoto(v.photo)}catch{msg.innerHTML=BADPHOTO;return}
    const n=(mine.businesses||[]).length,products=v.products.split("\n").map(l=>l.split(",").map(x=>x.trim())).filter(l=>l[0]).slice(0,12).map(l=>[l[0],l[1]||"",l.slice(2).join(", ")]);
    const next={name:v.name,owner:v.owner,cat:v.cat,hours:v.hours,story:v.story,line:v.line,products};
    if(b){if(!await patch("businesses",b,{...next,...(photo?{photo}:{})})){msg.innerHTML=FAIL;return}if(!await saveProof(b.id,v.proof)){msg.innerHTML=FAIL;return}if(b.status==="declined")b.status="pending"}
    else{const id=uid();if(!await add("businesses",{id,...next,photo,posts:[],wall:["#5F7F86","#A9553F","#58724F","#D5AC56","#7A4F5D"][n%5],awning:"#F7F3ED",item:"box",roof:["flat","step","gable"][n%3]})){msg.innerHTML=FAIL;return}sessionStorage.v4lBiz=id;await saveProof(id,v.proof)}
    done()};
}

/* ---------- owner space tabs ---------- */
const OOPS=()=>alert("That didn't save. Check your connection and try again.");
const two=(l,r)=>`<div class="cols"><div>${l}</div><div>${r}</div></div>`;
const OWNER={
  post(b,p,redraw){
    const list=(mine.posts||[]).filter(x=>x.biz===b.id);
    p.innerHTML=two(`<form id="f"><h2>Post an update</h2>${sel("pt","type","What are you sharing?",["News","Photo","Flyer","New product","Event"])}${fld("ph","title","Headline",'required maxlength="70" placeholder="Fresh batch every Friday"')}${txt("px","text","Details (optional)",'maxlength="300"')}${fld("pp","photo","Photo or flyer (optional)",'type="file" accept="image/*"')}<div><button class="btn">Post to my page</button></div><div id="msg"></div></form>`,
      `<h3 style="margin-bottom:14px">Your posts</h3>${list.map(x=>`<div class="entry"><strong>${esc(x.title)}</strong><p class="muted small">${esc(x.type)}, ${esc(x.date)}</p><div class="btns"><button class="btn line sm" data-del="${x.id}">Delete</button></div></div>`).join("")||'<p class="muted">Nothing posted yet. Posts show up on your public page.</p>'}`);
    $("#f").onsubmit=async e=>{e.preventDefault();const v=vals(e.target);let photo;
      try{photo=await readPhoto(v.photo)}catch{$("#msg").innerHTML=BADPHOTO;return}
      if(!await add("posts",{id:uid(),biz:b.id,...v,photo,date:new Date().toLocaleDateString()})){$("#msg").innerHTML=FAIL;return}
      redraw();$("#msg").innerHTML=isPublic(b)?ok(`Posted. <a href="business.html?id=${esc(b.id)}">See it on your page</a>`):ok("Saved. It goes public when your shop is approved.")};
    p.onclick=async e=>{const d=e.target.closest("[data-del]");if(d&&confirm("Delete this post?")){await drop("posts",d.dataset.del)||OOPS();redraw()}};
  },
  offer(b,p,redraw){
    const list=(mine.offers||[]).filter(o=>o.biz===b.id);
    p.innerHTML=two(`<form id="f"><h2>Create an offer</h2>${fld("ot","title","What is the offer?",'required maxlength="50" placeholder="Two pots for one"')}${fld("od","detail","Details",'required maxlength="140"')}${checks("days","Which days?",DAY.map((d,i)=>[String(i),d]))}<div class="two keep">${fld("os","start","Starts",'type="time" required')}${fld("oe","end","Ends",'type="time" required')}</div><div><button class="btn">Create offer and QR code</button></div><div id="msg"></div></form>`,
      `<h3 style="margin-bottom:14px">Your offers</h3>${list.map(o=>offerCard(o)+`<div class="btns" style="margin:12px 0 28px"><button class="btn line sm" data-del="${o.id}">Remove offer</button></div>`).join("")||'<p class="muted">No offers yet. A quiet weekday afternoon is a good time to try one.</p>'}`);
    $("#f").onsubmit=async e=>{e.preventDefault();const f=e.target,v=vals(f),days=new FormData(f).getAll("days").map(Number);
      if(!days.length){$("#msg").innerHTML=err("Pick at least one day.");return}
      if(v.end<=v.start){$("#msg").innerHTML=err("The end time needs to be after the start time.");return}
      if(!await add("offers",{...v,id:uid(),biz:b.id,days})){$("#msg").innerHTML=FAIL;return}
      redraw();$("#msg").innerHTML=isPublic(b)?ok("Your offer is up. Print the QR code or show it at the counter."):ok("Saved. It goes public when your shop is approved.")};
    p.onclick=async e=>{const d=e.target.closest("[data-del]");if(d&&confirm("Remove this offer? Its results will be deleted too.")){await drop("offers",d.dataset.del)||OOPS();redraw()}};
  },
  help(b,p,redraw){
    const reqs=(mine.requests||[]).filter(r=>r.biz===b.id);
    const person=h=>`<div class="comment"><p><strong>${esc(h.name)}</strong>, ${esc(String(h.role).toLowerCase())}${h.skills?.length?`<br><span class="muted small">${esc(h.skills.join(", "))}</span>`:""}</p>${h.note?`<p>${esc(h.note)}</p>`:""}${h.status==="accepted"?`<p style="margin-top:8px"><span class="tag yes">You said yes</span></p>${h.reply?`<p class="muted">You wrote: ${esc(h.reply)}</p>`:""}`:h.status==="declined"?'<p style="margin-top:8px"><span class="tag">You said no thanks</span></p>':`<form data-reply="${h.id}">${fld("y"+h.id,"reply","Your reply",'required maxlength="300" placeholder="Come by Tuesday at 3 and we can talk"')}<div class="btns"><button class="btn sm" value="accepted">Say yes</button><button class="btn line sm" value="declined" formnovalidate>No thanks</button></div></form>`}</div>`;
    p.innerHTML=two(`<form id="f"><h2>Ask for help</h2>${fld("ht","title","What do you need?",'required maxlength="80" placeholder="Photograph our new menu"')}<div class="two">${sel("hs","skill","Kind of help",SKILLS)}${fld("hti","time","How long might it take?",'required maxlength="40" placeholder="About 2 hours"')}</div>${txt("hbo","body","Tell people more",'required maxlength="500"')}<div><button class="btn">Post to the community board</button></div><div id="msg"></div></form>`,
      `<h3 style="margin-bottom:14px">Your requests</h3>${reqs.map(r=>{const hs=(mine.helps||[]).filter(h=>h.req===r.id);return `<div class="entry"><strong>${esc(r.title)}</strong> ${r.done?'<span class="tag yes">Done</span>':""}<p class="muted small" style="margin-bottom:10px">${esc(r.skill)}, ${esc(r.time)}</p>${hs.map(person).join("")||'<p>No one has offered yet.</p>'}${r.done?"":`<div class="btns"><button class="btn line sm" data-done="${r.id}">Mark as done</button></div>`}</div>`}).join("")||'<p class="muted">Nothing on the board yet. When someone offers to help, you can reply to them here.</p>'}`);
    $("#f").onsubmit=async e=>{e.preventDefault();if(!await add("requests",{id:uid(),biz:b.id,...vals(e.target)})){$("#msg").innerHTML=FAIL;return}
      redraw();$("#msg").innerHTML=isPublic(b)?ok('Posted. <a href="board.html">See it on the community board</a>'):ok("Saved. It goes public when your shop is approved.")};
    $$("[data-reply]",p).forEach(f=>f.onsubmit=async e=>{e.preventDefault();const h=mine.helps.find(h=>h.id===f.dataset.reply);await patch("helps",h,{status:e.submitter?.value||"accepted",reply:vals(f).reply})||OOPS();redraw()});
    p.onclick=async e=>{const d=e.target.closest("[data-done]");if(d){await patch("requests",mine.requests.find(r=>r.id===d.dataset.done),{done:true})||OOPS();redraw()}};
  },
  results(b,p,redraw){
    p.innerHTML=resultsHtml(b);
    const f=$("#rf");if(f)f.onsubmit=async e=>{e.preventDefault();if(await add("reflections",vals(f)))redraw();else f.insertAdjacentHTML("beforeend",FAIL)};
  },
  page(b,p,redraw){
    p.innerHTML=`<div class="formwrap">${bizForm(b)}<p style="margin-top:36px">Have a second business? <a href="owners.html?add=1#signup">Add another one</a></p></div>`;
    wireBiz($("#sform"),b,()=>{redraw();$("#smsg").innerHTML=ok("Your page is updated.")});
  }
};

/* ---------- results from QR check-ins ---------- */
const globalAll=k=>all(k);
function resultsHtml(b,demo){
  const all=k=>demo?SEED[k]:globalAll(k);
  const os=all("offers").filter(o=>o.biz===b.id),ids=os.map(o=>o.id),ch=all("checkins").filter(c=>ids.includes(c.offer)),nw=ch.filter(c=>c.isNew).length;
  if(!os.length)return '<div class="empty stack"><h2>No results yet</h2><p>Run an offer at a slow time of day, then see here whether it brought in new customers.</p><p><a href="#offer">Create an offer</a></p></div>';
  const src=SOURCES.map(s=>[s,ch.filter(c=>c.source===s).length]).sort((a,b)=>b[1]-a[1]),max=src[0][1]||1,lead=src.filter(s=>s[1]===src[0][1]);
  const notes=ch.filter(c=>c.note),refl=all("reflections").filter(r=>ids.includes(r.offer));
  const top=ch.length?two(`<p class="big">${plural(ch.length,"check-in")}, ${nw} from new customers</p>
    <p style="margin-top:14px">${lead.length===1?`Top answer to “What brought you in?” so far: ${esc(lead[0][0].toLowerCase())}.`:"No single thing stands out yet."} ${ch.length<20?"It's still a small number of visits, so treat this as a hint.":""}</p>
    <h3 style="margin-top:36px">What brought people in</h3><div class="bars">${src.map(([s,n])=>`<div class="bar" title="${esc(s)}: ${n} of ${ch.length} check-ins"><span>${esc(s)}</span><span><i style="width:calc((100% - 40px)*${n/max})"></i>${n}</span></div>`).join("")}</div>`,
    `<h3>Offer by offer</h3><div class="tablewrap"><table><thead><tr><th>Offer</th><th class="n">Check-ins</th><th class="n">New</th></tr></thead><tbody>${os.map(o=>{const c=ch.filter(c=>c.offer===o.id);return `<tr><td>${esc(o.title)}</td><td class="n">${c.length}</td><td class="n">${c.filter(x=>x.isNew).length}</td></tr>`}).join("")}</tbody></table></div>${notes.length?`<h3 style="margin:32px 0 14px">Notes from customers</h3>${notes.map(n=>`<div class="comment"><p>${esc(n.note)}</p></div>`).join("")}`:""}`)
    :'<div class="empty stack"><h2>No check-ins yet</h2><p>Results show up here once customers scan your offer\'s QR code.</p></div>';
  if(demo)return top;
  const ask=(k,l,v)=>`<fieldset class="field"><legend>${l}</legend><div class="picks">${v.map(x=>`<label><input type="radio" name="${k}" value="${x}" required><span>${x}</span></label>`).join("")}</div></fieldset>`;
  return top+`<div style="margin-top:64px">${two(`<form id="rf"><h2>Look back on an offer</h2>${sel("ro","offer","Offer",os.map(o=>[o.id,o.title]))}${ask("worth","Was it worthwhile?",["Yes","Somewhat","No"])}${ask("manage","Was it manageable to prepare and run?",["Easy","OK","Too much"])}${txt("rc","change","What would you change next time?",'maxlength="500"')}<div><button class="btn">Save my notes</button></div></form>`,
    `<h3 style="margin-bottom:16px">What you've learned so far</h3>${refl.map(r=>`<div class="comment"><p><strong>${esc(os.find(o=>o.id===r.offer).title)}</strong></p><p>Worthwhile: ${esc(r.worth)}. Running it: ${esc(r.manage)}.</p>${r.change?`<p>Next time: ${esc(r.change)}</p>`:""}</div>`).join("")||'<p class="muted">Your notes will collect here, so the next offer starts from what you learned on the last one.</p>'}`)}</div>`;
}

/* ---------- students and neighbors: sign-up, or their own space ---------- */
function helperForm(role,v={}){
  const st=role==="student",edit=!!v.name;
  return `<form id="sform"><h2>${edit?"Edit my details":st?"Student sign-up":"Neighbor sign-up"}</h2>${fld("sn","name","First name",'required maxlength="40" autocomplete="given-name"',v.name)}
  ${st?`<div class="two">${fld("ss","school","School",'required maxlength="80"',v.school)}${sel("sg","grade","Year",["Middle school","9th grade","10th grade","11th grade","12th grade","College"],v.grade||"9th grade")}</div>`:""}
  ${checks("skills",st?"What can you do, or want to learn?":"How would you like to help?",SKILLS,v.skills)}
  ${fld("sf","free","When are you usually free?",'maxlength="80" placeholder="Weekends, or after 4 pm"',v.free)}
  <p class="hint">When you offer to help, owners see your first name, your skills and your note.${st?" Your school and year stay in your space.":""}</p>
  <div><button class="btn">${edit?"Save changes":"Sign up"}</button></div><div id="smsg"></div></form>`;
}
function wireHelper(role,done){
  const f=$("#sform");f.onsubmit=async e=>{e.preventDefault();const skills=new FormData(f).getAll("skills");
    if(!skills.length){$("#smsg").innerHTML=err("Pick at least one, so we can show you projects that fit.");return}
    if(!await saveMe(role,{...vals(f),skills})){$("#smsg").innerHTML=FAIL;return}done()};
}
function helperPage(role){
  const m=$("#main"),st=role==="student",next=param("next");
  if(!has(role)){
    m.innerHTML=st?landing("For students","Help a real owner down the street with content, marketing, finance or strategy, and come away with work you can point to.",[["Projects that fit you","We show you requests that match the skills you pick."],["Work with real owners","Hear what's hard for them, make something, then see what happens."],["Your own hours log","Keep a record of what you did and how long it took."]],helperForm(role),'Want to look first? <a href="board.html">See what owners need</a>',
      `<section class="dark section"><div class="wrap learn"><h2>About volunteer hours</h2><p style="font-size:1.12rem">We hope to become a certified nonprofit, which could let students earn official volunteer hours. We aren't there yet, so ask your school what it accepts. Keeping a log now means you'll have a record either way.</p></div></section>`)
     :landing("For neighbors","You can help a local business grow even when you can't spend money.",[["Lend a hand","Offer an hour of something you're good at."],["Say something kind","Comments help other people find a place worth visiting."],["Catch a good deal","Stop by during a slow hour and tell the owner what brought you in."]],helperForm(role),'No sign-up needed to <a href="businesses.html">browse businesses</a> or <a href="offers.html">use an offer</a>.');
    if(CLOUD&&!user){needAccount();jump();return}
    wireHelper(role,()=>location.href=next?"board.html#req-"+encodeURIComponent(next):ROLES[role][0]);jump();return}
  const draw=()=>{
    const me=mine.me[role],helps=sentHelps().filter(h=>String(h.role).toLowerCase()===role),hrs=mine.hours||[],tot=+hrs.reduce((a,x)=>a+ +x.hrs,0).toFixed(2);
    const fit=publicReqs().filter(r=>!isMine(r.biz)&&!myHelp(r.id)&&me.skills.includes(r.skill));
    const today=new Date(Date.now()-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10);
    const status=(h,r)=>h.status==="accepted"?'<span class="tag yes">The owner said yes</span>':h.status==="declined"?'<span class="tag">Not this time</span>':r.done?'<span class="tag">Finished</span>':'<span class="tag">Waiting to hear back</span>';
    m.innerHTML=`<div class="wrap page-head"><h1>Hi, ${esc(me.name)}</h1><p>Your ${role} space. You picked ${esc(me.skills.join(", ").toLowerCase())}.</p><div class="btns" style="margin-top:20px"><button class="btn line sm" id="edit">Edit my details</button></div><div id="editbox" class="formwrap" style="margin-top:24px"></div></div>
    <section class="wrap" style="padding-bottom:72px"><h2 style="margin-bottom:20px">Projects you've offered to help with</h2>${helps.map(h=>{const r=all("requests").find(r=>r.id===h.req);if(!r)return"";const b=biz(r.biz);return `<div class="entry"><h3>${esc(r.title)}</h3><p style="margin:4px 0 10px"><a href="business.html?id=${esc(b.id)}">${esc(b.name)}</a></p>${status(h,r)}${h.reply?`<p style="margin-top:10px">${esc(b.owner)} wrote: “${esc(h.reply)}”</p>`:""}</div>`}).join("")||'<p class="muted">None yet. Choose “I can help” on any request to get started.</p>'}</section>
    <section class="wrap" style="padding-bottom:72px"><div class="head-row"><h2>Good fits for you</h2><a href="board.html">See the whole board</a></div><div>${fit.map(reqRow).join("")||'<p class="empty">Nothing new matches your skills right now. The whole board may have something else you\'d enjoy.</p>'}</div></section>
    ${st?`<section class="wrap cols" style="padding-bottom:92px"><div><h2 style="margin-bottom:20px">Your hours</h2>${hrs.length?`<p class="big" style="margin-bottom:16px">${plural(tot,"hour")} logged</p><div class="tablewrap"><table><thead><tr><th>Date</th><th>Business</th><th>What you did</th><th class="n">Hours</th></tr></thead><tbody>${hrs.map(x=>`<tr><td>${esc(x.date)}</td><td>${esc(biz(x.biz)?.name||"")}</td><td>${esc(x.what)}</td><td class="n">${esc(x.hrs)}</td></tr>`).join("")}</tbody></table></div><button class="btn line sm noprint" style="margin-top:20px" onclick="print()">Print my log</button>`:'<p class="muted">Nothing logged yet. Add your first session and your total will show here.</p>'}<p class="hint" style="margin-top:20px">This is your own record. It isn't official volunteer credit, so check with your school.</p></div>
    <form id="hform" class="panel noprint"><h3>Add a session</h3>${sel("hb","biz","Business",all("businesses").filter(isPublic).map(b=>[b.id,b.name]))}<div class="two keep">${fld("hd","date","Date",'type="date" required',today)}${fld("hh","hrs","Hours",'type="number" min="0.25" max="24" step="0.25" required')}</div>${fld("hw","what","What did you do?",'required maxlength="140"')}<div><button class="btn">Add to log</button></div><div id="hmsg"></div></form></section>`:`<section class="wrap" style="padding-bottom:92px"><h2 style="margin-bottom:16px">Other ways to help</h2><p>Leave a comment for <a href="businesses.html">a business you like</a>, or visit during <a href="offers.html">a quiet-hour offer</a> and check in.</p></section>`}`;
    $("#edit").onclick=()=>{const x=$("#editbox");if(x.innerHTML){x.innerHTML="";return}x.innerHTML=`<div class="panel">${helperForm(role,me)}</div>`;wireHelper(role,draw);$("#sn").focus()};
    const f=$("#hform");if(f)f.onsubmit=async e=>{e.preventDefault();if(await add("hours",vals(f))){draw();$("#hmsg").innerHTML=ok("Added to your log.")}else $("#hmsg").innerHTML=FAIL};
  };
  draw();
}

