const crypto=require('crypto');const s=require('../lib/server');
module.exports=async(req,res)=>{
 try{
  const cred=await s.getCredentials();
  if(req.method==='GET')return s.send(res,200,{setupRequired:!cred,storageReady:s.hasBlob(),setupTokenReady:Boolean(process.env.SETUP_TOKEN&&process.env.SETUP_TOKEN.length>=16),sessionReady:Boolean(process.env.SESSION_SECRET&&process.env.SESSION_SECRET.length>=32)});
  if(req.method!=='POST')return s.send(res,405,{error:'Method not allowed'});
  if(cred)return s.send(res,409,{error:'Owner account already exists. Sign in instead.'});
  if(!s.csrfOk(req))return s.send(res,403,{error:'Request blocked'});
  if(s.rateLimited('setup:'+(req.headers['x-forwarded-for']||'local'),5))return s.send(res,429,{error:'Too many attempts. Wait 15 minutes.'});
  if(!s.hasBlob()&&process.env.NODE_ENV==='production')return s.send(res,503,{error:'Private storage is not connected yet'});
  const body=await s.readBody(req,10000);
  const expected=process.env.SETUP_TOKEN||'';
  if(expected.length<16||typeof body.setupToken!=='string'||body.setupToken.length!==expected.length||!crypto.timingSafeEqual(Buffer.from(body.setupToken),Buffer.from(expected)))return s.send(res,403,{error:'Setup code is not correct'});
  if(!s.validUsername(body.username))return s.send(res,400,{error:'Username must be 3 to 32 letters numbers dots or underscores'});
  if(!s.validPassword(body.password))return s.send(res,400,{error:'Password must be at least 12 characters'});
  const record={username:body.username,passwordHash:s.hashPassword(body.password),version:1,createdAt:new Date().toISOString()};
  await s.saveCredentials(record);
  const token=s.signSession(record);
  s.send(res,201,{ok:true,username:record.username},{'set-cookie':s.sessionCookie(token)});
 }catch(e){s.send(res,500,{error:e.message||'Setup failed'})}
};
