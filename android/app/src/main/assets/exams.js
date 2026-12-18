"use strict";
// ================== DENEME SINAVLARI ve SEVİYE TESPİTİ ==================
// Her soru bir zorluk katmanındadır:
//   A = temel (2. sınıf kelimeleri), B = sınıf seviyesi, C = sınıf seviyesinin üstü (cümle, bağlaç, okuma parçası)
// Seviye, katmanlardaki başarıya göre bulunur.

const EX_SECS = {
  listen: { icon: "👂", name: "Dinleme" },
  vocab:  { icon: "🔤", name: "Kelime" },
  read:   { icon: "📖", name: "Okuma" },
  gram:   { icon: "🧩", name: "Dil Bilgisi" },
  sent:   { icon: "💬", name: "Cümle Bilgisi" },
  write:  { icon: "✏️", name: "Yazım" },
  text:   { icon: "📄", name: "Okuma Parçası" },
};
const EX_SEC_ORDER = ["listen", "vocab", "sent", "gram", "read", "write", "text"];

const EX_LEVELS = [
  { icon: "🌱", name: "Başlangıç", cefr: "Pre-A1 başlangıç", color: "#8BC34A",
    text: "Temel kelimeleri öğrenmeye devam ediyorsun. Ünitelerde önce 🎬 animasyonu izle, sonra 🃏 kelime kartlarıyla çalış.", book: 1 },
  { icon: "🌿", name: "Gelişiyor", cefr: "Pre-A1", color: "#26A69A",
    text: "Temel kelimeleri biliyorsun! Şimdi kısa cümlelere çalışma zamanı. ⭐ Kolay ve ⭐⭐ Orta kitapları oku.", book: 2 },
  { icon: "🌳", name: "2. sınıf seviyesinde", cefr: "A1 başlangıç", color: "#1E88E5",
    text: "Sınıf seviyendesin, aferin! ⭐⭐ Orta kitapları bitir, sonra ⭐⭐⭐ Zor kitaplara geç.", book: 2 },
  { icon: "🏆", name: "Seviyenin üstünde", cefr: "A1", color: "#8E24AA",
    text: "Harikasın! Bağlaçlı uzun cümleleri de anlıyorsun. ⭐⭐⭐ Zor kitaplar ve çizgi filmler tam sana göre.", book: 3 },
];

// ---------- Soru bankası (elle yazılmış) ----------
const EX_GRAM = [
  // B: sınıf seviyesi
  { t: "B", q: "I ___ seven years old.", o: ["am", "is", "are"], u: "numbers" },
  { t: "B", q: "She ___ my friend.", o: ["is", "am", "are"], u: "friends" },
  { t: "B", q: "They ___ happy.", o: ["are", "is", "am"], u: "feelings" },
  { t: "B", q: "It ___ a dog.", o: ["is", "am", "are"], u: "pets" },
  { t: "B", q: "This is ___ apple.", o: ["an", "a", "two"], u: "fruit" },
  { t: "B", q: "This is ___ banana.", o: ["a", "an", "two"], u: "fruit" },
  { t: "B", q: "I have two ___. 🐱🐱", o: ["cats", "cat", "a cat"], u: "pets" },
  { t: "B", q: "___ is your name?", o: ["What", "How", "Where"], u: "friends" },
  { t: "B", q: "___ are you? — I am fine.", o: ["How", "What", "Who"], u: "words" },
  { t: "B", q: "___ old are you? — I am eight.", o: ["How", "What", "Who"], u: "numbers" },
  { t: "B", q: "Can you jump? — Yes, I ___.", o: ["can", "is", "am"], u: "playground" },
  { t: "B", q: "Open ___ book, please.", o: ["your", "you", "I"], u: "classroom" },
  { t: "B", q: "I ___ apples. 😋", o: ["like", "likes", "am"], u: "fruit" },
  { t: "B", q: "What colour is it? 🔴 — It is ___.", o: ["red", "blue", "green"], u: "colors" },
  { t: "B", q: "Touch your ___! 👃", o: ["nose", "ear", "foot"], u: "body" },
  { t: "B", q: "Stand ___, please!", o: ["up", "on", "in"], u: "classroom" },
  // C: seviyenin üstü
  { t: "C", q: "He ___ a big dog.", o: ["has", "have", "are"], u: "pets" },
  { t: "C", q: "She ___ milk every morning.", o: ["drinks", "drink", "drinking"], u: "food" },
  { t: "C", q: "There ___ three birds in the tree.", o: ["are", "is", "am"], u: "animals" },
  { t: "C", q: "The cat is ___ the table. (masanın altında)", o: ["under", "on", "in"], u: "house" },
  { t: "C", q: "The ball is ___ the box. (kutunun içinde)", o: ["in", "on", "under"], u: "toys" },
  { t: "C", q: "I am happy ___ it is my birthday.", o: ["because", "but", "or"], u: "feelings" },
  { t: "C", q: "I like apples, ___ I don't like lemons.", o: ["but", "because", "so"], u: "fruit" },
  { t: "C", q: "It is raining, ___ I take my umbrella.", o: ["so", "but", "or"], u: "weather" },
  { t: "C", q: "Fish ___ swim, but they can't walk.", o: ["can", "can't", "is"], u: "animals" },
  { t: "C", q: "Look! The monkey ___ eating a banana.", o: ["is", "are", "am"], u: "animals" },
  { t: "C", q: "We ___ go to school on Sunday.", o: ["don't", "doesn't", "isn't"], u: "classroom" },
  { t: "C", q: "First wash your hands, ___ eat your lunch.", o: ["then", "because", "or"], u: "body" },
  { t: "C", q: "Do you like pizza? — Yes, I ___.", o: ["do", "am", "does"], u: "words" },
  { t: "C", q: "Is it a cat ___ a dog? — It is a cat.", o: ["or", "but", "so"], u: "pets" },
  { t: "C", q: "My sister ___ long hair.", o: ["has", "have", "is"], u: "family" },
  { t: "C", q: "Put on your coat ___ it is cold.", o: ["because", "but", "or"], u: "clothes" },
];

const EX_DIALOG = [
  { a: "Hello! I am Can.", o: ["Hi, Can! I am Elif.", "It is blue.", "Two cats."], u: "friends" },
  { a: "What is this? ✏️", o: ["It is a pencil.", "It is a cat.", "I am fine."], u: "classroom" },
  { a: "Thank you!", o: ["You're welcome.", "Good morning.", "I am six."], u: "words" },
  { a: "Goodbye!", o: ["See you!", "How are you?", "Yes, it is."], u: "words" },
  { a: "What's the weather like? 🌧️", o: ["It is rainy.", "It is sunny.", "It is snowy."], u: "weather" },
  { a: "How are you? 😊", o: ["I am fine, thank you.", "I am a cat.", "It is red."], u: "feelings" },
  { a: "What colour is your bag? 🎒", o: ["It is green.", "It is a bag.", "I am seven."], u: "colors" },
  { a: "Can you swim? 🏊", o: ["Yes, I can.", "Yes, I am.", "It is a fish."], u: "playground" },
  { a: "How many legs does a dog have? 🐶", o: ["Four.", "Two.", "Ten."], u: "animals" },
  { a: "Where is the cat? 🐱🛏️", o: ["It is on the bed.", "It is happy.", "It is a dog."], u: "house" },
];

const EX_PASSAGES = [
  { u: "pets", text: "Hi! I am Zeynep. I am eight years old. I have a cat. Its name is Pamuk. Pamuk is white, and it likes milk.",
    qs: [["Pamuk ne renk?", ["white ⚪", "black ⚫", "orange 🟠"]], ["Zeynep kaç yaşında?", ["8", "7", "9"]], ["Pamuk neyi seviyor?", ["🥛", "🍎", "🧀"]]] },
  { u: "weather", text: "Tom has a red bike. He rides it in the park every day. Today it is rainy, so he plays at home.",
    qs: [["Tom bugün nerede oynuyor?", ["at home 🏠", "in the park 🌳", "at school 🏫"]], ["Tom'un bisikleti ne renk?", ["🔴", "🔵", "🟢"]]] },
  { u: "food", text: "This is my lunch box. There is a sandwich, an apple and a banana in it. I don't like carrots, so there are no carrots.",
    qs: [["Beslenme kutusunda hangisi YOK?", ["🥕", "🍎", "🍌"]]] },
  { u: "body", text: "My name is Mert. I have short black hair and big brown eyes. My sister Ece has long hair. She is five.",
    qs: [["Ece'nin saçı nasıl?", ["long", "short", "black and short"]], ["Ece kaç yaşında?", ["5", "8", "10"]]] },
  { u: "animals", text: "At the zoo, the monkey is eating a banana. The lion is sleeping because it is tired. The elephant is drinking water.",
    qs: [["Aslan neden uyuyor?", ["because it is tired", "because it is hungry", "because it is cold"]], ["Maymun ne yiyor?", ["🍌", "🍎", "🥕"]]] },
  { u: "clothes", text: "Today is Monday. It is cold and snowy. Ali puts on his coat, his hat and his gloves. Then he goes to school by bus.",
    qs: [["Ali okula neyle gidiyor?", ["🚌", "🚕", "🚲"]], ["Bugün hava nasıl?", ["cold and snowy ❄️", "hot and sunny ☀️", "windy 🌬️"]]] },
  { u: "classroom", text: "In my classroom, there are twenty desks. Our teacher is Ms. Ay. She is very kind. We sing songs and play games.",
    qs: [["Sınıfta kaç sıra var?", ["20", "12", "2"]], ["Öğretmen nasıl biri?", ["kind", "angry", "sleepy"]]] },
  { u: "playground", text: "Elif is in the playground. She can swing and slide, but she can't climb the tree. She is happy because her friends are with her.",
    qs: [["Elif ne YAPAMIYOR?", ["climb the tree", "swing", "slide"]], ["Elif neden mutlu?", ["her friends are with her", "it is her birthday", "she has a cake"]]] },
  { u: "family", text: "On Sunday, my family has a picnic. My father brings the ball, and my mother brings sandwiches. My grandma makes a big cake.",
    qs: [["Pastayı kim yapıyor?", ["grandma 👵", "mother 👩", "father 👨"]]] },
  { u: "transport", text: "We are going to Antalya. First, we go to the airport by taxi. Then we fly by plane. It is fast!",
    qs: [["Havalimanına neyle gidiyorlar?", ["🚕", "✈️", "🚢"]]] },
];

const EX_ORDER = [
  ["I", "like", "apples"], ["This", "is", "my", "cat"], ["She", "is", "my", "friend"], ["I", "can", "swim"],
  ["It", "is", "a", "red", "ball"], ["I", "have", "two", "dogs"], ["The", "bird", "can", "fly"], ["My", "name", "is", "Elif"],
  ["I", "am", "happy", "today"], ["The", "bus", "is", "yellow"],
];

const EX_COUNT = [
  ["cat", "cats", "🐱", "pets"], ["dog", "dogs", "🐶", "pets"], ["apple", "apples", "🍎", "fruit"], ["banana", "bananas", "🍌", "fruit"],
  ["ball", "balls", "⚽", "toys"], ["bird", "birds", "🐦", "animals"], ["car", "cars", "🚗", "transport"], ["duck", "ducks", "🦆", "animals"],
  ["pencil", "pencils", "✏️", "classroom"], ["book", "books", "📕", "classroom"], ["fish", "fish", "🐟", "pets"], ["star", "stars", "⭐", "numbers"],
];
const EX_NUM = ["", "one", "two", "three", "four", "five", "six"];
// "Hangisi farklı?" için net kategoriler ve çakışanlar
const EX_CATS = ["numbers", "colors", "body", "pets", "fruit", "animals", "clothes", "feelings", "transport", "classroom"];
const EX_CLASH = { pets: ["animals"], animals: ["pets"], fruit: ["colors", "food"], colors: ["fruit"] };

// ---------- Sınavlar ----------
// Denemeler artık cümle ağırlıklı; Yazılı provalarında hiç kelime-resim sorusu yok.
const EX_DENEME_PLAN = [["listenPic", 2], ["picWord", 1], ["missLetter", 1], ["listenWord", 1], ["trEn", 1], ["spell", 1],
  ["picQA", 2], ["meaning", 2], ["dialog", 1], ["gramB", 2], ["trans", 1],
  ["listenSent", 1], ["oddOne", 1], ["correctSent", 2], ["askQ", 1], ["gramC", 1], ["picSent", 1], ["order2", 1], ["text", 4]];
const EX_YAZILI_PLAN = [["picQA", 2], ["meaning", 3], ["trans", 2], ["gramB", 2], ["dialog", 1],
  ["transTr", 1], ["correctSent", 3], ["askQ", 2], ["gramC", 2], ["picSent", 2], ["order2", 2], ["text", 4], ["text", 4]];
const EX_U1 = ["words", "friends", "classroom", "numbers", "colors"], EX_U2 = ["playground", "body", "pets", "fruit", "animals"];
const EXAMS = [
  { id: "level", group: "d", icon: "🎯", title: "Seviye Tespit Sınavı", desc: "Bütün konulardan · seviyeni bulur", color: "#7E57C2", units: () => UNITS,
    plan: [["listenPic", 2], ["picWord", 2], ["missLetter", 1], ["listenWord", 1], ["trEn", 1], ["picQA", 2], ["dialog", 1], ["gramB", 2], ["meaning", 2], ["spell", 1], ["trans", 1],
           ["listenSent", 1], ["oddOne", 1], ["correctSent", 2], ["askQ", 1], ["gramC", 2], ["picSent", 1], ["transTr", 1], ["order2", 1], ["text", 4]] },
  { id: "meb1", group: "d", icon: "📘", title: "MEB Deneme 1", desc: "Words · Friends · Classroom · Numbers · Colors", color: "#FF9F43",
    units: () => UNITS.filter(u => EX_U1.includes(u.id)), plan: EX_DENEME_PLAN },
  { id: "meb2", group: "d", icon: "📗", title: "MEB Deneme 2", desc: "Playground · Body · Pets · Fruit · Animals", color: "#10AC84",
    units: () => UNITS.filter(u => EX_U2.includes(u.id)), plan: EX_DENEME_PLAN },
  { id: "extra", group: "d", icon: "🚀", title: "Ekstra Konular Denemesi", desc: "Aile · Yemek · Oyuncak · Kıyafet · Hava · Duygu · Ev · Ulaşım", color: "#2E86DE",
    units: () => UNITS.filter(u => !u.meb), plan: EX_DENEME_PLAN },
  { id: "big", group: "d", icon: "🏁", title: "Büyük Genel Deneme", desc: "Her şeyden · her seferinde farklı", color: "#EE5253", units: () => UNITS,
    plan: EX_DENEME_PLAN.map(([g, n]) => [g, ["correctSent", "askQ", "picSent", "meaning"].includes(g) ? n + 1 : n]).concat([["text", 3]]) },
  { id: "yaz1", group: "y", icon: "✍️", title: "1. Yazılı Provası", desc: "Words · Friends · Classroom · Numbers · Colors · cümleler ve okuma parçaları", color: "#C0392B",
    units: () => UNITS.filter(u => EX_U1.includes(u.id)), plan: EX_YAZILI_PLAN },
  { id: "yaz2", group: "y", icon: "✍️", title: "2. Yazılı Provası", desc: "Playground · Body · Pets · Fruit · Animals · cümleler ve okuma parçaları", color: "#8E44AD",
    units: () => UNITS.filter(u => EX_U2.includes(u.id)), plan: EX_YAZILI_PLAN },
  { id: "yaz3", group: "y", icon: "✍️", title: "Ekstra Konular Yazılısı", desc: "Aile · Yemek · Kıyafet · Ev · Ulaşım · cümleler ve okuma parçaları", color: "#16A085",
    units: () => UNITS.filter(u => !u.meb), plan: EX_YAZILI_PLAN },
];

// ---------- Soru üreticiler ----------
function exWords(units) { return units.flatMap(u => u.words.map(w => ({ en: w[0], tr: w[1], em: w[2], u: u.id }))); }
function exDistract(pool, w, n, sameFirst) {
  const out = [];
  const clash = x => x.en === w.en || x.em === w.em || x.tr === w.tr || out.some(o => o.en === x.en || o.em === x.em || o.tr === x.tr);
  const same = shuffle(pool.filter(x => x.u === w.u)), other = shuffle(pool.filter(x => x.u !== w.u));
  for (const x of (sameFirst ? same.concat(other) : shuffle(pool))) { if (out.length >= n) break; if (!clash(x)) out.push(x); }
  return out;
}
function exOpts(correct, wrong) {
  const all = shuffle([correct, ...wrong]);
  return { opts: all, a: all.indexOf(correct) };
}
const exCap = s => s.charAt(0).toUpperCase() + s.slice(1);
const exSingle = w => /^[a-z]+$/.test(w.en);

function exPickWord(ctx, filter) {
  const c = shuffle(ctx.words.filter(w => !ctx.used.has(w.en) && (!filter || filter(w))));
  const w = c[0] || shuffle(ctx.words.filter(w => !filter || filter(w)))[0];
  if (w) ctx.used.add(w.en);
  return w;
}
function exPickBank(ctx, bank, key) {
  const ids = ctx.units.map(u => u.id);
  let c = bank.filter(b => !ctx.used.has(key(b)) && (!b.u || ids.includes(b.u)));
  if (!c.length) c = bank.filter(b => !ctx.used.has(key(b)));
  if (!c.length) c = bank;
  const b = c[Math.floor(Math.random() * c.length)];
  ctx.used.add(key(b));
  return b;
}
function exCountItem(ctx) {
  const ids = ctx.units.map(u => u.id);
  let c = EX_COUNT.filter(x => ids.includes(x[3]));
  if (c.length < 2) c = EX_COUNT;
  const it = c[Math.floor(Math.random() * c.length)];
  const other = shuffle(EX_COUNT.filter(x => x !== it))[0];
  const n = 2 + Math.floor(Math.random() * 5);
  let m = n; while (m === n) m = 2 + Math.floor(Math.random() * 5);
  const pic = (e, k) => e.repeat(k);
  const sentence = `There are ${EX_NUM[n]} ${it[1]}.`;
  const o = exOpts(pic(it[2], n), [pic(it[2], m), pic(other[2], n)]);
  return { sentence, u: it[3], opts: o.opts, a: o.a };
}

const EX_GEN = {
  listenPic(ctx) {
    const w = exPickWord(ctx); const o = exOpts(w, exDistract(ctx.words, w, 2));
    return { sec: "listen", t: "A", u: w.u, ins: "Dinle ve doğru resmi seç 👂", say: w.en, kind: "emoji",
      opts: o.opts.map(x => x.em), a: o.a, review: `🔊 "${w.en}"` };
  },
  picWord(ctx) {
    const w = exPickWord(ctx); const o = exOpts(w, exDistract(ctx.words, w, 2, true));
    return { sec: "vocab", t: "A", u: w.u, ins: "Bu resim İngilizce ne?", show: `<div class="emoji-big">${w.em}</div>`, kind: "word",
      opts: o.opts.map(x => x.en), a: o.a, review: w.em };
  },
  missLetter(ctx) {
    const w = exPickWord(ctx, x => exSingle(x) && x.en.length >= 3 && x.en.length <= 7);
    const vow = "aeiou", con = "bcdfghklmnprstw";
    const idx = Math.floor(Math.random() * w.en.length), ch = w.en[idx];
    const set = vow.includes(ch) ? vow : con;
    const wrong = shuffle(set.split("").filter(x => x !== ch)).slice(0, 2);
    const o = exOpts(ch, wrong);
    const masked = w.en.split("").map((c, i) => i === idx ? "<u>_</u>" : c).join(" ");
    return { sec: "write", t: "A", u: w.u, ins: "Eksik harfi bul ✏️", show: `<div class="emoji-big" style="font-size:70px">${w.em}</div><div class="ex-mask">${masked}</div>`,
      kind: "word", opts: o.opts, a: o.a, review: `${w.em} ${w.en}` };
  },
  listenWord(ctx) {
    const w = exPickWord(ctx); const o = exOpts(w, exDistract(ctx.words, w, 2, true));
    return { sec: "listen", t: "B", u: w.u, ins: "Dinle ve duyduğun kelimeyi seç 👂", say: w.en, kind: "word",
      opts: o.opts.map(x => x.en), a: o.a, review: `🔊 "${w.en}"` };
  },
  trEn(ctx) {
    const w = exPickWord(ctx); const o = exOpts(w, exDistract(ctx.words, w, 2, true));
    return { sec: "vocab", t: "B", u: w.u, ins: "Türkçesi verilen kelimenin İngilizcesi hangisi?", show: `<div class="ex-big">🇹🇷 ${esc(w.tr)}</div>`,
      kind: "word", opts: o.opts.map(x => x.en), a: o.a, review: `🇹🇷 ${w.tr}` };
  },
  spell(ctx) {
    const w = exPickWord(ctx, x => exSingle(x) && x.en.length >= 4);
    const s = w.en, bad = new Set();
    const muts = [
      () => { const i = 1 + Math.floor(Math.random() * (s.length - 2)); return s.slice(0, i) + s[i + 1] + s[i] + s.slice(i + 2); },
      () => { const i = 1 + Math.floor(Math.random() * (s.length - 1)); return s.slice(0, i) + s.slice(i + 1); },
      () => { const i = Math.floor(Math.random() * s.length); return s.slice(0, i + 1) + s[i] + s.slice(i + 1); },
      () => { const v = "aeiou"; const ix = s.split("").map((c, i) => v.includes(c) ? i : -1).filter(i => i >= 0); if (!ix.length) return s;
              const i = ix[Math.floor(Math.random() * ix.length)]; return s.slice(0, i) + shuffle(v.replace(s[i], "").split(""))[0] + s.slice(i + 1); },
    ];
    for (let k = 0; bad.size < 2 && k < 40; k++) { const m = muts[k % muts.length](); if (m !== s && m.length > 1) bad.add(m); }
    const o = exOpts(s, [...bad]);
    return { sec: "write", t: "B", u: w.u, ins: "Doğru yazılmış olanı seç ✏️", show: `<div class="emoji-big">${w.em}</div><p class="hint">${esc(w.tr)}</p>`,
      kind: "word", opts: o.opts, a: o.a, review: `${w.em} ${w.en}` };
  },
  readCount(ctx) {
    const c = exCountItem(ctx);
    return { sec: "read", t: "B", u: c.u, ins: "Cümleyi oku ve doğru resmi seç 📖", show: `<div class="ex-sentence">${esc(c.sentence)}</div>`,
      kind: "cnt", opts: c.opts, a: c.a, review: c.sentence };
  },
  dialog(ctx) {
    const d = exPickBank(ctx, EX_DIALOG, b => "d:" + b.a); const o = exOpts(d.o[0], d.o.slice(1));
    return { sec: "read", t: "B", u: d.u, ins: "Doğru cevabı seç 💬", show: `<div class="ex-bubble">🧒 ${esc(d.a)}</div>`,
      kind: "long", opts: o.opts, a: o.a, review: d.a };
  },
  gramB(ctx) { return exGram(ctx, "B"); },
  gramC(ctx) { return exGram(ctx, "C"); },
  listenSent(ctx) {
    const c = exCountItem(ctx);
    return { sec: "listen", t: "C", u: c.u, ins: "Cümleyi dinle ve doğru resmi seç 👂", say: c.sentence, kind: "cnt",
      opts: c.opts, a: c.a, review: `🔊 "${c.sentence}"` };
  },
  oddOne(ctx) {
    const ids = ctx.units.map(u => u.id);
    let bases = EX_CATS.filter(id => ids.includes(id));
    if (!bases.length) bases = EX_CATS;
    const base = unitById(bases[Math.floor(Math.random() * bases.length)]);
    const oddUnits = EX_CATS.filter(id => id !== base.id && !(EX_CLASH[base.id] || []).includes(id));
    const ou = unitById(oddUnits[Math.floor(Math.random() * oddUnits.length)]);
    const baseEn = base.words.map(w => w[0]);
    const three = shuffle(base.words).slice(0, 3).map(w => w[0]);
    const odd = shuffle(ou.words.filter(w => !baseEn.includes(w[0])))[0][0];
    const o = exOpts(odd, three);
    return { sec: "vocab", t: "C", u: base.id, ins: "Hangisi diğerlerinden farklı? 🤔", kind: "word4",
      opts: o.opts, a: o.a, review: three.join(", ") + " + " + odd };
  },
  order(ctx) {
    const s = exPickBank(ctx, EX_ORDER, b => "o:" + b.join(" "));
    const fmt = arr => { const a = arr.map(w => (w === "I" || w === "Elif") ? w : w.toLowerCase()); a[0] = exCap(a[0]); return a.join(" ") + "."; };
    const right = fmt(s), wrong = new Set();
    for (let k = 0; wrong.size < 2 && k < 50; k++) { const f = fmt(shuffle(s)); if (f !== right) wrong.add(f); }
    const o = exOpts(right, [...wrong]);
    return { sec: "write", t: "C", u: null, ins: "Kelimeleri doğru sırayla dizen cümle hangisi? ✏️",
      show: `<div class="ex-chips">${shuffle(s).map(w => `<span>${esc(w)}</span>`).join("")}</div>`, kind: "long", opts: o.opts, a: o.a, review: right };
  },
  passage(ctx) {
    const p = exPickBank(ctx, EX_PASSAGES, b => "p:" + b.u);
    const qq = p.qs[Math.floor(Math.random() * p.qs.length)];
    const o = exOpts(qq[1][0], qq[1].slice(1));
    return { sec: "read", t: "C", u: p.u, ins: "Metni oku ve soruyu cevapla 📖", show: `<div class="ex-passage">${esc(p.text)}</div><p class="ex-q">❓ ${esc(qq[0])}</p>`,
      kind: "long", opts: o.opts, a: o.a, review: qq[0] };
  },
};
function exGram(ctx, t) {
  const g = exPickBank(ctx, EX_GRAM.filter(x => x.t === t), b => "g:" + b.q);
  const o = exOpts(g.o[0], g.o.slice(1));
  return { sec: "gram", t, u: g.u, ins: "Boşluğa hangisi gelir? 🧩", show: `<div class="ex-sentence">${esc(g.q).replace("___", "<b class=\"gap\">___</b>")}</div>`,
    kind: "word", opts: o.opts, a: o.a, review: g.q, fill: g.o[0] };
}

const EX_GEN_SEC = { listenPic: "listen", listenWord: "listen", listenSent: "listen", picWord: "vocab", trEn: "vocab", oddOne: "vocab", meaning: "vocab",
  picQA: "sent", picSent: "sent", askQ: "sent", trans: "sent", transTr: "sent", gramB: "gram", gramC: "gram", correctSent: "gram",
  readCount: "read", dialog: "read", passage: "read", missLetter: "write", spell: "write", order: "write", order2: "write", text: "text" };
const exGenSec = g => EX_GEN_SEC[g];
function buildExam(exam) {
  const units = exam.units();
  const ctx = { units, words: exWords(units), used: new Set() };
  const qs = [];
  exam.plan.forEach(([g, n]) => {
    if (g === "text") { try { qs.push(...EX_GEN.text(ctx, n)); } catch (e) { console.warn(g, e); } return; }
    for (let i = 0; i < n; i++) { try { const q = EX_GEN[g](ctx); if (q) qs.push(q); } catch (e) { console.warn(g, e); } }
  });
  // Bölümlere göre sırala, bölüm içinde kolaydan zora
  qs.sort((x, y) => EX_SEC_ORDER.indexOf(x.sec) - EX_SEC_ORDER.indexOf(y.sec) || x.t.localeCompare(y.t));
  return qs;
}

// ---------- Ekranlar ----------
let ex = null;

function exLevelOf(tiers) {
  const p = k => tiers[k] && tiers[k].n ? tiers[k].ok / tiers[k].n : 1;
  if (p("A") < 0.6) return 0;
  if (p("B") < 0.6) return 1;
  if (p("C") < 0.6) return 2;
  return 3;
}
function examCard(e) {
  const r = (state.exams || {})[e.id];
  return `<button class="step" style="--c:${e.color}33" onclick="go('exam',{eid:'${e.id}'})">
    <div class="n">${e.icon}</div>
    <div class="txt"><b>${esc(e.title)}</b><span>${esc(e.desc)} · ${e.plan.reduce((a, p) => a + p[1], 0)} soru</span></div>
    <div class="stars">${r ? `<span class="ex-best">${r.best}</span>` : "▶️"}</div>
  </button>`;
}
function examHomeCard() {
  const h = state.examHistory || [], last = h[h.length - 1];
  const lv = last ? EX_LEVELS[last.level] : null;
  return `<button class="exhome" onclick="go('exams')">
    <div class="exh-ic">${lv ? lv.icon : "📝"}</div>
    <div class="exh-t"><b>${lv ? `Seviyen: ${lv.name}` : "Seviyeni öğren!"}</b>
      <span>${last ? `Son deneme: ${last.score} puan · ${h.length} sınav çözüldü` : "Deneme sınavı çöz, seviyeni bul 🎯"}</span></div>
    <div class="exh-go">➡️</div></button>`;
}
function renderExams() {
  const h = state.examHistory || [], last = h[h.length - 1];
  const lv = last ? EX_LEVELS[last.level] : null;
  $app.innerHTML = topbar("📝 Deneme Sınavları", "Seviyeni bul") +
    `<div class="hero" style="${lv ? `background:linear-gradient(135deg,${lv.color},${lv.color}cc)` : ""}">
      <div class="big">${lv ? lv.icon : "🦉"}</div><div>
      <h2>${lv ? lv.name : "Hazır mısın?"}</h2>
      <p>${lv ? `Yaklaşık seviye: ${lv.cefr} · Son puan: ${last.score}` : "Sorularda yardım yok, cevaplar sınav bitince gösterilir. Acele etme! 🙂"}</p></div></div>
    <h3 class="section" style="max-width:640px;margin:18px auto 10px">✍️ Yazılı Provaları <span class="tag">Cümle + okuma parçası</span></h3>
    <div class="steps">${EXAMS.filter(e => e.group === "y").map(examCard).join("")}</div>
    <h3 class="section" style="max-width:640px;margin:18px auto 10px">📝 Denemeler <span class="tag">Dinleme dahil</span></h3>
    <div class="steps">${EXAMS.filter(e => e.group === "d").map(examCard).join("")}</div>
    ${h.length ? `<h3 class="section" style="max-width:640px;margin:22px auto 10px">📈 Gelişimim</h3>
      <div class="panel ex-hist">${exChart(h)}
      ${h.slice(-6).reverse().map(x => { const e = EXAMS.find(z => z.id === x.id) || {}; const l = EX_LEVELS[x.level];
        return `<div class="ex-hrow"><span>${e.icon || "📝"} ${esc(e.title || "")}</span><span>${x.date}</span><b>${x.score}</b><span>${l.icon}</span></div>`; }).join("")}</div>` : ""}
    <p class="hint" style="max-width:640px;margin:16px auto;text-align:center">Sorular her seferinde değişir. Seviye; kolay, orta ve zor sorulardaki başarına göre bulunur.</p>`;
}
function exChart(h) {
  const pts = h.slice(-10);
  if (pts.length < 2) return "";
  const W = 300, H = 90, step = W / (pts.length - 1);
  const xy = pts.map((p, i) => [i * step, H - p.score / 100 * H]);
  return `<svg viewBox="-10 -10 ${W + 20} ${H + 20}" class="ex-chart">
    <polyline points="${xy.map(p => p.join(",")).join(" ")}" fill="none" stroke="#7E57C2" stroke-width="3" stroke-linejoin="round"/>
    ${xy.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="5" fill="#7E57C2"/><text x="${p[0]}" y="${p[1] - 9}" text-anchor="middle" font-size="11" font-weight="800" fill="#4A3F72">${pts[i].score}</text>`).join("")}
  </svg>`;
}

function renderExam() {
  const exam = EXAMS.find(e => e.id === route.eid);
  if (!route.phase || (route.phase === "q" && (!ex || ex.id !== exam.id))) route.phase = "intro";
  if (route.phase === "intro") {
    const n = exam.plan.reduce((a, p) => a + p[1], 0);
    $app.innerHTML = topbar(exam.icon + " " + esc(exam.title), exam.group === "y" ? "Yazılı provası" : "Deneme sınavı") +
      `<div class="panel result">
        <div style="font-size:84px" class="a-pop">${exam.icon}</div>
        <h2 style="margin:4px 0">${esc(exam.title)}</h2>
        <p class="hint">${esc(exam.desc)}</p>
        <div class="ex-secs">${EX_SEC_ORDER.filter(s => exam.plan.some(([g]) => exGenSec(g) === s)).map(s => `<span>${EX_SECS[s].icon} ${EX_SECS[s].name}</span>`).join("")}</div>
        <p class="hint">📝 ${n} soru · ⏱️ Süre yok${exam.group === "y" ? "<br>📄 Okuma parçaları sınavın sonunda." : ""}${exam.group === "y" ? "" : "<br>🔊 Dinleme sorularında sesi istediğin kadar tekrar dinleyebilirsin."}<br>✅ Doğru cevaplar sınav bitince gösterilir.</p>
        <div class="row"><button class="btn green" onclick="examStart()">🚀 Başla</button></div>
      </div>`;
    return;
  }
  const q = ex.qs[ex.i];
  const sel = ex.ans[ex.i];
  const sec = EX_SECS[q.sec];
  let optsHtml;
  if (q.kind === "emoji") optsHtml = `<div class="opts">${q.opts.map((o, k) => `<button class="opt ${sel === k ? "sel" : ""}" onclick="examPick(${k})">${o}</button>`).join("")}</div>`;
  else if (q.kind === "cnt") optsHtml = `<div class="opts ex-cnt">${q.opts.map((o, k) => `<button class="opt ${sel === k ? "sel" : ""}" onclick="examPick(${k})">${o}</button>`).join("")}</div>`;
  else if (q.kind === "long") optsHtml = `<div class="ex-list">${q.opts.map((o, k) => `<button class="opt ${sel === k ? "sel" : ""}" onclick="examPick(${k})"><i>${"ABC"[k]}</i>${esc(o)}</button>`).join("")}</div>`;
  else optsHtml = `<div class="opts words ${q.kind === "word4" ? "ex-four" : ""}">${q.opts.map((o, k) => `<button class="opt ${sel === k ? "sel" : ""}" onclick="examPick(${k})">${esc(o)}</button>`).join("")}</div>`;
  $app.innerHTML = topbar(exam.icon + " " + esc(exam.title), `Soru ${ex.i + 1} / ${ex.qs.length}`) +
    `<div class="progress"><i style="width:${ex.i / ex.qs.length * 100}%"></i></div>
    <div class="panel ex-panel">
      <div class="ex-head"><span class="ex-sec">${sec.icon} ${sec.name}</span><span class="ex-no">${ex.i + 1}</span></div>
      <p class="hint">${q.ins}</p>
      ${q.say ? `<div class="row" style="margin-top:4px"><button class="speak" onclick="examSay()">🔊</button></div>` : ""}
      ${q.show || ""}
      ${optsHtml}
      <div class="row ex-nav">
        ${ex.i > 0 ? `<button class="btn light" onclick="examMove(-1)">⬅️ Önceki</button>` : ""}
        <button class="btn ${sel == null ? "light" : "green"}" ${sel == null ? "disabled" : ""} onclick="examMove(1)">${ex.i === ex.qs.length - 1 ? "🏁 Sınavı bitir" : "Sonraki ➡️"}</button>
      </div>
    </div>`;
  if (q.say && !ex.said[ex.i]) { ex.said[ex.i] = true; setTimeout(() => speak(q.say, Math.min(state.rate, 0.85)), 350); }
}
window.examStart = function () {
  const exam = EXAMS.find(e => e.id === route.eid);
  ex = { id: exam.id, qs: buildExam(exam), i: 0, ans: [], said: [] };
  route.phase = "q";
  render();
};
window.examSay = function () { const q = ex.qs[ex.i]; speak(q.say, Math.min(state.rate, 0.85)); };
window.examPick = function (k) {
  ex.ans[ex.i] = k; beep(true);
  document.querySelectorAll(".ex-panel .opt").forEach((b, i) => b.classList.toggle("sel", i === k));
  const nb = document.querySelector(".ex-nav .btn:last-child");
  nb.disabled = false; nb.classList.remove("light"); nb.classList.add("green");
};
window.examMove = function (d) {
  stopSpeak();
  if (d > 0 && ex.i === ex.qs.length - 1) { examFinish(); return; }
  ex.i = Math.max(0, Math.min(ex.qs.length - 1, ex.i + d));
  render(); window.scrollTo(0, 0);
};
function examFinish() {
  const tiers = {}, secs = {}, weak = {};
  let ok = 0;
  ex.qs.forEach((q, i) => {
    const right = ex.ans[i] === q.a;
    if (right) ok++;
    (tiers[q.t] = tiers[q.t] || { ok: 0, n: 0 }).n++; if (right) tiers[q.t].ok++;
    (secs[q.sec] = secs[q.sec] || { ok: 0, n: 0 }).n++; if (right) secs[q.sec].ok++;
    if (!right && q.u) weak[q.u] = (weak[q.u] || 0) + 1;
  });
  const score = Math.round(ok / ex.qs.length * 100);
  const level = exLevelOf(tiers);
  const stars = score >= 90 ? 3 : score >= 70 ? 2 : 1;
  state.exams = state.exams || {};
  const prev = state.exams[ex.id] || { best: 0, stars: 0, n: 0 };
  state.exams[ex.id] = { best: Math.max(prev.best, score), stars: Math.max(prev.stars || 0, stars), n: (prev.n || 0) + 1, level };
  state.examHistory = state.examHistory || [];
  const d = new Date();
  state.examHistory.push({ id: ex.id, score, level, date: `${d.getDate()}.${d.getMonth() + 1}.${d.getFullYear()}` });
  if (state.examHistory.length > 30) state.examHistory = state.examHistory.slice(-30);
  const st = stats(), fresh = [];
  BADGES.forEach(b => { if (!state.badges.includes(b.id) && b.test(st)) { state.badges.push(b.id); fresh.push(b.id); } });
  save();
  ex.result = { ok, score, level, tiers, secs, weak, stars, fresh, improved: prev.n > 0 && score > prev.best };
  go("examResult", { eid: ex.id }, true);
}
function renderExamResult() {
  if (!ex || !ex.result) { go("exams", {}, true); return; }
  const exam = EXAMS.find(e => e.id === ex.id), r = ex.result, lv = EX_LEVELS[r.level];
  const fresh = BADGES.filter(b => r.fresh.includes(b.id));
  const weakUnits = Object.entries(r.weak).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id]) => unitById(id)).filter(Boolean);
  const wrong = ex.qs.map((q, i) => ({ q, i })).filter(x => ex.ans[x.i] !== x.q.a);
  const tierName = { A: "Kolay sorular", B: "Orta sorular", C: "Zor sorular" };
  $app.innerHTML = topbar("📊 Sınav Sonucu", esc(exam.title)) +
    `<div class="panel result">
      <div class="ex-score" style="--p:${r.score}"><div><b>${r.score}</b><span>puan</span></div></div>
      <p class="hint">${r.ok} doğru · ${ex.qs.length - r.ok} yanlış${r.improved ? " · 📈 Rekor puan!" : ""}</p>
      <div class="stars-big">${[0, 1, 2].map(k => `<span>${k < r.stars ? "⭐" : "☆"}</span>`).join("")}</div>
      <div class="ex-level" style="--c:${lv.color}">
        <div class="ex-lv-ic">${lv.icon}</div>
        <div><small>Seviyen</small><b>${lv.name}</b><span>Yaklaşık: ${lv.cefr}</span></div>
      </div>
      <div class="ex-ladder">${EX_LEVELS.map((l, k) => `<span class="${k === r.level ? "on" : ""} ${k < r.level ? "past" : ""}" style="--c:${l.color}">${l.icon}<small>${l.name}</small></span>`).join("")}</div>
      <p class="ex-advice">${lv.text}</p>
      ${fresh.map(b => `<div class="badge" style="max-width:260px;margin:10px auto"><div class="i">${b.icon}</div><b>Yeni rozet: ${b.name}</b><span>${b.desc}</span></div>`).join("")}
    </div>
    <div class="panel">
      <h3 style="margin:0 0 10px">📊 Bölümler</h3>
      ${EX_SEC_ORDER.filter(s => r.secs[s]).map(s => exBar(EX_SECS[s].icon + " " + EX_SECS[s].name, r.secs[s])).join("")}
      <h3 style="margin:16px 0 10px">🪜 Zorluk</h3>
      ${["A", "B", "C"].filter(t => r.tiers[t]).map(t => exBar(tierName[t], r.tiers[t])).join("")}
    </div>
    ${weakUnits.length ? `<div class="panel"><h3 style="margin:0 0 6px">💪 Tekrar çalışalım</h3><p class="hint">Bu konularda biraz daha çalışırsan çok iyi olacak:</p>
      <div class="steps" style="margin:0">${weakUnits.map(u => `<button class="step" style="--c:${u.color}33" onclick="go('unit',{id:'${u.id}'})">
        <div class="n">${u.icon}</div><div class="txt"><b>${esc(u.title)}</b><span>${esc(u.tr)} · ${r.weak[u.id]} yanlış</span></div><div class="stars">➡️</div></button>`).join("")}</div></div>` : ""}
    ${wrong.length ? `<div class="panel"><h3 style="margin:0 0 10px">🔍 Yanlışlarım (${wrong.length})</h3>
      ${wrong.map(({ q, i }) => `<div class="ex-rev"><div class="ex-rev-q">${EX_SECS[q.sec].icon} ${esc(q.review)}</div>
        <div class="ex-rev-a"><span class="bad">❌ ${ex.ans[i] == null ? "boş" : esc(q.opts[ex.ans[i]])}</span><span class="good">✅ ${esc(q.opts[q.a])}</span></div></div>`).join("")}</div>`
      : `<div class="panel result"><h3>🎉 Hiç yanlışın yok!</h3></div>`}
    <div class="row" style="margin:16px auto 30px">
      <button class="btn light" onclick="go('exam',{eid:'${exam.id}'},true)">🔁 Yeni deneme</button>
      <button class="btn green" onclick="go('library',{lvl:${lv.book}})">📚 Önerilen kitaplar</button>
      <button class="btn orange" onclick="history_=[];go('home',{},true)">🏠 Ana sayfa</button>
    </div>`;
  confetti(); beep(true);
  if (fresh.length) setTimeout(() => toast("🏅 Yeni rozet kazandın!"), 900);
}
function exBar(label, s) {
  const p = Math.round(s.ok / s.n * 100);
  const c = p >= 80 ? "#10AC84" : p >= 60 ? "#FF9F43" : "#EE5253";
  return `<div class="ex-bar"><span>${label}</span><div><i style="width:${p}%;background:${c}"></i></div><b>${s.ok}/${s.n}</b></div>`;
}

// ================== YAZILI TARZI ZOR SORULAR (cümle ve metin temelli) ==================
// Okuma parçaları: [soru, [doğru, yanlış, yanlış]] ya da { tf: "ifade", v: true/false }
const EX_TEXTS = [
  { u: "friends", title: "My Best Friend", text: "Hello! My name is Elif. I am eight years old. My best friend is Zeynep. She is seven. We are in the same class. Zeynep has long black hair and brown eyes. After school, we play in the garden. We like pizza and chocolate cake, but we don't like soup.",
    qs: [["How old is Elif?", ["eight", "seven", "nine"]], { tf: "Zeynep has short hair.", v: false }, ["Elif ve Zeynep neyi sevmiyor?", ["soup 🍲", "pizza 🍕", "chocolate cake 🎂"]],
         ["Where do they play after school?", ["in the garden", "in the kitchen", "at the zoo"]], { tf: "Elif and Zeynep are in the same class.", v: true }] },
  { u: "classroom", title: "My Classroom", text: "This is my classroom. It is big and nice. There are twenty desks and a big board. My teacher is Mr. Kaya. He is very kind. In my bag, I have two books, three pencils, a ruler and a red crayon. I don't have scissors, so I ask my friend Can. He gives me his scissors.",
    qs: [["How many pencils are there in the bag?", ["three", "two", "twenty"]], { tf: "The teacher is very kind.", v: true }, ["Who gives the scissors?", ["Can", "Mr. Kaya", "Elif"]],
         ["Çantada hangisi YOK?", ["scissors ✂️", "ruler 📏", "crayon 🖍️"]], { tf: "There are ten desks in the classroom.", v: false }] },
  { u: "numbers", title: "At the Market", text: "Today, Grandpa and I go to the market. We buy six apples, four bananas and one big watermelon. The watermelon is very heavy, so Grandpa carries it. Then we see ten little ducks near the lake. I count them: one, two, three... ten! At home, Grandma makes a fruit salad.",
    qs: [["How many bananas do they buy?", ["four", "six", "ten"]], ["Why does Grandpa carry the watermelon?", ["because it is heavy", "because it is small", "because it is red"]],
         { tf: "They see ten ducks.", v: true }, ["Büyükanne evde ne yapıyor?", ["a fruit salad 🥗", "a cake 🎂", "soup 🍲"]], { tf: "They buy two watermelons.", v: false }] },
  { u: "colors", title: "Mert's Painting", text: "Mert likes painting. Today, he paints a picture of his house. The house is yellow, and the door is brown. The sky is blue, and the sun is orange. He wants a green tree, but he doesn't have green paint. His sister says, \"Mix blue and yellow!\" Now he has green.",
    qs: [["What colour is the door?", ["brown", "yellow", "green"]], { tf: "The sun is orange.", v: true }, ["How does Mert make green?", ["blue and yellow", "red and yellow", "blue and red"]],
         ["Evin rengi ne?", ["yellow 🟡", "blue 🔵", "brown 🟤"]], { tf: "Mert paints a picture of his school.", v: false }] },
  { u: "playground", title: "At the Playground", text: "It is Saturday, and the weather is sunny. Ali and his friends are at the playground. Ali can climb very well, and Ece can jump high. Mert can't swim, but he can ride a bike. They play hide and seek. At five o'clock, they are tired and hungry, so they go home.",
    qs: [["What can Ece do?", ["jump high", "swim", "ride a horse"]], { tf: "Mert can swim.", v: false }, ["Why do they go home?", ["because they are tired and hungry", "because it is rainy", "because they are sad"]],
         ["What day is it?", ["Saturday", "Monday", "Sunday"]], { tf: "Ali can climb very well.", v: true }] },
  { u: "body", title: "My Monster Bobo", text: "Look at my monster! Its name is Bobo. It is big and green. It has three eyes and two big ears. It has one nose and a very big mouth. It has four arms, but it has only two legs. Bobo is funny, and it can dance.",
    qs: [["How many eyes does Bobo have?", ["three", "two", "four"]], { tf: "Bobo has four legs.", v: false }, ["What colour is Bobo?", ["green", "blue", "red"]],
         ["Bobo ne yapabilir?", ["dance 💃", "swim 🏊", "read 📖"]], { tf: "Bobo has a very big mouth.", v: true }] },
  { u: "pets", title: "Max and Pamuk", text: "I have two pets. My dog's name is Max. He is big and brown. My cat's name is Pamuk. She is small and white. Max likes bones, and Pamuk likes fish. Every morning, I give them water and food. Max and Pamuk are friends. They sleep on the sofa together.",
    qs: [["What colour is Max?", ["brown", "white", "black"]], ["What does Pamuk like?", ["fish", "bones", "apples"]], { tf: "Max and Pamuk are friends.", v: true },
         ["Nerede birlikte uyuyorlar?", ["on the sofa 🛋️", "in the garden 🌳", "under the bed 🛏️"]], { tf: "Pamuk is big and brown.", v: false }] },
  { u: "fruit", title: "Fruit Day", text: "Today is Fruit Day at school. Everyone brings a fruit. Zeynep brings strawberries because they are her favourite. Can brings a big watermelon. Elif brings grapes and a pear. Mert doesn't like fruit, but today he eats a banana. Our teacher says, \"Fruit is good for you!\"",
    qs: [["Why does Zeynep bring strawberries?", ["because they are her favourite", "because they are big", "because they are yellow"]], ["What does Elif bring?", ["grapes and a pear", "a watermelon", "strawberries"]],
         { tf: "Mert likes fruit.", v: false }, ["Mert bugün ne yiyor?", ["🍌", "🍎", "🍇"]], { tf: "Can brings a big watermelon.", v: true }] },
  { u: "animals", title: "A Day at the Farm", text: "Ece visits her grandpa's farm. There are many animals there. The cows are black and white, and they give milk. The horse is big and fast. There are five ducks in the lake. Ece likes the little frog, but she is scared of the snake. In the evening, Ece helps Grandpa because the animals are hungry.",
    qs: [["What do the cows give?", ["milk", "eggs", "water"]], ["How many ducks are there?", ["five", "four", "six"]], { tf: "Ece is scared of the frog.", v: false },
         ["Ece akşam neden dedesine yardım ediyor?", ["because the animals are hungry", "because she is tired", "because it is raining"]], { tf: "The horse is big and fast.", v: true }] },
  { u: "family", title: "My Family", text: "There are five people in my family: my mother, my father, my brother, my sister and me. My father is a teacher, and my mother is a doctor. My brother is ten years old. He likes football. My sister is a baby, so she can't walk. On Sundays, we visit Grandma and Grandpa.",
    qs: [["How many people are there in the family?", ["five", "four", "three"]], ["What is the mother's job?", ["a doctor", "a teacher", "a farmer"]], { tf: "The sister can walk.", v: false },
         ["When do they visit Grandma and Grandpa?", ["on Sundays", "on Mondays", "every day"]], { tf: "The brother likes football.", v: true }] },
  { u: "clothes", title: "A Cold Day", text: "Today is very cold and windy. It is snowing outside. Can puts on his warm coat, his scarf and his gloves. He wants to wear his hat, but he can't find it. His mother says, \"Look under your bed!\" The hat is there. Can is happy, and he goes out to make a snowman.",
    qs: [["What is the weather like?", ["cold and windy", "hot and sunny", "rainy"]], ["Where is the hat?", ["under the bed", "on the table", "in the bag"]], { tf: "Can can't find his gloves.", v: false },
         ["Can dışarıda ne yapıyor?", ["a snowman ⛄", "a cake 🎂", "a kite 🪁"]], { tf: "It is snowing outside.", v: true }] },
  { u: "food", title: "Breakfast Time", text: "In the morning, I am always hungry. I eat bread, cheese, olives and an egg. My brother drinks milk, but I drink orange juice. My mother makes tea for my father. We don't eat breakfast quickly because breakfast is important. After breakfast, we go to school.",
    qs: [["What does the writer drink?", ["orange juice", "milk", "tea"]], { tf: "The brother drinks milk.", v: true }, ["Who drinks tea?", ["the father", "the mother", "the brother"]],
         ["Kahvaltıyı neden yavaş yiyorlar?", ["because breakfast is important", "because they are tired", "because it is cold"]], { tf: "They go to the park after breakfast.", v: false }] },
  { u: "transport", title: "The School Trip", text: "Our class is going to the zoo. First, we walk to the bus stop. Then we go by bus. The bus is big and yellow. On the way, we see a red truck, a train and a plane in the sky. The trip is long, so we sing songs. When we arrive, we are very excited.",
    qs: [["How do they go to the zoo?", ["by bus", "by train", "by plane"]], ["What colour is the truck?", ["red", "yellow", "blue"]], { tf: "They sing songs on the way.", v: true },
         ["Where is the class going?", ["to the zoo", "to the park", "to the sea"]], { tf: "The bus is small and red.", v: false }] },
  { u: "house", title: "Where Is My Teddy?", text: "Elif is sad because she can't find her teddy bear. She looks in the kitchen, but it isn't there. She looks in the bathroom and under the sofa. Then her cat comes out of the bedroom with the teddy bear! Elif laughs. Now she is happy again.",
    qs: [["Why is Elif sad?", ["because she can't find her teddy bear", "because she is hungry", "because it is cold"]], { tf: "The teddy bear is in the kitchen.", v: false },
         ["Who has the teddy bear?", ["the cat", "the dog", "her brother"]], ["Elif sonunda nasıl hissediyor?", ["happy 😊", "sad 😢", "angry 😠"]]] },
  { u: "toys", title: "The Birthday Present", text: "It is Mert's birthday today. He is nine years old. His grandma gives him a red kite, and his father gives him a robot. The robot can walk and talk! Mert's friends come to the party. They eat chocolate cake and play with balloons. Mert says, \"This is the best birthday!\"",
    qs: [["How old is Mert?", ["nine", "eight", "ten"]], ["Who gives Mert the kite?", ["his grandma", "his father", "his friends"]], { tf: "The robot can walk and talk.", v: true },
         ["Partide ne yiyorlar?", ["chocolate cake 🎂", "pizza 🍕", "soup 🍲"]], { tf: "The kite is blue.", v: false }] },
];

// Cümlede anlam (boşluğa uygun kelime)
const EX_MEANING = [
  { u: "clothes", q: "I wear my ___ when it is cold.", o: ["coat", "sunglasses", "ice cream"] },
  { u: "classroom", q: "I cut paper with ___.", o: ["scissors", "a ruler", "a crayon"] },
  { u: "classroom", q: "I put my books in my ___.", o: ["bag", "bed", "juice"] },
  { u: "animals", q: "A ___ can fly.", o: ["bird", "cow", "fish"] },
  { u: "feelings", q: "I am ___, so I want to eat something.", o: ["hungry", "sleepy", "cold"], t: "C" },
  { u: "house", q: "I sleep in my ___.", o: ["bed", "kitchen", "bag"] },
  { u: "body", q: "I hear with my ___.", o: ["ears", "eyes", "hands"] },
  { u: "body", q: "I smell with my ___.", o: ["nose", "mouth", "legs"] },
  { u: "fruit", q: "Bananas are ___.", o: ["yellow", "blue", "black"] },
  { u: "numbers", q: "Two and three is ___.", o: ["five", "four", "six"] },
  { u: "weather", q: "It is ___. Take your umbrella!", o: ["rainy", "sunny", "hot"], t: "C" },
  { u: "transport", q: "A ___ goes on the sea.", o: ["ship", "bus", "plane"] },
  { u: "family", q: "My father's mother is my ___.", o: ["grandma", "sister", "teacher"], t: "C" },
  { u: "food", q: "Cows give us ___.", o: ["milk", "bread", "juice"] },
  { u: "animals", q: "An elephant is big, but a mouse is ___.", o: ["small", "tall", "hot"], t: "C" },
  { u: "playground", q: "I can ___ in the pool.", o: ["swim", "fly", "read"] },
  { u: "house", q: "We use a ___ to open the door.", o: ["key", "lamp", "sofa"] },
  { u: "feelings", q: "When I see a big snake, I feel ___.", o: ["scared", "hungry", "sleepy"], t: "C" },
  { u: "pets", q: "My cat is my ___.", o: ["pet", "teacher", "car"] },
  { u: "colors", q: "The sky is ___ and the grass is green.", o: ["blue", "brown", "pink"] },
  { u: "friends", q: "Elif is a girl, and Mert is a ___.", o: ["boy", "baby", "woman"] },
  { u: "toys", q: "I fly my ___ on a windy day.", o: ["kite", "drum", "doll"], t: "C" },
  { u: "words", q: "In the morning I say \"Good morning\", and at night I say \"Good ___\".", o: ["night", "morning", "bye"], t: "C" },
];

// Cevaba uygun soru
const EX_ASK = [
  { u: "numbers", a: "I am eight years old.", o: ["How old are you?", "What is your name?", "Where are you?"] },
  { u: "friends", a: "My name is Ece.", o: ["What is your name?", "How are you?", "How old are you?"] },
  { u: "words", a: "I am fine, thank you.", o: ["How are you?", "What is this?", "Who is she?"] },
  { u: "colors", a: "It is blue.", o: ["What colour is it?", "What is your name?", "How many are there?"] },
  { u: "classroom", a: "It is a ruler.", o: ["What is this?", "Where is it?", "How old is it?"] },
  { u: "numbers", a: "There are five apples.", o: ["How many apples are there?", "What colour are the apples?", "Where are the apples?"] },
  { u: "weather", a: "It is sunny.", o: ["What's the weather like?", "What colour is it?", "How are you?"] },
  { u: "playground", a: "Yes, I can.", o: ["Can you swim?", "Is it a cat?", "Do you like milk?"] },
  { u: "house", a: "It is under the table.", o: ["Where is the ball?", "What colour is the ball?", "How old is the ball?"] },
  { u: "transport", a: "I go by bus.", o: ["How do you go to school?", "Where is the bus?", "What colour is the bus?"] },
  { u: "food", a: "Yes, I do.", o: ["Do you like pizza?", "Can you fly?", "Are you hungry?"] },
  { u: "pets", a: "No, it isn't. It is a cat.", o: ["Is it a dog?", "Do you like cats?", "Can you jump?"] },
  { u: "family", a: "She is my sister.", o: ["Who is she?", "Where is she?", "How old is she?"] },
  { u: "feelings", a: "I am sad.", o: ["How do you feel?", "What is your name?", "Where are you?"] },
  { u: "fruit", a: "I like bananas.", o: ["What fruit do you like?", "What colour is it?", "How old are you?"] },
  { u: "animals", a: "It is a lion.", o: ["What animal is it?", "Where is the lion?", "Can it swim?"] },
  { u: "clothes", a: "I am wearing a red coat.", o: ["What are you wearing?", "Where is your coat?", "Do you like red?"] },
  { u: "body", a: "I have two hands.", o: ["How many hands do you have?", "What colour are your hands?", "Can you jump?"] },
];

const EX_PIC_ACT = [["running", "🏃"], ["jumping", "🤸"], ["swimming", "🏊"], ["dancing", "💃"], ["climbing", "🧗"], ["riding a bike", "🚲"],
  ["singing", "🎤"], ["drawing", "🎨"], ["reading a book", "📖"], ["eating an apple", "🍎"], ["sleeping", "😴"], ["playing football", "⚽"]];
const EX_SUBJ = [["👧", "She", "is"], ["👦", "He", "is"], ["👧👦", "They", "are"]];
const EX_COL_OBJ = [["apple", "🍎", "red"], ["banana", "🍌", "yellow"], ["frog", "🐸", "green"], ["bear", "🐻", "brown"], ["carrot", "🥕", "orange"],
  ["strawberry", "🍓", "red"], ["lemon", "🍋", "yellow"], ["snowman", "⛄", "white"], ["grapes", "🍇", "purple"], ["pig", "🐷", "pink"]];
const EX_WEATHER = [["sunny", "☀️"], ["rainy", "🌧️"], ["snowy", "❄️"], ["cloudy", "☁️"], ["windy", "🌬️"]];
const EX_FEEL = [["happy", "😊"], ["sad", "😢"], ["angry", "😠"], ["scared", "😨"], ["sleepy", "😴"], ["hungry", "😋"]];
const EX_ORDER2 = [
  ["I", "go", "to", "school", "by", "bus"], ["My", "sister", "has", "long", "hair"], ["The", "cat", "is", "under", "the", "table"],
  ["Can", "you", "ride", "a", "bike?"], ["She", "is", "happy", "because", "it", "is", "sunny"], ["We", "don't", "like", "soup"],
  ["How", "old", "are", "you?"], ["What", "colour", "is", "your", "bag?"], ["There", "are", "three", "birds", "in", "the", "tree"],
  ["My", "father", "is", "a", "doctor"], ["It", "is", "cold,", "so", "I", "wear", "my", "coat"],
];

const exPickOf = a => a[Math.floor(Math.random() * a.length)];
function exTwoWrong(right, cands) { return shuffle([...new Set(cands.filter(c => c !== right))]).slice(0, 2); }

Object.assign(EX_GEN, {
  // Okuma parçası: aynı metinden n soru (n, plan sayısından gelir)
  text(ctx, n) {
    const p = exPickBank(ctx, EX_TEXTS, b => "t:" + b.title);
    let idx = p.qs.map((_, i) => i);
    idx = shuffle(idx).slice(0, n).sort((a, b) => a - b);
    return idx.map((i, k) => {
      const qq = p.qs[i];
      const head = `<div class="ex-ptitle">📄 ${esc(p.title)}</div><div class="ex-passage">${esc(p.text)}</div>`;
      if (qq.tf) {
        return { sec: "text", t: "C", u: p.u, grp: p.title, ins: "Metne göre doğru mu, yanlış mı? (True / False)",
          show: head + `<p class="ex-q">❓ ${esc(qq.tf)}</p>`, kind: "long", opts: ["True ✅ (Doğru)", "False ❌ (Yanlış)"], a: qq.v ? 0 : 1,
          review: `${p.title}: "${qq.tf}"` };
      }
      const o = exOpts(qq[1][0], qq[1].slice(1));
      return { sec: "text", t: "C", u: p.u, grp: p.title, ins: "Metni oku ve soruyu cevapla 📖", show: head + `<p class="ex-q">❓ ${esc(qq[0])}</p>`,
        kind: "long", opts: o.opts, a: o.a, review: `${p.title}: ${qq[0]}` };
    });
  },
  meaning(ctx) {
    const m = exPickBank(ctx, EX_MEANING, b => "m:" + b.q); const o = exOpts(m.o[0], m.o.slice(1));
    return { sec: "vocab", t: m.t || "B", u: m.u, ins: "Cümleye anlamca uygun kelimeyi seç 🧠",
      show: `<div class="ex-sentence">${esc(m.q).replace("___", "<b class=\"gap\">___</b>")}</div>`, kind: "word", opts: o.opts, a: o.a, review: m.q };
  },
  askQ(ctx) {
    const m = exPickBank(ctx, EX_ASK, b => "a:" + b.a); const o = exOpts(m.o[0], m.o.slice(1));
    return { sec: "sent", t: "C", u: m.u, ins: "Bu cevaba uygun SORU hangisi? 💬",
      show: `<div class="ex-bubble">🧒 ___ ?</div><div class="ex-bubble ex-ans">👧 ${esc(m.a)}</div>`, kind: "long", opts: o.opts, a: o.a, review: `… — ${m.a}` };
  },
  picSent() {
    const s = exPickOf(EX_SUBJ), act = exPickOf(EX_PIC_ACT);
    const right = `${s[1]} ${s[2]} ${act[0]}.`;
    const other = EX_SUBJ.filter(x => x !== s).map(x => `${x[1]} ${x[2]} ${act[0]}.`);
    const otherAct = EX_PIC_ACT.filter(x => x !== act).map(x => `${s[1]} ${s[2]} ${x[0]}.`);
    const wrongBe = [`${s[1]} ${s[2] === "is" ? "are" : "is"} ${act[0]}.`, `${s[1]} am ${act[0]}.`];
    const wrong = [exPickOf(other), exPickOf(otherAct), exPickOf(wrongBe)];
    const o = exOpts(right, shuffle(wrong).slice(0, 2));
    return { sec: "sent", t: "C", u: "playground", ins: "Resmi en iyi anlatan cümle hangisi? 🖼️", show: `<div class="emoji-big ex-scene">${s[0]} ${act[1]}</div>`,
      kind: "long", opts: o.opts, a: o.a, review: `${s[0]} ${act[1]}` };
  },
  picQA(ctx) {
    const ids = ctx.units.map(u => u.id);
    const kinds = ["color", "count", "weather", "feel"];
    const pref = kinds.filter(k => ({ color: ["colors", "fruit"], count: ["numbers", "pets", "fruit", "classroom", "animals"], weather: ["weather", "clothes"], feel: ["feelings", "friends", "family"] })[k].some(i => ids.includes(i)));
    const kind = exPickOf(pref.length ? pref : kinds);
    let q, show, right, wrongs, u;
    if (kind === "color") {
      const c = exPickOf(EX_COL_OBJ); u = "colors";
      q = `What colour is the ${c[0]}?`; show = c[1]; right = `It is ${c[2]}.`;
      wrongs = exTwoWrong(c[2], EX_COL_OBJ.map(x => x[2])).map(x => `It is ${x}.`);
      if (c[0] === "grapes") { q = "What colour are the grapes?"; right = "They are purple."; wrongs = ["They are red.", "It are purple."]; }
    } else if (kind === "count") {
      const it = exPickOf(EX_COUNT); u = "numbers";
      const n = 2 + Math.floor(Math.random() * 5); let m = n; while (m === n) m = 2 + Math.floor(Math.random() * 5);
      q = `How many ${it[1]} are there?`; show = it[2].repeat(n); right = `There are ${EX_NUM[n]} ${it[1]}.`;
      wrongs = [`There are ${EX_NUM[m]} ${it[1]}.`, `There is ${EX_NUM[n]} ${it[0] === it[1] ? it[0] + "es" : it[0]}.`];
    } else if (kind === "weather") {
      const w = exPickOf(EX_WEATHER); u = "weather";
      q = "What's the weather like?"; show = w[1]; right = `It is ${w[0]}.`;
      wrongs = exTwoWrong(w[0], EX_WEATHER.map(x => x[0])).map(x => `It is ${x}.`);
    } else {
      const f = exPickOf(EX_FEEL), s = exPickOf(EX_SUBJ.slice(0, 2)); u = "feelings";
      q = `How does ${s[1].toLowerCase()} feel?`; show = `${s[0]}${f[1]}`; right = `${s[1]} is ${f[0]}.`;
      wrongs = [`${s[1]} is ${exPickOf(EX_FEEL.filter(x => x !== f))[0]}.`, `${s[1]} are ${f[0]}.`];
    }
    const o = exOpts(right, wrongs);
    return { sec: "sent", t: "B", u, ins: "Resme bak ve soruya doğru cevabı seç 🖼️",
      show: `<div class="emoji-big ex-scene">${show}</div><p class="ex-q">❓ ${esc(q)}</p>`, kind: "long", opts: o.opts, a: o.a, review: `${show} ${q}` };
  },
  correctSent() {
    const T = [
      () => { const s = exPickOf([["I", "am"], ["You", "are"], ["He", "is"], ["She", "is"], ["We", "are"], ["They", "are"], ["It", "is"]]);
              const adj = exPickOf(["happy", "hungry", "tired", "sad", "cold", "sleepy"]);
              return [`${s[0]} ${s[1]} ${adj}.`, ...["am", "is", "are"].filter(b => b !== s[1]).map(b => `${s[0]} ${b} ${adj}.`)]; },
      () => { const s = exPickOf([["He", "has"], ["She", "has"], ["My sister", "has"], ["I", "have"], ["We", "have"], ["They", "have"]]);
              const ob = exPickOf(["a red bike", "two cats", "a big house", "long hair", "a new ball"]);
              return [`${s[0]} ${s[1]} ${ob}.`, `${s[0]} ${s[1] === "has" ? "have" : "has"} ${ob}.`, `${s[0]} ${s[0] === "I" ? "am" : s[1] === "has" ? "are" : "is"} ${ob}.`]; },
      () => { const it = exPickOf(EX_COUNT.filter(x => x[0] !== x[1])), n = EX_NUM[2 + Math.floor(Math.random() * 5)];
              return [`I have ${n} ${it[1]}.`, `I have ${n} ${it[0]}.`, `I has ${n} ${it[1]}.`]; },
      () => { const s = exPickOf(["She", "He", "My brother", "The bird"]), v = s === "The bird" ? "fly" : exPickOf(["swim", "dance", "jump", "sing", "ride a bike"]);
              const [v1, ...rest] = v.split(" "), tail = rest.length ? " " + rest.join(" ") : "";
              return [`${s} can ${v}.`, `${s} cans ${v}.`, `${s} can ${v1}s${tail}.`]; },
      () => { const third = Math.random() < 0.5, s = third ? exPickOf(["He", "She", "My mother", "Ali"]) : exPickOf(["They", "We", "I", "You"]);
              const ob = exPickOf(["apples", "milk", "football", "cats"]);
              return third ? [`${s} likes ${ob}.`, `${s} like ${ob}.`, `${s} liking ${ob}.`] : [`${s} like ${ob}.`, `${s} likes ${ob}.`, `${s} liking ${ob}.`]; },
      () => { const an = Math.random() < 0.5, n = an ? exPickOf(["elephant", "apple", "orange", "egg", "umbrella"]) : exPickOf(["cat", "banana", "pencil", "dog", "kite"]);
              return an ? [`It is an ${n}.`, `It is a ${n}.`, `It is ${n}.`] : [`It is a ${n}.`, `It is an ${n}.`, `It is ${n}.`]; },
      () => { const it = exPickOf(EX_COUNT.filter(x => x[0] !== x[1])), n = EX_NUM[2 + Math.floor(Math.random() * 5)];
              return [`There are ${n} ${it[1]}.`, `There is ${n} ${it[1]}.`, `There are ${n} ${it[0]}.`]; },
    ];
    const [right, ...wrong] = exPickOf(T)();
    const o = exOpts(right, wrong);
    return { sec: "gram", t: "C", u: null, ins: "Hangi cümle DOĞRU yazılmış? ✔️", kind: "long", opts: o.opts, a: o.a, review: right };
  },
  // Türkçe → İngilizce cümle (kısa hikayelerden)
  trans(ctx) {
    const units = shuffle(ctx.units);
    for (const u of units) {
      const tr = STORY_TR[u.id]; if (!tr) continue;
      const items = u.story.text.map((en, i) => [en, tr[i]]).filter(x => x[1] && x[0].split(" ").length >= 3 && !/["“]/.test(x[0]) && !ctx.used.has("tr:" + x[0]));
      if (!items.length) continue;
      const it = exPickOf(items); ctx.used.add("tr:" + it[0]);
      let pool = u.story.text.filter(s => s !== it[0] && s.split(" ").length >= 3 && !/["“]/.test(s));
      if (pool.length < 2) pool = pool.concat(UNITS.flatMap(x => x.story.text).filter(s => s !== it[0] && s.split(" ").length >= 3 && !/["“]/.test(s)));
      const o = exOpts(it[0], exTwoWrong(it[0], pool));
      return { sec: "sent", t: "B", u: u.id, ins: "Türkçe cümlenin İngilizcesi hangisi? 🇹🇷➡️🇬🇧", show: `<div class="ex-big">🇹🇷 ${esc(it[1])}</div>`,
        kind: "long", opts: o.opts, a: o.a, review: `🇹🇷 ${it[1]}` };
    }
    return null;
  },
  // İngilizce → Türkçe cümle (uzun kitaplardan)
  transTr(ctx) {
    const units = shuffle(ctx.units.filter(u => BOOKS[u.id]));
    for (const u of units) {
      const ss = BOOKS[u.id].pages.flatMap(p => p.s).filter(s => !/["“]/.test(s[0]) && s[0].split(" ").length >= 4 && s[0].split(" ").length <= 10);
      const c = ss.filter(s => !ctx.used.has("tt:" + s[0]));
      if (c.length < 3) continue;
      const it = exPickOf(c); ctx.used.add("tt:" + it[0]);
      const o = exOpts(it[1], exTwoWrong(it[1], ss.map(s => s[1])));
      return { sec: "sent", t: "C", u: u.id, ins: "İngilizce cümlenin Türkçesi hangisi? 🇬🇧➡️🇹🇷", show: `<div class="ex-sentence">🇬🇧 ${esc(it[0])}</div>`,
        kind: "long", opts: o.opts, a: o.a, review: it[0] };
    }
    return null;
  },
  order2(ctx) {
    const s = exPickBank(ctx, EX_ORDER2, b => "o2:" + b.join(" "));
    const q = /\?$/.test(s[s.length - 1]);
    const clean = s.map(w => w.replace(/\?$/, ""));
    const fmt = arr => { const a = arr.map(w => (w === "I") ? w : w.toLowerCase()); a[0] = exCap(a[0]); return a.join(" ") + (q ? "?" : "."); };
    const right = fmt(clean), wrong = new Set();
    for (let k = 0; wrong.size < 2 && k < 80; k++) { const f = fmt(shuffle(clean)); if (f !== right) wrong.add(f); }
    const o = exOpts(right, [...wrong]);
    return { sec: "write", t: "C", u: null, ins: "Kelimeleri doğru sırayla dizen cümle hangisi? ✏️",
      show: `<div class="ex-chips">${shuffle(clean).map(w => `<span>${esc(w.replace(/,$/, ""))}</span>`).join("")}</div>`, kind: "long", opts: o.opts, a: o.a, review: right };
  },
});
