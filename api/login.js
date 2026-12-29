const s=require('../lib/server');
module.exports=async(req,res)=>{
 try{
  if(req.method==='DELETE'){if(!s.csrfOk(req))return s.send(res,403,{error:'Request blocked'});return s.send(res,200,{ok:true},{'set-cookie':s.clearCookie()})}
  if(req.method!=='POST')return s.send(res,405,{error:'Method not allowed'});
  if(!s.csrfOk(req))return s.send(res,403,{error:'Request blocked'});
  const body=await s.readBody(req,10000);const username=String(body.username||'');
  if(s.rateLimited('login:'+(req.headers['x-forwarded-for']||'local')+':'+username,10))return s.send(res,429,{error:'Too many attempts. Wait 15 minutes.'});
  const lock=await s.checkLock(username);if(lock)return s.send(res,423,{error:'Account locked for 15 minutes after failed attempts'});
  const cred=await s.getCredentials();
  if(!cred)return s.send(res,409,{error:'Owner setup is not complete yet'});
  if(username!==cred.username||!s.verifyPassword(String(body.password||''),cred.passwordHash)){await s.recordFailure(username);return s.send(res,401,{error:'Username or password is not correct'})}
  await s.clearFailures(username);
  s.send(res,200,{ok:true,username:cred.username},{'set-cookie':s.sessionCookie(s.signSession(cred))});
 }catch(e){s.send(res,500,{error:'Sign in failed'})}
};
