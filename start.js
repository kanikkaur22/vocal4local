function wireLogout(){const out=$("#logout");if(out)out.onclick=async e=>{e.preventDefault();await sb.auth.signOut({scope:"local"});location.href="index.html"}}
async function start(){
  if(CLOUD){
    try{await connect()}
    catch(e){console.warn(e.message);$("#main").insertAdjacentHTML("afterbegin",`<div class="wrap" style="padding-top:28px">${err(e.message==="SECRET"?"Setup problem: config.js has a secret key in it. Remove it, replace that key in Supabase, and use the publishable key instead.":"We can't reach the database right now. Please refresh in a minute.")}</div>`);return}
  }
  $("#acct").innerHTML=joinLink();wireLogout();
  PAGES[page]?.();
}
start();
