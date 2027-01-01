/* ---------- a project, from request to feedback ---------- */
const STEPS=["Request","Team review","Match","Complete","Feedback"];
const feedbackFor=r=>all("feedback").find(f=>f.req===r.id);
const helpsFor=r=>(mine.helps||[]).filter(h=>h.req===r.id);
const matched=r=>helpsFor(r).filter(h=>h.status==="accepted");
// How many steps are finished.
const stepsDone=r=>({review:1,declined:1,open:2,matched:3,done:feedbackFor(r)?5:4})[stageOf(r)]??0;
function track(r){
  if(stageOf(r)==="closed")return"";
  const n=stepsDone(r);
  return `<ol class="track" aria-label="Project steps">${STEPS.map((s,i)=>`<li class="${i<n?"past":i===n?"now":""}"${i===n?' aria-current="step"':""}>${s}${i<n?'<span class="sr"> (finished)</span>':""}</li>`).join("")}</ol>`;
}
const stars=n=>{const s=Math.min(5,Math.max(1,+n||5));return `<span class="stars" role="img" aria-label="${s} out of 5 stars">${"★".repeat(s)}${"☆".repeat(5-s)}</span>`};
const feedbackHtml=(r,who)=>{const f=feedbackFor(r);return f?`<div class="comment"><p><strong>${who}</strong> &nbsp;${stars(f.stars)}</p><p>${esc(f.well)}</p>${f.better?`<p class="muted" style="margin-top:8px">For next time: ${esc(f.better)}</p>`:""}</div>`:""};

/* People who offered, with yes and no buttons. Used by the owner and by the review team. */
function offersHtml(r){
  const s=stageOf(r),can=s==="open"||s==="matched",said={accepted:'<span class="tag yes">Matched</span>',declined:'<span class="tag">Not this time</span>',waiting:'<span class="tag">Waiting for an answer</span>'};
  return helpsFor(r).map(h=>`<div class="comment"><p><strong>${esc(h.name)}</strong>, ${esc(String(h.role).toLowerCase())}${h.skills?.length?`<br><span class="muted small">${esc(h.skills.join(", "))}${h.skills.includes(r.skill)?`. Good fit for ${esc(r.skill.toLowerCase())}`:""}</span>`:""}</p>${h.note?`<p>${esc(h.note)}</p>`:""}
  ${h.status==="waiting"&&can?`<form data-reply="${esc(h.id)}">${fld("y"+h.id,"reply","Your reply",'required maxlength="300" placeholder="Come by Tuesday at 3 and we can talk"')}<div class="btns"><button class="btn sm" value="accepted">Say yes</button><button class="btn line sm" value="declined" formnovalidate>No thanks</button></div></form>`
  :`<p style="margin-top:8px">${said[h.status]}</p>${h.reply?`<p class="muted">Reply: ${esc(h.reply)}</p>`:""}${h.status==="accepted"&&s==="matched"?`<p class="small" style="margin-top:8px"><a href="#" data-undo="${esc(h.id)}">This match didn't work out</a></p>`:""}`}</div>`).join("");
}
// Keeps this page in step with what the database just did.
const setStage=(r,stage)=>CLOUD?(r.stage=stage,r.done=stage==="done",true):patch("requests",r,{stage,done:stage==="done"});
async function answer(h,status,reply){
  if(!await patch("helps",h,{status,reply}))return false;
  const r=all("requests").find(r=>r.id===h.req);if(["open","matched"].includes(stageOf(r)))await setStage(r,matched(r).length?"matched":"open");
  return true;
}
const wireOffers=(root,redraw)=>{
  $$("[data-reply]",root).forEach(f=>f.onsubmit=async e=>{e.preventDefault();await answer(mine.helps.find(h=>h.id===f.dataset.reply),e.submitter?.value||"accepted",vals(f).reply)||OOPS();redraw()});
  $$("[data-undo]",root).forEach(a=>a.onclick=async e=>{e.preventDefault();if(!confirm("Undo this match? If nobody else is matched, the request goes back on the board."))return;await answer(mine.helps.find(h=>h.id===a.dataset.undo),"declined","")||OOPS();redraw()});
};

/* ---------- owner: one request ---------- */
const ownerTodo=r=>{const s=stageOf(r);return s==="declined"||(s==="done"&&!feedbackFor(r))?1:["open","matched"].includes(s)?helpsFor(r).filter(h=>h.status==="waiting").length:0};
const askFields=(k,v={})=>`${fld("ht"+k,"title","What do you need?",'required maxlength="80" placeholder="Photograph our new menu"',v.title)}<div class="two">${sel("hs"+k,"skill","Kind of help",SKILLS,v.skill)}${fld("hti"+k,"time","How long might it take?",'required maxlength="40" placeholder="About 2 hours"',v.time)}</div>${txt("hbo"+k,"body","Tell people more",'required maxlength="500"',v.body)}`;
function ownerProject(r){
  const s=stageOf(r),n=helpsFor(r).length,names=matched(r).map(h=>esc(h.name)).join(" and "),close='<button class="btn line sm" data-close>Cancel this request</button>';
  const say={review:"Our team is checking this. It goes on the community board once it's approved.",
    declined:`Our team needs a change before this can go on the board.${r.team_note?` They wrote: “${esc(r.team_note)}”`:""}`,
    open:n?"Say yes to someone to get started.":"It's on the community board. When someone offers to help, you can answer them here.",
    matched:`You're working with ${names}. Mark it complete when the work is finished.`,
    done:feedbackFor(r)?"All finished. Thanks for the feedback.":"How did it go? Your feedback helps the next project go better.",
    closed:"You canceled this request."}[s];
  return `<article class="entry" data-req="${esc(r.id)}"><h3>${esc(r.title)}</h3><p class="muted small">${esc(r.skill)}, ${esc(r.time)}</p>${track(r)}<p>${say}</p>
  ${s==="declined"?`<form data-fix>${askFields(r.id,r)}<div class="btns"><button class="btn sm">Send back for review</button>${close}</div></form>`:""}
  ${s==="closed"?"":`<div class="offered">${offersHtml(r)}</div>`}
  ${s==="done"?feedbackFor(r)?feedbackHtml(r,"Your feedback"):`<form data-feedback>${sel("fs"+r.id,"stars","Overall",[["5","5 stars"],["4","4 stars"],["3","3 stars"],["2","2 stars"],["1","1 star"]])}${txt("fw"+r.id,"well","What went well?",'required maxlength="600"')}${txt("fb"+r.id,"better","What could go better next time? (optional)",'maxlength="600"')}<p class="hint">Only your helper and our team can see this.</p><div><button class="btn sm">Send feedback</button></div></form>`:""}
  ${s==="matched"?'<div class="btns"><button class="btn sm" data-finish>Mark as complete</button></div>':s==="review"||s==="open"?`<div class="btns">${close}</div>`:""}</article>`;
}
function wireProjects(root,redraw){
  wireOffers(root,redraw);
  const req=el=>mine.requests.find(r=>r.id===el.closest("[data-req]").dataset.req),on=(s,ev,fn)=>$$(s,root).forEach(el=>el[ev]=async e=>{e.preventDefault();const r=await fn(el,req(el));if(r===null)return;if(r===false)OOPS();redraw()});
  on("[data-close]","onclick",(_,r)=>confirm("Cancel this request? You can't bring it back, but you can send a new one.")?patch("requests",r,{stage:"closed"}):null);
  on("[data-finish]","onclick",async(_,r)=>await patch("requests",r,{stage:"done"})&&setStage(r,"done"));
  on("[data-fix]","onsubmit",async(f,r)=>{if(!await patch("requests",r,{...vals(f),stage:"review"}))return false;r.team_note=null;return true});
  on("[data-feedback]","onsubmit",(f,r)=>{const v=vals(f);return add("feedback",{id:uid(),req:r.id,stars:+v.stars,well:v.well,better:v.better})});
}

/* ---------- helper: one project they offered on ---------- */
function helperProject(h,role){
  const r=all("requests").find(r=>r.id===h.req);if(!r)return"";
  const b=biz(r.biz),s=stageOf(r),yes=h.status==="accepted";
  const say=yes?s==="done"?`<span class="tag yes">Complete</span>${role==="student"?' &nbsp;<a href="#hform">Log your hours</a>':""}`:'<span class="tag yes">You\'re matched</span>'
    :h.status==="declined"?'<span class="tag">Not this time</span>':s==="matched"||s==="done"?'<span class="tag">Someone else was picked</span>':s==="open"?'<span class="tag">Waiting to hear back</span>':s==="closed"?'<span class="tag">Canceled</span>':'<span class="tag">On hold</span>';
  return `<div class="entry"><h3>${esc(r.title)}</h3><p style="margin:4px 0 10px"><a href="business.html?id=${esc(b.id)}">${esc(b.name)}</a></p>${yes?track(r):""}<p>${say}</p>${h.reply?`<p style="margin-top:10px">Reply: “${esc(h.reply)}”</p>`:""}${yes?`<div style="margin-top:14px">${feedbackHtml(r,`Feedback from ${esc(b.owner)}`)}</div>`:""}</div>`;
}
