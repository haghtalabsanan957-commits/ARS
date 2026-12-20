const json = (data, status = 200, origin = "*") => new Response(JSON.stringify(data), {
  status,
  headers: {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "access-control-allow-origin": origin,
    "access-control-allow-methods": "GET, POST, OPTIONS",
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
    if(request.method==="OPTIONS") return new Response(null,{status:204,headers:{"access-control-allow-origin":origin,"access-control-allow-methods":"GET, POST, OPTIONS","access-control-allow-headers":"content-type, authorization","access-control-max-age":"86400"}});
    try {
      if(url.pathname==="/api/health" && request.method==="GET") return json({ok:true,service:"ARS API",version:"0.2.0"},200,origin);
      if(url.pathname==="/api/games" && request.method==="GET") {
        const {results}=await env.DB.prepare("SELECT id,slug,title,description,category,price_coins,cover_url,is_featured,is_published FROM games WHERE is_published=1 ORDER BY is_featured DESC,created_at DESC LIMIT 100").all();
        return json({games:results},200,origin);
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