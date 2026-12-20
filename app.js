let games = [];
const $ = s => document.querySelector(s);
const favorites = new Set(JSON.parse(localStorage.getItem("ars-favorites") || "[]"));
let currentView = "home", activeCategory = "", toastTimer, selectedGame = null;
const fa = n => new Intl.NumberFormat("fa-IR").format(n);
function showToast(message){const el=$("#toast");el.textContent=message;el.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove("show"),2300)}
function render(list){const grid=$("#gameGrid");grid.innerHTML="";$("#emptyState").hidden=list.length>0;list.forEach(g=>{const card=document.createElement("article");card.className="game-card";const art=document.createElement("div");art.className="game-art "+(g.art||"art-violet");if(g.cover_url){art.style.backgroundImage="linear-gradient(180deg,rgba(0,0,0,.08),rgba(0,0,0,.62)),url("+JSON.stringify(g.cover_url)+")";art.style.backgroundSize="cover";art.style.backgroundPosition="center"}const icon=document.createElement("span");icon.className="art-icon";icon.textContent=g.icon||"🎮";const badge=document.createElement("span");badge.className="card-badge";badge.textContent=g.badge||"بازی";const fav=document.createElement("button");fav.className="favorite-btn "+(favorites.has(g.id)?"is-favorite":"");fav.dataset.favorite=g.id;fav.setAttribute("aria-label","علاقه‌مندی");fav.textContent=favorites.has(g.id)?"♥":"♡";art.append(icon,badge,fav);const info=document.createElement("div");info.className="game-info";const row=document.createElement("div");row.className="game-title-row";const title=document.createElement("h3");title.textContent=g.title;const rating=document.createElement("span");rating.className="game-rating";rating.textContent="★ "+(g.rating||"—");row.append(title,rating);const desc=document.createElement("p");desc.textContent=(g.category||"بازی")+" · "+(g.players||"تک‌نفره");const bottom=document.createElement("div");bottom.className="game-bottom";const meta=document.createElement("span");meta.textContent=(g.price?fa(g.price)+" سکه":"رایگان")+" · ◷ "+(g.time||"نامشخص");const play=document.createElement("button");play.className="card-play";play.dataset.play=g.id;play.textContent="مشاهده";bottom.append(meta,play);info.append(row,desc,bottom);card.append(art,info);grid.appendChild(card)})}
function setView(view,title){currentView=view;activeCategory="";$("#pageName").textContent=title;$("#listTitle").innerHTML=title==="خانه"?'بازی‌های <em>محبوب</em>':title;$("#listEyebrow").textContent=title==="خانه"?"برای تو انتخاب کردیم":"فهرست بازی‌ها";$("#featuredSection").style.display="none";let list=[...games];if(view==="popular")list.sort((a,b)=>b.popular-a.popular);if(view==="new")list=list.filter(g=>g.badge==="جدید");if(view==="favorites")list=list.filter(g=>favorites.has(g.id));render(list);document.querySelectorAll(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.view===view));}
function openGame(id){const g=games.find(x=>x.id===id);if(!g)return;selectedGame=g;$("#modalTitle").textContent=g.title;$("#modalCategory").textContent=g.category;$("#modalRating").textContent=g.rating;$("#modalDescription").textContent=g.description;$("#modalArt").className="modal-art "+g.art;$("#modalArt").innerHTML="<span>"+g.title+"</span>";const notice=document.querySelector(".modal-notice");notice.textContent=g.launch_url?"با زدن دکمه زیر، بازی در صفحه جدید باز می‌شود.":"برای این بازی هنوز لینک اجرای معتبری ثبت نشده است.";$("#modalPlay").textContent=g.launch_url?"▶ اجرای بازی":"لینک بازی ثبت نشده";$("#modalPlay").disabled=!g.launch_url;$("#gameModal").classList.add("open");$("#gameModal").setAttribute("aria-hidden","false")}
document.addEventListener("click",e=>{const play=e.target.closest("[data-play]");if(play)openGame(play.dataset.play);const fav=e.target.closest("[data-favorite]");if(fav){const id=fav.dataset.favorite;favorites.has(id)?favorites.delete(id):favorites.add(id);localStorage.setItem("ars-favorites",JSON.stringify([...favorites]));fav.classList.toggle("is-favorite",favorites.has(id));fav.textContent=favorites.has(id)?"♥":"♡";if(currentView==="favorites")setView("favorites","علاقه‌مندی‌ها") }const nav=e.target.closest("[data-view]");if(nav){const names={home:"خانه",discover:"کشف بازی‌ها",popular:"محبوب‌ترین‌ها",new:"تازه‌ها",favorites:"علاقه‌مندی‌ها"};setView(nav.dataset.view,names[nav.dataset.view]);$("#sidebar").classList.remove("open")}const cat=e.target.closest("[data-category]");if(cat){activeCategory=cat.dataset.category;$("#pageName").textContent=activeCategory;$("#listTitle").textContent=activeCategory;$("#featuredSection").style.display="none";render(games.filter(g=>g.category===activeCategory));$("#sidebar").classList.remove("open")}});
$("#searchInput").addEventListener("input",e=>{const q=e.target.value.trim().toLowerCase();$("#featuredSection").style.display="none";$("#pageName").textContent="جست‌وجو";$("#listTitle").textContent="نتایج جست‌وجو";render(games.filter(g=>(g.title+" "+g.category+" "+g.description).toLowerCase().includes(q)))});
$("#modalClose").onclick=()=>{$("#gameModal").classList.remove("open");$("#gameModal").setAttribute("aria-hidden","true")};
$("#modalPlay").onclick=()=>{if(!selectedGame?.launch_url){showToast("لینک اجرای این بازی ثبت نشده است.");return}try{const target=new URL(selectedGame.launch_url);if(target.protocol!=="https:")throw new Error("لینک بازی باید HTTPS باشد.");window.open(target.href,"_blank","noopener,noreferrer");}catch{showToast("لینک اجرای بازی معتبر نیست.");return}$("#gameModal").classList.remove("open");$("#gameModal").setAttribute("aria-hidden","true")};
$("#gameModal").addEventListener("click",e=>{if(e.target.id==="gameModal")$("#modalClose").click()});
$("#menuToggle").onclick=()=>$("#sidebar").classList.toggle("open");

$("#filterButton").onclick=()=>showToast("فیلترهای پیشرفته به‌زودی اضافه می‌شوند.");
$("#seeAll").onclick=()=>setView("discover","کشف بازی‌ها");
document.addEventListener("keydown",e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"){e.preventDefault();$("#searchInput").focus()}if(e.key==="Escape")$("#modalClose").click()});
const API_BASE = "https://ars-api.sananhagh2.workers.dev";
async function loadPublishedGames(){
  const featured=$("#featuredSection");
  if(featured) featured.style.display="none";
  try{
    const response=await fetch(API_BASE+"/api/games",{headers:{accept:"application/json"},cache:"no-store"});
    if(!response.ok) throw new Error("API returned "+response.status);
    const data=await response.json();
    if(!Array.isArray(data.games)) throw new Error("پاسخ فهرست بازی‌ها معتبر نیست.");
    const arts=["art-blue","art-red","art-violet","art-gold","art-green","art-pink"];
    const icons=["🎮","◉","⚡","⌘","✦","♜"];
    games=data.games.map((remote,index)=>({
      id:remote.slug,
      slug:remote.slug,
      title:remote.title,
      description:remote.description||"",
      category:remote.category||"بازی",
      rating:4.5,
      players:"تک‌نفره",
      time:"—",
      price:Number(remote.price_coins)||0,
      reward:Number(remote.reward_coins)||0,
      icon:icons[index%icons.length],
      art:arts[index%arts.length],
      badge:remote.is_featured?"ویژه":(Number(remote.price_coins)>0?"ویژه":"رایگان"),
      popular:remote.is_featured?1:0,
      cover_url:remote.cover_url||"",
      launch_url:remote.launch_url||""
    }));
    if(currentView==="home") render([...games]);
    else setView(currentView,$("#pageName").textContent);
  }catch(error){
    console.error("Could not load ARS games:",error);
    games=[];
    render([]);
    showToast("دریافت بازی‌ها از سرور ناموفق بود.");
  }
}
loadPublishedGames();
const AUTH_API=API_BASE+"/api/auth";
let authToken=sessionStorage.getItem("ars-token")||"", currentUser=null, authMode="login";
function setAccount(user){
  currentUser=user;
  $("#profileName").textContent=user?user.display_name:"بازیکن مهمان";
  $("#coinBalance").textContent=fa(user?user.coins:0);
  $("#profileButton").querySelector(".avatar").textContent=user?(user.display_name||user.username).slice(0,1).toUpperCase():"S";
}
function openAuth(){
  $("#authModal").classList.add("open");$("#authModal").setAttribute("aria-hidden","false");
  $("#authAccount").hidden= !currentUser;
  $("#authForm").hidden=!!currentUser;
  if(currentUser){
    $("#accountDisplayName").textContent=currentUser.display_name;
    $("#accountUsername").textContent="@"+currentUser.username;
    $("#accountAvatar").textContent=(currentUser.display_name||currentUser.username).slice(0,1).toUpperCase();
    $("#accountCoins").textContent=fa(currentUser.coins);
  } else setAuthMode("login");
}
function closeAuth(){$("#authModal").classList.remove("open");$("#authModal").setAttribute("aria-hidden","true")}
function setAuthMode(mode){
  authMode=mode;const registering=mode==="register";
  document.querySelectorAll("[data-auth-mode]").forEach(b=>b.classList.toggle("active",b.dataset.authMode===mode));
  $("#displayNameField").hidden=!registering;
  $("#authTitle").textContent=registering?"ساخت حساب ARS":"ورود به ARS";
  $("#authSubtitle").textContent=registering?"حساب رایگان بساز و ۱۲۰ سکه هدیه بگیر.":"اطلاعات حساب خودت را وارد کن.";
  $("#authSubmit").textContent=registering?"ساخت حساب و دریافت هدیه":"ورود به حساب";
  $("#authPassword").autocomplete=registering?"new-password":"current-password";
  $("#authError").textContent="";
}
async function authRequest(path,body){
  const res=await fetch(AUTH_API+path,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body)});
  const data=await res.json().catch(()=>({}));
  if(!res.ok)throw new Error(data.error||"ارتباط با سرور برقرار نشد.");
  return data;
}
$("#profileButton").onclick=openAuth;
$("#authClose").onclick=closeAuth;
$("#authModal").addEventListener("click",e=>{if(e.target.id==="authModal")closeAuth()});
document.querySelectorAll("[data-auth-mode]").forEach(b=>b.addEventListener("click",()=>setAuthMode(b.dataset.authMode)));
$("#authForm").addEventListener("submit",async e=>{
  e.preventDefault();const button=$("#authSubmit");button.disabled=true;button.textContent="لطفاً صبر کن...";
  $("#authError").textContent="";
  try{
    const payload={username:$("#authUsername").value.trim(),password:$("#authPassword").value};
    if(authMode==="register")payload.display_name=$("#authDisplayName").value.trim()||payload.username;
    const data=await authRequest(authMode==="register"?"/register":"/login",payload);
    authToken=data.token;sessionStorage.setItem("ars-token",authToken);setAccount(data.user);openAuth();
    showToast(authMode==="register"?"حساب ساخته شد؛ ۱۲۰ سکه هدیه گرفتی!":"با موفقیت وارد شدی.");
  }catch(err){$("#authError").textContent=err.message}
  finally{button.disabled=false;button.textContent=authMode==="register"?"ساخت حساب و دریافت هدیه":"ورود به حساب"}
});
$("#logoutButton").onclick=async()=>{
  try{if(authToken)await fetch(AUTH_API+"/logout",{method:"POST",headers:{authorization:"Bearer "+authToken}})}catch{}
  authToken="";sessionStorage.removeItem("ars-token");setAccount(null);closeAuth();showToast("از حساب خارج شدی.");
};
async function restoreAccount(){
  if(!authToken){setAccount(null);return}
  try{
    const res=await fetch(AUTH_API+"/me",{headers:{authorization:"Bearer "+authToken}});
    if(!res.ok)throw new Error("expired");
    const data=await res.json();setAccount(data.user);
  }catch{authToken="";sessionStorage.removeItem("ars-token");setAccount(null)}
}
restoreAccount();

async function accountSettingsRequest(path,payload){const res=await fetch(AUTH_API+path,{method:"POST",headers:{"content-type":"application/json",authorization:"Bearer "+authToken},body:JSON.stringify(payload)});const data=await res.json().catch(()=>({}));if(!res.ok)throw new Error(data.error||"خطا در ذخیره تنظیمات");return data}
$("#changeUsernameForm").addEventListener("submit",async e=>{e.preventDefault();$("#usernameError").textContent="";try{const d=await accountSettingsRequest("/change-username",{username:$("#newUsername").value.trim(),password:$("#usernameConfirmPassword").value});setAccount(d.user);$("#accountUsername").textContent="@"+d.user.username;$("#usernameConfirmPassword").value="";showToast("نام کاربری تغییر کرد.")}catch(err){$("#usernameError").textContent=err.message}});
$("#changePasswordForm").addEventListener("submit",async e=>{e.preventDefault();$("#passwordError").textContent="";if($("#newPassword").value!==$("#repeatPassword").value){$("#passwordError").textContent="تکرار رمز جدید یکسان نیست.";return}try{await accountSettingsRequest("/change-password",{current_password:$("#currentPassword").value,new_password:$("#newPassword").value});$("#currentPassword").value=$("#newPassword").value=$("#repeatPassword").value="";showToast("رمز عبور تغییر کرد؛ نشست‌های دیگر خارج شدند.")}catch(err){$("#passwordError").textContent=err.message}});

// ARS asset MIME refresh: JavaScript served with application/javascript.
