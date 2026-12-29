const test=require('node:test');const assert=require('node:assert');
process.env.SESSION_SECRET='test-secret-test-secret-test-secret-1234';
const C=require('../lib/core');const S=require('../lib/server');
test('seed catalogue is real and valid',()=>{assert.equal(C.validateCatalogue(C.SEED),'');assert.ok(C.SEED.length>=12);assert.ok(C.SEED.every(i=>i.price>0&&i.name&&i.unit))});
test('cart totals and unavailable exclusion',()=>{const items=[{id:'a',name:'A',category:'Fish',price:1000,unit:'1 kg',description:'',available:true},{id:'b',name:'B',category:'Fish',price:500,unit:'1 kg',description:'',available:false}];const t=C.cartTotals({a:3,b:2},items);assert.equal(t.count,3);assert.equal(t.total,3000)});
test('whatsapp order message and number',()=>{const m=C.orderMessage({'whole-chicken':2},C.SEED,{name:'Ada',address:'Osogbo'});assert.match(m,/Whole Chicken/);assert.match(m,/Total: ₦13,000/);assert.ok(C.whatsappUrl(m).startsWith('https://wa.me/2348062783258?text='))});
test('search and category filter',()=>{assert.ok(C.filterItems(C.SEED,'catfish').length===1);assert.ok(C.filterItems(C.SEED,'','Fish').every(i=>i.category==='Fish'))});
test('xss escaping',()=>{assert.equal(C.esc('<script>alert(1)</script>'),'&lt;script&gt;alert(1)&lt;/script&gt;')});
test('product validation rejects bad price category image',()=>{assert.ok(C.validateProduct({name:'X',category:'Fish',price:0}));assert.ok(C.validateProduct({name:'X',category:'Nope',price:10}));assert.ok(C.validateProduct({name:'X',category:'Fish',price:10,image:'javascript:alert(1)'}))});
test('password hash verifies and rejects wrong',()=>{const h=S.hashPassword('correct horse battery');assert.ok(S.verifyPassword('correct horse battery',h));assert.equal(S.verifyPassword('wrong password here',h),false);assert.ok(!h.includes('correct'))});
test('session sign expiry version and tamper',async()=>{const cred={username:'owner',version:2};await S.saveCredentials({...cred,passwordHash:S.hashPassword('correct horse battery')});const token=S.signSession(cred);const req={headers:{cookie:'hv_session='+encodeURIComponent(token)}};assert.equal((await S.requireAdmin(req)).username,'owner');const bad={headers:{cookie:'hv_session='+encodeURIComponent(token+'x')}};assert.equal(await S.requireAdmin(bad),null)});
test('csrf requires header and same origin',()=>{assert.equal(S.csrfOk({headers:{host:'x.test',origin:'https://evil.test','x-height-admin':'1'}}),false);assert.equal(S.csrfOk({headers:{host:'x.test',origin:'https://x.test'}}),false);assert.equal(S.csrfOk({headers:{host:'x.test',origin:'https://x.test','x-height-admin':'1'}}),true)});
test('rate limit triggers',()=>{let last=false;for(let i=0;i<6;i++)last=S.rateLimited('testkey',5);assert.equal(last,true)});
test('admin catalogue save remove price toggle in memory store',async()=>{await S.saveCatalogue(C.SEED);let items=await S.getCatalogue();items[0].price=7000;await S.saveCatalogue(items);assert.equal((await S.getCatalogue())[0].price,7000);await S.saveCatalogue(items.slice(1));assert.equal((await S.getCatalogue()).length,C.SEED.length-1)});
test('lockout after five failures',async()=>{for(let i=0;i<5;i++)await S.recordFailure('lockme');assert.ok(await S.checkLock('lockme'));await S.clearFailures('lockme');assert.equal(await S.checkLock('lockme'),null)});
const fs=require('fs');const path=require('path');const rootDir=path.join(__dirname,'..');
test('multi page routes exist with seo and footer links',()=>{
 const pages={ 'index.html':'Home','shop.html':'Shop','product.html':'Product','cart.html':'Cart','checkout.html':'Checkout','about.html':'About','contact.html':'Contact','admin.html':'Owner Admin'};
 for(const [file,title] of Object.entries(pages)){const html=fs.readFileSync(path.join(rootDir,file),'utf8');
  assert.match(html,new RegExp('<title>'+title));assert.match(html,/name="description"/);assert.match(html,/rel="icon"/);
  for(const href of ['href="/"','href="/shop"','href="/cart"','href="/checkout"','href="/about"','href="/contact"','href="/admin"'])assert.ok(html.includes(href),file+' missing '+href);
  assert.ok(!html.includes('href="#"'),file+' has dead hash link');assert.ok(!/coming soon/i.test(html),file+' has placeholder text');}
});
test('ordering journey quantity cart checkout whatsapp message',()=>{
 let cart={};cart=C.addToCart(cart,'catfish',2);cart=C.addToCart(cart,'whole-chicken',1);cart=C.addToCart(cart,'catfish',1);
 const t=C.cartTotals(cart,C.SEED);assert.equal(t.count,4);assert.equal(t.total,3*4800+6500);
 const customer={name:'Ada Bello',phone:'08062783258',address:'Ring Road Osogbo',note:'Call on arrival',fulfilment:'delivery'};
 assert.equal(C.validateCheckout(customer),'');
 const m=C.orderMessage(cart,C.SEED,customer);
 assert.match(m,/Catfish \(1 kg pack\) x 3 at ₦4,800 each = ₦14,400/);assert.match(m,/Total: ₦20,900/);
 assert.match(m,/Name: Ada Bello/);assert.match(m,/Phone: 08062783258/);assert.match(m,/Delivery address in Osogbo: Ring Road Osogbo/);
 assert.match(m,/Delivery note: Call on arrival/);assert.ok(C.whatsappUrl(m).startsWith('https://wa.me/2348062783258?text='));
});
test('checkout validation delivery pickup phone',()=>{
 assert.ok(C.validateCheckout({name:'A',phone:'08062783258',address:'Ring Road Osogbo'}));
 assert.ok(C.validateCheckout({name:'Ada Bello',phone:'123',address:'Ring Road Osogbo'}));
 assert.ok(C.validateCheckout({name:'Ada Bello',phone:'08062783258',address:'',fulfilment:'delivery'}));
 assert.equal(C.validateCheckout({name:'Ada Bello',phone:'08062783258',address:'',fulfilment:'pickup'}),'');
});
test('sorting and shop settings validation',()=>{
 assert.equal(C.sortItems(C.SEED,'price-low')[0].price,Math.min(...C.SEED.map(i=>i.price)));
 assert.equal(C.sortItems(C.SEED,'price-high')[0].price,Math.max(...C.SEED.map(i=>i.price)));
 assert.equal(C.validateSettings(C.DEFAULT_SETTINGS),'');assert.ok(C.validateSettings({location:'',hours:'x',about:'x',delivery:'x'}));
});
test('settings save and load in memory store',async()=>{
 const saved=await S.saveSettings({location:'Osogbo, Osun State',hours:'Mon to Sat 8am to 8pm',about:'Quality frozen foods in Osogbo.',delivery:'Delivery in Osogbo, pickup by arrangement.'});
 assert.equal(saved.hours,'Mon to Sat 8am to 8pm');assert.equal((await S.getSettings()).location,'Osogbo, Osun State');
});
test('all internal page links resolve to files',()=>{
 const routeFile={'/':'index.html','/shop':'shop.html','/product':'product.html','/cart':'cart.html','/checkout':'checkout.html','/about':'about.html','/contact':'contact.html','/admin':'admin.html'};
 for(const file of Object.values(routeFile)){const html=fs.readFileSync(path.join(rootDir,file),'utf8');
  for(const match of html.matchAll(/href="(\/[^"#?]*)/g)){const route=match[1];
   if(route.startsWith('/assets/')||route==='/styles.css'){assert.ok(fs.existsSync(path.join(rootDir,route.slice(1))),route);continue}
   assert.ok(routeFile[route],file+' unknown route '+route);}}
});
test('core and app scripts parse together without global name clash',()=>{
 const vm=require('vm');
 const code=fs.readFileSync(path.join(rootDir,'lib/core.js'),'utf8')+'\n'+fs.readFileSync(path.join(rootDir,'app.js'),'utf8');
 assert.doesNotThrow(()=>new vm.Script(code));
});
test('exact green design logo assets navigation mobile bar',()=>{
 for(const f of ['assets/logo.svg','assets/logo.png','assets/favicon.svg','assets/heroexact.webp','assets/chicken.webp','assets/turkey.webp','assets/catfish.webp','assets/vegetables.webp'])assert.ok(fs.existsSync(path.join(rootDir,f)),f);
 for(const file of ['index.html','shop.html','product.html','cart.html','checkout.html','about.html','contact.html','admin.html']){
  const html=fs.readFileSync(path.join(rootDir,file),'utf8');
  assert.match(html,/\/assets\/logo\.svg/);assert.match(html,/\/assets\/favicon\.svg/);
  assert.match(html,/Categories/);assert.match(html,/About Us/);assert.match(html,/mobilenav/);assert.match(html,/Order Now/);}
 const home=fs.readFileSync(path.join(rootDir,'index.html'),'utf8');
 assert.match(home,/Fresh Frozen Foods/);assert.match(home,/Shop Our Products/);assert.match(home,/heroexact\.webp/);assert.match(home,/featurestrip/);
 const css=fs.readFileSync(path.join(rootDir,'styles.css'),'utf8');
 assert.match(css,/--green:#009444/);assert.match(css,/--navy:#062f42/);assert.match(css,/\.mobilenav/);
 assert.equal(C.SEED.find(i=>i.id==='whole-chicken').image,'/assets/chicken.webp');
 assert.equal(C.validateProduct({name:'X',category:'Fish',price:10,image:'/assets/catfish.webp'}),'');
 assert.ok(C.validateProduct({name:'X',category:'Fish',price:10,image:'/assets/../../etc/passwd'}));
});

test('contact number locked against admin settings and product override',async()=>{
 assert.equal(C.WHATSAPP,'2348062783258');assert.equal(C.CONTACT.locked,true);assert.ok(Object.isFrozen(C.CONTACT));
 assert.match(C.validateSettings({...C.DEFAULT_SETTINGS,whatsapp:'2349000000000'}),/locked/);
 assert.match(C.validateSettings({...C.DEFAULT_SETTINGS,phone:'09000000000'}),/locked/);
 assert.match(C.validateSettings({...C.DEFAULT_SETTINGS,about:'Call 0900 000 0000 now'}),/locked/);
 assert.match(C.validateSettings({...C.DEFAULT_SETTINGS,delivery:'Order at wa.me/2349000000000'}),/locked/);
 assert.match(C.validateSettings({...C.DEFAULT_SETTINGS,hours:'Mail evil@example.com'}),/locked/);
 await assert.rejects(()=>S.saveSettings({...C.DEFAULT_SETTINGS,whatsapp:'2349000000000'}),/locked/);
 assert.deepEqual(Object.keys(C.cleanSettings({...C.DEFAULT_SETTINGS,whatsapp:'2349000000000'})).sort(),['about','delivery','hours','location']);
 assert.match(C.validateProduct({name:'Fish 09000000000',category:'Fish',price:10}),/locked/);
 assert.match(C.validateProduct({name:'Fish',category:'Fish',price:10,description:'Chat wa.me/2349000000000'}),/locked/);
 const adminHtml=fs.readFileSync(path.join(rootDir,'admin.html'),'utf8');
 assert.match(adminHtml,/Locked contact/);assert.ok(!/id="sWhatsapp"|id="sPhone"|id="sContact"/.test(adminHtml));
});
test('official whatsapp url validation rejects redirected contacts',()=>{
 assert.ok(C.isOfficialWhatsAppUrl(C.whatsappUrl('hello')));
 assert.equal(C.isOfficialWhatsAppUrl('https://wa.me/2349000000000?text=hi'),false);
 assert.equal(C.isOfficialWhatsAppUrl('https://wa.me.evil.test/2348062783258'),false);
 assert.equal(C.isOfficialWhatsAppUrl('http://wa.me/2348062783258'),false);
 assert.equal(S.officialWhatsApp(),'2348062783258');
});
test('contact and checkout anti spam honeypot timing links',()=>{
 const now=Date.now();
 assert.equal(C.validateAntiSpam({companyWebsite:'',startedAt:now-3000},now),'');
 assert.ok(C.validateAntiSpam({companyWebsite:'spam.test',startedAt:now-3000},now));
 assert.ok(C.validateAntiSpam({companyWebsite:'',startedAt:now-100},now));
 assert.ok(C.validateAntiSpam({companyWebsite:'',startedAt:now-3*60*60*1000},now));
 assert.equal(C.validateContactMessage('Hello, I need catfish in Osogbo.'),'');
 assert.ok(C.validateContactMessage('Visit https://evil.test now'));
 assert.ok(C.validateCheckout({name:'Ada Bello',phone:'08062783258',address:'Ring Road Osogbo',note:'See www.evil.test'}));
 for(const file of ['checkout.html','contact.html']){const html=fs.readFileSync(path.join(rootDir,file),'utf8');assert.match(html,/companyWebsite/);assert.match(html,/honeypot/)}
 const app=fs.readFileSync(path.join(rootDir,'app.js'),'utf8');assert.match(app,/\/api\/contact/);assert.match(app,/isOfficialWhatsAppUrl/);
});
test('admin audit hash chain records changes without secrets',async()=>{
 const a=await S.appendAudit('owner','price update','catfish');const b=await S.appendAudit('owner','shop details','settings');
 assert.equal(b.prev,a.hash);assert.ok(!JSON.stringify([a,b]).match(/password|secret|token/i));
 const audit=await S.getAudit();assert.equal(audit[audit.length-1].hash,b.hash);
});
test('security headers and contact endpoint guards',()=>{
 const vercel=JSON.parse(fs.readFileSync(path.join(rootDir,'vercel.json'),'utf8'));
 const headers=Object.fromEntries(vercel.headers[0].headers.map(h=>[h.key,h.value]));
 assert.match(headers['Content-Security-Policy'],/object-src 'none'/);assert.match(headers['Content-Security-Policy'],/frame-ancestors 'none'/);
 assert.equal(headers['X-Frame-Options'],'DENY');assert.equal(headers['Cross-Origin-Resource-Policy'],'same-origin');
 const contactApi=fs.readFileSync(path.join(rootDir,'api/contact.js'),'utf8');
 assert.match(contactApi,/rateLimited/);assert.match(contactApi,/validateAntiSpam/);assert.match(contactApi,/getCatalogue/);assert.match(contactApi,/isOfficialWhatsAppUrl/);
});
