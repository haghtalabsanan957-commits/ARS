const games = [
 {id:"last-signal",title:"آخرین سیگنال",category:"ماجراجویی",rating:4.9,players:"تک‌نفره",time:"۲۰ دقیقه",price:0,icon:"◉",art:"art-blue",badge:"ویژه",description:"در جهانی خاموش، تنها یک سیگنال مرموز باقی مانده. حقیقت را پیدا کن؛ قبل از اینکه دیر شود.",popular:99},
 {id:"shadow-house",title:"خانه سایه‌ها",category:"ترسناک",rating:4.8,players:"تک‌نفره",time:"۳۰ دقیقه",price:0,icon:"⌂",art:"art-red",badge:"محبوب",description:"خانه‌ای متروکه، صداهایی از طبقه بالا و رازی که نباید کشف می‌شد.",popular:95},
 {id:"neon-run",title:"فرار نئون",category:"اکشن",rating:4.7,players:"تک‌نفره",time:"۱۵ دقیقه",price:0,icon:"⚡",art:"art-violet",badge:"جدید",description:"در شهر نئونی بدو، از موانع عبور کن و رکورد خودت را بشکن.",popular:90},
 {id:"lost-temple",title:"معبد گمشده",category:"ماجراجویی",rating:4.6,players:"تک‌نفره",time:"۲۵ دقیقه",price:30,icon:"♜",art:"art-gold",badge:"ویژه",description:"رد نشانه‌های باستانی را دنبال کن و راز معبد فراموش‌شده را پیدا کن.",popular:87},
 {id:"mind-lab",title:"آزمایشگاه ذهن",category:"معمایی",rating:4.8,players:"تک‌نفره",time:"۲۰ دقیقه",price:0,icon:"⌬",art:"art-green",badge:"محبوب",description:"با حل معماهای هوشمندانه از آزمایشگاهی عجیب راه خروج را پیدا کن.",popular:85},
 {id:"tiny-world",title:"دنیای کوچک",category:"شبیه‌سازی",rating:4.5,players:"تک‌نفره",time:"آزاد",price:20,icon:"✿",art:"art-pink",badge:"جدید",description:"جهان کوچک خودت را بساز، گسترش بده و از آن مراقبت کن.",popular:78},
 {id:"deep-space",title:"اعماق فضا",category:"ماجراجویی",rating:4.4,players:"تک‌نفره",time:"۳۵ دقیقه",price:0,icon:"✧",art:"art-blue",badge:"رایگان",description:"در سفری میان‌ستاره‌ای، سیاره‌های ناشناخته را کشف کن.",popular:72},
 {id:"cipher",title:"رمز آخر",category:"معمایی",rating:4.7,players:"تک‌نفره",time:"۱۰ دقیقه",price:0,icon:"⌘",art:"art-violet",badge:"رایگان",description:"پیام‌های رمزگذاری‌شده را بخوان و قبل از پایان زمان، پاسخ را پیدا کن.",popular:70}
];
const $ = s => document.querySelector(s);
const favorites = new Set(JSON.parse(localStorage.getItem("ars-favorites") || "[]"));
let currentView = "home", activeCategory = "", toastTimer;
const fa = n => new Intl.NumberFormat("fa-IR").format(n);
function showToast(message){const el=$("#toast");el.textContent=message;el.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove("show"),2300)}
function render(list){const grid=$("#gameGrid");grid.innerHTML="";$("#emptyState").hidden=list.length>0;list.forEach(g=>{const card=document.createElement("article");card.className="game-card";card.innerHTML=`<div class="game-art ${g.art}"><span class="art-icon">${g.icon}</span><span class="card-badge">${g.badge}</span><button class="favorite-btn ${favorites.has(g.id)?"is-favorite":""}" data-favorite="${g.id}" aria-label="علاقه‌مندی">${favorites.has(g.id)?"♥":"♡"}</button></div><div class="game-info"><div class="game-title-row"><h3>${g.title}</h3><span class="game-rating">★ ${g.rating}</span></div><p>${g.category} · ${g.players}</p><div class="game-bottom"><span>${g.price?fa(g.price)+" سکه":"رایگان"} · ◷ ${g.time}</span><button class="card-play" data-play="${g.id}">مشاهده</button></div></div>`;grid.appendChild(card)})}
function setView(view,title){currentView=view;activeCategory="";$("#pageName").textContent=title;$("#listTitle").innerHTML=title==="خانه"?'بازی‌های <em>محبوب</em>':title;$("#listEyebrow").textContent=title==="خانه"?"برای تو انتخاب کردیم":"فهرست بازی‌ها";$("#featuredSection").style.display=view==="home"?"block":"none";let list=[...games];if(view==="popular")list.sort((a,b)=>b.popular-a.popular);if(view==="new")list=list.filter(g=>g.badge==="جدید");if(view==="favorites")list=list.filter(g=>favorites.has(g.id));render(list);document.querySelectorAll(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.view===view));}
function openGame(id){const g=games.find(x=>x.id===id);if(!g)return;$("#modalTitle").textContent=g.title;$("#modalCategory").textContent=g.category;$("#modalRating").textContent=g.rating;$("#modalDescription").textContent=g.description;$("#modalArt").className="modal-art "+g.art;$("#modalArt").innerHTML="<span>"+g.title+"</span>";$("#gameModal").classList.add("open");$("#gameModal").setAttribute("aria-hidden","false")}
document.addEventListener("click",e=>{const play=e.target.closest("[data-play]");if(play)openGame(play.dataset.play);const fav=e.target.closest("[data-favorite]");if(fav){const id=fav.dataset.favorite;favorites.has(id)?favorites.delete(id):favorites.add(id);localStorage.setItem("ars-favorites",JSON.stringify([...favorites]));fav.classList.toggle("is-favorite",favorites.has(id));fav.textContent=favorites.has(id)?"♥":"♡";if(currentView==="favorites")setView("favorites","علاقه‌مندی‌ها") }const nav=e.target.closest("[data-view]");if(nav){const names={home:"خانه",discover:"کشف بازی‌ها",popular:"محبوب‌ترین‌ها",new:"تازه‌ها",favorites:"علاقه‌مندی‌ها"};setView(nav.dataset.view,names[nav.dataset.view]);$("#sidebar").classList.remove("open")}const cat=e.target.closest("[data-category]");if(cat){activeCategory=cat.dataset.category;$("#pageName").textContent=activeCategory;$("#listTitle").textContent=activeCategory;$("#featuredSection").style.display="none";render(games.filter(g=>g.category===activeCategory));$("#sidebar").classList.remove("open")}});
$("#searchInput").addEventListener("input",e=>{const q=e.target.value.trim().toLowerCase();$("#featuredSection").style.display="none";$("#pageName").textContent="جست‌وجو";$("#listTitle").textContent="نتایج جست‌وجو";render(games.filter(g=>(g.title+" "+g.category+" "+g.description).toLowerCase().includes(q)))});
$("#modalClose").onclick=()=>{$("#gameModal").classList.remove("open");$("#gameModal").setAttribute("aria-hidden","true")};
$("#modalPlay").onclick=()=>{$("#gameModal").classList.remove("open");showToast("اجرای بازی واقعی در مرحله بعد اضافه می‌شود.")};
$("#gameModal").addEventListener("click",e=>{if(e.target.id==="gameModal")$("#modalClose").click()});
$("#menuToggle").onclick=()=>$("#sidebar").classList.toggle("open");

$("#filterButton").onclick=()=>showToast("فیلترهای پیشرفته به‌زودی اضافه می‌شوند.");
$("#seeAll").onclick=()=>setView("discover","کشف بازی‌ها");
document.addEventListener("keydown",e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"){e.preventDefault();$("#searchInput").focus()}if(e.key==="Escape")$("#modalClose").click()});
const API_BASE = "https://ars-api.sananhagh2.workers.dev";
async function loadPublishedGames(){
  try{
    const response=await fetch(API_BASE+"/api/games",{headers:{accept:"application/json"}});
    if(!response.ok) throw new Error("API unavailable");
    const data=await response.json();
    if(Array.isArray(data.games)){
      data.games.forEach(remote=>{
        const local=games.find(g=>g.id===remote.slug);
        if(local){
          local.title=remote.title;
          local.description=remote.description||local.description;
          local.category=remote.category||local.category;
          local.price=Number(remote.price_coins)||0;
        }
      });
      const published=new Set(data.games.map(g=>g.slug));
      const visible=games.filter(g=>published.has(g.id));
      if(visible.length) games.splice(0,games.length,...visible);
    }
  }catch(error){
    console.info("ARS API is not reachable; showing local demo catalogue.",error);
  }
  render([...games].sort((a,b)=>b.popular-a.popular));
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
