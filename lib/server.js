'use strict';
const crypto=require('crypto');
const core=require('./core');
let blob=null; try{blob=require('@vercel/blob')}catch{}
const mem={catalogue:null,credentials:null,lock:null,images:new Map()};
function officialWhatsApp(){const v=String(process.env.HEIGHT_WHATSAPP_NUMBER||'').replace(/\D/g,'');return /^234[789][01]\d{8}$/.test(v)?v:core.WHATSAPP}
function officialContact(){const whatsapp=officialWhatsApp();return{whatsapp,display:whatsapp===core.WHATSAPP?core.WHATSAPP_DISPLAY:'0'+whatsapp.slice(3),locked:true}}
function whatsappUrl(message){return 'https://wa.me/'+officialWhatsApp()+'?text='+encodeURIComponent(message)}
function hasBlob(){return Boolean(blob&&process.env.BLOB_READ_WRITE_TOKEN)}
async function blobGet(path){
 if(!hasBlob())return null;
 try{const r=await blob.get(path,{access:'private'}); if(!r||r.statusCode!==200)return null; const chunks=[];for await(const c of r.stream)chunks.push(Buffer.from(c));return Buffer.concat(chunks).toString('utf8')}catch{return null}
}
async function blobPut(path,body,contentType){
 if(!hasBlob())throw new Error('Storage is not connected');
 return blob.put(path,body,{access:'private',allowOverwrite:true,addRandomSuffix:false,contentType,cacheControlMaxAge:0});
}
async function readJson(path,fallback){
 if(hasBlob()){const t=await blobGet(path); if(t){try{return JSON.parse(t)}catch{return fallback}} return fallback}
 return process.env.NODE_ENV==='production'?fallback:(mem[path]??fallback);
}
async function writeJson(path,value){
 if(hasBlob()){await blobPut(path,JSON.stringify(value),'application/json');return}
 if(process.env.NODE_ENV==='production')throw new Error('Storage is not connected');
 mem[path]=value;
}
async function getCatalogue(){const items=await readJson('catalogue.json',null); return Array.isArray(items)&&items.length?items:core.SEED}
async function saveCatalogue(items){const e=core.validateCatalogue(items);if(e)throw new Error(e);await writeJson('catalogue.json',items.map(core.cleanProduct));return items}
async function getSettings(){const v=await readJson('settings.json',null);return core.cleanSettings(v||{})}
async function saveSettings(v){const e=core.validateSettings(v);if(e)throw new Error(e);const clean=core.cleanSettings(v);await writeJson('settings.json',clean);return clean}
async function getAudit(){const v=await readJson('audit.json',[]);return Array.isArray(v)?v:[]}
async function appendAudit(actor,action,target=''){
 const audit=await getAudit();const prev=audit.length?audit[audit.length-1].hash:'GENESIS';
 const entry={at:new Date().toISOString(),actor:String(actor||'owner').slice(0,32),action:String(action).slice(0,40),target:String(target||'').slice(0,120),prev};
 entry.hash=crypto.createHash('sha256').update(JSON.stringify(entry)).digest('hex');
 audit.push(entry);await writeJson('audit.json',audit.slice(-500));return entry;
}
async function getCredentials(){return readJson('credentials.json',null)}
async function saveCredentials(c){await writeJson('credentials.json',c)}
function hashPassword(password){
 const salt=crypto.randomBytes(16).toString('hex');
 const hash=crypto.scryptSync(password,salt,64,{N:16384,r:8,p:1}).toString('hex');
 return `scrypt$16384$8$1$${salt}$${hash}`;
}
function verifyPassword(password,stored){
 try{const[,N,r,p,salt,hash]=String(stored).split('$');const calc=crypto.scryptSync(password,salt,64,{N:+N,r:+r,p:+p});return crypto.timingSafeEqual(calc,Buffer.from(hash,'hex'))}catch{return false}
}
function secret(){return process.env.SESSION_SECRET||''}
function signSession(cred){
 if(secret().length<32)throw new Error('Session secret is not set');
 const payload={sub:cred.username,ver:cred.version||1,exp:Date.now()+8*60*60*1000,iat:Date.now()};
 const body=Buffer.from(JSON.stringify(payload)).toString('base64url');
 const sig=crypto.createHmac('sha256',secret()).update(body).digest('base64url');
 return `${body}.${sig}`;
}
function parseCookies(req){const out={};for(const part of String(req.headers.cookie||'').split(';')){const i=part.indexOf('=');if(i>0)out[part.slice(0,i).trim()]=decodeURIComponent(part.slice(i+1).trim())}return out}
async function requireAdmin(req){
 const token=parseCookies(req).hv_session; if(!token||secret().length<32)return null;
 const [body,sig]=token.split('.'); if(!body||!sig)return null;
 const expect=crypto.createHmac('sha256',secret()).update(body).digest('base64url');
 if(sig.length!==expect.length||!crypto.timingSafeEqual(Buffer.from(sig),Buffer.from(expect)))return null;
 let payload;try{payload=JSON.parse(Buffer.from(body,'base64url').toString())}catch{return null}
 if(!payload.exp||payload.exp<Date.now())return null;
 const cred=await getCredentials(); if(!cred||cred.username!==payload.sub||(cred.version||1)!==payload.ver)return null;
 return cred;
}
function csrfOk(req){
 const origin=req.headers.origin,host=req.headers.host;
 if(origin){try{if(new URL(origin).host!==host)return false}catch{return false}}
 return req.headers['x-height-admin']==='1';
}
function publicOk(req){
 const origin=req.headers.origin,host=req.headers.host;
 if(origin){try{if(new URL(origin).host!==host)return false}catch{return false}}
 return req.headers['x-height-public']==='1';
}
function clientIp(req){return String(req.headers['x-forwarded-for']||req.socket?.remoteAddress||'unknown').split(',')[0].trim().slice(0,64)}
const attempts=new Map();
function rateLimited(key,limit=10,windowMs=15*60*1000){
 const now=Date.now();const arr=(attempts.get(key)||[]).filter(t=>now-t<windowMs);arr.push(now);attempts.set(key,arr);return arr.length>limit;
}
async function checkLock(username){
 const lock=await readJson('lock.json',{});const rec=lock[username];return rec&&rec.until>Date.now()?rec:null;
}
async function recordFailure(username){
 const lock=await readJson('lock.json',{});const rec=lock[username]||{fails:0,until:0};rec.fails++;if(rec.fails>=5){rec.until=Date.now()+15*60*1000;rec.fails=0}lock[username]=rec;await writeJson('lock.json',lock);return rec;
}
async function clearFailures(username){const lock=await readJson('lock.json',{});delete lock[username];await writeJson('lock.json',lock)}
function send(res,status,obj,extra={}){res.statusCode=status;res.setHeader('content-type','application/json; charset=utf-8');res.setHeader('cache-control','no-store');res.setHeader('content-security-policy',"default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");res.setHeader('x-content-type-options','nosniff');res.setHeader('x-frame-options','DENY');res.setHeader('referrer-policy','no-referrer');res.setHeader('permissions-policy','camera=(), microphone=(), geolocation=()');res.setHeader('cross-origin-opener-policy','same-origin');res.setHeader('cross-origin-resource-policy','same-origin');for(const[k,v]of Object.entries(extra))res.setHeader(k,v);res.end(JSON.stringify(obj))}
async function readBody(req,limit=3*1024*1024){
 const chunks=[];let size=0;for await(const c of req){size+=c.length;if(size>limit)throw new Error('Request is too large');chunks.push(c)}
 const text=Buffer.concat(chunks).toString('utf8'); if(!text)return {}; return JSON.parse(text);
}
function sessionCookie(token){return `hv_session=${encodeURIComponent(token)}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${8*60*60}`}
function clearCookie(){return 'hv_session=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0'}
function validUsername(u){return /^[a-zA-Z0-9._]{3,32}$/.test(String(u||''))}
function validPassword(p){return typeof p==='string'&&p.length>=12&&p.length<=128}
module.exports={officialWhatsApp,officialContact,whatsappUrl,getAudit,appendAudit,publicOk,clientIp,hasBlob,blobPut,blobGet,getCatalogue,saveCatalogue,getSettings,saveSettings,getCredentials,saveCredentials,hashPassword,verifyPassword,signSession,requireAdmin,csrfOk,rateLimited,checkLock,recordFailure,clearFailures,send,readBody,sessionCookie,clearCookie,validUsername,validPassword,mem};
