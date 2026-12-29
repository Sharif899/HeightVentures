'use strict';
const core=require('../lib/core');const s=require('../lib/server');
module.exports=async(req,res)=>{
 try{
  if(req.method!=='POST')return s.send(res,405,{error:'Method not allowed'});
  if(!s.publicOk(req))return s.send(res,403,{error:'Request blocked'});
  const body=await s.readBody(req,16384);
  const kind=body.kind==='checkout'?'checkout':'contact';
  if(s.rateLimited('public:'+kind+':'+s.clientIp(req),kind==='checkout'?12:8,10*60*1000))return s.send(res,429,{error:'Too many requests. Please wait and try again.'});
  const spam=core.validateAntiSpam(body);if(spam)return s.send(res,400,{error:spam});
  let message='';
  if(kind==='contact'){
   const e=core.validateContactMessage(body.message);if(e)return s.send(res,400,{error:e});
   message=String(body.message).trim();
  }else{
   const customer=body.customer||{};const e=core.validateCheckout(customer);if(e)return s.send(res,400,{error:e});
   const items=await s.getCatalogue();
   message=core.orderMessage(body.cart||{},items,customer);
   if(!message)return s.send(res,400,{error:'Your cart is empty or items are unavailable.'});
  }
  const url=s.whatsappUrl(message);
  if(!core.isOfficialWhatsAppUrl(url,s.officialWhatsApp()))return s.send(res,500,{error:'Contact link could not be verified'});
  return s.send(res,200,{ok:true,url});
 }catch(e){return s.send(res,400,{error:e.message||'Request blocked'})}
};
