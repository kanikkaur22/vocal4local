/* Where everything is saved. With config.js filled in: the shared Supabase database.
   With it empty: this browser only, plus the sample businesses in data.js. */
const CLOUD=!!(SUPABASE_URL&&SUPABASE_KEY);
const KEY="vocal4local";
let sb=null,user=null,recovering=false,saving=0,lastError="";
let mine={me:{}},db={},helpCounts={},isAdmin=false,reviewInfo={};
if(!CLOUD){try{mine=JSON.parse(localStorage.getItem(KEY))||{}}catch{}mine.me=mine.me||{}}

const uid=()=>{
  if(!CLOUD)return "u"+Date.now().toString(36)+Math.random().toString(36).slice(2,5);
  const b=crypto.getRandomValues(new Uint8Array(16));b[6]=b[6]&15|64;b[8]=b[8]&63|128;
  return [...b].map((x,i)=>([4,6,8,10].includes(i)?"-":"")+x.toString(16).padStart(2,"0")).join("");
};
const all=k=>CLOUD?db[k]||[]:[...(mine[k]||[]),...SEED[k]];
const saveLocal=()=>{try{localStorage.setItem(KEY,JSON.stringify(mine));return true}catch{return false}};

// Run one database call. Returns true if it worked.
async function call(q){
  saving++;
  try{const{error}=await q();lastError=error?error.message:"";if(error)console.warn(error.message);return !error}
  catch(e){lastError=String(e);return false}finally{saving--}
}
// Ignore a second press of a form's button while the first is still saving.
document.addEventListener("submit",e=>{if(saving){e.preventDefault();e.stopImmediatePropagation()}},true);

async function uploadPhoto(data){
  if(!data||!data.startsWith("data:"))return data||"";
  const path=`${user.id}/${uid()}.jpg`,bytes=Uint8Array.from(atob(data.split(",")[1]),c=>c.charCodeAt(0));
  if(!await call(()=>sb.storage.from("photos").upload(path,bytes,{contentType:"image/jpeg"})))return null;
  return sb.storage.from("photos").getPublicUrl(path).data.publicUrl;
}
async function add(k,item){
  if(!CLOUD){(mine[k]=mine[k]||[]).unshift(item);if(saveLocal())return true;mine[k].shift();return false}
  const row={...item};delete row.date;if(k==="hours")row.date=item.date;if(k==="businesses")delete row.posts;
  if("photo" in row){row.photo=await uploadPhoto(row.photo);if(row.photo===null)return false}
  if(k!=="checkins"&&!row.id)row.id=uid();
  if(!await call(()=>sb.from(k).insert(row)))return false;
  const kept={...item,...row};if(user)kept.user_id=user.id;
  (db[k]=db[k]||[]).unshift(kept);
  if(k==="businesses")mine.businesses.unshift(kept);
  if(k==="helps")helpCounts[row.req]=(helpCounts[row.req]||0)+1;
  return true;
}
async function patch(k,item,changes){
  const next={...changes};
  if(CLOUD){
    if("photo" in next){next.photo=await uploadPhoto(next.photo);if(next.photo===null)return false}
    if(!await call(()=>sb.from(k).update(next).eq("id",item.id)))return false;
    Object.assign(item,next);return true}
  const old={...item};Object.assign(item,next);if(saveLocal())return true;Object.assign(item,old);return false;
}
async function drop(k,id){
  if(CLOUD&&!await call(()=>sb.from(k).delete().eq("id",id)))return false;
  const src=CLOUD?db:mine;src[k]=src[k].filter(x=>x.id!==id);if(CLOUD)mine[k]=db[k];
  return CLOUD||saveLocal();
}
async function saveMe(role,data){
  if(CLOUD&&!await call(()=>sb.from("profiles").upsert({user_id:user.id,role,...data})))return false;
  const old=mine.me[role];mine.me[role]=data;if(CLOUD||saveLocal())return true;mine.me[role]=old;return false;
}

async function saveProof(id,proof){
  if(!CLOUD)return true;
  if(!await call(()=>sb.from("review_info").upsert({biz:id,proof})))return false;
  reviewInfo[id]={...reviewInfo[id],biz:id,proof};return true;
}

/* ---------- start-up ---------- */
const LIB="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.121.0/dist/umd/supabase.js";
const LIB_CHECK="sha384-8iyj9fdzaHyaEbnrpV+/XO7DfQDpyCLUCXjvf8ZUSCdo2V6Tl2aFEkgp+PKsaN+p";
function secretKey(k){
  if(k.startsWith("sb_secret_"))return true;
  try{return JSON.parse(atob(k.split(".")[1])).role==="service_role"}catch{return false}
}
async function connect(){
  if(secretKey(SUPABASE_KEY))throw new Error("SECRET");
  await new Promise((yes,no)=>{const s=document.createElement("script");s.src=LIB;s.integrity=LIB_CHECK;s.crossOrigin="anonymous";s.onload=yes;s.onerror=()=>no(new Error("library"));document.head.append(s)});
  sb=supabase.createClient(SUPABASE_URL,SUPABASE_KEY);
  sb.auth.onAuthStateChange(ev=>{if(ev==="PASSWORD_RECOVERY")recovering=true});
  user=(await sb.auth.getSession()).data.session?.user||null;
  const get=async(t,order="created_at")=>{let q=sb.from(t).select("*");if(order)q=q.order(order,{ascending:false});const{data,error}=await q;if(error)throw error;return data};
  const open=["businesses","posts","offers","requests","comments"],own=user?["feedback","helps","checkins","reflections","hours"]:[];
  const [rows,profiles,counts]=await Promise.all([Promise.all([...open,...own].map(t=>get(t))),user?get("profiles",null):[],sb.rpc("help_counts")]);
  [...open,...own].forEach((t,i)=>db[t]=rows[i]);
  db.businesses.forEach(b=>{b.posts=[];b.products=(Array.isArray(b.products)?b.products:[]).filter(Array.isArray).map(p=>[0,1,2].map(i=>String(p[i]??"")))});
  db.posts.forEach(p=>p.date=new Date(p.created_at).toLocaleDateString());
  (counts.data||[]).forEach(c=>helpCounts[c.req]=+c.n);
  if(user){isAdmin=(await sb.rpc("is_admin")).data===true;
    const info=isAdmin?(await sb.rpc("review_list")).data:(await sb.from("review_info").select("*")).data;
    (info||[]).forEach(r=>reviewInfo[r.biz]=r)}
  const me={};profiles.forEach(({role,user_id,...p})=>me[role]=p);
  mine={me,businesses:db.businesses.filter(b=>user&&b.owner_id===user.id)};
  // These lists are shared with db, so new items show up in both.
  ["posts","offers","requests","helps","hours"].forEach(k=>mine[k]=db[k]=db[k]||[]);
}
