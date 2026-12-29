const crypto=require('crypto');const core=require('../lib/core');const s=require('../lib/server');
const TYPES={'image/png':'png','image/jpeg':'jpg','image/webp':'webp'};
function imageOk(buf,type){
 if(type==='image/png')return buf.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
 if(type==='image/jpeg')return buf[0]===255&&buf[1]===216&&buf[2]===255;
 if(type==='image/webp')return buf.subarray(0,4).toString()==='RIFF'&&buf.subarray(8,12).toString()==='WEBP';
 return false;
}
module.exports=async(req,res)=>{
 try{
  const cred=await s.requireAdmin(req);
  if(req.method==='GET')return s.send(res,cred?200:401,cred?{ok:true,username:cred.username,items:await s.getCatalogue(),settings:await s.getSettings(),contact:s.officialContact(),audit:(await s.getAudit()).slice(-20).reverse()}:{error:'Sign in required'});
  if(req.method!=='POST')return s.send(res,405,{error:'Method not allowed'});
  if(!cred)return s.send(res,401,{error:'Sign in required'});
  if(!s.csrfOk(req))return s.send(res,403,{error:'Request blocked'});
  if(s.rateLimited('admin:'+cred.username,120,60*1000))return s.send(res,429,{error:'Too many requests'});
  const body=await s.readBody(req,3*1024*1024);
  let items=await s.getCatalogue();
  const audit=async(action,target='')=>s.appendAudit(cred.username,action,target);
  if(body.action==='save'){
   const e=core.validateProduct(body.product);if(e)return s.send(res,400,{error:e});
   const product=core.cleanProduct(body.product);
   await audit('save item',product.id);const i=items.findIndex(x=>x.id===product.id); if(i>=0)items[i]=product;else items.unshift(product);
   await s.saveCatalogue(items);return s.send(res,200,{ok:true,items});
  }
  if(body.action==='remove'){await audit('remove item',body.id);items=items.filter(x=>x.id!==body.id);await s.saveCatalogue(items);return s.send(res,200,{ok:true,items})}
  if(body.action==='toggle'){const it=items.find(x=>x.id===body.id);if(!it)return s.send(res,404,{error:'Item not found'});await audit('availability',it.id);it.available=body.available===true;await s.saveCatalogue(items);return s.send(res,200,{ok:true,items})}
  if(body.action==='price'){const it=items.find(x=>x.id===body.id);if(!it)return s.send(res,404,{error:'Item not found'});const price=Math.round(Number(body.price));if(!Number.isFinite(price)||price<=0)return s.send(res,400,{error:'Price must be above zero'});await audit('price update',it.id);it.price=price;await s.saveCatalogue(items);return s.send(res,200,{ok:true,items})}
  if(body.action==='import'){const e=core.validateCatalogue(body.items);if(e)return s.send(res,400,{error:e});await audit('catalogue import',body.items.length+' items');await s.saveCatalogue(body.items);return s.send(res,200,{ok:true,items:await s.getCatalogue()})}
  if(body.action==='upload'){
   if(!TYPES[body.contentType])return s.send(res,400,{error:'Upload PNG JPG or WebP only'});
   const buf=Buffer.from(String(body.data||''),'base64');
   if(!buf.length||buf.length>2*1024*1024)return s.send(res,400,{error:'Image must be under 2 MB'});
   if(!imageOk(buf,body.contentType))return s.send(res,400,{error:'Image file does not match its type'});
   await audit('image upload',body.contentType);const id=crypto.randomUUID();
   if(s.hasBlob())await s.blobPut(`images/${id}.${TYPES[body.contentType]}`,buf,body.contentType);
   else if(process.env.NODE_ENV!=='production')s.mem.images.set(id,{buf,type:body.contentType});
   else return s.send(res,503,{error:'Private storage is not connected yet'});
   return s.send(res,201,{ok:true,image:`/api/image?id=${id}`});
  }
  if(body.action==='settings'){const e=core.validateSettings(body.settings||{});if(e)return s.send(res,400,{error:e});await audit('shop details','settings');const settings=await s.saveSettings(body.settings||{});return s.send(res,200,{ok:true,items,settings})}
  if(body.action==='credentials'){
   if(!s.verifyPassword(String(body.currentPassword||''),cred.passwordHash))return s.send(res,401,{error:'Current password is not correct'});
   const username=body.username?String(body.username):cred.username;
   if(!s.validUsername(username))return s.send(res,400,{error:'Username is not valid'});
   let passwordHash=cred.passwordHash;
   if(body.newPassword){if(!s.validPassword(body.newPassword))return s.send(res,400,{error:'New password must be at least 12 characters'});passwordHash=s.hashPassword(body.newPassword)}
   await audit('owner account',username);const updated={...cred,username,passwordHash,version:(cred.version||1)+1,updatedAt:new Date().toISOString()};
   await s.saveCredentials(updated);
   return s.send(res,200,{ok:true,username},{'set-cookie':s.sessionCookie(s.signSession(updated))});
  }
  return s.send(res,400,{error:'Unknown action'});
 }catch(e){s.send(res,500,{error:e.message||'Admin action failed'})}
};
