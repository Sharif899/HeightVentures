'use strict';
const C=window.HeightCore;const $=id=>document.getElementById(id);
const page=document.body.dataset.page;
let items=C.SEED,settings={...C.DEFAULT_SETTINGS},cart={},contact={...C.CONTACT};const pageStartedAt=Date.now();
try{cart=JSON.parse(localStorage.getItem('hv_cart')||'{}')}catch{cart={}}
const catImages={Chicken:'/assets/chicken.webp',Fish:'/assets/catfish.webp',Turkey:'/assets/turkey.webp',Meat:'/assets/chicken.webp',Seafood:'/assets/catfish.webp',Vegetables:'/assets/vegetables.webp','Ready Packs':'/assets/vegetables.webp'};
const icons={Chicken:'🍗',Fish:'🐟',Turkey:'🦃',Meat:'🥩',Seafood:'🦐',Vegetables:'🥦','Ready Packs':'🍟'};
function officialUrl(message){return 'https://wa.me/'+contact.whatsapp+'?text='+encodeURIComponent(message)}
function applyContact(){
 document.querySelectorAll('[data-whatsapp]').forEach(a=>{a.href=officialUrl('Hello Height Ventures, I want to order frozen foods in Osogbo.');a.rel='noopener noreferrer'});
 document.querySelectorAll('a[href^="tel:"]').forEach(a=>{a.href='tel:+'+contact.whatsapp;if(/0806|234806/.test(a.textContent))a.textContent=a.textContent.replace(/0806 278 3258|08062783258|\+2348062783258/g,contact.display)});
}
applyContact();
async function secureWhatsApp(payload){
 const r=await fetch('/api/contact',{method:'POST',headers:{'content-type':'application/json','x-height-public':'1'},body:JSON.stringify(payload)});
 const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||'Request blocked');
 if(!C.isOfficialWhatsAppUrl(d.url,contact.whatsapp))throw new Error('Contact link could not be verified');
 return d.url;
}
function toast(t){const el=$('toast');if(!el)return;el.textContent=t;el.hidden=false;setTimeout(()=>el.hidden=true,2800)}
function applySettings(){document.querySelectorAll('[data-setting]').forEach(el=>{const v=settings[el.dataset.setting];if(v)el.textContent=v})}
function saveCart(){localStorage.setItem('hv_cart',JSON.stringify(cart));renderCartCount()}
function renderCartCount(){const el=$('cartCount');if(el)el.textContent=C.cartTotals(cart,items).count}
function card(i){return `<article class="card ${i.available?'':'out'}"><a class="cardimg" href="/product?id=${encodeURIComponent(i.id)}" aria-label="View ${C.esc(i.name)}">${`<img src="${C.esc(i.image||catImages[i.category]||'/assets/heroexact.webp')}" alt="${C.esc(i.name)}"><span class="cardbadge">${C.esc(i.category)}</span>`}</a><div class="cardbody"><span class="badge">${C.esc(i.category)}</span><h3><a href="/product?id=${encodeURIComponent(i.id)}">${C.esc(i.name)}</a></h3><span class="unit">${C.esc(i.unit)}</span><span class="stock ${i.available?'in':'outstock'}">${i.available?'Available':'Out of stock'}</span><p class="desc">${C.esc(i.description)}</p><div class="price">${C.money(i.price)} <small>per pack</small></div><div class="row cardacts"><a class="btn ghost" href="/product?id=${encodeURIComponent(i.id)}">View</a><button class="btn" data-add="${C.esc(i.id)}" ${i.available?'':'disabled'}>${i.available?'Add to Cart':'Out of Stock'}</button></div></div></article>`}
function bindAdd(scope=document){scope.querySelectorAll('[data-add]').forEach(b=>b.onclick=()=>{cart=C.addToCart(cart,b.dataset.add,1);saveCart();toast('Added to cart. Open Cart to checkout.')})}
function renderGridInto(id,list){const el=$(id);if(!el)return;el.innerHTML=list.map(card).join('');bindAdd(el)}
/* Home */
function renderHome(){
 const cats=$('catCards');if(cats){cats.innerHTML=C.CATEGORIES.map(c=>`<a class="catcard" href="/shop?category=${encodeURIComponent(c)}"><img class="catimg" src="${catImages[c]}" alt=""><b>${C.esc(c)}</b><small>${items.filter(i=>i.category===c&&i.available).length} available</small></a>`).join('')}
 renderGridInto('featuredGrid',items.filter(i=>i.available).slice(0,8));
}
/* Shop */
let category='All';
function renderShop(){
 const params=new URLSearchParams(location.search);
 const sel=$('categorySelect');if(sel&&!sel.options.length){sel.innerHTML=['All',...C.CATEGORIES].map(c=>`<option value="${C.esc(c)}">${C.esc(c)}</option>`).join('')}
 category=params.get('category')||category;if(!['All',...C.CATEGORIES].includes(category))category='All';
 if(sel)sel.value=category;
 const search=$('search');if(search&&params.get('q')&&!search.value)search.value=params.get('q');
 const row=$('catRow');if(row)row.innerHTML=['All',...C.CATEGORIES].map(c=>`<button type="button" class="cat ${c===category?'active':''}" data-cat="${C.esc(c)}" aria-pressed="${c===category}">${C.esc(c)}</button>`).join('');
 if(row)row.querySelectorAll('[data-cat]').forEach(b=>b.onclick=()=>{category=b.dataset.cat;history.replaceState(null,'','/shop'+(category==='All'?'':'?category='+encodeURIComponent(category)));renderShop()});
 let list=C.filterItems(items,search?search.value:'',category);
 if($('availableOnly')&&$('availableOnly').checked)list=list.filter(i=>i.available);
 list=C.sortItems(list,$('sortSelect')?$('sortSelect').value:'featured');
 renderGridInto('grid',list);
 if($('empty'))$('empty').hidden=list.length>0;
 if($('resultCount'))$('resultCount').textContent=list.length+(list.length===1?' product':' products')+(category==='All'?'':' in '+category);
}
if(page==='shop'){['search','availableOnly','sortSelect'].forEach(id=>{const el=$(id);if(el)el.addEventListener('input',renderShop)});const sel=$('categorySelect');if(sel)sel.addEventListener('change',()=>{category=sel.value;renderShop()})}
/* Product */
function renderProduct(){
 const id=new URLSearchParams(location.search).get('id');
 const item=items.find(i=>i.id===id);const box=$('productDetail');
 if(!item){if(box)box.innerHTML='';if($('productMissing'))$('productMissing').hidden=false;renderGridInto('relatedGrid',items.filter(i=>i.available).slice(0,4));return}
 document.title=item.name+' | Height Ventures Frozen Foods Osogbo';
 if($('crumbName'))$('crumbName').textContent=item.name;
 box.innerHTML=`<div class="productlayout"><div class="productimg">${`<img src="${C.esc(item.image||catImages[item.category]||'/assets/heroexact.webp')}" alt="${C.esc(item.name)}">`}</div>
 <div class="panel"><span class="badge">${C.esc(item.category)}</span><h1 class="producttitle">${C.esc(item.name)}</h1><p class="unit">${C.esc(item.unit)}</p>
 <p class="stock ${item.available?'in':'outstock'}">${item.available?'Available for order':'Out of stock right now'}</p><p class="desc">${C.esc(item.description)}</p>
 <div class="price bigprice">${C.money(item.price)} <small>per pack</small></div>
 <label>Quantity<span class="qty bigqty"><button type="button" id="qtyDec" aria-label="Reduce quantity">−</button><input id="qtyInput" type="number" min="1" max="99" value="1" aria-label="Quantity"><button type="button" id="qtyInc" aria-label="Increase quantity">+</button></span></label>
 <p class="note" id="qtyTotal"></p>
 <button class="btn big full" id="addProduct" ${item.available?'':'disabled'}>${item.available?'Add to Cart':'Out of Stock'}</button>
 <button class="btn ghost big full" id="buyProduct" ${item.available?'':'disabled'}>Buy Now</button>
 <a class="btn ghost full" data-whatsapp target="_blank" rel="noopener" href="${officialUrl('Hello Height Ventures, I want to ask about '+item.name+' in Osogbo.')}">Ask on WhatsApp</a>
 <p class="note" data-setting="delivery">${C.esc(settings.delivery)}</p></div></div>`;
 const qty=()=>Math.max(1,Math.min(99,Math.floor(Number($('qtyInput').value)||1)));
 const upd=()=>{$('qtyInput').value=qty();$('qtyTotal').textContent='Total for '+qty()+': '+C.money(qty()*item.price)};
 $('qtyDec').onclick=()=>{$('qtyInput').value=qty()-1;upd()};$('qtyInc').onclick=()=>{$('qtyInput').value=qty()+1;upd()};$('qtyInput').oninput=upd;upd();
 $('addProduct').onclick=()=>{cart=C.addToCart(cart,item.id,qty());saveCart();toast(item.name+' added to cart')};
 $('buyProduct').onclick=()=>{cart=C.addToCart(cart,item.id,qty());saveCart();location.href='/checkout'};
 renderGridInto('relatedGrid',items.filter(i=>i.id!==item.id&&i.category===item.category).concat(items.filter(i=>i.id!==item.id&&i.category!==item.category)).slice(0,4));
}
/* Cart and checkout */
function lineHtml(l,editable){return `<div class="line"><div><b><a href="/product?id=${encodeURIComponent(l.item.id)}">${C.esc(l.item.name)}</a></b><br><span>${C.esc(l.item.unit)} · ${C.money(l.item.price)} each</span><br><b>${C.money(l.lineTotal)}</b></div>${editable?`<div class="qty"><button type="button" data-dec="${C.esc(l.item.id)}" aria-label="Reduce ${C.esc(l.item.name)}">−</button><b>${l.qty}</b><button type="button" data-inc="${C.esc(l.item.id)}" aria-label="Increase ${C.esc(l.item.name)}">+</button></div><button type="button" class="removebtn" data-remove="${C.esc(l.item.id)}">Remove</button>`:`<b>x ${l.qty}</b>`}</div>`}
function renderCartPage(){
 const t=C.cartTotals(cart,items);
 if($('cartLines'))$('cartLines').innerHTML=t.lines.map(l=>lineHtml(l,true)).join('');
 if($('cartEmpty'))$('cartEmpty').hidden=t.lines.length>0;
 if($('checkoutLines'))$('checkoutLines').innerHTML=t.lines.map(l=>lineHtml(l,false)).join('');
 if($('checkoutEmpty'))$('checkoutEmpty').hidden=t.lines.length>0;
 if($('sumCount'))$('sumCount').textContent=t.count;
 if($('cartTotal'))$('cartTotal').textContent=C.money(t.total);
 const to=$('toCheckout');if(to){to.classList.toggle('disabledlink',!t.lines.length);to.setAttribute('aria-disabled',String(!t.lines.length))}
 document.querySelectorAll('[data-inc]').forEach(b=>b.onclick=()=>{cart[b.dataset.inc]=Math.min(99,(cart[b.dataset.inc]||0)+1);saveCart();renderCartPage()});
 document.querySelectorAll('[data-dec]').forEach(b=>b.onclick=()=>{cart[b.dataset.dec]--;if(cart[b.dataset.dec]<=0)delete cart[b.dataset.dec];saveCart();renderCartPage()});
 document.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{delete cart[b.dataset.remove];saveCart();renderCartPage();toast('Item removed from cart')});
}
if($('clearCart'))$('clearCart').onclick=()=>{cart={};saveCart();renderCartPage();toast('Cart cleared')};
if(page==='checkout'){
 const form=$('checkoutForm');
 const fulfilment=()=>form.querySelector('input[name="fulfilment"]:checked').value;
 const syncAddress=()=>{const delivery=fulfilment()==='delivery';$('addressWrap').hidden=!delivery;$('custAddress').required=delivery};
 form.querySelectorAll('input[name="fulfilment"]').forEach(r=>r.addEventListener('change',syncAddress));syncAddress();
 form.addEventListener('submit',async e=>{e.preventDefault();
  const customer={name:$('custName').value.trim(),phone:$('custPhone').value.trim(),address:$('custAddress').value.trim(),note:$('custNote').value.trim(),fulfilment:fulfilment()};
  const err=C.validateCheckout(customer);
  if(!C.cartTotals(cart,items).lines.length){$('checkoutMsg').textContent='Your cart is empty. Add items from the shop first.';return}
  if(err){$('checkoutMsg').textContent=err;return}
  const win=window.open('about:blank','_blank');if(win)win.opener=null;
  try{$('checkoutMsg').textContent='Checking your order securely...';
   const url=await secureWhatsApp({kind:'checkout',cart,customer,companyWebsite:$('checkoutWebsite').value,startedAt:pageStartedAt});
   if(win)win.location.href=url;else window.open(url,'_blank','noopener');
   $('checkoutMsg').textContent='';toast('WhatsApp opened with your order. Press send there.');
  }catch(err2){if(win)win.close();$('checkoutMsg').textContent=err2.message}
 });
}
if(page==='contact'&&$('contactSend'))$('contactSend').onclick=async()=>{const m=$('contactMessage').value.trim()||'Hello Height Ventures, I want to order frozen foods in Osogbo.';const e=C.validateContactMessage(m);if(e){$('contactMsg').textContent=e;return}const win=window.open('about:blank','_blank');if(win)win.opener=null;try{const url=await secureWhatsApp({kind:'contact',message:m,companyWebsite:$('contactWebsite').value,startedAt:pageStartedAt});if(win)win.location.href=url;else window.open(url,'_blank','noopener');$('contactMsg').textContent=''}catch(err){if(win)win.close();$('contactMsg').textContent=err.message}};
/* Admin */
async function adminApi(path,opts={}){const r=await fetch(path,{...opts,headers:{'content-type':'application/json','x-height-admin':'1',...(opts.headers||{})}});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||'Request failed');return d}
function msg(t){if($('adminMsg'))$('adminMsg').textContent=t}
function renderAudit(list){const el=$('auditList');if(!el)return;el.innerHTML=(list&&list.length)?list.map(a=>`<div class="audititem"><b>${C.esc(a.action)}</b> ${C.esc(a.target||'')}<br><small>${C.esc(a.actor)} · ${C.esc(new Date(a.at).toLocaleString('en-NG'))}</small></div>`).join(''):'<p class="note">No admin changes recorded yet.</p>'}
function showAdmin(d){renderAudit(d.audit);if(d.contact){contact=d.contact;applyContact()}$('setupBox').hidden=true;$('loginBox').hidden=true;$('adminBox').hidden=false;$('newUser').value=d.username;items=d.items;if(d.settings)settings=d.settings;applySettings();fillSettings();renderAdmin();renderCartCount()}
function fillSettings(){if(!$('sLocation'))return;$('sLocation').value=settings.location;$('sHours').value=settings.hours;$('sAbout').value=settings.about;$('sDelivery').value=settings.delivery}
async function initAdmin(){
 try{const setup=await adminApi('/api/setup');
  if(setup.setupRequired){$('setupBox').hidden=false;$('loginBox').hidden=true;$('adminBox').hidden=true;
   if(!setup.storageReady||!setup.setupTokenReady||!setup.sessionReady)msg('Owner setup needs private storage, setup code and session secret in Vercel first. See README setup steps.');return}
  $('setupBox').hidden=true;
  try{showAdmin(await adminApi('/api/admin'))}catch{$('loginBox').hidden=false;$('adminBox').hidden=true}
 }catch(e){msg(e.message)}
}
function renderAdmin(){const el=$('adminList');if(!el)return;el.innerHTML=items.map(i=>`<div class="adminitem"><b>${C.esc(i.name)}</b> · ${C.esc(i.category)}<br>${C.money(i.price)} · ${C.esc(i.unit)} · ${i.available?'Available':'Out of stock'}<div class="row"><button type="button" class="btn small" data-edit="${C.esc(i.id)}">Edit</button><button type="button" class="btn ghost small" data-price="${C.esc(i.id)}">Update Price</button><button type="button" class="btn ghost small" data-toggle="${C.esc(i.id)}">${i.available?'Mark Out':'Mark Available'}</button><button type="button" class="btn danger small" data-removeitem="${C.esc(i.id)}">Remove</button></div></div>`).join('');
 el.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>editItem(b.dataset.edit));
 el.querySelectorAll('[data-removeitem]').forEach(b=>b.onclick=async()=>{if(!confirm('Remove this item from the store?'))return;try{const d=await adminApi('/api/admin',{method:'POST',body:JSON.stringify({action:'remove',id:b.dataset.removeitem})});items=d.items;renderAdmin();msg('Item removed')}catch(e){msg(e.message)}});
 el.querySelectorAll('[data-toggle]').forEach(b=>b.onclick=async()=>{const it=items.find(x=>x.id===b.dataset.toggle);try{const d=await adminApi('/api/admin',{method:'POST',body:JSON.stringify({action:'toggle',id:it.id,available:!it.available})});items=d.items;renderAdmin();msg('Availability updated')}catch(e){msg(e.message)}});
 el.querySelectorAll('[data-price]').forEach(b=>b.onclick=async()=>{const it=items.find(x=>x.id===b.dataset.price);const price=prompt('New price in naira for '+it.name,it.price);if(price===null)return;try{const d=await adminApi('/api/admin',{method:'POST',body:JSON.stringify({action:'price',id:it.id,price:Number(price)})});items=d.items;renderAdmin();msg('Price updated')}catch(e){msg(e.message)}});}
function editItem(id){const i=items.find(x=>x.id===id);if(!i)return;$('formTitle').textContent='Edit item';$('pId').value=i.id;$('pName').value=i.name;$('pCategory').value=i.category;$('pPrice').value=i.price;$('pUnit').value=i.unit;$('pDesc').value=i.description;$('pImage').value=i.image||'';$('pAvailable').checked=i.available;window.scrollTo({top:0,behavior:'smooth'})}
function resetForm(){$('formTitle').textContent='Add item';['pId','pName','pPrice','pUnit','pDesc','pImage'].forEach(id=>$(id).value='');$('pAvailable').checked=true;$('pImageFile').value=''}
if(page==='admin'){
 $('pCategory').innerHTML=C.CATEGORIES.map(c=>`<option>${C.esc(c)}</option>`).join('');
 $('resetForm').onclick=resetForm;
 $('setupBtn').onclick=async()=>{try{await adminApi('/api/setup',{method:'POST',body:JSON.stringify({setupToken:$('setupToken').value,username:$('setupUser').value.trim(),password:$('setupPass').value})});msg('Owner account created. Delete the setup code in Vercel now.');showAdmin(await adminApi('/api/admin'))}catch(e){msg(e.message)}};
 $('loginBtn').onclick=async()=>{try{await adminApi('/api/login',{method:'POST',body:JSON.stringify({username:$('loginUser').value.trim(),password:$('loginPass').value})});showAdmin(await adminApi('/api/admin'))}catch(e){msg(e.message)}};
 $('logoutBtn').onclick=async()=>{await adminApi('/api/login',{method:'DELETE'});$('adminBox').hidden=true;$('loginBox').hidden=false;msg('Signed out')};
 $('saveItem').onclick=async()=>{try{
   const file=$('pImageFile').files[0];
   if(file){if(file.size>2*1024*1024)throw new Error('Image must be under 2 MB');
    const data=await new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(String(r.result).split(',')[1]);r.onerror=rej;r.readAsDataURL(file)});
    const up=await adminApi('/api/admin',{method:'POST',body:JSON.stringify({action:'upload',contentType:file.type,data})});$('pImage').value=up.image}
   const product={id:$('pId').value||C.slug($('pName').value),name:$('pName').value.trim(),category:$('pCategory').value,price:Number($('pPrice').value),unit:$('pUnit').value.trim(),description:$('pDesc').value.trim(),image:$('pImage').value,available:$('pAvailable').checked};
   const e=C.validateProduct(product);if(e)throw new Error(e);
   const d=await adminApi('/api/admin',{method:'POST',body:JSON.stringify({action:'save',product})});items=d.items;renderAdmin();resetForm();msg('Item saved and live for customers');
  }catch(e){msg(e.message)}};
 $('saveSettings').onclick=async()=>{try{const next={location:$('sLocation').value.trim(),hours:$('sHours').value.trim(),about:$('sAbout').value.trim(),delivery:$('sDelivery').value.trim()};const e=C.validateSettings(next);if(e)throw new Error(e);const d=await adminApi('/api/admin',{method:'POST',body:JSON.stringify({action:'settings',settings:next})});settings=d.settings;applySettings();msg('Shop details saved and live')}catch(e){msg(e.message)}};
 $('exportBtn').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(items,null,2)],{type:'application/json'}));a.download='heightventures-catalogue.json';a.click();URL.revokeObjectURL(a.href)};
 $('importFile').onchange=async e=>{try{const imported=JSON.parse(await e.target.files[0].text());const err=C.validateCatalogue(imported);if(err)throw new Error(err);const d=await adminApi('/api/admin',{method:'POST',body:JSON.stringify({action:'import',items:imported})});items=d.items;renderAdmin();msg('Catalogue imported')}catch(err){msg(err.message)}};
 $('credBtn').onclick=async()=>{try{const d=await adminApi('/api/admin',{method:'POST',body:JSON.stringify({action:'credentials',username:$('newUser').value.trim(),currentPassword:$('curPass').value,newPassword:$('newPass').value})});$('curPass').value='';$('newPass').value='';msg('Owner account updated for '+d.username)}catch(e){msg(e.message)}};
}
function renderPage(){
 applySettings();renderCartCount();
 if(page==='home')renderHome();
 if(page==='shop')renderShop();
 if(page==='product')renderProduct();
 if(page==='cart'||page==='checkout')renderCartPage();
 if(page==='admin')renderAdmin();
}
async function load(){
 renderPage();
 try{const r=await fetch('/api/catalogue');const d=await r.json();if(r.ok&&Array.isArray(d.items))items=d.items;if(r.ok&&d.settings)settings=d.settings;if(r.ok&&d.contact){contact=d.contact;applyContact()}renderPage()}catch{}
 if(page==='admin')initAdmin();
}
load();
