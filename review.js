/* ---------- reviewer page: check requests, follow projects, approve shops ---------- */
PAGES.review=()=>{
  const m=$("#main");
  if(!isAdmin){m.innerHTML=`<div class="check stack"><h1 style="font-size:2.2rem">This page is for reviewers</h1><p>${CLOUD&&!user?`<a href="${loginLink("review.html")}">Log in</a> with a reviewer account to see it.`:'Your account isn\'t a reviewer. <a href="index.html">Go to the home page</a>'}</p></div>`;return}
  const row=b=>{const r=reviewInfo[b.id]||{};return `<article class="req" data-id="${esc(b.id)}" style="grid-template-columns:140px 1fr"><div>${pic(b)}</div><div class="stack">
    <div><h3>${esc(b.name)}</h3><p class="muted small">${esc(b.cat)}, run by ${esc(b.owner)}. ${esc(b.hours||"No hours given")}</p></div>
    <dl class="facts"><dt>Proof</dt><dd>${esc(r.proof||"None given")}</dd><dt>Email</dt><dd>${esc(r.email||"")}</dd></dl>
    <p>${esc(b.story)}</p><p class="small"><a href="business.html?id=${esc(b.id)}">See the whole page</a></p>
    ${b.review_note&&b.status!=="approved"?`<p class="small muted">Your last note: ${esc(b.review_note)}</p>`:""}
    <div class="btns">${b.status!=="approved"?'<button class="btn sm" data-ok>Approve</button>':""}${b.status!=="declined"?`<button class="btn line sm" data-no>${b.status==="approved"?"Take down":"Decline"}</button>`:""}</div><div class="box"></div></div></article>`};
  const reqs=s=>all("requests").filter(r=>s.includes(stageOf(r))&&biz(r.biz));
  const project=r=>{const b=biz(r.biz),s=stageOf(r),n=helpsFor(r).length;return `<article class="entry" data-req="${esc(r.id)}"><h3>${esc(r.title)}</h3><p class="muted small"><a href="business.html?id=${esc(b.id)}">${esc(b.name)}</a>, ${esc(r.skill)}, ${esc(r.time)}</p>${track(r)}<p>${esc(r.body)}</p>
    ${isPublic(b)?"":'<p class="small muted">This shop isn\'t public yet, so the request stays hidden until you approve the shop too.</p>'}${s==="declined"&&r.team_note?`<p class="small muted">Your note: ${esc(r.team_note)}</p>`:""}${s==="open"&&!n?'<p class="small muted">Nobody has offered yet.</p>':""}
    ${s==="review"?"":`<div class="offered">${offersHtml(r)}${feedbackHtml(r,`Feedback from ${esc(b.owner)}`)}</div>`}
    <div class="btns">${s==="review"?'<button class="btn sm" data-rok>Approve</button><button class="btn line sm" data-rno>Ask for a change</button>':s==="open"?'<button class="btn line sm" data-rno>Take off the board</button>':""}</div><div class="box"></div></article>`};
  let tab="";  // stay on the same tab after each decision
  const draw=()=>{
    const by=s=>all("businesses").filter(b=>b.status===s),sec=(t,l,none,f=row)=>`<section style="padding-bottom:56px"><h2 style="margin-bottom:20px">${t}</h2>${l.map(f).join("")||`<p class="muted">${none}</p>`}</section>`;
    const nr=reqs(["review"]).length,ns=by("pending").length,tabs=[["requests","Requests",nr],["projects","Projects",0],["shops","Shops",ns]];
    const h=location.hash.slice(1),t=tab=tabs.some(x=>x[0]===h)?h:tab||(ns&&!nr?"shops":"requests");
    const body={requests:()=>`<p style="margin-bottom:28px">Check that each request is clear, safe and something a volunteer could do.</p>${sec("Waiting for you",reqs(["review"]),"No requests to check right now.",project)}${sec("Waiting for the owner to change",reqs(["declined"]),"None.",project)}`,
      projects:()=>`<p style="margin-bottom:28px">Owners usually pick their own helper. You can make the match for them if they need a hand.</p>${sec("Looking for a match",reqs(["open"]),"None right now.",project)}${sec("In progress",reqs(["matched"]),"None right now.",project)}${sec("Waiting for feedback",reqs(["done"]).filter(r=>!feedbackFor(r)),"None.",project)}${sec("Finished",reqs(["done"]).filter(feedbackFor),"No finished projects yet.",project)}`,
      shops:()=>`<p style="margin-bottom:28px">Check that each shop is real before it goes public. Look up the proof yourself, and don't open links you don't trust.</p>${sec("Waiting for you",by("pending"),"Nothing to review right now.")}${sec("Public now",by("approved"),"No shops are public yet.")}${sec("Declined or taken down",by("declined"),"None.")}`}[t]();
    m.innerHTML=`<div class="wrap page-head"><h1>Review</h1></div><div class="wrap" style="padding-bottom:36px"><nav class="tabs" aria-label="Review">${tabs.map(([k,n,c])=>`<a href="#${k}"${k===t?' aria-current="true"':""}>${n}${c?` (${c})`:""}</a>`).join("")}</nav>${body}</div>`;
    wireOffers(m,draw);
    $("#acct").innerHTML=joinLink();wireLogout();
  };
  addEventListener("hashchange",draw);
  m.onclick=async e=>{
    const pe=e.target.closest("[data-req]");
    if(pe){const q=all("requests").find(r=>r.id===pe.dataset.req),box=$(".box",pe);
      if(e.target.closest("[data-rok]")){await patch("requests",q,{stage:"open",team_note:null})||OOPS();draw()}
      if(e.target.closest("[data-rno]")){
        box.innerHTML=`<form>${txt("tn","team_note","What should the owner change?",'required maxlength="300" placeholder="Please say what day you need this and where."')}<div><button class="btn sm">Send note</button></div></form>`;
        $("textarea",box).focus();
        $("form",box).onsubmit=async v=>{v.preventDefault();await patch("requests",q,{stage:"declined",team_note:vals(v.target).team_note})||OOPS();draw()}}
      return}
    const el=e.target.closest(".req");if(!el)return;const b=biz(el.dataset.id),box=$(".box",el);
    if(e.target.closest("[data-ok]")){await patch("businesses",b,{status:"approved",review_note:null})||OOPS();draw()}
    if(e.target.closest("[data-no]")){
      box.innerHTML=`<form>${txt("rn","review_note","What should the owner know?",'required maxlength="300" placeholder="Please add a website or address so we can check your shop."')}<div><button class="btn sm">${b.status==="approved"?"Take down":"Decline"} and send note</button></div></form>`;
      $("textarea",box).focus();
      $("form",box).onsubmit=async v=>{v.preventDefault();await patch("businesses",b,{status:"declined",review_note:vals(v.target).review_note})||OOPS();draw()}}
  };
  draw();
};
