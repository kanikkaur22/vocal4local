/* ---------- log in, create account, reset password ---------- */
const safeBack=u=>/^[a-z]+\.html(\?[\w=&-]*)?(#[\w-]*)?$/.test(u||"")?u:"";
const badLink=/[#&]error(_code)?=/.test(location.hash);  // an emailed link that expired or was already used
const loginLink=back=>`login.html?back=${encodeURIComponent(back)}`;
const AUTH_MSG=m=>/invalid login/i.test(m)?"That email and password don't match. Check them and try again."
  :/already registered/i.test(m)?"That email already has an account. Log in instead."
  :/not confirmed/i.test(m)?"Open the link we emailed you to confirm your address, then log in."
  :/password/i.test(m)?esc(m):/not authorized|rate limit/i.test(m)?"We couldn't send the email right now. Try again later."
  :"That didn't work. Check your connection and try again.";
const showPass='<label style="display:flex;gap:10px;align-items:center"><input type="checkbox" data-showpass aria-controls="aw" style="width:20px;height:20px"> <span>Show password</span></label>';
function accountForm(mode){
  const make=mode==="create";
  return `<form id="authform"><h2>${make?"First, create your account":"Log in"}</h2>${make?'<p>You\'ll fill in your details next.</p>':""}
  ${fld("ae","email","Email",'type="email" required autocomplete="email"')}
  ${fld("aw","password","Password",`type="password" required ${make?'minlength="8" autocomplete="new-password"':'autocomplete="current-password"'}`,"",make?"At least 8 characters.":"")}
  ${showPass}
  ${make?'<label style="display:flex;gap:10px;align-items:start"><input type="checkbox" required style="width:20px;height:20px;margin-top:3px"> <span>I\'m 13 or older</span></label>':""}
  <div><button class="btn">${make?"Create account":"Log in"}</button></div><div id="authmsg"></div>
  <p class="small">${make?'Already have an account? <a href="#" data-auth="login">Log in</a>':'New here? <a href="join.html">Create an account</a><br><a href="#" data-auth="forgot">Forgot your password?</a>'}</p></form>`;
}
const forgotForm=()=>`<form id="authform"><h2>Reset your password</h2>${fld("ae","email","Email",'type="email" required autocomplete="email"')}<div><button class="btn">Email me a link</button></div><div id="authmsg"></div><p class="small"><a href="#" data-auth="login">Back to log in</a></p></form>`;
const newPassForm=()=>`<form id="authform"><h2>Choose a new password</h2>${fld("aw","password","New password",'type="password" required minlength="8" autocomplete="new-password"',"","At least 8 characters.")}${showPass}<div><button class="btn">Save password</button></div><div id="authmsg"></div></form>`;
function wireAuth(box,mode,done){
  box.innerHTML=mode==="forgot"?forgotForm():mode==="newpass"?newPassForm():accountForm(mode);
  box.onclick=e=>{const a=e.target.closest("[data-auth]");if(a){e.preventDefault();wireAuth(box,a.dataset.auth,done);$("input",box).focus()}};
  const show=$("[data-showpass]",box);if(show)show.onchange=()=>{$("#aw").type=show.checked?"text":"password"};
  $("#authform").onsubmit=async e=>{e.preventDefault();if(show){show.checked=false;show.onchange()}const{email,password}=Object.fromEntries(new FormData(e.target)),msg=$("#authmsg");let r;
    saving++;
    try{r=mode==="create"?await sb.auth.signUp({email:email.trim(),password,options:{emailRedirectTo:new URL("login.html",location.href).href}}):mode==="forgot"?await sb.auth.resetPasswordForEmail(email.trim(),{redirectTo:new URL("login.html",location.href).href})
      :mode==="newpass"?await sb.auth.updateUser({password}):await sb.auth.signInWithPassword({email:email.trim(),password})}
    catch(x){r={error:{message:String(x)}}}finally{saving--}
    if(r.error){msg.innerHTML=err(AUTH_MSG(r.error.message));return}
    if(mode==="forgot"){msg.innerHTML=ok("If that email has an account, a reset link is on its way. Check your spam folder too.");return}
    if(mode==="create"&&!r.data.session){msg.innerHTML=ok("Almost there. Open the link we just emailed you to finish signing up. If you don't see it, check your spam folder.");return}
    done()};
}
PAGES.login=()=>{
  const m=$("#main");
  if(!CLOUD){m.innerHTML='<div class="check stack"><h1 style="font-size:2.2rem">Logins aren\'t on yet</h1><p>This preview saves everything in your browser, so you don\'t need an account. <a href="join.html">Pick how you want to join</a></p></div>';return}
  const go=()=>{const b=safeBack(param("back"));location.href=b||"login.html"};
  if(user&&!recovering){const r=myRoles();location.replace(safeBack(param("back"))||(r.length===1?ROLES[r[0]][0]:"join.html"));return}
  m.innerHTML='<div class="check"><h1 class="skip">Log in</h1><div class="panel" id="authbox"></div></div>';
  wireAuth($("#authbox"),recovering?"newpass":"login",()=>{recovering=false;go()});
  if(badLink&&!recovering)$("#authmsg").innerHTML=err("That email link has expired or was already used. Try logging in. If you were resetting your password, ask for a new link.");
};
