const json = (data, status = 200, origin = "*") => new Response(JSON.stringify(data), {
  status,
  headers: {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "access-control-allow-origin": origin,
    "access-control-allow-methods": "GET, POST, PUT, DELETE, OPTIONS",
    "access-control-allow-headers": "content-type, authorization"
  }
});
const enc = new TextEncoder();
const randomId = (bytes=24) => {
  const b = crypto.getRandomValues(new Uint8Array(bytes));
  return Array.from(b, x=>x.toString(16).padStart(2,"0")).join("");
};
const hex = b => Array.from(new Uint8Array(b), x=>x.toString(16).padStart(2,"0")).join("");
const sha256 = async value => hex(await crypto.subtle.digest("SHA-256", enc.encode(value)));
async function passwordHash(password, salt) {
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({name:"PBKDF2",salt:enc.encode(salt),iterations:100000,hash:"SHA-256"},key,256);
  return hex(bits);
}
function validOrigin(origin) {
  if (!origin) return "*";
  try {
    const u = new URL(origin);
    if (u.protocol==="https:" && (u.hostname==="ars-platform.pages.dev" || u.hostname.endsWith(".ars-platform.pages.dev"))) return origin;
    if (u.hostname==="localhost" || u.hostname==="127.0.0.1") return origin;
  } catch {}
  return "https://ars-platform.pages.dev";
}
async function bodyJson(request) { try { return await request.json(); } catch { return null; } }
async function getUser(request, env) {
  const token=(request.headers.get("authorization")||"").replace(/^Bearer\s+/i,"");
  if (!token || token.length!==64) return null;
  const tokenHash=await sha256(token);
  return env.DB.prepare("SELECT u.id,u.username,u.display_name,u.avatar_url,u.role,u.level FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at > datetime('now')").bind(tokenHash).first();
}
async function profile(user, env) {
  const wallet=await env.DB.prepare("SELECT COALESCE(SUM(amount),0) AS balance FROM wallet_ledger WHERE user_id=?").bind(user.id).first();
  return {...user, coins:Math.max(0,Number(wallet?.balance||0))};
}
export default {
  async fetch(request, env) {
    const url=new URL(request.url), origin=validOrigin(request.headers.get("origin"));
    if(request.method==="OPTIONS") return new Response(null,{status:204,headers:{"access-control-allow-origin":origin,"access-control-allow-methods":"GET, POST, PUT, DELETE, OPTIONS","access-control-allow-headers":"content-type, authorization","access-control-max-age":"86400"}});
    try {
      if(url.pathname==="/api/health" && request.method==="GET") return json({ok:true,service:"ARS API",version:"0.2.0"},200,origin);
      if(url.pathname==="/api/games" && request.method==="GET") {
        const {results}=await env.DB.prepare("SELECT id,slug,title,description,category,price_coins,reward_coins,cover_url,launch_url,is_featured,is_published FROM games WHERE is_published=1 ORDER BY is_featured DESC,created_at DESC LIMIT 100").all();
        return json({games:results},200,origin);
      }
      if(url.pathname.startsWith("/api/admin/")) {
        const admin=await getUser(request,env);
        if(!admin) return json({error:"ابتدا وارد حساب شو."},401,origin);
        if(admin.role!=="admin") return json({error:"دسترسی مدیریت نداری."},403,origin);
        if(url.pathname==="/api/admin/upload-cover" && request.method==="POST") {
          if(!env.GITHUB_TOKEN) return json({error:"آپلود هنوز پیکربندی نشده؛ توکن GitHub در تنظیمات Worker لازم است."},503,origin);
          const d=await bodyJson(request);
          const name=String(d?.name||"cover").replace(/[^a-zA-Z0-9._-]/g,"_").slice(0,80);
          const type=String(d?.type||"");
          const data=String(d?.data||"");
          const allowed={"image/png":"png","image/jpeg":"jpg","image/webp":"webp","image/gif":"gif"};
          if(!allowed[type]) return json({error:"فرمت تصویر باید PNG، JPG، WEBP یا GIF باشد."},400,origin);
          if(!data || data.length>2800000 || !/^[A-Za-z0-9+/]+={0,2}$/.test(data)) return json({error:"حجم تصویر بیش از حد مجاز است یا فایل معتبر نیست. حداکثر حجم ۲ مگابایت است."},400,origin);
          const path="uploads/covers/"+Date.now()+"-"+randomId(6)+"."+allowed[type];
          const gh=await fetch("https://api.github.com/repos/haghtalabsanan957-commits/ARS/contents/"+path,{
            method:"PUT",
            headers:{"authorization":"Bearer "+env.GITHUB_TOKEN,"accept":"application/vnd.github+json","content-type":"application/json","x-github-api-version":"2022-11-28"},
            body:JSON.stringify({message:"Upload ARS game cover: "+name,content:data})
          });
          const result=await gh.json().catch(()=>({}));
          if(!gh.ok) {
            console.error("GitHub cover upload failed",gh.status,result);
            return json({error:gh.status===401||gh.status===403?"توکن GitHub معتبر نیست یا مجوز نوشتن در مخزن را ندارد.":"آپلود در GitHub ناموفق بود؛ دوباره تلاش کن."},502,origin);
          }
          return json({ok:true,path,url:"https://raw.githubusercontent.com/haghtalabsanan957-commits/ARS/main/"+path},201,origin);
        }
        if(url.pathname==="/api/admin/games" && request.method==="GET") {
          const {results}=await env.DB.prepare("SELECT id,slug,title,description,category,price_coins,reward_coins,cover_url,launch_url,is_featured,is_published,created_at FROM games ORDER BY created_at DESC LIMIT 200").all();
          return json({games:results},200,origin);
        }
        if(url.pathname==="/api/admin/games" && request.method==="POST") {
          const d=await bodyJson(request);
          const title=String(d?.title||"").trim().slice(0,80), slug=String(d?.slug||"").trim().toLowerCase();
          const description=String(d?.description||"").trim().slice(0,1000), category=String(d?.category||"other").trim().slice(0,40);
          const launch=String(d?.launch_url||"").trim(), cover=String(d?.cover_url||"").trim();
          const price=Math.max(0,Math.min(100000,Number(d?.price_coins)||0)), reward=Math.max(0,Math.min(100000,Number(d?.reward_coins)||0));
          if(!title || !/^[a-z0-9-]{3,50}$/.test(slug)) return json({error:"عنوان و شناسه انگلیسی معتبر وارد کن."},400,origin);
          try { const u=new URL(launch); if(u.protocol!=="https:") throw 0; } catch { return json({error:"لینک اجرای بازی باید یک آدرس HTTPS معتبر باشد."},400,origin); }
          if(cover){try{const u=new URL(cover);if(u.protocol!=="https:")throw 0;}catch{return json({error:"لینک تصویر باید HTTPS باشد."},400,origin)}}
          const id=randomId(16);
          await env.DB.prepare("INSERT INTO games (id,slug,title,description,category,cover_url,launch_url,price_coins,reward_coins,is_featured,is_published) VALUES (?,?,?,?,?,?,?,?,?,?,?)").bind(id,slug,title,description,category,cover||null,launch,price,reward,d?.is_featured?1:0,d?.is_published===false?0:1).run();
          return json({ok:true,id},201,origin);
        }
        const match=url.pathname.match(/^\/api\/admin\/games\/([a-f0-9]+)$/);
        if(match && request.method==="PUT") {
          const d=await bodyJson(request), id=match[1];
          const title=String(d?.title||"").trim().slice(0,80), slug=String(d?.slug||"").trim().toLowerCase(), launch=String(d?.launch_url||"").trim(), cover=String(d?.cover_url||"").trim();
          if(!title || !/^[a-z0-9-]{3,50}$/.test(slug)) return json({error:"عنوان و شناسه انگلیسی معتبر وارد کن."},400,origin);
          try{if(new URL(launch).protocol!=="https:")throw 0}catch{return json({error:"لینک بازی باید HTTPS باشد."},400,origin)}
          try{if(cover && new URL(cover).protocol!=="https:")throw 0}catch{return json({error:"لینک تصویر باید HTTPS باشد."},400,origin)}
          await env.DB.prepare("UPDATE games SET slug=?,title=?,description=?,category=?,cover_url=?,launch_url=?,price_coins=?,reward_coins=?,is_featured=?,is_published=?,updated_at=datetime('now') WHERE id=?").bind(slug,title,String(d.description||"").slice(0,1000),String(d.category||"other").slice(0,40),cover||null,launch,Math.max(0,Math.min(100000,Number(d.price_coins)||0)),Math.max(0,Math.min(100000,Number(d.reward_coins)||0)),d.is_featured?1:0,d.is_published===false?0:1,id).run();
          return json({ok:true},200,origin);
        }
        if(match && request.method==="DELETE") {
          const id=match[1];
          const game=await env.DB.prepare("SELECT id FROM games WHERE id=?").bind(id).first();
          if(!game) return json({error:"این بازی پیدا نشد یا قبلاً حذف شده است."},404,origin);
          // Remove dependent records first; otherwise D1 foreign-key constraints block deletion.
          await env.DB.batch([
            env.DB.prepare("DELETE FROM favorites WHERE game_id=?").bind(id),
            env.DB.prepare("DELETE FROM game_sessions WHERE game_id=?").bind(id),
            env.DB.prepare("DELETE FROM purchases WHERE game_id=?").bind(id),
            env.DB.prepare("DELETE FROM games WHERE id=?").bind(id)
          ]);
          return json({ok:true,deleted_id:id},200,origin);
        }
        return json({error:"Not found"},404,origin);
      }
      if(url.pathname==="/api/auth/register" && request.method==="POST") {
        const data=await bodyJson(request);
        const username=String(data?.username||"").trim().toLowerCase();
        const password=String(data?.password||"");
        const displayName=String(data?.display_name||username).trim().slice(0,40);
        if(!/^[a-z0-9_]{3,20}$/.test(username)) return json({error:"نام کاربری باید ۳ تا ۲۰ نویسه و فقط شامل حروف انگلیسی، عدد یا _ باشد."},400,origin);
        if(password.length<8 || password.length>128) return json({error:"رمز عبور باید حداقل ۸ و حداکثر ۱۲۸ نویسه باشد."},400,origin);
        const exists=await env.DB.prepare("SELECT id FROM users WHERE username=?").bind(username).first();
        if(exists) return json({error:"این نام کاربری قبلاً ثبت شده است."},409,origin);
        const id=randomId(16), salt=randomId(16), hash=await passwordHash(password,salt);
        const token=randomId(32), tokenHash=await sha256(token);
        await env.DB.batch([
          env.DB.prepare("INSERT INTO users (id,username,display_name,password_hash) VALUES (?,?,?,?)").bind(id,username,displayName||username,salt+":"+hash),
          env.DB.prepare("INSERT INTO wallet_ledger (id,user_id,amount,reason,idempotency_key) VALUES (?,?,120,'welcome_bonus',?)").bind(randomId(16),id,"welcome:"+id),
          env.DB.prepare("INSERT INTO sessions (id,user_id,token_hash,expires_at) VALUES (?,?,?,datetime('now','+30 days'))").bind(randomId(16),id,tokenHash)
        ]);
        const user=await env.DB.prepare("SELECT id,username,display_name,avatar_url,role,level FROM users WHERE id=?").bind(id).first();
        return json({token,user:await profile(user,env)},201,origin);
      }
      if(url.pathname==="/api/auth/login" && request.method==="POST") {
        const data=await bodyJson(request), username=String(data?.username||"").trim().toLowerCase(), password=String(data?.password||"");
        const user=await env.DB.prepare("SELECT id,username,display_name,avatar_url,role,level,password_hash FROM users WHERE username=?").bind(username).first();
        if(!user?.password_hash) return json({error:"نام کاربری یا رمز عبور اشتباه است."},401,origin);
        const [salt,stored]=user.password_hash.split(":");
        if(!salt || await passwordHash(password,salt)!==stored) return json({error:"نام کاربری یا رمز عبور اشتباه است."},401,origin);
        const token=randomId(32), tokenHash=await sha256(token);
        await env.DB.prepare("INSERT INTO sessions (id,user_id,token_hash,expires_at) VALUES (?,?,?,datetime('now','+30 days'))").bind(randomId(16),user.id,tokenHash).run();
        delete user.password_hash;
        return json({token,user:await profile(user,env)},200,origin);
      }
      if(url.pathname==="/api/auth/me" && request.method==="GET") {
        const user=await getUser(request,env);
        if(!user) return json({error:"نشست معتبر نیست."},401,origin);
        return json({user:await profile(user,env)},200,origin);
      }
      if(url.pathname==="/api/auth/change-username" && request.method==="POST") {
        const user=await getUser(request,env), data=await bodyJson(request);
        if(!user) return json({error:"ابتدا وارد حساب شو."},401,origin);
        const username=String(data?.username||"").trim().toLowerCase(), password=String(data?.password||"");
        if(!/^[a-z0-9_]{3,20}$/.test(username)) return json({error:"نام کاربری باید ۳ تا ۲۰ نویسه و شامل حروف انگلیسی، عدد یا _ باشد."},400,origin);
        const row=await env.DB.prepare("SELECT password_hash FROM users WHERE id=?").bind(user.id).first();
        const [salt,stored]=(row?.password_hash||"").split(":");
        if(!salt || await passwordHash(password,salt)!==stored) return json({error:"رمز عبور فعلی اشتباه است."},401,origin);
        try { await env.DB.prepare("UPDATE users SET username=?,updated_at=datetime('now') WHERE id=?").bind(username,user.id).run(); }
        catch { return json({error:"این نام کاربری قبلاً گرفته شده است."},409,origin); }
        const updated=await env.DB.prepare("SELECT id,username,display_name,avatar_url,role,level FROM users WHERE id=?").bind(user.id).first();
        return json({user:await profile(updated,env)},200,origin);
      }
      if(url.pathname==="/api/auth/change-password" && request.method==="POST") {
        const user=await getUser(request,env), data=await bodyJson(request);
        if(!user) return json({error:"ابتدا وارد حساب شو."},401,origin);
        const current=String(data?.current_password||""), next=String(data?.new_password||"");
        if(next.length<8 || next.length>128) return json({error:"رمز جدید باید حداقل ۸ و حداکثر ۱۲۸ نویسه باشد."},400,origin);
        const row=await env.DB.prepare("SELECT password_hash FROM users WHERE id=?").bind(user.id).first();
        const [salt,stored]=(row?.password_hash||"").split(":");
        if(!salt || await passwordHash(current,salt)!==stored) return json({error:"رمز عبور فعلی اشتباه است."},401,origin);
        const newSalt=randomId(16), newHash=await passwordHash(next,newSalt);
        await env.DB.prepare("UPDATE users SET password_hash=?,updated_at=datetime('now') WHERE id=?").bind(newSalt+":"+newHash,user.id).run();
        const currentToken=(request.headers.get("authorization")||"").replace(/^Bearer\s+/i,"");
        if(currentToken.length===64) await env.DB.prepare("DELETE FROM sessions WHERE user_id=? AND token_hash<>?").bind(user.id,await sha256(currentToken)).run();
        return json({ok:true},200,origin);
      }
      if(url.pathname==="/api/auth/logout" && request.method==="POST") {
        const token=(request.headers.get("authorization")||"").replace(/^Bearer\s+/i,"");
        if(token.length===64) await env.DB.prepare("DELETE FROM sessions WHERE token_hash=?").bind(await sha256(token)).run();
        return json({ok:true},200,origin);
      }
      return json({error:"Not found"},404,origin);
    } catch(error) {
      console.error("ARS API error",error);
      return json({error:"خطای داخلی سرور رخ داد."},500,origin);
    }
  }
};