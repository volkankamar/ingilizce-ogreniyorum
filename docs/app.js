"use strict";

/* ================== Kayıt (ilerleme) ================== */
const SAVE_KEY = "ingilizce-ogreniyorum-v1";
const STEP_KEYS = ["watch", "learn", "memory", "quiz", "write", "story"];
const MAX_UNIT_STARS = STEP_KEYS.length * 3;
let state = load();

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (s && s.steps) return Object.assign({ rate: 0.8, badges: [], subs: true }, s);
  } catch (e) {}
  return { steps: {}, rate: 0.8, badges: [], subs: true };
}
function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) {} }

function unitSteps(id) { return state.steps[id] || (state.steps[id] = {}); }
function stepsDone(id) { const s = state.steps[id] || {}; return STEP_KEYS.filter(k => s[k] > 0).length; }
function unitStars(id) { const s = state.steps[id] || {}; return STEP_KEYS.reduce((a, k) => a + (s[k] || 0), 0); }
function stats() {
  let totalStars = 0, unitsDone = 0, mebDone = 0, storiesDone = 0, writesDone = 0, watchDone = 0, memDone = 0;
  UNITS.forEach(u => {
    const s = state.steps[u.id] || {};
    totalStars += unitStars(u.id);
    if (stepsDone(u.id) === STEP_KEYS.length) { unitsDone++; if (u.meb) mebDone++; }
    if (s.story) storiesDone++;
    if (s.write) writesDone++;
    if (s.watch) watchDone++;
    if (s.memory) memDone++;
  });
  const cartoonsDone = Object.keys(state.cartoons || {}).length;
  totalStars += cartoonsDone * 3;
  const booksDone = Object.keys(state.books || {}).length;
  Object.values(state.books || {}).forEach(v => totalStars += v);
  Object.values(state.exams || {}).forEach(e => totalStars += e.stars || 0);
  Object.values(state.talks || {}).forEach(v => totalStars += v);
  return { totalStars, unitsDone, mebDone, storiesDone, writesDone, watchDone, memDone, cartoonsDone, booksDone };
}
function recordStars(unitId, step, stars) {
  const s = unitSteps(unitId);
  s[step] = Math.max(s[step] || 0, stars);
  const st = stats(), fresh = [];
  BADGES.forEach(b => { if (!state.badges.includes(b.id) && b.test(st)) { state.badges.push(b.id); fresh.push(b); } });
  save();
  return fresh;
}

/* ================== Ses ================== */
let enVoice = null, trVoice = null;
function pickVoice() {
  if (!window.speechSynthesis) return;
  const vs = speechSynthesis.getVoices();
  enVoice = vs.find(v => /en[-_]US/i.test(v.lang) && /samantha|google|female/i.test(v.name))
         || vs.find(v => /en[-_]US/i.test(v.lang)) || vs.find(v => /^en/i.test(v.lang)) || null;
  trVoice = vs.find(v => /^tr/i.test(v.lang)) || null;
}
if (window.speechSynthesis) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
const IS_IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const IS_STANDALONE = window.navigator.standalone === true || (window.matchMedia && matchMedia("(display-mode: standalone)").matches);
// iPad Safari ses ve sesli efektleri ancak bir dokunuştan sonra çalar: ilk dokunuşta kilidi aç
function unlockAudio() {
  document.removeEventListener("touchend", unlockAudio, true); document.removeEventListener("click", unlockAudio, true);
  try { if (window.speechSynthesis && !window.AndroidTTS) { const u = new SpeechSynthesisUtterance(" "); u.volume = 0; speechSynthesis.speak(u); } } catch (e) {}
  try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === "suspended") actx.resume(); } catch (e) {}
}
document.addEventListener("touchend", unlockAudio, true); document.addEventListener("click", unlockAudio, true);
// iPad'de iki parmakla yakınlaştırmayı engelle (uygulama hissi)
document.addEventListener("gesturestart", e => e.preventDefault());

// Konuşma bitince çağrılır (Android köprüsü ve tarayıcı sesi ikisi de bunu tetikler)
let onSpeakDone = null;
window.__ttsDone = function () { const f = onSpeakDone; onSpeakDone = null; if (f) f(); };

function speak(text, rate, done, lang, pitch) {
  rate = rate || state.rate; lang = lang || "en-US"; pitch = pitch || 1;
  onSpeakDone = done || null;
  const clean = text.replace(/["“”]/g, " ");
  if (window.AndroidTTS) {
    try {
      if (AndroidTTS.speak2) AndroidTTS.speak2(clean, rate, pitch, lang);
      else AndroidTTS.speak(clean, rate);
    } catch (e) {}
    return;
  }
  if (!window.speechSynthesis) return;
  if (!enVoice) pickVoice();
  const busy = speechSynthesis.speaking || speechSynthesis.pending;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(clean);
  const tr = lang.startsWith("tr");
  u.lang = lang; u.rate = rate; u.pitch = Math.max(0.1, Math.min(2, pitch));
  if (tr ? trVoice : enVoice) u.voice = tr ? trVoice : enVoice;
  u.onend = () => window.__ttsDone();
  u.onboundary = e => { if (e.name === "word" && window.__ttsWord) window.__ttsWord(e.charIndex, e.charIndex + (e.charLength || 0)); };
  // Safari: cancel() ardından hemen speak() bazen sessiz kalır; kısa bekle
  if (busy && IS_IOS) setTimeout(() => { if (onSpeakDone === (done || null)) speechSynthesis.speak(u); }, 80);
  else speechSynthesis.speak(u);
}
function stopSpeak() {
  onSpeakDone = null;
  if (window.AndroidTTS) { try { AndroidTTS.stop(); } catch (e) {} }
  else if (window.speechSynthesis) speechSynthesis.cancel();
}

let actx = null;
function beep(good) {
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const notes = good ? [660, 880] : [220, 180];
    notes.forEach((f, i) => {
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = good ? "sine" : "square"; o.frequency.value = f;
      const t = actx.currentTime + i * 0.12;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(good ? 0.25 : 0.08, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
      o.connect(g).connect(actx.destination); o.start(t); o.stop(t + 0.2);
    });
  } catch (e) {}
}

/* ================== Yardımcılar ================== */
const $app = document.getElementById("app");
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const jsq = s => esc(s).replace(/'/g, "\\'");
const starStr = n => "⭐".repeat(n) + "☆".repeat(3 - n);
const unitById = id => UNITS.find(u => u.id === id);
const PRAISE = ["Harika! 🎉", "Süper! 🌟", "Aferin! 👏", "Çok güzel! 💪", "Mükemmel! 🏆", "Bravo! 🎈"];
const praise = () => PRAISE[Math.floor(Math.random() * PRAISE.length)];

function toast(html, ms) {
  const t = document.createElement("div"); t.className = "toast"; t.innerHTML = html;
  document.body.appendChild(t); setTimeout(() => t.remove(), ms || 1600);
}
function confetti() {
  const em = ["⭐", "🎉", "🌟", "🎈", "✨", "💜"];
  for (let i = 0; i < 30; i++) {
    const c = document.createElement("div"); c.className = "confetti";
    c.textContent = em[i % em.length];
    c.style.left = Math.random() * 100 + "vw";
    c.style.animationDuration = 1.8 + Math.random() * 1.8 + "s";
    c.style.animationDelay = Math.random() * 0.6 + "s";
    document.body.appendChild(c); setTimeout(() => c.remove(), 4500);
  }
}

/* ================== Gezinme ================== */
let route = { name: "home" };
let history_ = [];
function leaveScreen() {
  stopSpeak(); closeSheet();
  if (watch) { clearTimeout(watch.timer); watch = null; }
  if (cart) { clearTimeout(cart.timer); cart = null; }
  if (bk) { bk.token++; bk = null; }
  if (typeof tk !== "undefined" && tk) { tk.token++; tk = null; sttStop(); }
}
function go(name, params, replace) {
  leaveScreen();
  if (!replace) history_.push(route);
  route = Object.assign({ name }, params || {});
  window.scrollTo(0, 0); render();
}
window.goBack = function () {
  if (document.querySelector(".sheet-bg")) { closeSheet(); return true; }
  if (!history_.length) return false;
  leaveScreen();
  route = history_.pop(); render(); window.scrollTo(0, 0);
  return true;
};
function back() { window.goBack(); }

function topbar(title, sub, opts) {
  opts = opts || {};
  const st = stats();
  return `<div class="topbar">
    ${opts.home ? `<button class="iconbtn" onclick="go('badges')" aria-label="Rozetler">🏆</button>`
                : `<button class="iconbtn" onclick="back()" aria-label="Geri">⬅️</button>`}
    <h1>${title}${sub ? `<small>${sub}</small>` : ""}</h1>
    <div class="starpill">⭐ ${st.totalStars}</div>
    ${opts.home ? `<button class="iconbtn" onclick="go('settings')" aria-label="Ayarlar">⚙️</button>` : ""}
  </div>`;
}

function render() {
  const r = route;
  ({ home: renderHome, unit: renderUnit, watch: renderWatch, learn: renderLearn, memory: renderMemory, quiz: renderQuiz,
     write: renderWrite, story: renderStory, cartoons: renderCartoons, cartoon: renderCartoon, library: renderLibrary, exams: renderExams, talks: renderTalks, talk: renderTalk, exam: renderExam, examResult: renderExamResult, result: renderResult, badges: renderBadges, settings: renderSettings })[r.name]();
}

/* ================== Ana sayfa ================== */
function unitCard(u) {
  const d = stepsDone(u.id);
  return `<button class="unit" style="--c:${u.color}" onclick="go('unit',{id:'${u.id}'})">
    ${d === STEP_KEYS.length ? `<span class="done">✅</span>` : ""}
    <div class="ic">${u.icon}</div>
    <div class="t">${esc(u.title)}</div>
    <div class="s">${esc(u.tr)}</div>
    <div class="st">⭐ ${unitStars(u.id)}/${MAX_UNIT_STARS} · ${d}/${STEP_KEYS.length} adım</div>
    <div class="bar"><i style="width:${d / STEP_KEYS.length * 100}%"></i></div>
  </button>`;
}
function renderHome() {
  const st = stats();
  const next = UNITS.find(u => stepsDone(u.id) < STEP_KEYS.length);
  $app.innerHTML = topbar("İngilizce Öğreniyorum", "2. Sınıf", { home: true }) +
    `<div class="hero"><div class="big owl-wave">🦉</div><div>
      <h2>Hello! 👋</h2>
      <p>${st.totalStars === 0 ? "Bir ünite seç, önce 🎬 animasyonu izle!" : next ? `Sıradaki: <b>${esc(next.tr)}</b>. Devam edelim!` : "Bütün üniteleri bitirdin. Harikasın!"}</p>
    </div></div>
    ${IS_IOS && !IS_STANDALONE && !state.hideInstall ? `<div class="installtip"><span style="font-size:30px">📲</span>
      <span>Uygulama gibi kullanmak için Safari'de <b>Paylaş ⬆️</b> → <b>Ana Ekrana Ekle</b>'ye dokun.</span>
      <button onclick="state.hideInstall=true;save();renderHome()" aria-label="Kapat">✖️</button></div>` : ""}
    <h3 class="section">🎞️ Çizgi Filmler <span class="tag">🇬🇧 + 🇹🇷</span>
      <button class="seeall" onclick="go('cartoons')">Tümü ➡️</button></h3>
    <div class="hscroll">${CARTOONS.map(cartoonCard).join("")}</div>
    <h3 class="section">🗣️ Konuşalım <span class="tag">🎤 Karşılıklı</span>
      <button class="seeall" onclick="go('talks')">Tümü ➡️</button></h3>
    <div class="hscroll">${TALKS.map(talkCard).join("")}</div>
    <h3 class="section">📚 Kitaplığım <span class="tag">Sesli kitaplar</span>
      <button class="seeall" onclick="go('library')">Tümü ➡️</button></h3>
    ${levelCards()}
    <h3 class="section">📝 Deneme Sınavları <span class="tag">Seviye tespiti</span>
      <button class="seeall" onclick="go('exams')">Tümü ➡️</button></h3>
    ${examHomeCard()}
    <h3 class="section">📘 2. Sınıf Müfredatı <span class="tag">MEB</span></h3>
    <div class="grid">${UNITS.filter(u => u.meb).map(unitCard).join("")}</div>
    <h3 class="section">🚀 Ekstra Konular <span class="tag">Müfredat dışı</span></h3>
    <div class="grid">${UNITS.filter(u => !u.meb).map(unitCard).join("")}</div>`;
}

/* ================== Ünite: adımlar (hepsi açık) ================== */
const STEP_INFO = {
  watch:  { icon: "🎬", name: "İzle ve Öğren",    desc: "Baykuş öğretmenle animasyonlu ders" },
  learn:  { icon: "🃏", name: "Kelime Kartları",  desc: "Önce İngilizce, çevir: Türkçesi" },
  memory: { icon: "🧠", name: "Hafıza Oyunu",     desc: "İngilizce ve Türkçe kartları eşleştir" },
  quiz:   { icon: "🎯", name: "Kelime Oyunu",     desc: "Doğru resmi ya da kelimeyi bul" },
  write:  { icon: "✍️", name: "Yazı Yazma",        desc: "Harfleri sırayla diz" },
  story:  { icon: "📚", name: "Hikaye Kitabı",     desc: "Sayfa çevir, kelimeye dokun, Türkçesini gör" },
};
function renderUnit() {
  const u = unitById(route.id), s = state.steps[u.id] || {};
  const nextKey = STEP_KEYS.find(k => !(s[k] > 0));
  let html = topbar(`${u.icon} ${esc(u.title)}`, esc(u.tr)) + `<div class="steps">`;
  STEP_KEYS.forEach((k, i) => {
    const inf = STEP_INFO[k];
    html += `<button class="step ${k === nextKey ? "next" : ""}" style="--c:${u.color}33" onclick="go('${k}',{id:'${u.id}'})">
      <div class="n">${inf.icon}</div>
      <div class="txt"><b>${i + 1}. ${inf.name}</b><span>${inf.desc}</span></div>
      <div class="stars">${s[k] ? starStr(s[k]) : ""}</div>
    </button>`;
  });
  html += `<h3 class="section" style="max-width:640px;margin:22px auto 10px">📚 Bu konunun kitapları</h3>
    <div class="steps">${[1, 2, 3].filter(l => bookFor(u, l)).map(l => { const bb = bookFor(u, l), st = bookStars(u, l);
      return `<button class="step" style="--c:${u.color}33" onclick="go('story',{id:'${u.id}',lvl:${l}})">
        <div class="n">${bb.cover}</div><div class="txt"><b>${esc(bb.title)}</b><span>${LEVELS[l].stars} ${LEVELS[l].name} · ${bb.pages.length} sayfa</span></div>
        <div class="stars">${st ? starStr(st) : ""}</div></button>`; }).join("")}</div>`;
  const relT = TALKS.filter(t => t.units.includes(u.id));
  if (relT.length) html += `<h3 class="section" style="max-width:640px;margin:22px auto 10px">🗣️ Bu konuda konuşalım</h3>
    <div class="steps">${relT.map(t => `<button class="step" style="--c:${u.color}33" onclick="go('talk',{tid:'${t.id}'})">
      <div class="n">${t.icon}</div><div class="txt"><b>${esc(t.title)}</b><span>${esc(t.tr)} · ${CAST[t.who].emoji} ile karşılıklı konuşma</span></div>
      <div class="stars">${talkStars(t.id) ? starStr(talkStars(t.id)) : "🎤"}</div></button>`).join("")}</div>`;
  const rel = CARTOONS.filter(c => c.units.includes(u.id));
  if (rel.length) html += `<h3 class="section" style="max-width:640px;margin:22px auto 10px">🎞️ Bu konunun çizgi filmi</h3>
    <div class="steps">${rel.map(c => `<button class="step" style="--c:${u.color}33" onclick="go('cartoon',{cid:'${c.id}'})">
      <div class="n">${c.thumb}</div><div class="txt"><b>${esc(c.title)}</b><span>${esc(c.tr)} · İngilizce + Türkçe</span></div>
      <div class="stars">${(state.cartoons || {})[c.id] ? "✅" : "▶️"}</div></button>`).join("")}</div>`;
  html += `</div>`;
  $app.innerHTML = html;
}

/* ================== 1. İzle ve Öğren (animasyonlu öğretici) ================== */
let watch = null;
const ANIMS = ["a-pop", "a-left", "a-right", "a-drop", "a-spin"];

function storyEmojis(u, sentence) {
  const out = [];
  tokenize(sentence, u.story.names).forEach(t => {
    if (!t.key) return;
    const k = t.key.toLowerCase();
    const isName = (t.mean || "").includes("(isim)");
    const em = isName ? NAME_EMOJI[k] : (EMOJI[k] || EMOJI[k.replace(/s$/, "")]);
    if (em && !out.includes(em)) out.push(em);
  });
  return out.slice(0, 4);
}
function buildScenes(u) {
  const sc = [];
  sc.push({ say: `Hello! Today we learn: ${u.title}!`, tr: `Merhaba! Bugün “${u.tr}” konusunu öğreniyoruz!`, items: [u.icon], cls: "a-pop", title: true });
  u.words.forEach((w, i) => {
    let items = [w[2]];
    if (SCENES[u.id] && SCENES[u.id].kind === "number") {
      const n = u.words.indexOf(w) + 1;
      items = [w[2]].concat(Array(n).fill("⭐"));
    }
    sc.push({ say: teachLine(u.id, w), tr: `${w[0]} = ${w[1]}`, items, cls: ANIMS[i % ANIMS.length], word: w });
  });
  sc.push({ say: "Now, let's watch a story!", tr: "Şimdi bir hikaye izleyelim!", items: [u.story.pic], cls: "a-spin", title: true, storyTitle: u.story.title });
  const trs = STORY_TR[u.id] || [];
  u.story.text.forEach((s, i) => {
    const items = storyEmojis(u, s);
    sc.push({ say: s, tr: trs[i] || "", items: items.length ? items : [u.story.pic], cls: ANIMS[(i + 2) % ANIMS.length], story: true });
  });
  sc.push({ say: "Great job! Now let's play!", tr: "Harika! Şimdi oyun zamanı!", items: ["🏆", "⭐", "🎉"], cls: "a-pop", end: true });
  return sc;
}
function renderWatch() {
  const u = unitById(route.id), sceneCfg = SCENES[u.id] || {};
  watch = { unit: u, scenes: buildScenes(u), i: 0, playing: true, timer: null, token: 0 };
  const deco = (sceneCfg.deco || []).map((d, k) =>
    `<div class="deco d${k}">${d}</div>`).join("");
  $app.innerHTML = topbar("🎬 İzle ve Öğren", esc(u.tr)) +
    `<div class="stage-wrap">
      <div class="stage ${sceneCfg.indoor ? "indoor" : ""}" style="--sky:${sceneCfg.sky || "#cfefff"};--ground:${sceneCfg.ground || "#8BD46E"};--c:${u.color}">
        ${sceneCfg.indoor ? `<div class="wall-stripe"></div>` : `<div class="sun">☀️</div><div class="cloud c1">☁️</div><div class="cloud c2">☁️</div>`}
        <div class="ground"></div>
        ${deco}
        <div class="items" id="items"></div>
        <div class="owl" id="owl">🦉</div>
        <div class="bubble" id="bubble"><div class="en" id="say"></div><div class="trsub" id="trsub"></div></div>
      </div>
      <div class="dots" id="dots"></div>
      <div class="row player">
        <button class="btn light round" onclick="watchStep(-1)" aria-label="Önceki">⏮️</button>
        <button class="btn round big" id="playbtn" onclick="watchToggle()" aria-label="Oynat/Durdur">⏸️</button>
        <button class="btn light round" onclick="watchStep(1)" aria-label="Sonraki">⏭️</button>
        <button class="btn light round" onclick="watchRepeat()" aria-label="Tekrar dinle">🔁</button>
        <button class="btn light round ${state.subs ? "" : "off"}" id="subbtn" onclick="toggleSubs()" aria-label="Türkçe altyazı">🇹🇷</button>
      </div>
    </div>`;
  showScene();
}
function showScene() {
  if (!watch) return;
  const w = watch, s = w.scenes[w.i], tok = ++w.token;
  clearTimeout(w.timer);
  const items = document.getElementById("items");
  items.className = "items" + (s.items.length > 4 ? " many" : "");
  items.innerHTML = s.items.map((e, k) =>
    `<div class="it ${s.cls}" style="animation-delay:${k * 0.15}s"><span style="animation-delay:${0.8 + k * 0.2}s">${e}</span></div>`).join("") +
    (s.word ? `<div class="wordtag a-pop" style="animation-delay:.35s">${esc(s.word[0])}</div>` : "") +
    (s.storyTitle ? `<div class="wordtag a-pop" style="animation-delay:.35s">${esc(s.storyTitle)}</div>` : "");
  document.getElementById("say").textContent = s.say;
  const trsub = document.getElementById("trsub");
  trsub.textContent = s.tr; trsub.style.display = state.subs ? "" : "none";
  const bubble = document.getElementById("bubble");
  bubble.classList.remove("show"); void bubble.offsetWidth; bubble.classList.add("show");
  document.getElementById("dots").innerHTML = w.scenes.map((_, k) => `<i class="${k < w.i ? "past" : k === w.i ? "cur" : ""}"></i>`).join("");
  document.getElementById("playbtn").textContent = w.playing ? "⏸️" : "▶️";
  if (s.end) { confetti(); beep(true); }
  // konuş ve bitince sonraki sahneye geç
  const owl = document.getElementById("owl");
  owl.classList.add("talking");
  const advance = () => {
    if (!watch || tok !== watch.token) return;
    owl.classList.remove("talking");
    if (s.end) { finishWatch(); return; }
    if (watch.playing) watch.timer = setTimeout(() => { if (watch && tok === watch.token) { watch.i++; showScene(); } }, 1300);
  };
  setTimeout(() => {
    if (!watch || tok !== watch.token) return;
    let finished = false;
    const once = () => { if (!finished) { finished = true; advance(); } };
    speak(s.say, state.rate, once);
    // ses gelmezse yine de devam et (tahmini süre)
    const est = 1800 + s.say.split(" ").length * 520 / state.rate;
    setTimeout(once, est + 1500);
  }, 600);
}
function finishWatch() {
  const u = watch.unit;
  setTimeout(() => { if (route.name === "watch") finishStep(u.id, "watch", 3, "Animasyonlu dersi izledin!"); }, 1600);
}
window.watchStep = function (d) {
  if (!watch) return;
  stopSpeak();
  watch.i = Math.max(0, Math.min(watch.scenes.length - 1, watch.i + d));
  showScene();
};
window.watchToggle = function () {
  if (!watch) return;
  watch.playing = !watch.playing;
  if (watch.playing) { showScene(); } else { clearTimeout(watch.timer); document.getElementById("playbtn").textContent = "▶️"; }
};
window.watchRepeat = function () { if (watch) speak(watch.scenes[watch.i].say); };
window.toggleSubs = function () {
  state.subs = !state.subs; save();
  document.getElementById("trsub").style.display = state.subs ? "" : "none";
  document.getElementById("subbtn").classList.toggle("off", !state.subs);
};

/* ================== 2. Kelime kartları (önce İngilizce, arkası Türkçe) ================== */
let fc = null;
function renderLearn() {
  const u = unitById(route.id);
  if (!fc || fc.unit !== u.id || route.fresh !== false) {
    fc = { unit: u.id, deck: shuffle(u.words.map((_, k) => k)), known: 0, again: 0, flipped: false };
    route.fresh = false;
  }
  if (!fc.deck.length) {
    const stars = fc.again <= 2 ? 3 : fc.again <= 5 ? 2 : 1;
    finishStep(u.id, "learn", stars, `${u.words.length} kelime kartını bitirdin`);
    return;
  }
  const w = u.words[fc.deck[0]];
  fc.flipped = false;
  $app.innerHTML = topbar("🃏 Kelime Kartları", esc(u.tr)) +
    `<div class="progress"><i style="width:${fc.known / u.words.length * 100}%"></i></div>
    <p class="hint" style="text-align:center">✅ ${fc.known} / ${u.words.length} · Karta dokun, arkasını çevir!</p>
    <div class="flip-wrap">
      <div class="flipcard" id="card" onclick="flipCard()" style="--c:${u.color}">
        <div class="face front">
          <div class="emoji-big">${w[2]}</div>
          <div class="word-big">${esc(w[0])}</div>
          <div class="tap">👆 Türkçesi için çevir</div>
        </div>
        <div class="face back">
          <div class="flag">🇹🇷</div>
          <div class="tr-huge">${esc(w[1])}</div>
          <div class="small-en">${w[2]} ${esc(w[0])}</div>
          <div class="tap">👆 Tekrar çevir</div>
        </div>
      </div>
    </div>
    <div class="row">
      <button class="speak" onclick="speak('${jsq(w[0])}')">🔊</button>
      <button class="speak" onclick="speak('${jsq(w[0])}', 0.5)" title="Yavaş">🐢</button>
    </div>
    <div class="row" id="judge" style="visibility:hidden">
      <button class="btn orange" onclick="cardJudge(false)">❓ Tekrar göster</button>
      <button class="btn green" onclick="cardJudge(true)">✅ Bildim</button>
    </div>`;
  setTimeout(() => speak(w[0]), 300);
}
window.flipCard = function () {
  fc.flipped = !fc.flipped;
  document.getElementById("card").classList.toggle("flipped", fc.flipped);
  document.getElementById("judge").style.visibility = "visible";
  if (!fc.flipped) { const u = unitById(fc.unit); speak(u.words[fc.deck[0]][0]); }
};
window.cardJudge = function (knew) {
  const top = fc.deck.shift();
  if (knew) { fc.known++; beep(true); }
  else { fc.again++; fc.deck.push(top); }
  renderLearn();
};

/* ================== 3. Hafıza oyunu ================== */
let mem = null;
function renderMemory() {
  const u = unitById(route.id);
  if (!mem || mem.unit !== u.id || route.fresh !== false) {
    const words = shuffle(u.words).slice(0, 6);
    const cards = [];
    words.forEach((w, k) => { cards.push({ k, type: "en", w }); cards.push({ k, type: "tr", w }); });
    mem = { unit: u.id, cards: shuffle(cards).map(c => Object.assign(c, { open: false, done: false })), sel: [], moves: 0, pairs: words.length, found: 0, busy: false };
    route.fresh = false;
  }
  $app.innerHTML = topbar("🧠 Hafıza Oyunu", esc(u.tr)) +
    `<div class="progress"><i style="width:${mem.found / mem.pairs * 100}%"></i></div>
    <p class="hint" style="text-align:center">İngilizce kelimeyi Türkçesiyle eşleştir! · Hamle: <b id="moves">${mem.moves}</b></p>
    <div class="memgrid" id="memgrid" style="--c:${u.color}"></div>`;
  drawMemory();
}
function drawMemory() {
  document.getElementById("memgrid").innerHTML = mem.cards.map((c, i) => `
    <button class="mcard ${c.open || c.done ? "flipped" : ""} ${c.done ? "done" : ""}" onclick="memPick(${i})">
      <div class="face front">❓</div>
      <div class="face back ${c.type}">${c.type === "en" ? `<span class="e">${c.w[2]}</span><b>${esc(c.w[0])}</b>` : `<span class="flag">🇹🇷</span><b>${esc(c.w[1])}</b>`}</div>
    </button>`).join("");
  const m = document.getElementById("moves"); if (m) m.textContent = mem.moves;
}
window.memPick = function (i) {
  const c = mem.cards[i];
  if (mem.busy || c.open || c.done) return;
  c.open = true; mem.sel.push(i);
  if (c.type === "en") speak(c.w[0]);
  drawMemory();
  if (mem.sel.length < 2) return;
  mem.moves++;
  const [a, b] = mem.sel.map(j => mem.cards[j]);
  mem.sel = [];
  if (a.k === b.k) {
    a.done = b.done = true; mem.found++; beep(true);
    setTimeout(() => { speak(a.w[0]); toast(`${a.w[2]} ${esc(a.w[0])} = ${esc(a.w[1])}`, 1100); }, 250);
    drawMemory();
    document.querySelector(".progress i").style.width = mem.found / mem.pairs * 100 + "%";
    if (mem.found === mem.pairs) {
      const stars = mem.moves <= mem.pairs * 2 ? 3 : mem.moves <= mem.pairs * 3 ? 2 : 1;
      setTimeout(() => finishStep(mem.unit, "memory", stars, `${mem.moves} hamlede bitirdin`), 1300);
    }
  } else {
    mem.busy = true;
    setTimeout(() => { a.open = b.open = false; mem.busy = false; drawMemory(); }, 1000);
  }
};

/* ================== 4. Kelime oyunu ================== */
function makeQuiz(u) {
  const words = shuffle(u.words);
  const qs = [];
  for (let n = 0; n < 8; n++) {
    const w = words[n % words.length];
    const others = shuffle(u.words.filter(x => x[0] !== w[0])).slice(0, 2);
    qs.push({ w, type: n % 2 === 0 ? "listen" : "see", opts: shuffle([w, ...others]) });
  }
  return qs;
}
let quiz = null;
function renderQuiz() {
  const u = unitById(route.id);
  if (!quiz || quiz.unit !== u.id || route.fresh !== false) { quiz = { unit: u.id, qs: makeQuiz(u), i: 0, mistakes: 0, locked: false }; route.fresh = false; }
  const q = quiz.qs[quiz.i];
  let body;
  if (q.type === "listen") {
    body = `<p class="hint">Dinle ve doğru resmi seç 👂</p>
      <div class="row" style="margin-top:4px"><button class="speak" onclick="speak('${jsq(q.w[0])}')">🔊</button></div>
      <div class="word-big" style="margin-top:10px">${esc(q.w[0])}</div>
      <div class="opts">${q.opts.map((o, k) => `<button class="opt" data-k="${k}" onclick="answerQuiz(this,${k})">${o[2]}</button>`).join("")}</div>`;
  } else {
    body = `<p class="hint">Bu resim İngilizce ne? 🤔</p>
      <div class="emoji-big">${q.w[2]}</div>
      <div class="opts words">${q.opts.map((o, k) => `<button class="opt" data-k="${k}" onclick="answerQuiz(this,${k})">${esc(o[0])}</button>`).join("")}</div>`;
  }
  $app.innerHTML = topbar("🎯 Kelime Oyunu", esc(u.tr)) +
    `<div class="progress"><i style="width:${quiz.i / quiz.qs.length * 100}%"></i></div>
     <div class="panel">${body}</div>`;
  if (q.type === "listen") setTimeout(() => speak(q.w[0]), 300);
}
window.answerQuiz = function (el, k) {
  if (quiz.locked) return;
  const q = quiz.qs[quiz.i];
  if (q.opts[k][0] === q.w[0]) {
    quiz.locked = true; el.classList.add("right"); beep(true); speak(q.w[0]); toast(`${praise()}<br><small>${esc(q.w[0])} = ${esc(q.w[1])}</small>`, 1000);
    setTimeout(() => {
      quiz.locked = false; quiz.i++;
      if (quiz.i >= quiz.qs.length) {
        const stars = quiz.mistakes <= 1 ? 3 : quiz.mistakes <= 3 ? 2 : 1;
        finishStep(quiz.unit, "quiz", stars, `${quiz.qs.length} sorudan ${quiz.mistakes} hata`);
      } else renderQuiz();
    }, 1100);
  } else {
    quiz.mistakes++; el.classList.remove("wrong"); void el.offsetWidth; el.classList.add("wrong"); beep(false);
    toast("Tekrar dene! 💪", 900);
  }
};

/* ================== 5. Yazma (harf dizme) ================== */
let wr = null;
function renderWrite() {
  const u = unitById(route.id);
  if (!wr || wr.unit !== u.id || route.fresh !== false) {
    const pool = shuffle(u.words.filter(w => !w[0].includes(" ") && w[0].length <= 9)).slice(0, 5);
    wr = { unit: u.id, list: pool, i: 0, mistakes: 0 };
    route.fresh = false; newWriteWord();
  }
  const w = wr.list[wr.i];
  $app.innerHTML = topbar("✍️ Yazı Yazma", esc(u.tr)) +
    `<div class="progress"><i style="width:${wr.i / wr.list.length * 100}%"></i></div>
    <div class="panel">
      <p class="hint">Harflere dokunarak kelimeyi yaz ✏️</p>
      <div class="emoji-big" style="font-size:96px">${w[2]}</div>
      <div class="tr-big">${esc(w[1])}</div>
      <div class="row" style="margin-top:10px"><button class="speak" onclick="speak('${jsq(w[0])}')">🔊</button></div>
      <div class="slots" id="slots"></div>
      <div class="tiles" id="tiles"></div>
      <div class="row"><button class="btn light" onclick="writeHint()">💡 İpucu</button>
        <button class="btn light" onclick="writeClear()">🔄 Sil</button></div>
    </div>`;
  drawWrite();
  setTimeout(() => speak(w[0]), 300);
}
function newWriteWord() {
  const word = wr.list[wr.i][0];
  let letters = shuffle(word.split(""));
  if (letters.join("") === word && word.length > 1) letters = letters.reverse();
  wr.tiles = letters.map((ch, id) => ({ ch, id, used: false }));
  wr.filled = [];
  wr.done = false;
}
function drawWrite() {
  const word = wr.list[wr.i][0];
  document.getElementById("slots").innerHTML = word.split("").map((_, k) => {
    const t = wr.filled[k] !== undefined ? wr.tiles[wr.filled[k]] : null;
    return `<button class="slot ${t ? "filled" : ""}" onclick="writeRemove(${k})">${t ? esc(t.ch) : ""}</button>`;
  }).join("");
  document.getElementById("tiles").innerHTML = wr.tiles.map(t =>
    `<button class="tile ${t.used ? "used" : ""}" onclick="writePick(${t.id})">${esc(t.ch)}</button>`).join("");
}
window.writePick = function (id) {
  if (wr.done) return;
  const t = wr.tiles[id]; if (t.used) return;
  t.used = true; wr.filled.push(id); drawWrite(); checkWrite();
};
window.writeRemove = function (k) {
  if (wr.done || wr.filled[k] === undefined) return;
  wr.filled.splice(k).forEach(id => wr.tiles[id].used = false);
  drawWrite();
};
window.writeClear = function () { if (wr.done) return; wr.tiles.forEach(t => t.used = false); wr.filled = []; drawWrite(); };
window.writeHint = function () {
  if (wr.done) return;
  const word = wr.list[wr.i][0];
  let k = 0; while (k < wr.filled.length && wr.tiles[wr.filled[k]].ch === word[k]) k++;
  wr.filled.splice(k).forEach(id => wr.tiles[id].used = false);
  if (k < word.length) {
    const t = wr.tiles.find(t => !t.used && t.ch === word[k]);
    t.used = true; wr.filled.push(t.id); wr.mistakes += 0.5;
  }
  drawWrite(); checkWrite();
};
function checkWrite() {
  const word = wr.list[wr.i][0];
  if (wr.filled.length < word.length) return;
  const typed = wr.filled.map(id => wr.tiles[id].ch).join("");
  const slots = document.querySelectorAll(".slot");
  if (typed === word) {
    wr.done = true; slots.forEach(s => s.classList.add("ok")); beep(true); speak(word); toast(praise(), 1000);
    setTimeout(() => {
      wr.i++;
      if (wr.i >= wr.list.length) {
        const stars = wr.mistakes <= 1 ? 3 : wr.mistakes <= 3 ? 2 : 1;
        finishStep(wr.unit, "write", stars, `${wr.list.length} kelime yazdın`);
      } else { newWriteWord(); renderWrite(); }
    }, 1300);
  } else {
    wr.mistakes++; beep(false);
    slots.forEach((s, k) => { if (typed[k] !== word[k]) s.classList.add("bad"); });
    toast("Kırmızı harfleri düzelt! 🔴", 1200);
    setTimeout(() => {
      let k = 0; while (typed[k] === word[k]) k++;
      wr.filled.splice(k).forEach(id => wr.tiles[id].used = false); drawWrite();
    }, 800);
  }
}

/* ================== 6. Hikaye ================== */
function tokenize(sentence, names) {
  const parts = sentence.match(/[A-Za-z']+|[^A-Za-z']+/g) || [];
  const out = [];
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    if (!/^[A-Za-z']+$/.test(p)) { out.push({ text: p }); continue; }
    if (names && names[p]) { out.push({ text: p, key: p, mean: names[p] }); continue; }
    let matched = false;
    for (const len of [3, 2]) {
      const seg = [p]; let ok = true;
      for (let j = 1; j < len; j++) {
        const sep = parts[i + 2 * j - 1], nw = parts[i + 2 * j];
        if (sep !== " " || !nw || !/^[A-Za-z']+$/.test(nw)) { ok = false; break; }
        seg.push(nw);
      }
      if (!ok) continue;
      const key = seg.join(" ").toLowerCase();
      if (DICT[key]) { out.push({ text: seg.join(" "), key, mean: DICT[key] }); i += 2 * (len - 1); matched = true; break; }
    }
    if (matched) continue;
    const key = p.toLowerCase();
    out.push({ text: p, key, mean: DICT[key] || DICT[key.replace(/s$/, "")] || "" });
  }
  return out;
}
let storyTokens = [];
/* ================== Sözlük penceresi ================== */
window.showWord = function (idx, el) {
  const t = storyTokens[idx];
  document.querySelectorAll(".w.hl").forEach(x => x.classList.remove("hl"));
  if (el) el.classList.add("hl");
  const k = t.key.toLowerCase();
  const isName = (t.mean || "").includes("(isim)");
  const em = (isName ? NAME_EMOJI[k] : (EMOJI[k] || EMOJI[k.replace(/s$/, "")])) || "";
  document.querySelectorAll(".sheet-bg").forEach(x => x.remove());
  const bg = document.createElement("div"); bg.className = "sheet-bg";
  bg.onclick = e => { if (e.target === bg) closeSheet(); };
  bg.innerHTML = `<div class="sheet">
    ${em ? `<div class="em">${em}</div>` : ""}
    <div class="en">${esc(t.text)}</div>
    <div class="tr">🇹🇷 ${esc(t.mean || "—")}</div>
    ${route.lvl === 3 && typeof CONJ !== "undefined" && CONJ[k] ? `<div class="conjtag">🔗 Bağlaç: iki cümleyi birbirine bağlar</div>` : ""}
    <div class="row"><button class="speak" onclick="speak('${jsq(t.text)}')">🔊</button>
      <button class="btn" onclick="closeSheet()">Tamam 👍</button></div>
  </div>`;
  document.body.appendChild(bg);
  speak(t.text);
};
function closeSheet() {
  document.querySelectorAll(".sheet-bg").forEach(x => x.remove());
  document.querySelectorAll(".sent.sel").forEach(x => x.classList.remove("sel"));
  document.querySelectorAll(".w.hl").forEach(x => x.classList.remove("hl"));
}
window.closeSheet = closeSheet;

/* ================== Sonuç ================== */
window.finishStep = function (unitId, step, stars, note) {
  const fresh = recordStars(unitId, step, stars);
  go("result", { id: unitId, step, stars, note, fresh: fresh.map(b => b.id) }, true);
};
function renderResult() {
  const u = unitById(route.id), r = route;
  const idx = STEP_KEYS.indexOf(r.step);
  const nextStep = STEP_KEYS[idx + 1];
  const fresh = BADGES.filter(b => (r.fresh || []).includes(b.id));
  const nextUnit = UNITS[UNITS.indexOf(u) + 1];
  $app.innerHTML = topbar(STEP_INFO[r.step].icon + " " + STEP_INFO[r.step].name, esc(u.tr)) +
    `<div class="panel result">
      <div style="font-size:84px">${r.stars === 3 ? "🏆" : r.stars === 2 ? "🎉" : "👍"}</div>
      <h2 style="margin:4px 0">${r.stars === 3 ? "Mükemmel!" : r.stars === 2 ? "Çok iyi!" : "Aferin, devam et!"}</h2>
      ${r.note ? `<p class="hint">${esc(r.note)}</p>` : ""}
      <div class="stars-big">${[0, 1, 2].map(k => `<span>${k < r.stars ? "⭐" : "☆"}</span>`).join("")}</div>
      ${fresh.map(b => `<div class="badge" style="max-width:260px;margin:10px auto"><div class="i">${b.icon}</div><b>Yeni rozet: ${b.name}</b><span>${b.desc}</span></div>`).join("")}
      <div class="row">
        <button class="btn light" onclick="go('${r.step}',{id:'${u.id}'},true)">🔁 Tekrar</button>
        ${nextStep ? `<button class="btn green" onclick="go('${nextStep}',{id:'${u.id}'},true)">${STEP_INFO[nextStep].icon} Sonraki: ${STEP_INFO[nextStep].name}</button>`
                   : nextUnit ? `<button class="btn green" onclick="history_=[{name:'home'}];go('unit',{id:'${nextUnit.id}'},true)">${nextUnit.icon} Sonraki ünite</button>` : ""}
        <button class="btn orange" onclick="history_=[];go('home',{},true)">🏠 Ana sayfa</button>
      </div>
    </div>`;
  confetti(); beep(true);
  if (fresh.length) setTimeout(() => toast(`🏅 Yeni rozet kazandın!`), 900);
}

/* ================== Rozetler ================== */
function renderBadges() {
  const st = stats();
  $app.innerHTML = topbar("🏆 Rozetlerim", `${state.badges.length} / ${BADGES.length} rozet`) +
    `<div class="hero"><div class="big">⭐</div><div><h2>${st.totalStars} yıldız</h2>
      <p>${st.unitsDone} ünite bitti · ${st.watchDone} animasyon izlendi · ${st.storiesDone} hikaye okundu</p></div></div>
    <div class="badges">${BADGES.map(b => `<div class="badge ${state.badges.includes(b.id) ? "" : "off"}">
      <div class="i">${b.icon}</div><b>${b.name}</b><span>${b.desc}</span></div>`).join("")}</div>`;
}

/* ================== Ayarlar ================== */
function renderSettings() {
  const isAndroid = !!window.AndroidTTS;
  $app.innerHTML = topbar("⚙️ Ayarlar", "Veli bölümü") +
    `<div class="panel settings">
      <div class="item"><span>🔊 Okuma hızı</span>
        <div class="seg">${[[0.6, "Yavaş"], [0.8, "Normal"], [1.0, "Hızlı"]].map(([v, n]) =>
          `<button class="${state.rate === v ? "on" : ""}" onclick="state.rate=${v};save();speak('Hello! How are you?');renderSettings()">${n}</button>`).join("")}</div></div>
      <div class="item"><span>🇹🇷 Animasyonda Türkçe altyazı</span>
        <div class="seg"><button class="${state.subs ? "on" : ""}" onclick="state.subs=true;save();renderSettings()">Açık</button>
        <button class="${state.subs ? "" : "on"}" onclick="state.subs=false;save();renderSettings()">Kapalı</button></div></div>
      <div class="item"><span>🎧 Sesi dene</span><button class="btn light" onclick="speak('Hello! I like apples.')">Dinle</button></div>
      ${isAndroid ? `<div class="item"><span>🗣️ İngilizce ses yükle</span><button class="btn light" onclick="AndroidTTS.installVoice()">Aç</button></div>` : ""}
      <div class="item"><span>🗑️ İlerlemeyi sıfırla</span><button class="btn light" style="color:var(--bad)" onclick="resetAll()">Sıfırla</button></div>
      <p class="note" style="margin-top:14px">
        <b>Ses gelmiyorsa:</b> ${isAndroid
          ? "Telefon Ayarlar → Sistem → Diller → Metin okuma (TTS) bölümünden “Google Konuşma Hizmetleri”ni seçin ve İngilizce (ABD) ses paketini indirin."
          : "iPad Ayarlar → Erişilebilirlik → Seslendirilen İçerik → Sesler → İngilizce (ABD) ve Türkçe bölümünden bir ses indirin (ör. Samantha, Yelda). iPad'in yan tuşundaki sessiz modun kapalı ve ses düzeyinin açık olduğundan emin olun."}<br><br>
        <b>🎤 Konuşma bölümü:</b> ${isAndroid
          ? "İlk kullanımda mikrofon izni istenir. Telefonda Google uygulaması yüklü olmalıdır."
          : "iPad Ayarlar → Genel → Klavye → Dikte açık olmalı, ilk kullanımda mikrofon izni verilmelidir. Mikrofon çalışmazsa cevaplar seçilerek verilebilir."}<br><br>
        <b>Ünite yapısı:</b> 2. sınıf bölümü MEB İngilizce öğretim programındaki 10 üniteyi izler
        (Words, Friends, In the Classroom, Numbers, Colors, At the Playground, Body Parts, Pets, Fruit, Animals).
        Ekstra konular müfredat dışı ek çalışmalardır.<br><br>
        Her ünitede 6 adım vardır ve hepsi baştan açıktır. Önerilen sıra: İzle → Kartlar → Hafıza → Oyun → Yazma → Hikaye.
        Tüm ilerleme bu cihazda saklanır.
      </p>
    </div>`;
}
window.resetAll = function () {
  if (confirm("Tüm yıldızlar ve rozetler silinsin mi?")) { state = { steps: {}, rate: state.rate, badges: [], subs: state.subs }; save(); history_ = []; go("home", {}, true); }
};

render();
