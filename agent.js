/* Order-taking brain: no network, no DOM. Understands English, Urdu script and Roman Urdu. */
(function (root) {
'use strict';

const MENU = [
  { id:'zinger', price:550,  en:'Crispy Burger', ur:'کرسپی برگر', hi:'क्रिस्पी बर्गर',
    keys:['زنگر برگر','zinger burger','crispy burger','crispy burgers','کرسپی برگر','کرسپی','zinger burger','zinger','zingers','zinger burgers','singer burger','ginger burger','burger','burgers','کرسپی برگر','زنگر','زنگرز','زینگر برگر','زینگر','برگر'] },
  { id:'bucket', price:1850, en:'Chicken Bucket (9 pcs)', ur:'چکن بکٹ (9 پیس)', hi:'चिकन बकेट, 9 पीस', pieces:9,
    keys:['chicken bucket','bucket','buckets','family bucket','balti','بکٹ','چکن بکٹ','بالٹی','باکٹ','بکیٹ'] },
  { id:'chicken', price:450, en:'Fried Chicken (2 pcs)', ur:'فرائیڈ چکن (2 پیس)', hi:'फ्राइड चिकन, 2 पीस', pieces:2,
    keys:['fried chicken','chicken piece','chicken pieces','chicken','broast','فرائیڈ چکن','فرائڈ چکن','فرائی چکن','چکن پیس','چکن'] },
  { id:'wings', price:480,   en:'Hot Wings (5 pcs)', ur:'ہاٹ ونگز (5 پیس)', hi:'हॉट विंग्स, 5 पीस', pieces:5,
    keys:['hot wings','hot wing','wings','wing','ہاٹ ونگز','ہاٹ ونگ','ونگز','ونگ','ونگس'] },
  { id:'fries', price:250,   en:'Fries', ur:'فرائز', hi:'फ्राइज़',
    keys:['french fries','french fry','fries','fry','chips','فرنچ فرائز','فرائز','فرائیز','فرایز','چپس'] },
  { id:'pepsi', price:150,   en:'Regular Pepsi', ur:'ریگولر پیپسی', hi:'रेगुलर पेप्सी',
    keys:['regular pepsi','pepsi','pepsis','cold drink','cold drinks','soft drink','drink','drinks','cola','botal','bottle','پیپسی','کولڈ ڈرنک','کولڈ ڈرنکس','ڈرنک','ڈرنکس','بوتل'] }
];

/* Phrases that mean "something we do not sell". */
const UNAVAILABLE = ['pizza','biryani','shawarma','sandwich','ice cream','icecream','coffee','tea','chai','water','pani','coke','coca cola','sprite','7up','seven up','nuggets','coleslaw','پیزا','بریانی','شوارما','سینڈوچ','آئس کریم','کافی','چائے','پانی','کوک','سپرائٹ','نگٹس'];

const NUMBERS = {
  1:['one','a','an','ek','aik','single','ایک','اک'],
  2:['two','do','dou','couple','دو'],
  3:['three','teen','tin','تین'],
  4:['four','char','chaar','چار'],
  5:['five','panch','paanch','پانچ','پانج'],
  6:['six','che','chay','chhe','چھ','چھے'],
  7:['seven','saat','sat','سات'],
  8:['eight','aath','ath','آٹھ'],
  9:['nine','nau','نو'],
  10:['ten','das','دس'],
  11:['eleven','gyarah','گیارہ'],
  12:['twelve','dozen','barah','بارہ']
};
const NUM = {}; Object.keys(NUMBERS).forEach(n => NUMBERS[n].forEach(w => NUM[w] = +n));
/* "do / دو" after these words is the verb "give/do it", not the number two */
const VERB_BEFORE_DO = new Set(['kar','karr','de','dal','daal','rakh','hata','nikal','bhej','bata','bana','likh','laga','kr','کر','دے','ڈال','رکھ','ہٹا','نکال','بھیج','بتا','بنا','لکھ','لگا']);

function normalize(s) {
  return String(s).toLowerCase()
    .replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
    .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
    .replace(/[\u064B-\u0652\u0670]/g, '')
    .replace(/ي/g, 'ی').replace(/ك/g, 'ک')
    .replace(/[’‘]/g, "'").replace(/'/g, '')
    .replace(/(\d)\s*[x×]\s/g, '$1 ')
    .replace(/[.!?؟۔،,;:()"-]+/g, ' | ')
    .replace(/\s+/g, ' ').trim();
}
const pad = s => ' ' + s + ' ';
const has = (t, list) => list.some(p => pad(t).includes(pad(normalize(p))));

const WORDS = {
  remove: ['remove','delete','cancel','take out','take off','drop','without','dont want','do not want','dont need','hata do','hatao','hata den','hata dein','hata dain','hata dijiye','nikal do','nikalo','nikal den','nikal dein','nahi chahiye','nahin chahiye','nai chahiye','cancel karo','cancel kar do','ہٹا','ہٹاؤ','ہٹائیں','نکال','نکالو','نکالیں','نہیں چاہیے','نہیں چاہئے','کینسل','ختم کر'],
  set: ['make it','make that','make them','change it to','only','sirf','kar do','kar den','kar dein','kardo','کر دو','کر دیں','کردو','کردیں','صرف'],
  price: ['how much','price','prices','cost','costs','rate','kitne ka','kitne ki','kitne ke','kitne mein','kitne main','qeemat','keemat','kimat','کتنے کا','کتنے کی','کتنے کے','کتنے میں','قیمت','ریٹ'],
  avail: ['do you have','have you got','is there','available','milta','milti','milte','hai kya','kya hai','ملتا','ملتی','ملتے','دستیاب','ہے کیا'],
  addverb: ['add','i want','i need','i would like','id like','give me','get me','chahiye','chahie','chahye','de do','de den','de dein','dena','add karo','add kar do','add kar den','dal do','daal do','چاہیے','چاہئے','دے دو','دے دیں','دیں','ایڈ','ڈال دو','ڈال دیں','شامل'],
  total: ['total','bill','how much is it','how much is my','how much altogether','kitna hua','kitne hue','kitne huay','kitna bana','kul kitna','ٹوٹل','بل','کتنا ہوا','کتنے ہوئے','کتنا بنا'],
  cart: ['my order','my cart','order summary','what did i order','what have i ordered','repeat my order','mera order','mere order','میرا آرڈر','میرے آرڈر','آرڈر بتا'],
  menu: ['menu','what do you have','what do you sell','what can i order','what else do you have','kya kya hai','kya kya milta','kya hai aap ke pass','مینو','کیا کیا ہے','کیا کیا ملتا','کیا ملتا ہے'],
  recommend: ['recommend','suggest','what is good','whats good','best','popular','kya acha','acha kya','mashwara','مشورہ','کیا اچھا','اچھا کیا','بہترین'],
  time: ['how long','delivery time','how much time','kitni der','kitna time','kitna waqt','kab tak','کتنی دیر','کتنا وقت','کب تک','کتنا ٹائم'],
  payment: ['payment','pay','cash','card','easypaisa','jazzcash','paise kaise','ادائیگی','کیش','کارڈ','پیسے کیسے','ایزی پیسہ','جاز کیش'],
  human: ['human','real person','agent','representative','manager','insan','numainda','complaint','shikayat','انسان','نمائندہ','نمائندے','مینیجر','شکایت'],
  repeat: ['say again','repeat that','pardon','come again','sorry what','dobara bolo','dobara batao','phir se bolo','phir se batao','دوبارہ بولیں','دوبارہ بتائیں','دوبارہ بتاؤ','پھر سے بتائیں','پھر سے بولیں'],
  help: ['help','how does this work','madad','مدد'],
  greet: ['hello','hi','hey','salam','assalam o alaikum','assalamualaikum','asalam o alaikum','aoa','السلام علیکم','سلام','ہیلو'],
  thanks: ['thank you','thanks','shukriya','shukria','meherbani','شکریہ','مہربانی'],
  reset: ['cancel order','cancel my order','cancel the order','cancel the whole order','cancel everything','start over','new order','clear cart','clear the cart','clear my order','remove everything','remove all','order cancel','sab cancel','sab hata','sara order cancel','naya order','آرڈر کینسل','سب کینسل','سب ہٹا','نیا آرڈر','آرڈر ختم','سارا آرڈر'],
  done: ['thats all','that is all','thats it','that is it','nothing else','no more','im done','i am done','checkout','check out','bas itna hi','bas itna','itna hi','aur kuch nahi','aur kuch nahin','kuch nahi','bas','بس','اور کچھ نہیں','کچھ نہیں','اتنا ہی'],
  yes: ['yes','yeah','yep','yup','sure','ok','okay','confirm','confirmed','correct','right','go ahead','place the order','place order','haan','han','ha','ji','jee','theek hai','thik hai','bilkul','kar do','ہاں','جی','ٹھیک ہے','بالکل','کنفرم','درست','صحیح'],
  no: ['no','nope','nah','not yet','wait','nahi','nahin','nai','ji nahi','نہیں','نہ','رکیں'],
  pickup: ['pickup','pick up','picking up','collect','takeaway','take away','khud le','le loon ga','le lunga','پک اپ','پکاپ','خود لے','ٹیک اوے'],
  delivery: ['delivery','deliver','home delivery','ghar bhej','ghar pe','ghar par','ڈیلیوری','ڈلیوری','ڈیلوری','گھر بھیج','گھر پر','گھر پہ']
};

Object.assign(WORDS, {
  detail: ['spicy','ingredient','ingredients','calories','halal','what is in','whats in','teekha','tikha','kaisa hai','kaisi hai','تیکھا','مصالحے','حلال','کیلوریز','کیسا ہے'],
  custom: ['no onion','no onions','no mayo','no sauce','without onion','without onions','without mayo','extra spicy','less spicy','extra mayo','extra cheese','extra sauce','mayo ke baghair','pyaz ke baghair','کم مصالحہ','پیاز کے بغیر','مایو کے بغیر'],
  either: ['or','ya','یا'],
  address: ['house','flat','street','road','block','sector','phase','apartment','plot','floor','near','town','colony','gali','makan','ghar number','مکان','گلی','سڑک','بلاک','سیکٹر','فلیٹ','قریب','کالونی','ٹاؤن']
});

const ROMAN_URDU = new Set('aap mujhe muje chahiye chahie hai hain nahi nahin kya kitne kitna kitni aur karo kardo den dein bas haan ji mera naam ek aik teen chaar paanch bhej hata nikal wala sirf theek shukriya salam bhai'.split(' '));
function detectLang(raw) {
  if (/[\u0600-\u06FF]/.test(raw)) return 'ur';
  const w = normalize(raw).split(' ').filter(x => x && x !== '|');
  const hits = w.filter(x => ROMAN_URDU.has(x)).length;
  if (hits >= 2 || (hits === 1 && w.length <= 3)) return 'roman';
  return w.length >= 2 ? 'en' : null;
}

/* ---------- entity extraction ---------- */
const PHRASES = [];
MENU.forEach(m => m.keys.forEach(k => PHRASES.push({ id:m.id, words:normalize(k).split(' ') })));
UNAVAILABLE.forEach(k => PHRASES.push({ id:null, name:k, words:normalize(k).split(' ') }));
PHRASES.sort((a,b) => b.words.length - a.words.length);

function findItems(words) {
  const out = [];
  for (let i = 0; i < words.length; ) {
    const p = PHRASES.find(p => p.words.every((w,j) => words[i+j] === w));
    if (p) { out.push({ id:p.id, name:p.name, start:i, end:i+p.words.length }); i += p.words.length; }
    else i++;
  }
  return out;
}
function numberAt(words, i) {
  const w = words[i];
  if (w === undefined) return null;
  if (/^\d{1,2}$/.test(w)) return +w;
  if (w === 'do' || w === 'دو') {
    if (VERB_BEFORE_DO.has(words[i-1]) || ['you','i','we','not'].includes(words[i+1]) || words[i-1] === 'add') return null;
  }
  return NUM[w] || null;
}
const PIECE = new Set(['piece','pieces','pc','pcs','پیس','پیسز','ٹکڑے','tukre']);

/* Quantity for each item: look just before it, then just after it. */
function attachQuantities(words, items) {
  const used = new Set();
  items.forEach((it, n) => {
    const lo = n ? items[n-1].end : 0;
    const hi = n + 1 < items.length ? items[n+1].start : words.length;
    const take = i => {
      const v = numberAt(words, i);
      if (!v || used.has(i)) return false;
      used.add(i); it.qty = v;
      it.asPieces = PIECE.has(words[i+1]) || (it.id === 'wings' && v >= 5) || (it.id === 'chicken' && /^pieces?$/.test(words[it.end-1]) && v >= 2);
      return true;
    };
    for (let i = it.start - 1; i >= Math.max(lo, it.start - 4); i--) if (take(i)) return;
    for (let i = it.end; i < Math.min(hi, it.end + 3); i++) {
      /* a number right before the next item belongs to that item */
      if (n + 1 < items.length && i >= hi - 1) break;
      if (take(i)) return;
    }
  });
}

/* Split a sentence into clauses so each can carry its own action. */
function clauses(text) {
  return text.split(/ (?:\||and|also|then|but|plus|aur|lekin|magar|phir|اور|لیکن|مگر|پھر) /).map(s => s.replace(/^\| | \|$/g,'').trim()).filter(Boolean);
}
function verbOf(c) {
  if (has(c, WORDS.price)) return 'price';
  if (has(c, WORDS.remove)) return 'remove';
  if (has(c, WORDS.avail) && !has(c, WORDS.addverb)) return 'avail';
  if (has(c, WORDS.addverb)) return 'add';
  if (has(c, WORDS.set)) return 'set';
  return null;
}

/* ---------- replies: [English, Urdu, Hindi-script Urdu (voice fallback)] ---------- */
const R = {
  welcome:['Welcome to Crispy Corner. What would you like to order?','کرسپی کارنر میں خوش آمدید۔ آپ کیا آرڈر کرنا چاہیں گے؟','क्रिस्पी कॉर्नर में ख़ुश आमदीद। आप क्या ऑर्डर करना चाहेंगे?'],
  greet:['Hello!','وعلیکم السلام!','वालेकुम अस्सलाम!'],
  added:['Added {x}.','{x} شامل کر دیا ہے۔','{x} शामिल कर दिया है।'],
  updated:['Updated to {x}.','اب آرڈر میں {x} ہے۔','अब ऑर्डर में {x} है।'],
  removed:['Removed {x}.','{x} ہٹا دیا ہے۔','{x} हटा दिया है।'],
  notin:['{x} is not in your order.','{x} آپ کے آرڈر میں نہیں ہے۔','{x} आपके ऑर्डर में नहीं है।'],
  unavailable:['Sorry, we do not have {x} on this menu.','معذرت، {x} ہمارے مینو میں نہیں ہے۔','माज़रत, {x} हमारे मेन्यू में नहीं है।'],
  rounded:['{x} comes in packs of {n}, so I have counted {q} packs.','{x} {n} پیس کے پیک میں آتا ہے، اس لیے {q} پیک رکھے ہیں۔','{x} {n} पीस के पैक में आता है, इसलिए {q} पैक रखे हैं।'],
  toomany:['For more than 20 of one item, a team member needs to help.','ایک چیز 20 سے زیادہ ہو تو ہمارا نمائندہ مدد کرے گا۔','एक चीज़ 20 से ज़्यादा हो तो हमारा नुमाइंदा मदद करेगा।'],
  price:['{x} is Rs. {p}.','{x} کی قیمت {p} روپے ہے۔','{x} की क़ीमत {p} रुपये है।'],
  have:['Yes, we have {x} for Rs. {p}.','جی ہاں، {x} {p} روپے میں دستیاب ہے۔','जी हाँ, {x} {p} रुपये में दस्तयाब है।'],
  menu:['We have: {x}.','ہمارے پاس ہے: {x}۔','हमारे पास है: {x}।'],
  total:['Your total is Rs. {p}.','آپ کا ٹوٹل {p} روپے ہے۔','आपका टोटल {p} रुपये है।'],
  cart:['Your order: {x}. Total Rs. {p}.','آپ کا آرڈر: {x}۔ کل {p} روپے۔','आपका ऑर्डर: {x}। कुल {p} रुपये।'],
  empty:['Your cart is empty.','آپ کی ٹوکری خالی ہے۔','आपकी टोकरी ख़ाली है।'],
  recommend:['The Crispy Burger with fries and a Pepsi is a good choice.','کرسپی برگر، فرائز اور پیپسی اچھا انتخاب ہے۔','क्रिस्पी बर्गर, फ्राइज़ और पेप्सी अच्छा इंतख़ाब है।'],
  time:['This is a demo, so I cannot give a real delivery time.','یہ ڈیمو ہے، اس لیے میں اصل ڈیلیوری وقت نہیں بتا سکتا۔','यह डेमो है, इसलिए मैं असल डिलीवरी वक़्त नहीं बता सकता।'],
  payment:['This demo does not take any payment.','اس ڈیمو میں کوئی ادائیگی نہیں لی جاتی۔','इस डेमो में कोई अदायगी नहीं ली जाती।'],
  human:['I am transferring you to a team member. In this demo the transfer is simulated.','میں آپ کو نمائندے سے ملا رہا ہوں۔ اس ڈیمو میں یہ صرف فرضی ہے۔','मैं आपको नुमाइंदे से मिला रहा हूँ। इस डेमो में यह सिर्फ़ फ़र्ज़ी है।'],
  help:['You can order, change or remove items, and ask about prices, the menu or your total.','آپ آرڈر دے سکتے ہیں، چیزیں بدل یا ہٹا سکتے ہیں، اور قیمت، مینو یا ٹوٹل پوچھ سکتے ہیں۔','आप ऑर्डर दे सकते हैं, चीज़ें बदल या हटा सकते हैं, और क़ीमत, मेन्यू या टोटल पूछ सकते हैं।'],
  thanks:['You are welcome.','آپ کا شکریہ۔','आपका शुक्रिया।'],
  reset:['I have cleared your order.','آپ کا آرڈر ختم کر دیا ہے۔','आपका ऑर्डर ख़त्म कर दिया है।'],
  unknown:['Sorry, I did not understand that.','معذرت، میں سمجھ نہیں سکا۔','माज़रत, मैं समझ नहीं सका।'],
  nodetail:['I do not have that detail in this demo.','یہ معلومات اس ڈیمو میں موجود نہیں۔','यह मालूमात इस डेमो में मौजूद नहीं।'],
  nocustom:['I cannot record special instructions in this demo.','اس ڈیمو میں خاص ہدایات درج نہیں ہو سکتیں۔','इस डेमो में ख़ास हिदायात दर्ज नहीं हो सकतीं।'],
  which:['Which one would you like: {x}?','آپ کون سا لیں گے: {x}؟','आप कौन सा लेंगे: {x}?'],
  askMore:['Anything else?','اور کچھ چاہیے؟','और कुछ चाहिए?'],
  askWhat:['What would you like to order?','آپ کیا آرڈر کرنا چاہیں گے؟','आप क्या ऑर्डर करना चाहेंगे?'],
  askRemove:['Which item should I remove?','کون سی چیز ہٹاؤں؟','कौन सी चीज़ हटाऊँ?'],
  askType:['Pickup or delivery?','پک اپ کریں گے یا ڈیلیوری؟','पिक अप करेंगे या डिलीवरी?'],
  askAddress:['Please tell me your delivery address.','اپنا ڈیلیوری پتہ بتائیں۔','अपना डिलीवरी पता बताएँ।'],
  askName:['May I have your name?','آپ کا نام کیا ہے؟','आपका नाम क्या है?'],
  askConfirm:['{x}. {t}. Name: {n}. Total Rs. {p}. Shall I confirm?','{x}۔ {t}۔ نام: {n}۔ کل {p} روپے۔ کیا میں کنفرم کر دوں؟','{x}। {t}। नाम: {n}। कुल {p} रुपये। क्या मैं कन्फ़र्म कर दूँ?'],
  askChange:['Sure. What would you like to change?','جی، کیا تبدیل کرنا ہے؟','जी, क्या तब्दील करना है?'],
  placed:['Thank you {n}. Your demo order {ref} is confirmed. Total Rs. {p}.','شکریہ {n}۔ آپ کا ڈیمو آرڈر {ref} کنفرم ہو گیا ہے۔ کل {p} روپے۔','शुक्रिया {n}। आपका डेमो ऑर्डर {ref} कन्फ़र्म हो गया है। कुल {p} रुपये।'],
  already:['Your order is already confirmed. Say "new order" to start again.','آپ کا آرڈر کنفرم ہو چکا ہے۔ نیا آرڈر دینے کے لیے "نیا آرڈر" کہیں۔','आपका ऑर्डर कन्फ़र्म हो चुका है। नया ऑर्डर देने के लिए "नया ऑर्डर" कहें।']
};

function createAgent() {
  let s;
  const fresh = () => ({ cart:{}, stage:'order', type:'', name:'', address:'', last:null, ref:'', lang:s ? s.lang : 'en', lastReply:null });
  s = fresh();
  const item = id => MENU.find(m => m.id === id);
  const total = () => Object.entries(s.cart).reduce((a,[id,q]) => a + item(id).price * q, 0);

  function render(parts) {
    const make = col => parts.map(([key, vars]) => {
      let out = R[key][col];
      Object.entries(vars || {}).forEach(([k,v]) => out = out.replace('{'+k+'}', typeof v === 'function' ? v(col) : v));
      return out;
    }).join(' ');
    const col = s.lang === 'ur' ? 1 : 0;
    return { text:make(col), speech:make(col), hindi: col ? make(2) : null, lang: col ? 'ur' : 'en' };
  }
  const nm = id => col => item(id)[['en','ur','hi'][col]];
  const list = pairs => col => pairs.map(([id,q]) => q + ' × ' + nm(id)(col)).join(col ? '، ' : ', ');
  const typeName = col => (s.type === 'Delivery' ? ['Delivery','ڈیلیوری','डिलीवरी'] : ['Pickup','پک اپ','पिक अप'])[col];

  /* What should be asked next, given what is still missing */
  function nextQuestion() {
    if (s.stage === 'done') return null;
    if (!Object.keys(s.cart).length) { s.stage = 'order'; return ['askWhat']; }
    if (s.stage === 'order') return ['askMore'];
    if (!s.type) { s.stage = 'type'; return ['askType']; }
    if (s.type === 'Delivery' && !s.address) { s.stage = 'address'; return ['askAddress']; }
    if (!s.name) { s.stage = 'name'; return ['askName']; }
    s.stage = 'confirm';
    return ['askConfirm', { x:list(Object.entries(s.cart)), t:typeName, n:s.name, p:total() }];
  }

  function applyItems(t, parts) {
    /* "change X to Y", "X instead of Y", "X ki jagah Y" */
    let m, swap = null;
    if ((m = t.match(/^(?:.*?)(?:change|replace|swap) (.+?) (?:to|with|for) (.+)$/))) swap = [m[1], m[2]];
    else if ((m = t.match(/^(.+?) instead of (.+)$/))) swap = [m[2], m[1]];
    else if ((m = t.match(/^(.+?) (?:ki jagah|ke bajaye|کی جگہ|کے بجائے) (.+)$/))) swap = [m[1], m[2]];
    if (swap) {
      const get = x => { const w = x.split(' '), f = findItems(w).filter(i => i.id); attachQuantities(w, f); return f[0]; };
      const from = get(swap[0]), to = get(swap[1]);
      if (from && to && s.cart[from.id]) {
        const q = to.qty || s.cart[from.id];
        delete s.cart[from.id]; s.cart[to.id] = (s.cart[to.id] || 0) + q; s.last = to.id;
        parts.push(['removed',{x:nm(from.id)}], ['added',{x:list([[to.id,q]])}]);
        return true;
      }
    }

    const cs = clauses(t).map(c => {
      const words = c.split(' '), items = findItems(words);
      attachQuantities(words, items);
      return { c, words, items, verb:verbOf(c) };
    });
    /* A clause with no verb borrows one: English puts the verb first, Urdu puts it last */
    const urduOrder = s.inputLang !== 'en';
    const shared = v => v === 'remove' || v === 'price';
    const own = cs.map(x => x.verb);
    cs.forEach((x,i) => {
      if (x.verb || !x.items.length) return;
      const step = urduOrder ? 1 : -1;
      for (let j = i + step; j >= 0 && j < cs.length; j += step) {
        if (own[j]) { if (shared(own[j])) x.verb = own[j]; break; }
      }
    });

    const added = [], updated = [], removed = [];
    let handled = false;
    cs.forEach(x => {
      const verb = x.verb || 'add';
      x.items.forEach(it => {
        handled = true;
        if (!it.id) { parts.push(['unavailable',{x:it.name}]); return; }
        const m = item(it.id);
        if (verb === 'price') { parts.push(['price',{x:nm(m.id), p:m.price}]); s.last = m.id; return; }
        if (verb === 'avail') { parts.push(['have',{x:nm(m.id), p:m.price}]); s.last = m.id; return; }
        let q = it.qty || 1;
        if (it.qty && it.asPieces && m.pieces) {
          q = Math.ceil(it.qty / m.pieces);
          /* 9 chicken pieces is the bucket */
          if (m.id === 'chicken' && it.qty === 9) { s.cart.bucket = (s.cart.bucket||0) + 1; s.last = 'bucket'; added.push(['bucket',1]); return; }
          if (it.qty % m.pieces) parts.push(['rounded',{x:nm(m.id), n:m.pieces, q}]);
        }
        if (verb === 'remove') {
          if (!s.cart[m.id]) { parts.push(['notin',{x:nm(m.id)}]); return; }
          const gone = it.qty ? Math.min(q, s.cart[m.id]) : s.cart[m.id];
          s.cart[m.id] -= gone; if (!s.cart[m.id]) delete s.cart[m.id];
          removed.push([m.id, gone]); return;
        }
        const next = verb === 'set' && s.cart[m.id] && it.qty ? q : (s.cart[m.id] || 0) + q;
        if (next > 20) { parts.push(['toomany']); return; }
        const changed = verb === 'set' && s.cart[m.id] && it.qty;
        s.cart[m.id] = next; s.last = m.id;
        (changed ? updated : added).push([m.id, q]);
      });
    });
    if (removed.length) parts.push(['removed',{x:list(removed)}]);
    if (added.length) parts.push(['added',{x:list(added)}]);
    if (updated.length) parts.push(['updated',{x:list(updated)}]);
    return handled;
  }

  function cleanName(raw) {
    return raw.replace(/[.!؟۔?]+$/,'')
      .replace(/^\s*(my name is|my name's|name is|i am|i'm|this is|it's|its|mera naam|naam|میرا نام|نام)\s+/i,'')
      .replace(/\s+(hai|he|ہے)\s*$/i,'').trim().slice(0,40);
  }

  function handle(raw, uiLang) {
    const t = normalize(raw).replace(/^\| | \|$/g,'').trim();
    if (!t) return null;
    const detected = detectLang(raw);
    s.inputLang = detected || (uiLang === 'ur' ? 'ur' : 'en');
    s.lang = uiLang === 'ur' || detected === 'ur' || detected === 'roman' ? 'ur' : 'en';

    const parts = [], intents = [];
    const is = k => has(t, WORDS[k]);
    const flag = k => { intents.push(k); return true; };
    const done = () => {
      const reply = render(parts);
      s.lastReply = reply;
      return Object.assign({ intent:intents.join(', ') || 'unclear' }, reply);
    };
    const ask = () => { const q = nextQuestion(); if (q) parts.push(q); };

    if (is('repeat') && s.lastReply) return Object.assign({ intent:'repeat' }, s.lastReply);
    if (is('reset')) { s = Object.assign(fresh(), { inputLang:s.inputLang }); flag('reset'); parts.push(['reset']); }
    if (s.stage === 'done' && !intents.length) {
      if (is('thanks')) parts.push(['thanks']); else parts.push(['already']);
      return done();
    }

    const stageBefore = s.stage;
    const words = t.split(' ');
    const orderWords = is('addverb') || is('remove') || is('price');
    const allFound = findItems(words);
    const isAddress = stageBefore === 'address' && !orderWords && (is('address') || !allFound.some(i => i.id));
    const mentioned = isAddress ? [] : allFound;

    if (is('greet')) { flag('greeting'); parts.push(['greet']); }

    /* "one more" / "make it three" refer to the last item */
    let itemsHandled = false;
    if (!mentioned.length && s.last) {
      const more = has(t, ['one more','another one','same again','ek aur','aik aur','aur ek','ایک اور','اور ایک']);
      const qi = words.findIndex((w,i) => numberAt(words,i) && !['a','an'].includes(w));
      if (more) { s.cart[s.last] = (s.cart[s.last]||0) + 1; parts.push(['added',{x:list([[s.last,1]])}]); itemsHandled = flag('add'); }
      else if (qi >= 0 && is('set') && s.cart[s.last] && !['address','name'].includes(s.stage)) {
        const q = Math.min(numberAt(words,qi), 20);
        s.cart[s.last] = q; parts.push(['updated',{x:list([[s.last,q]])}]); itemsHandled = flag('quantity');
      }
    }
    const known = mentioned.filter(i => i.id);
    if (is('custom')) { flag('special request'); parts.push(['nocustom']); }
    if (is('detail')) { flag('item detail'); parts.push(['nodetail']); }
    const onlyAsking = (is('detail') && !is('addverb')) || (is('custom') && known.every(i => s.cart[i.id]));
    if (known.length > 1 && is('either') && !orderWords) {
      flag('choice'); itemsHandled = true;
      parts.push(['which',{x:col => known.map(i => nm(i.id)(col)).join([' or ',' یا ',' या '][col])}]);
      return done();
    }
    if (mentioned.length && !onlyAsking && !intents.includes('reset')) {
      const before = JSON.stringify(s.cart);
      itemsHandled = applyItems(t, parts);
      flag(JSON.stringify(s.cart) !== before ? 'order' : 'item question');
    }

    const asksTotal = is('total') && !(is('price') && mentioned.length);
    if (is('menu') && !mentioned.length) { flag('menu'); parts.push(['menu',{x:col => MENU.map(m => m[['en','ur','hi'][col]] + (col ? ' ' + m.price + [' ', ' روپے',' रुपये'][col] : ' Rs. ' + m.price)).join(col ? '، ' : ', ')}]); }
    if (is('cart')) { flag('order summary'); parts.push(Object.keys(s.cart).length ? ['cart',{x:list(Object.entries(s.cart)), p:total()}] : ['empty']); }
    else if (asksTotal) { flag('total'); parts.push(['total',{p:total()}]); }
    else if (is('price') && !mentioned.length) {
      flag('price');
      parts.push(s.last ? ['price',{x:nm(s.last), p:item(s.last).price}] : ['total',{p:total()}]);
    }
    if (is('recommend')) { flag('recommendation'); parts.push(['recommend']); }
    if (is('time')) { flag('delivery time'); parts.push(['time']); }
    if (is('payment')) { flag('payment'); parts.push(['payment']); }
    if (is('human')) { flag('human'); parts.push(['human']); return done(); }
    if (is('help') && !mentioned.length) { flag('help'); parts.push(['help']); }

    /* Pickup / delivery, possibly in the same sentence as the items */
    const question = intents.includes('delivery time');
    if (!question && is('pickup')) { s.type = 'Pickup'; flag('pickup'); if (s.stage !== 'order' || is('done') || !itemsHandled) s.stage = 'type'; }
    else if (!question && is('delivery') && s.stage !== 'address') {
      s.type = 'Delivery'; flag('delivery');
      if (s.stage !== 'order' || is('done') || !itemsHandled) s.stage = 'type';
      const m = raw.match(/(?:deliver(?:y)?(?: it)? (?:to|at))\s+(.{6,})$/i) || raw.match(/\bto\s+((?:house|flat|street|plot|apartment|block|sector)\b.*)$/i);
      if (m) s.address = m[1].trim();
    }
    const named = raw.match(/(?:my name is|mera naam|میرا نام)\s+([^,.،۔]+)/i);
    if (named) { s.name = cleanName(named[1]); flag('name'); }

    const informational = intents.some(i => ['menu','order summary','total','price','recommendation','delivery time','payment','help','item question','greeting','reset'].includes(i));

    if (stageBefore === 'confirm' && !itemsHandled && !informational && !intents.some(i => ['pickup','delivery','name'].includes(i))) {
      if (is('no') || is('remove')) { s.stage = 'order'; flag('change'); parts.push(['askChange']); return done(); }
      if (is('yes')) {
        s.stage = 'done'; s.ref = 'CC-' + (1000 + Math.floor(Math.random()*9000)); flag('confirm');
        parts.push(['placed',{n:s.name, ref:s.ref, p:total()}]); return done();
      }
    }
    if (is('remove') && !mentioned.length && s.last && s.cart[s.last] && has(t, ['it','that one','last one','ye','yeh','wo','woh','isay','usay','یہ','وہ','اسے'])) {
      delete s.cart[s.last]; parts.push(['removed',{x:nm(s.last)}]); flag('remove'); ask(); return done();
    }
    if (is('remove') && !mentioned.length && !itemsHandled && !isAddress && !intents.includes('reset')) { flag('remove'); parts.push(['askRemove']); return done(); }

    const free = isAddress ? !intents.some(i => i !== 'delivery') && !is('yes') && !is('no') && !is('done') : !intents.length && !is('done') && !is('yes') && !is('no') && !is('thanks');
    if (stageBefore === 'address' && free) { s.address = raw.replace(/^\s*(my address is|address is|mera address|mera pata|میرا پتہ)\s+/i,'').trim(); flag('address'); }
    else if (stageBefore === 'name' && free) { s.name = cleanName(raw); flag('name'); }
    else if (stageBefore === 'order' && !itemsHandled && (is('done') || (is('no') && Object.keys(s.cart).length))) {
      flag('order complete');
      if (Object.keys(s.cart).length) s.stage = 'type';
    } else if (itemsHandled && is('done') && s.stage === 'order') s.stage = 'type';

    if (!intents.length && is('thanks')) { flag('thanks'); parts.push(['thanks']); }
    if (!intents.length && !(stageBefore === 'order' && is('yes'))) parts.push(['unknown']);
    if (intents.length === 1 && intents[0] === 'greeting') s.stage = stageBefore;
    ask();
    return done();
  }

  return {
    handle,
    welcome(lang) { s.lang = lang; const r = render([['welcome']]); s.lastReply = r; return r; },
    reset() { s = fresh(); },
    state() { return { cart:Object.assign({}, s.cart), total:total(), stage:s.stage, type:s.type, name:s.name, address:s.address, ref:s.ref }; }
  };
}

const api = { MENU, createAgent, normalize, detectLang };
if (typeof module !== 'undefined') module.exports = api; else root.OrderAgent = api;
})(this);
