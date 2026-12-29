const s=require('../lib/server');
module.exports=async(req,res)=>{
 if(req.method!=='GET')return s.send(res,405,{error:'Method not allowed'});
 try{const items=await s.getCatalogue();s.send(res,200,{items,settings:await s.getSettings(),contact:s.officialContact(),storage:s.hasBlob()?'connected':'seed'})}
 catch(e){s.send(res,500,{error:'Catalogue could not load'})}
};
