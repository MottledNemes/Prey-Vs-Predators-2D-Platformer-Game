import crypto from 'node:crypto';

const cookieName='pvp_admin';
const maxAge=8*60*60;
const secret=()=>process.env.PVP_SESSION_SECRET||'';
export function configured(){return Boolean(process.env.PVP_DEV_CODE&&secret());}
function signature(value){return crypto.createHmac('sha256',secret()).update(value).digest('hex');}
export function token(){const expiry=String(Math.floor(Date.now()/1000)+maxAge);return expiry+'.'+signature(expiry);}
export function authorized(req){if(!configured())return false;const raw=String(req.headers.cookie||'').split(';').map(s=>s.trim()).find(s=>s.startsWith(cookieName+'='))?.slice(cookieName.length+1)||'';const [expiry,mac]=raw.split('.');if(!/^\d+$/.test(expiry)||Number(expiry)<Date.now()/1000||!mac||!/^[a-f0-9]{64}$/.test(mac))return false;return crypto.timingSafeEqual(Buffer.from(mac),Buffer.from(signature(expiry)));}
export function correctCode(code){if(!configured()||typeof code!=='string')return false;const a=crypto.createHash('sha256').update(code).digest(),b=crypto.createHash('sha256').update(process.env.PVP_DEV_CODE).digest();return crypto.timingSafeEqual(a,b);}
export function setCookie(res,req){const secure=(req.headers['x-forwarded-proto']==='https'||req.headers.host?.endsWith('.vercel.app'))?'; Secure':'';res.setHeader('Set-Cookie',`${cookieName}=${token()}; HttpOnly; SameSite=Strict; Path=/api/admin; Max-Age=${maxAge}${secure}`);}
export function json(req){return typeof req.body==='string'?JSON.parse(req.body):req.body;}
export function validBundle(bundle){if(!bundle||bundle.version!==1||typeof bundle.forestDeleted!=='boolean'||!bundle.levels||typeof bundle.levels!=='object'||Array.isArray(bundle.levels))return false;if(bundle.forest!==null&&(!bundle.forest||!Array.isArray(bundle.forest.platforms)||!Array.isArray(bundle.forest.grounds)))return false;return Object.entries(bundle.levels).length<=200&&Object.entries(bundle.levels).every(([id,level])=>/^[a-zA-Z0-9_-]{1,100}$/.test(id)&&typeof level?.name==='string'&&level.name.length<=80&&Array.isArray(level.data?.platforms)&&Array.isArray(level.data?.grounds));}
export function sameOrigin(req){const origin=req.headers.origin;if(!origin)return true;try{return new URL(origin).host===req.headers.host}catch{return false}}
export function fail(res,status,message){res.status(status).setHeader('Cache-Control','no-store');res.send(message);}
