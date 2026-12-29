'use strict';
const WHATSAPP='2348062783258';
const WHATSAPP_DISPLAY='0806 278 3258';
const CONTACT=Object.freeze({whatsapp:WHATSAPP,display:WHATSAPP_DISPLAY,locked:true});
const CATEGORIES=['Chicken','Fish','Turkey','Meat','Seafood','Vegetables','Ready Packs'];
const SEED=[
 ['whole-chicken','Whole Chicken','Chicken',6500,'1 kg pack','Clean whole chicken frozen fresh for soups stews and grills',true],
 ['chicken-wings','Chicken Wings','Chicken',4200,'1 kg pack','Meaty wings ready for peppered wings and grills',true],
 ['chicken-laps','Chicken Laps','Chicken',5800,'1 kg pack','Tender laps for family meals and parties',true],
 ['turkey-whole','Whole Turkey','Turkey',18500,'Whole bird','Premium whole turkey for celebrations',true],
 ['turkey-wings','Turkey Wings','Turkey',7200,'1 kg pack','Rich turkey wings for soups and stews',true],
 ['titus-fish','Titus Fish','Fish',5500,'1 kg pack','Fresh frozen titus cleaned and ready to cook',true],
 ['catfish','Catfish','Fish',4800,'1 kg pack','Clean catfish for pepper soup and grills',true],
 ['croaker','Croaker Fish','Fish',6800,'1 kg pack','Firm croaker with sweet clean taste',true],
 ['beef','Beef','Meat',7500,'1 kg pack','Quality beef cut and frozen fresh',true],
 ['goat-meat','Goat Meat','Meat',9000,'1 kg pack','Tasty goat meat for soups and asun',true],
 ['prawns','Prawns','Seafood',9500,'500 g pack','Clean prawns for rice pasta and sauces',true],
 ['mixed-vegetables','Mixed Vegetables','Vegetables',2800,'500 g pack','Carrots peas sweet corn and green beans',true],
 ['sweet-corn','Sweet Corn','Vegetables',2400,'500 g pack','Golden sweet corn frozen at peak freshness',true],
 ['french-fries','French Fries','Ready Packs',3500,'1 kg pack','Crispy fries ready for the pan or air fryer',true]
].map(([id,name,category,price,unit,description,available])=>({id,name,category,price,unit,description,available,image:''}));
const SEED_IMAGES={'whole-chicken':'/assets/chicken.webp','turkey-whole':'/assets/turkey.webp','catfish':'/assets/catfish.webp','mixed-vegetables':'/assets/vegetables.webp'};SEED.forEach(i=>{if(SEED_IMAGES[i.id])i.image=SEED_IMAGES[i.id]});
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function hasContactOverride(value){
 const t=String(value||'');
 if(/(?:https?:\/\/|www\.|wa\.me|api\.whatsapp\.com|whatsapp\.com|tel:|mailto:|[\w.+-]+@[\w-]+\.[\w.-]+)/i.test(t))return true;
 const candidates=t.match(/(?:\+?\d[\d\s().-]{5,}\d)/g)||[];
 return candidates.some(c=>c.replace(/\D/g,'').length>=7);
}
function isOfficialWhatsAppUrl(value,number=WHATSAPP){
 try{const u=new URL(String(value));return u.protocol==='https:'&&u.hostname==='wa.me'&&!u.username&&!u.password&&!u.port&&u.pathname==='/'+number}catch{return false}
}
function validateAntiSpam(v={},now=Date.now()){
 if(String(v.companyWebsite||v.honeypot||'').trim())return 'Request blocked';
 const started=Number(v.startedAt);const elapsed=now-started;
 if(!Number.isFinite(started)||elapsed<1200||elapsed>2*60*60*1000)return 'Please wait a moment and try again';
 return '';
}
function validateContactMessage(message){
 const t=String(message||'').trim();
 if(t.length<3||t.length>600)return 'Enter a message up to 600 characters';
 if(/(?:https?:\/\/|www\.|wa\.me|api\.whatsapp\.com|mailto:|[\w.+-]+@[\w-]+\.[\w.-]+)/i.test(t))return 'Links and email addresses are not allowed in this message';
 if(/(.)\1{12,}/.test(t))return 'Message looks like spam';
 return '';
}
function money(n){return '₦'+Number(n||0).toLocaleString('en-NG')}
function slug(s){return String(s||'').slice(0,200).toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,60)}
function validateProduct(p){
 if(!p||typeof p!=='object')return 'Product is required';
 if(!String(p.name||'').trim()||String(p.name).length>80)return 'Name must be 1 to 80 characters';
 if(!CATEGORIES.includes(p.category))return 'Choose a valid category';
 const price=Number(p.price); if(!Number.isFinite(price)||price<=0||price>10000000)return 'Price must be above zero';
 if(String(p.unit||'').length>40)return 'Unit is too long';
 if(String(p.description||'').length>300)return 'Description is too long';
 if([p.name,p.unit,p.description].some(hasContactOverride))return 'Contact details are locked and cannot be added to products';
 if(p.image&&!/^(\/api\/image\?id=[a-z0-9-]+|\/assets\/[a-z0-9-]+\.(webp|png|jpg|svg)|data:image\/(png|jpeg|webp);base64,)/.test(p.image))return 'Image is not valid';
 return '';
}
function cleanProduct(p){return{id:slug(p.id||p.name)||('item-'+Date.now()),name:String(p.name).trim(),category:p.category,price:Math.round(Number(p.price)),unit:String(p.unit||'1 pack').trim(),description:String(p.description||'').trim(),available:p.available!==false,image:String(p.image||'')}}
function validateCatalogue(items){
 if(!Array.isArray(items)||items.length>500)return 'Catalogue must be a list of at most 500 items';
 const seen=new Set();
 for(const p of items){const e=validateProduct(p);if(e)return e;const id=slug(p.id||p.name);if(seen.has(id))return 'Duplicate item '+id;seen.add(id)}
 return '';
}
function cartTotals(cart,items){
 const byId=new Map(items.map(i=>[i.id,i]));let count=0,total=0;const lines=[];
 for(const [id,qtyRaw] of Object.entries(cart||{})){const item=byId.get(id);const qty=Math.max(0,Math.min(99,Math.floor(Number(qtyRaw)||0)));if(!item||!qty||!item.available)continue;count+=qty;total+=qty*item.price;lines.push({item,qty,lineTotal:qty*item.price})}
 return{count,total,lines};
}
function addToCart(cart,id,qty=1){
 const next={...(cart||{})};const amount=Math.max(1,Math.min(99,Math.floor(Number(qty)||1)));
 next[id]=Math.min(99,(Math.floor(Number(next[id])||0))+amount);return next;
}
const DEFAULT_SETTINGS={location:'Osogbo, Osun State',hours:'Open daily. Confirm today hours on WhatsApp before visiting.',about:'Height Ventures supplies clean frozen foods for homes, caterers, restaurants and events in Osogbo. Every order is confirmed on WhatsApp before delivery or pickup so price, availability and delivery fee are clear.',delivery:'Delivery within Osogbo. Delivery fee is confirmed on WhatsApp before payment. Pickup is available by arrangement on WhatsApp.'};
function validateSettings(v={}){
 if(!v||typeof v!=='object'||Array.isArray(v))return 'Check shop details and try again';
 for(const k of Object.keys(v)){if(!Object.prototype.hasOwnProperty.call(DEFAULT_SETTINGS,k))return 'Contact number is locked and cannot be changed in admin'}
 for(const k of ['location','hours','about','delivery']){const t=String(v[k]||'').trim();if(!t||t.length>(k==='location'?120:500))return 'Check shop details and try again';if(hasContactOverride(t))return 'Contact number is locked and cannot be changed in admin'}
 return '';
}
function cleanSettings(v={}){const o={};for(const k of Object.keys(DEFAULT_SETTINGS))o[k]=String(v[k]||DEFAULT_SETTINGS[k]).trim();return o}
function sortItems(items,mode='featured'){const list=[...items];
 if(mode==='price-low')list.sort((a,b)=>a.price-b.price);
 else if(mode==='price-high')list.sort((a,b)=>b.price-a.price);
 else if(mode==='name')list.sort((a,b)=>a.name.localeCompare(b.name));
 else if(mode==='available')list.sort((a,b)=>Number(b.available)-Number(a.available));
 return list}
function validateCheckout(customer={}){
 const name=String(customer.name||'').trim(),phone=String(customer.phone||'').trim(),address=String(customer.address||'').trim(),note=String(customer.note||'').trim();
 if(name.length<2||name.length>80)return 'Enter your full name';
 if(!/^[+0-9][0-9 ()-]{6,19}$/.test(phone)||phone.replace(/\D/g,'').length<10)return 'Enter a valid phone number';
 const fulfilment=customer.fulfilment==='pickup'?'pickup':'delivery';
 if(fulfilment==='delivery'&&(address.length<8||address.length>240))return 'Enter your full delivery address in Osogbo';
 if(address.length>240)return 'Address is too long';
 if(note.length>300)return 'Delivery note is too long';
 if([name,address,note].some(x=>/(?:https?:\/\/|www\.|wa\.me|api\.whatsapp\.com|mailto:|[\w.+-]+@[\w-]+\.[\w.-]+)/i.test(x)))return 'Links and email addresses are not allowed at checkout';
 if(/(.)\1{12,}/.test(name+address+note))return 'Checkout details look like spam';
 return '';
}
function orderMessage(cart,items,customer={}){
 const {lines,total}=cartTotals(cart,items);if(!lines.length)return '';
 const rows=lines.map((l,i)=>`${i+1}. ${l.item.name} (${l.item.unit}) x ${l.qty} at ${money(l.item.price)} each = ${money(l.lineTotal)}`);
 return ['Hello Height Ventures, I want to order frozen foods in Osogbo.','',...rows,'',`Total: ${money(total)}`,customer.name?`Name: ${customer.name}`:'',customer.phone?`Phone: ${customer.phone}`:'',customer.fulfilment==='pickup'?'Fulfilment: Pickup':'Fulfilment: Delivery in Osogbo',customer.address?`Delivery address in Osogbo: ${customer.address}`:'',customer.note?`Delivery note: ${customer.note}`:'','Please confirm availability and delivery fee.'].filter(Boolean).join('\n');
}
function whatsappUrl(message){return `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(message)}`}
function filterItems(items,q='',category='All'){
 q=String(q).toLowerCase().trim();
 return items.filter(i=>(category==='All'||i.category===category)&&(!q||`${i.name} ${i.category} ${i.description}`.toLowerCase().includes(q)));
}
const api={WHATSAPP,WHATSAPP_DISPLAY,CONTACT,hasContactOverride,isOfficialWhatsAppUrl,validateAntiSpam,validateContactMessage,CATEGORIES,SEED,DEFAULT_SETTINGS,validateSettings,cleanSettings,sortItems,esc,money,slug,validateProduct,cleanProduct,validateCatalogue,cartTotals,addToCart,validateCheckout,orderMessage,whatsappUrl,filterItems};
if(typeof module!=='undefined')module.exports=api; if(typeof window!=='undefined')window.HeightCore=api;
