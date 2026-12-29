const s=require('../lib/server');
module.exports=async(req,res)=>{
 const id=new URL(req.url,'http://local').searchParams.get('id')||'';
 if(!/^[a-f0-9-]{36}$/.test(id))return s.send(res,400,{error:'Bad image id'});
 for(const ext of ['png','jpg','webp']){
  const type=ext==='jpg'?'image/jpeg':'image/'+ext;
  if(s.hasBlob()){
   try{const blob=require('@vercel/blob');const r=await blob.get(`images/${id}.${ext}`,{access:'private'});if(r&&r.statusCode===200){res.statusCode=200;res.setHeader('content-type',type);res.setHeader('cache-control','public, max-age=86400, immutable');res.setHeader('x-content-type-options','nosniff');const chunks=[];for await(const c of r.stream)chunks.push(Buffer.from(c));const buf=Buffer.concat(chunks);return res.end(buf)}}catch{}
  }else if(s.mem.images.has(id)){const im=s.mem.images.get(id);res.statusCode=200;res.setHeader('content-type',im.type);return res.end(im.buf)}
 }
 return s.send(res,404,{error:'Image not found'});
};
