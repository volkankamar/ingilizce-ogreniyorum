"use strict";
// ================== ÇİZGİ FİLMLER ==================
// Her bölüm: karakterler (emoji + ses tonu), sahne, replikler (İngilizce + Türkçe).
// Replik alanları: who (konuşan; "nar" = anlatıcı), en, tr, props (ortada beliren resimler),
// act (konuşanın hareketi: jump | spin | shake | dance), cast (sahnedeki karakterler; değişince girer/çıkar)

const CAST = {
  nar:     { name: "Anlatıcı", tr: "Anlatıcı", emoji: "📖", pitch: 1.0 },
  ali:     { name: "Ali", emoji: "👦", pitch: 1.25 },
  elif:    { name: "Elif", emoji: "👧", pitch: 1.5 },
  can:     { name: "Can", emoji: "👦🏻", pitch: 1.15 },
  zeynep:  { name: "Zeynep", emoji: "👧🏽", pitch: 1.6 },
  mert:    { name: "Mert", emoji: "🧒", pitch: 1.3 },
  ece:     { name: "Ece", emoji: "👧🏼", pitch: 1.65 },
  max:     { name: "Max", emoji: "🐶", pitch: 1.8 },
  grandpa: { name: "Grandpa", tr: "Dede", emoji: "👴", pitch: 0.7 },
  grandma: { name: "Grandma", tr: "Büyükanne", emoji: "👵", pitch: 1.1 },
  mom:     { name: "Mom", tr: "Anne", emoji: "👩", pitch: 1.2 },
  horse:   { name: "Horse", tr: "At", emoji: "🐴", pitch: 0.8 },
  momo:    { name: "Momo", emoji: "🐒", pitch: 1.9 },
  leo:     { name: "Leo", emoji: "🦁", pitch: 0.55 },
  ella:    { name: "Ella", emoji: "🐘", pitch: 0.9 },
  robo:    { name: "Robo", emoji: "🤖", pitch: 0.5 },
  pamuk:   { name: "Pamuk", emoji: "🐱", pitch: 1.7 },
  bobo:    { name: "Bobo", emoji: "🐶", pitch: 1.0 },
  tweety:  { name: "Tweety", emoji: "🐦", pitch: 2.0 },
  teacher: { name: "Ms. Ay", tr: "Ay Öğretmen", emoji: "👩‍🏫", pitch: 1.05 },
};

const CARTOONS = [
  { id: "ball", title: "The Lost Ball", tr: "Kayıp Top", thumb: "⚽", units: ["words", "friends", "playground"], scene: "playground",
    lines: [
      { who: "nar", cast: ["ali", "elif"], en: "It is a sunny day at the playground.", tr: "Oyun parkında güneşli bir gün." },
      { who: "ali", en: "Hello, Elif! Let's play with my ball.", tr: "Merhaba Elif! Hadi topumla oynayalım.", props: ["⚽"] },
      { who: "elif", en: "Yes! I can kick the ball.", tr: "Evet! Topa vurabilirim.", act: "jump", props: ["⚽"] },
      { who: "nar", en: "Oh no! The ball is gone!", tr: "Eyvah! Top kayboldu!", props: ["💨"] },
      { who: "ali", en: "Where is my ball?", tr: "Topum nerede?", act: "shake", props: ["❓"] },
      { who: "elif", en: "Is it under the slide?", tr: "Kaydırağın altında mı?", props: ["🛝"] },
      { who: "ali", en: "No, it isn't.", tr: "Hayır, değil.", act: "shake" },
      { who: "nar", cast: ["ali", "elif", "max"], en: "Look! A little dog is coming.", tr: "Bak! Küçük bir köpek geliyor." },
      { who: "max", en: "Woof! Woof! I have your ball!", tr: "Hav hav! Topun bende!", act: "jump", props: ["⚽"] },
      { who: "ali", en: "Thank you, little dog!", tr: "Teşekkürler küçük köpek!", props: ["💛"] },
      { who: "elif", en: "Let's play together!", tr: "Hadi birlikte oynayalım!", act: "dance" },
      { who: "nar", en: "Now they are three friends. The end!", tr: "Artık üç arkadaşlar. Son!", props: ["❤️", "⚽", "❤️"] },
    ] },

  { id: "rainbow", title: "Rainbow Paint", tr: "Gökkuşağı Boyası", thumb: "🌈", units: ["colors", "weather"], scene: "colors",
    lines: [
      { who: "nar", cast: ["zeynep", "can"], en: "Zeynep and Can are painting.", tr: "Zeynep ve Can resim yapıyor.", props: ["🎨"] },
      { who: "zeynep", en: "I have red paint.", tr: "Bende kırmızı boya var.", props: ["🔴"] },
      { who: "can", en: "I have yellow paint.", tr: "Bende sarı boya var.", props: ["🟡"] },
      { who: "zeynep", en: "Let's mix red and yellow!", tr: "Hadi kırmızıyla sarıyı karıştıralım!", props: ["🔴", "➕", "🟡"] },
      { who: "can", en: "Wow! It is orange!", tr: "Vay! Turuncu oldu!", act: "jump", props: ["🟠"] },
      { who: "zeynep", en: "Now, blue and yellow.", tr: "Şimdi de mavi ve sarı.", props: ["🔵", "➕", "🟡"] },
      { who: "can", en: "It is green! Like the grass.", tr: "Yeşil oldu! Çimen gibi.", props: ["🟢", "🌱"] },
      { who: "nar", en: "Then it rains, and the sun comes out.", tr: "Sonra yağmur yağıyor ve güneş çıkıyor.", props: ["🌧️", "☀️"] },
      { who: "zeynep", en: "Look up! A rainbow!", tr: "Yukarı bak! Bir gökkuşağı!", act: "jump", props: ["🌈"] },
      { who: "can", en: "Red, orange, yellow, green, blue, purple!", tr: "Kırmızı, turuncu, sarı, yeşil, mavi, mor!", props: ["🔴", "🟠", "🟡", "🟢", "🔵", "🟣"] },
      { who: "zeynep", en: "I love colors!", tr: "Renkleri çok seviyorum!", act: "dance", props: ["🌈"] },
      { who: "nar", en: "The end!", tr: "Son!", props: ["🎨", "🌈"] },
    ] },

  { id: "apples", title: "Ten Red Apples", tr: "On Kırmızı Elma", thumb: "🍎", units: ["numbers", "fruit", "family"], scene: "numbers",
    lines: [
      { who: "nar", cast: ["grandpa", "ali"], en: "Ali and Grandpa are in the garden.", tr: "Ali ve dedesi bahçede." },
      { who: "grandpa", en: "Look, Ali! An apple tree.", tr: "Bak Ali! Bir elma ağacı.", props: ["🌳"] },
      { who: "ali", en: "Can I pick the apples?", tr: "Elmaları toplayabilir miyim?", props: ["🍎"] },
      { who: "grandpa", en: "Yes, you can. Let's count!", tr: "Evet, toplayabilirsin. Hadi sayalım!", props: ["🔢"] },
      { who: "ali", en: "One, two, three!", tr: "Bir, iki, üç!", props: ["🍎", "🍎", "🍎"] },
      { who: "ali", en: "Four, five, six, seven!", tr: "Dört, beş, altı, yedi!", props: Array(7).fill("🍎") },
      { who: "ali", en: "Eight, nine, ten!", tr: "Sekiz, dokuz, on!", act: "jump", props: Array(10).fill("🍎") },
      { who: "grandpa", en: "Ten red apples. Very good!", tr: "On kırmızı elma. Çok güzel!", props: ["🔟", "🍎"] },
      { who: "nar", cast: ["grandpa", "ali", "horse"], en: "A hungry horse comes.", tr: "Aç bir at geliyor." },
      { who: "horse", en: "Neigh! I am hungry!", tr: "İhihi! Ben açım!", act: "jump", props: ["😋"] },
      { who: "ali", en: "Here you are. One apple for you!", tr: "Buyur. Bir elma senin için!", props: ["🍎"] },
      { who: "grandpa", en: "Now we have nine apples.", tr: "Şimdi dokuz elmamız var.", props: Array(9).fill("🍎") },
      { who: "nar", en: "The end!", tr: "Son!", props: ["🍎", "🐴", "🍎"] },
    ] },

  { id: "momo", title: "Momo the Monkey", tr: "Maymun Momo", thumb: "🐒", units: ["animals", "fruit", "feelings"], scene: "animals",
    lines: [
      { who: "nar", cast: ["momo"], en: "This is the zoo. Here is Momo the monkey.", tr: "Burası hayvanat bahçesi. İşte maymun Momo." },
      { who: "momo", en: "Hello! I am Momo. I am hungry!", tr: "Merhaba! Ben Momo. Çok açım!", act: "jump" },
      { who: "momo", en: "I want a banana.", tr: "Bir muz istiyorum.", props: ["🍌"] },
      { who: "leo", cast: ["leo", "momo"], en: "Roar! I am Leo, the lion. I don't have a banana.", tr: "Kükreee! Ben aslan Leo. Bende muz yok.", act: "shake" },
      { who: "momo", en: "Oh no!", tr: "Eyvah!", act: "shake", props: ["😢"] },
      { who: "ella", cast: ["leo", "momo", "ella"], en: "Hello, Momo! I am Ella. I am big and grey.", tr: "Merhaba Momo! Ben Ella. Ben büyük ve griyim." },
      { who: "ella", en: "Look! The bananas are up in the tree.", tr: "Bak! Muzlar ağacın tepesinde.", props: ["🌴", "🍌"] },
      { who: "momo", en: "I can climb! Up, up, up!", tr: "Ben tırmanabilirim! Yukarı, yukarı!", act: "jump", props: ["⬆️", "🌴"] },
      { who: "momo", en: "Yummy! One banana for me.", tr: "Nefis! Bir muz bana.", props: ["🍌"] },
      { who: "momo", en: "And one banana for you, Ella!", tr: "Ve bir muz da sana, Ella!", props: ["🍌", "🍌"] },
      { who: "ella", en: "Thank you, Momo! You are a good friend.", tr: "Teşekkürler Momo! Sen iyi bir arkadaşsın.", act: "dance", props: ["💛"] },
      { who: "leo", en: "Roar! I am happy too!", tr: "Kükreee! Ben de mutluyum!", act: "jump", props: ["😊"] },
      { who: "nar", en: "The end!", tr: "Son!", props: ["🐒", "🍌", "🐘"] },
    ] },

  { id: "robo", title: "Robo's Body", tr: "Robo'nun Vücudu", thumb: "🤖", units: ["body", "toys"], scene: "body",
    lines: [
      { who: "nar", cast: ["elif", "robo"], en: "Elif has a new robot. Its name is Robo.", tr: "Elif'in yeni bir robotu var. Adı Robo." },
      { who: "robo", en: "Beep boop! Hello, Elif!", tr: "Bip bop! Merhaba Elif!", act: "spin" },
      { who: "elif", en: "Hello, Robo! Show me your head.", tr: "Merhaba Robo! Bana başını göster.", props: ["👤"] },
      { who: "robo", en: "This is my head. Beep!", tr: "Bu benim başım. Bip!", act: "jump", props: ["👤"] },
      { who: "elif", en: "Where are your eyes?", tr: "Gözlerin nerede?", props: ["👀"] },
      { who: "robo", en: "Here are my two eyes. I can see you!", tr: "İşte iki gözüm. Seni görebiliyorum!", props: ["👁️", "👁️"] },
      { who: "elif", en: "Can you move your arms?", tr: "Kollarını oynatabilir misin?", props: ["💪"] },
      { who: "robo", en: "Yes! Up and down, up and down!", tr: "Evet! Yukarı aşağı, yukarı aşağı!", act: "dance", props: ["⬆️", "⬇️"] },
      { who: "elif", en: "And your legs?", tr: "Ya bacakların?", props: ["🦵"] },
      { who: "robo", en: "I can jump with my legs! Jump, jump!", tr: "Bacaklarımla zıplayabilirim! Hop, hop!", act: "jump", props: ["🦵", "🦵"] },
      { who: "elif", en: "Touch your nose, Robo!", tr: "Burnuna dokun Robo!", props: ["👃"] },
      { who: "robo", en: "Oops! I don't have a nose!", tr: "Hoppala! Benim burnum yok ki!", act: "shake", props: ["❓"] },
      { who: "nar", en: "Elif laughs. Ha ha ha! The end!", tr: "Elif gülüyor. Ha ha ha! Son!", props: ["😂"] },
    ] },

  { id: "pets", title: "Pamuk and Bobo", tr: "Pamuk ile Bobo", thumb: "🐱", units: ["pets", "feelings"], scene: "pets",
    lines: [
      { who: "nar", cast: ["pamuk", "bobo"], en: "Pamuk is a white cat. Bobo is a brown dog.", tr: "Pamuk beyaz bir kedi. Bobo kahverengi bir köpek." },
      { who: "pamuk", en: "Meow! I am sleepy.", tr: "Miyav! Uykum var.", props: ["😴"] },
      { who: "bobo", en: "Woof! Let's play, Pamuk!", tr: "Hav! Hadi oynayalım Pamuk!", act: "jump", props: ["🎾"] },
      { who: "pamuk", en: "No, I want to sleep.", tr: "Hayır, uyumak istiyorum.", act: "shake", props: ["💤"] },
      { who: "bobo", en: "Look! A bird!", tr: "Bak! Bir kuş!", props: ["👀"] },
      { who: "tweety", cast: ["pamuk", "tweety", "bobo"], en: "Tweet, tweet! Hello, friends!", tr: "Cik cik! Merhaba arkadaşlar!", act: "spin" },
      { who: "pamuk", en: "A bird? Now I am not sleepy!", tr: "Bir kuş mu? Artık uykum yok!", act: "jump", props: ["😮"] },
      { who: "tweety", en: "Catch me if you can!", tr: "Yakalayabilirsen yakala!", act: "spin", props: ["💨"] },
      { who: "nar", en: "They run and run in the garden.", tr: "Bahçede koşup duruyorlar.", props: ["🏃", "💨", "🌼"] },
      { who: "bobo", en: "I am tired now.", tr: "Artık yoruldum.", props: ["😫"] },
      { who: "pamuk", en: "Me too. Let's sleep together.", tr: "Ben de. Hadi birlikte uyuyalım.", props: ["😴"] },
      { who: "nar", en: "Good night, Pamuk and Bobo! The end.", tr: "İyi geceler Pamuk ve Bobo! Son.", props: ["🌙", "⭐"] },
    ] },

  { id: "school", title: "First Day at School", tr: "Okulun İlk Günü", thumb: "🎒", units: ["classroom", "colors", "friends"], scene: "classroom",
    lines: [
      { who: "nar", cast: ["teacher", "can", "elif"], en: "It is the first day at school.", tr: "Okulun ilk günü.", props: ["🏫"] },
      { who: "teacher", en: "Good morning, class!", tr: "Günaydın çocuklar!", props: ["☀️"] },
      { who: "can", en: "Good morning, teacher!", tr: "Günaydın öğretmenim!", act: "jump" },
      { who: "teacher", en: "Please open your bags.", tr: "Lütfen çantalarınızı açın.", props: ["🎒"] },
      { who: "can", en: "I have a book and a pencil.", tr: "Bende bir kitap ve bir kurşun kalem var.", props: ["📕", "✏️"] },
      { who: "elif", en: "I have a ruler and crayons.", tr: "Bende bir cetvel ve pastel boyalar var.", props: ["📏", "🖍️"] },
      { who: "teacher", en: "Very good! Now, let's draw a sun.", tr: "Çok güzel! Şimdi bir güneş çizelim.", props: ["☀️"] },
      { who: "can", en: "Oh no! I don't have a yellow crayon.", tr: "Eyvah! Sarı pastel boyam yok.", act: "shake", props: ["😢"] },
      { who: "elif", en: "Here you are, Can. You can use my crayon.", tr: "Buyur Can. Benim boyamı kullanabilirsin.", props: ["🖍️"] },
      { who: "can", en: "Thank you, Elif!", tr: "Teşekkürler Elif!", act: "jump", props: ["😊"] },
      { who: "teacher", en: "Sharing is caring. Well done!", tr: "Paylaşmak güzeldir. Aferin size!", act: "dance", props: ["❤️", "👏"] },
      { who: "nar", en: "The end!", tr: "Son!", props: ["🎒", "☀️"] },
    ] },

  { id: "birthday", title: "Happy Birthday, Mert!", tr: "İyi ki Doğdun Mert!", thumb: "🎂", units: ["family", "toys", "food", "numbers"], scene: "toys",
    lines: [
      { who: "nar", cast: ["mom", "mert"], en: "Today is Mert's birthday!", tr: "Bugün Mert'in doğum günü!", props: ["🎉"] },
      { who: "mom", en: "Happy birthday, Mert! Here is your cake.", tr: "İyi ki doğdun Mert! İşte pastan.", props: ["🎂"] },
      { who: "mert", en: "Wow! A chocolate cake! Thank you, Mom!", tr: "Vay! Çikolatalı pasta! Teşekkürler anne!", act: "jump", props: ["🍫", "🎂"] },
      { who: "grandma", cast: ["mom", "mert", "grandma"], en: "This is for you, Mert. It is a new kite.", tr: "Bu senin için Mert. Yeni bir uçurtma.", props: ["🪁"] },
      { who: "mert", en: "I love it, Grandma!", tr: "Çok sevdim büyükanne!", act: "dance", props: ["❤️"] },
      { who: "ece", cast: ["mom", "ece", "mert", "grandma"], en: "And this is my present. A teddy bear!", tr: "Bu da benim hediyem. Bir oyuncak ayı!", props: ["🧸"] },
      { who: "mert", en: "Thank you! I am so happy!", tr: "Teşekkürler! Çok mutluyum!", act: "jump", props: ["😊"] },
      { who: "mom", en: "How old are you now, Mert?", tr: "Kaç yaşına girdin Mert?", props: ["❓"] },
      { who: "mert", en: "I am eight!", tr: "Sekiz yaşındayım!", act: "jump", props: ["8️⃣"] },
      { who: "nar", en: "Everyone sings.", tr: "Herkes şarkı söylüyor.", props: ["🎵", "🎶"] },
      { who: "grandma", en: "Happy birthday to you!", tr: "Mutlu yıllar sana!", act: "dance", props: ["🎶", "🎂", "🎶"] },
      { who: "nar", en: "Make a wish and blow the candles! The end!", tr: "Bir dilek tut ve mumları üfle! Son!", props: ["🕯️", "✨"] },
    ] },
];

/* ================== Liste ekranı ================== */
function renderCartoons() {
  const seen = state.cartoons || {};
  $app.innerHTML = topbar("🎞️ Çizgi Filmler", "İngilizce konuşan, Türkçesi de dinlenebilen") +
    `<div class="hero"><div class="big">🍿</div><div><h2>${Object.keys(seen).length} / ${CARTOONS.length} izlendi</h2>
      <p>Filmi seç, izle! İstersen Türkçesini de dinle 🇹🇷</p></div></div>
    <div class="grid">${CARTOONS.map(c => cartoonCard(c)).join("")}</div>`;
}
function cartoonCard(c) {
  const seen = (state.cartoons || {})[c.id];
  const unit = unitById(c.units[0]);
  return `<button class="unit cartoon-card" style="--c:${unit.color}" onclick="go('cartoon',{cid:'${c.id}'})">
    ${seen ? `<span class="done">✅</span>` : ""}
    <div class="thumb">${c.thumb}<span class="play">▶</span></div>
    <div class="t">${esc(c.title)}</div>
    <div class="s">${esc(c.tr)}</div>
    <div class="st">${c.units.map(id => unitById(id).icon).join(" ")} · ${c.lines.length} sahne</div>
  </button>`;
}

/* ================== Oynatıcı ================== */
let cart = null;
const ACT_CLASSES = ["act-jump", "act-spin", "act-shake", "act-dance"];

function renderCartoon() {
  const c = CARTOONS.find(x => x.id === route.cid);
  const sc = SCENES[c.scene] || {}, color = unitById(c.units[0]).color;
  cart = { c, i: 0, playing: true, token: 0, timer: null, present: [] };
  if (!state.cmode) state.cmode = "en";
  const deco = (sc.deco || []).map((d, k) => `<div class="deco d${k}">${d}</div>`).join("");
  $app.innerHTML = topbar(`🎞️ ${esc(c.title)}`, esc(c.tr)) +
    `<div class="stage-wrap">
      <div class="stage cartoon ${sc.indoor ? "indoor" : ""}" id="cstage" style="--sky:${sc.sky};--ground:${sc.ground};--c:${color}">
        ${sc.indoor ? `<div class="wall-stripe"></div>` : `<div class="sun">☀️</div><div class="cloud c1">☁️</div><div class="cloud c2">☁️</div>`}
        <div class="ground"></div>${deco}
        <div class="caption" id="caption"></div>
        <div class="props" id="props"></div>
        <div id="chars"></div>
        <div class="endcard" id="endcard"></div>
      </div>
      <div class="dots" id="cdots"></div>
      <div class="row player">
        <button class="btn light round" onclick="cartStep(-1)" aria-label="Önceki">⏮️</button>
        <button class="btn round big" id="cplay" onclick="cartToggle()" aria-label="Oynat/Durdur">⏸️</button>
        <button class="btn light round" onclick="cartStep(1)" aria-label="Sonraki">⏭️</button>
      </div>
      <div class="row" style="margin-top:10px">
        <button class="btn light" onclick="cartSay('en')">🇬🇧 Tekrar dinle</button>
        <button class="btn orange" onclick="cartSay('tr')">🇹🇷 Türkçesini dinle</button>
      </div>
      <div class="langbar">
        <span>Dil:</span>
        <div class="seg" id="cmode">${[["en", "🇬🇧 İngilizce"], ["both", "🇬🇧+🇹🇷 İkisi"], ["tr", "🇹🇷 Türkçe"]].map(([v, n]) =>
          `<button data-v="${v}" class="${state.cmode === v ? "on" : ""}" onclick="setCMode('${v}')">${n}</button>`).join("")}</div>
      </div>
    </div>`;
  showLine();
}
window.setCMode = function (v) {
  state.cmode = v; save();
  document.querySelectorAll("#cmode button").forEach(b => b.classList.toggle("on", b.dataset.v === v));
  if (cart) { stopSpeak(); showLine(); }
};

function castFor(i) {
  // Bu replikte sahnede olan karakterler: en son "cast" tanımı
  const L = cart.c.lines;
  for (let k = i; k >= 0; k--) if (L[k].cast) return L[k].cast;
  return [];
}
function placeChars(list) {
  const box = document.getElementById("chars");
  const n = list.length;
  // çıkanlar
  box.querySelectorAll(".chr").forEach(el => {
    if (!list.includes(el.dataset.id)) {
      el.style.left = (parseFloat(el.style.left) < 50 ? -30 : 130) + "%";
      el.classList.add("leaving"); setTimeout(() => el.remove(), 900);
    }
  });
  list.forEach((id, k) => {
    const target = n === 1 ? 50 : 14 + k * (72 / (n - 1));
    let el = box.querySelector(`.chr[data-id="${id}"]:not(.leaving)`);
    if (!el) {
      const ch = CAST[id];
      el = document.createElement("div");
      el.className = "chr"; el.dataset.id = id;
      el.innerHTML = `<div class="body"><span>${ch.emoji}</span></div><div class="nm">${esc(ch.name)}</div>`;
      el.style.left = (target < 50 ? -30 : 130) + "%";
      box.appendChild(el);
      void el.offsetWidth; // yürüyerek girsin
      el.classList.add("walking"); setTimeout(() => el.classList.remove("walking"), 1000);
    }
    el.style.left = target + "%";
  });
  cart.present = list.slice();
}
function showLine() {
  if (!cart) return;
  const L = cart.c.lines[cart.i], tok = ++cart.token;
  clearTimeout(cart.timer);
  document.getElementById("endcard").classList.remove("show");
  placeChars(castFor(cart.i));
  const who = CAST[L.who];
  // konuşan karakter
  document.querySelectorAll(".chr").forEach(el => {
    el.classList.toggle("talking", el.dataset.id === L.who);
    el.classList.remove(...ACT_CLASSES);
  });
  if (L.act) {
    const el = document.querySelector(`.chr[data-id="${L.who}"]:not(.leaving) .body`);
    if (el) { el.parentElement.classList.remove(...ACT_CLASSES); void el.offsetWidth; el.parentElement.classList.add("act-" + L.act); }
  }
  // ortadaki resimler
  const props = document.getElementById("props");
  props.className = "props" + ((L.props || []).length > 5 ? " many" : "");
  props.innerHTML = (L.props || []).map((p, k) => `<span class="a-pop" style="animation-delay:${0.2 + k * 0.12}s">${p}</span>`).join("");
  // altyazı
  const cap = document.getElementById("caption");
  const nm = L.who === "nar" ? "📖" : `${who.emoji} ${esc(who.name)}`;
  cap.innerHTML = `<div class="who">${nm}</div>
    <div class="en">${esc(L.en)}</div>
    ${state.subs || state.cmode !== "en" ? `<div class="trsub">🇹🇷 ${esc(L.tr)}</div>` : ""}`;
  cap.classList.remove("show"); void cap.offsetWidth; cap.classList.add("show");
  document.getElementById("cdots").innerHTML = cart.c.lines.map((_, k) => `<i class="${k < cart.i ? "past" : k === cart.i ? "cur" : ""}"></i>`).join("");
  document.getElementById("cplay").textContent = cart.playing ? "⏸️" : "▶️";

  const seq = state.cmode === "en" ? ["en"] : state.cmode === "tr" ? ["tr"] : ["en", "tr"];
  const runSeq = k => {
    if (!cart || tok !== cart.token) return;
    if (k >= seq.length) { lineDone(tok); return; }
    sayLine(L, seq[k], () => setTimeout(() => runSeq(k + 1), 350));
  };
  setTimeout(() => runSeq(0), 700);
}
function sayLine(L, lang, done) {
  const who = CAST[L.who], text = lang === "tr" ? L.tr : L.en;
  let finished = false;
  const once = () => { if (!finished) { finished = true; if (done) done(); } };
  speak(text, state.rate, once, lang === "tr" ? "tr-TR" : "en-US", who.pitch);
  setTimeout(once, 1800 + text.split(" ").length * 560 / state.rate);
}
function lineDone(tok) {
  if (!cart || tok !== cart.token) return;
  document.querySelectorAll(".chr").forEach(el => el.classList.remove("talking"));
  if (!cart.playing) return;
  cart.timer = setTimeout(() => {
    if (!cart || tok !== cart.token) return;
    if (cart.i < cart.c.lines.length - 1) { cart.i++; showLine(); }
    else cartoonEnd();
  }, 900);
}
function cartoonEnd() {
  const c = cart.c;
  state.cartoons = state.cartoons || {};
  const first = !state.cartoons[c.id];
  state.cartoons[c.id] = 3;
  const st = stats(), fresh = [];
  BADGES.forEach(b => { if (!state.badges.includes(b.id) && b.test(st)) { state.badges.push(b.id); fresh.push(b); } });
  save();
  const others = CARTOONS.filter(x => x.id !== c.id && !(state.cartoons || {})[x.id]);
  const next = others[0] || CARTOONS[(CARTOONS.indexOf(c) + 1) % CARTOONS.length];
  const end = document.getElementById("endcard");
  end.innerHTML = `<div class="inner">
    <div style="font-size:64px">🎬</div><h2>The End!</h2><p>Film bitti! ${first ? "+3 ⭐" : "Yine izledin! 👏"}</p>
    ${fresh.map(b => `<p><b>${b.icon} Yeni rozet: ${b.name}</b></p>`).join("")}
    <div class="row">
      <button class="btn light" onclick="go('cartoon',{cid:'${c.id}'},true)">🔁 Tekrar izle</button>
      <button class="btn green" onclick="go('cartoon',{cid:'${next.id}'},true)">${next.thumb} Sonraki film</button>
    </div></div>`;
  end.classList.add("show");
  confetti(); beep(true);
  document.getElementById("cplay").textContent = "▶️";
}
window.cartStep = function (d) {
  if (!cart) return;
  stopSpeak();
  cart.i = Math.max(0, Math.min(cart.c.lines.length - 1, cart.i + d));
  showLine();
};
window.cartToggle = function () {
  if (!cart) return;
  if (document.getElementById("endcard").classList.contains("show")) { go("cartoon", { cid: cart.c.id }, true); return; }
  cart.playing = !cart.playing;
  if (cart.playing) showLine();
  else { clearTimeout(cart.timer); stopSpeak(); document.getElementById("cplay").textContent = "▶️"; }
};
window.cartSay = function (lang) {
  if (!cart) return;
  // oynatmayı durdur, sadece bu cümleyi istenen dilde oku
  cart.playing = false; cart.token++; clearTimeout(cart.timer);
  document.getElementById("cplay").textContent = "▶️";
  const L = cart.c.lines[cart.i];
  if (lang === "tr" && !document.querySelector("#caption .trsub")) {
    document.getElementById("caption").insertAdjacentHTML("beforeend", `<div class="trsub">🇹🇷 ${esc(L.tr)}</div>`);
  }
  const el = document.querySelector(`.chr[data-id="${L.who}"]:not(.leaving)`);
  if (el) el.classList.add("talking");
  sayLine(L, lang, () => { if (el) el.classList.remove("talking"); });
};
