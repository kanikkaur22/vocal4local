/* ---------- reviewer page: approve or decline new shops ---------- */
PAGES.review=()=>{
  const m=$("#main");
  if(!isAdmin){m.innerHTML=`<div class="check stack"><h1 style="font-size:2.2rem">This page is for reviewers</h1><p>${CLOUD&&!user?`<a href="${loginLink("review.html")}">Log in</a> with a reviewer account to see it.`:'Your account isn\'t a reviewer. <a href="index.html">Go to the home page</a>'}</p></div>`;return}
  const row=b=>{const r=reviewInfo[b.id]||{};return `<article class="req" data-id="${esc(b.id)}" style="grid-template-columns:140px 1fr"><div>${pic(b)}</div><div class="stack">
    <div><h3>${esc(b.name)}</h3><p class="muted small">${esc(b.cat)}, run by ${esc(b.owner)}. ${esc(b.hours||"No hours given")}</p></div>
    <dl class="facts"><dt>Proof</dt><dd>${esc(r.proof||"None given")}</dd><dt>Email</dt><dd>${esc(r.email||"")}</dd></dl>
    <p>${esc(b.story)}</p><p class="small"><a href="business.html?id=${esc(b.id)}">See the whole page</a></p>
    ${b.review_note&&b.status!=="approved"?`<p class="small muted">Your last note: ${esc(b.review_note)}</p>`:""}
    <div class="btns">${b.status!=="approved"?'<button class="btn sm" data-ok>Approve</button>':""}${b.status!=="declined"?`<button class="btn line sm" data-no>${b.status==="approved"?"Take down":"Decline"}</button>`:""}</div><div class="box"></div></div></article>`};
  const draw=()=>{
    const by=s=>all("businesses").filter(b=>b.status===s),sec=(t,l,none)=>`<section class="wrap" style="padding-bottom:64px"><h2 style="margin-bottom:20px">${t}</h2>${l.map(row).join("")||`<p class="muted">${none}</p>`}</section>`;
    m.innerHTML=`<div class="wrap page-head"><h1>Review shops</h1><p>Check that each shop is real before it goes public. Look up the proof yourself, and don't open links you don't trust.</p></div>
    ${sec("Waiting for you",by("pending"),"Nothing to review right now.")}${sec("Public now",by("approved"),"No shops are public yet.")}${sec("Declined or taken down",by("declined"),"None.")}`;
    $("#acct").innerHTML=joinLink();wireLogout();
  };
  m.onclick=async e=>{
    const el=e.target.closest(".req");if(!el)return;const b=biz(el.dataset.id),box=$(".box",el);
    if(e.target.closest("[data-ok]")){await patch("businesses",b,{status:"approved",review_note:null})||OOPS();draw()}
    if(e.target.closest("[data-no]")){
      box.innerHTML=`<form>${txt("rn","review_note","What should the owner know?",'required maxlength="300" placeholder="Please add a website or address so we can check your shop."')}<div><button class="btn sm">${b.status==="approved"?"Take down":"Decline"} and send note</button></div></form>`;
      $("textarea",box).focus();
      $("form",box).onsubmit=async v=>{v.preventDefault();await patch("businesses",b,{status:"declined",review_note:vals(v.target).review_note})||OOPS();draw()}}
  };
  draw();
};
