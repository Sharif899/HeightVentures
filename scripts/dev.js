const http=require('http'),fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..');const types={'.html':'text/html','.css':'text/css','.js':'text/javascript','.webp':'image/webp','.svg':'image/svg+xml','.png':'image/png','.json':'application/json'};
const apis={catalogue:require('../api/catalogue'),setup:require('../api/setup'),login:require('../api/login'),admin:require('../api/admin'),image:require('../api/image'),contact:require('../api/contact')};
http.createServer(async(req,res)=>{const u=new URL(req.url,'http://local');
 if(u.pathname.startsWith('/api/')){const fn=apis[u.pathname.slice(5)];if(fn)return fn(req,res)}
 const routes={'/':'index.html','/shop':'shop.html','/product':'product.html','/cart':'cart.html','/checkout':'checkout.html','/about':'about.html','/contact':'contact.html','/admin':'admin.html'};let file=routes[u.pathname]||u.pathname.slice(1);file=path.normalize(file);if(file.startsWith('..')){res.statusCode=403;return res.end()}
 const full=path.join(root,file);if(!fs.existsSync(full)||fs.statSync(full).isDirectory()){res.statusCode=404;return res.end('Not found')}
 res.setHeader('content-type',types[path.extname(full)]||'application/octet-stream');res.setHeader('content-length',fs.statSync(full).size);fs.createReadStream(full).pipe(res);
}).listen(process.env.PORT||3000,()=>console.log('Height Ventures local http://localhost:'+(process.env.PORT||3000)));
