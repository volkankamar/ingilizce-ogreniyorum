"use strict";
// ================== KONUŞALIM: karşılıklı konuşma ==================
// Karakter İngilizce soru sorar; çocuk mikrofona söyleyerek ya da seçerek cevap verir.
// Tur: { say, tr, pic?, ok: [doğru cevaplar (ilk 2'si gösterilir)], acc?: [kabul edilen anahtar kelimeler], bad: [uymayan cevap], react?: "karakterin tepkisi" }

CAST.seller = { name: "Seller", tr: "Satıcı", emoji: "🧑‍🌾", pitch: 0.9 };

const TK_COLORS = ["red", "blue", "green", "yellow", "orange", "purple", "pink", "black", "white", "brown", "grey", "gray"];
const TK_YESNO = ["yes", "no", "yeah", "nope", "ok", "okay", "sure"];
const TK_NUMS = ["one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
const TK_BYE = ["bye", "goodbye", "see you"];
const TK_THANK = ["thank", "thanks"];

const TALKS = [
  { id: "hello", title: "Nice to Meet You!", tr: "Tanışalım", icon: "👋", who: "elif", color: "#FF9F43", units: ["friends", "words"],
    turns: [
      { say: "Hello! I'm Elif. What's your name?", tr: "Merhaba! Ben Elif. Senin adın ne?", pic: "👋", ok: ["My name is {name}.", "I'm {name}."], acc: ["my name", "name is", "i am", "i m"], bad: ["I'm fine, thank you."], react: "Nice to meet you, {name}!" },
      { say: "How are you today?", tr: "Bugün nasılsın?", pic: "😊", ok: ["I'm fine, thank you.", "I'm happy!", "I'm good."], acc: ["fine", "happy", "good", "great", "ok", "okay", "tired", "sleepy"], bad: ["My name is Elif."], react: "Great!" },
      { say: "How old are you?", tr: "Kaç yaşındasın?", pic: "🎂", ok: ["I am seven.", "I am eight."], acc: ["six", "seven", "eight", "nine", "ten", "years old"], bad: ["It is red."], react: "Wow! I am eight." },
      { say: "Do you like ice cream?", tr: "Dondurma sever misin?", pic: "🍦", ok: ["Yes, I do!", "No, I don't."], acc: TK_YESNO, bad: ["It is a cat."], react: "I love ice cream!" },
      { say: "What's your favourite colour?", tr: "En sevdiğin renk ne?", pic: "🎨", ok: ["My favourite colour is blue.", "I like red."], acc: TK_COLORS, bad: ["I have a cat."], react: "Cool! My favourite colour is pink." },
      { say: "Do you want to play with me?", tr: "Benimle oynamak ister misin?", pic: "⚽", ok: ["Yes, let's play!", "OK!"], acc: TK_YESNO.concat(["let s play", "let us play"]), bad: ["I am seven."], react: "Hooray!" },
      { say: "Oh, it's late. Goodbye, {name}!", tr: "Aa, geç oldu. Hoşça kal {name}!", pic: "🌙", ok: ["Goodbye, Elif!", "Bye! See you!"], acc: TK_BYE, bad: ["Good morning!"], react: "See you tomorrow!" },
    ] },
  { id: "class", title: "In the Classroom", tr: "Sınıfta", icon: "🏫", who: "teacher", color: "#FECA57", units: ["classroom", "colors"],
    turns: [
      { say: "Good morning, {name}!", tr: "Günaydın {name}!", pic: "🌅", ok: ["Good morning, teacher!", "Good morning!"], acc: ["good morning", "morning", "hello", "hi"], bad: ["Good night!"] },
      { say: "What's this?", tr: "Bu ne?", pic: "✏️", ok: ["It's a pencil.", "A pencil."], acc: ["pencil"], bad: ["It's a book."], react: "Yes! Very good." },
      { say: "And what's this?", tr: "Peki bu ne?", pic: "📕", ok: ["It's a book.", "A book."], acc: ["book"], bad: ["It's a ruler."], react: "Well done!" },
      { say: "What colour is your bag?", tr: "Çantan ne renk?", pic: "🎒", ok: ["It's red.", "It is blue."], acc: TK_COLORS, bad: ["It's a bag."], react: "What a nice bag!" },
      { say: "Can you open the window, please?", tr: "Pencereyi açar mısın lütfen?", pic: "🪟", ok: ["Yes, of course!", "OK!"], acc: TK_YESNO.concat(["of course"]), bad: ["It is a window."], react: "Thank you!" },
      { say: "Is this your ruler?", tr: "Bu senin cetvelin mi?", pic: "📏", ok: ["Yes, it is.", "No, it isn't."], acc: TK_YESNO, bad: ["Yes, I can."], react: "Here you are." },
      { say: "Here is your ruler.", tr: "İşte cetvelin.", pic: "📏", ok: ["Thank you!", "Thanks, teacher!"], acc: TK_THANK, bad: ["You're welcome."], react: "You're welcome!" },
      { say: "Goodbye, class! See you tomorrow!", tr: "Hoşça kalın çocuklar! Yarın görüşürüz!", pic: "👋", ok: ["Goodbye, teacher!", "See you!"], acc: TK_BYE, bad: ["Hello!"] },
    ] },
  { id: "park", title: "Let's Play!", tr: "Parkta Oyun", icon: "🛝", who: "mert", color: "#10AC84", units: ["playground"],
    turns: [
      { say: "Hi, {name}! Can you run fast?", tr: "Selam {name}! Hızlı koşabilir misin?", pic: "🏃", ok: ["Yes, I can!", "No, I can't."], acc: TK_YESNO, bad: ["It's a ball."], react: "Me too!" },
      { say: "Let's play football! Can you kick the ball?", tr: "Hadi futbol oynayalım! Topa vurabilir misin?", pic: "⚽", ok: ["Yes, I can!", "Let's play!"], acc: TK_YESNO.concat(["play", "kick"]), bad: ["I am eight."], react: "Goal!" },
      { say: "What can you do?", tr: "Sen ne yapabilirsin?", pic: "🤸", ok: ["I can jump.", "I can swim."], acc: ["i can", "jump", "swim", "climb", "dance", "run", "ride", "sing", "draw", "read"], bad: ["I am a ball."], react: "Wow! That's great!" },
      { say: "Do you want to go on the swing?", tr: "Salıncağa binmek ister misin?", pic: "🛝", ok: ["Yes, please!", "No, thank you."], acc: TK_YESNO.concat(["please", "thank"]), bad: ["I am eight."], react: "OK! Let's go!" },
      { say: "Are you tired?", tr: "Yoruldun mu?", pic: "😫", ok: ["Yes, I am.", "No, I'm not."], acc: TK_YESNO, bad: ["Yes, I can."], react: "Let's drink some water." },
      { say: "Here you are. Some water for you.", tr: "Al bakalım. Sana biraz su.", pic: "💧", ok: ["Thank you, Mert!", "Thanks!"], acc: TK_THANK, bad: ["Hello!"], react: "You're welcome!" },
      { say: "See you tomorrow at the park!", tr: "Yarın parkta görüşürüz!", pic: "👋", ok: ["See you, Mert!", "Bye!"], acc: TK_BYE, bad: ["Good morning!"] },
    ] },
  { id: "pets", title: "My Cat Pamuk", tr: "Evcil Hayvanlar", icon: "🐾", who: "zeynep", color: "#EE5253", units: ["pets", "animals"],
    turns: [
      { say: "Look! This is my cat. Her name is Pamuk. Do you have a pet?", tr: "Bak! Bu benim kedim. Adı Pamuk. Senin evcil hayvanın var mı?", pic: "🐱", ok: ["Yes, I have a dog.", "No, I don't."], acc: TK_YESNO.concat(["i have"]), bad: ["It is a cat."], react: "Nice!" },
      { say: "What animal is this?", tr: "Bu hangi hayvan?", pic: "🐶", ok: ["It's a dog.", "A dog."], acc: ["dog", "puppy"], bad: ["It's a cat."], react: "Yes! Woof woof!" },
      { say: "And what animal is this?", tr: "Peki bu hangi hayvan?", pic: "🐟", ok: ["It's a fish.", "A fish."], acc: ["fish"], bad: ["It's a bird."], react: "Right! Blub blub!" },
      { say: "What colour is Pamuk?", tr: "Pamuk ne renk?", pic: "🐱⚪", ok: ["She is white.", "It's white."], acc: ["white"], bad: ["She is black."], react: "Yes, white like snow!" },
      { say: "What does Pamuk like?", tr: "Pamuk neyi sever?", pic: "🐟🥛", ok: ["She likes fish.", "She likes milk."], acc: ["fish", "milk"], bad: ["She likes football."], react: "Yes! Yummy!" },
      { say: "Can a bird fly?", tr: "Bir kuş uçabilir mi?", pic: "🐦", ok: ["Yes, it can."], acc: ["yes", "yeah", "it can"], bad: ["No, it can't."], react: "Yes! Tweet tweet!" },
      { say: "Can a fish walk?", tr: "Bir balık yürüyebilir mi?", pic: "🐟", ok: ["No, it can't!"], acc: ["no", "can not", "cannot", "nope"], bad: ["Yes, it can."], react: "Ha ha! No, fish can swim." },
      { say: "Pamuk says meow! Bye bye!", tr: "Pamuk miyav diyor! Güle güle!", pic: "🐱", ok: ["Bye, Pamuk!", "Goodbye!"], acc: TK_BYE, bad: ["Hello!"] },
    ] },
  { id: "market", title: "At the Fruit Shop", tr: "Meyve Pazarı", icon: "🍎", who: "seller", color: "#5F27CD", units: ["fruit", "food", "numbers"],
    turns: [
      { say: "Hello! Welcome to my shop. What do you want?", tr: "Merhaba! Dükkanıma hoş geldin. Ne istersin?", pic: "🍎🍌🍊", ok: ["Apples, please.", "I want bananas, please."], acc: ["apple", "banana", "orange", "grape", "strawberr", "cherr", "lemon", "watermelon", "pear", "peach"], bad: ["I am fine."], react: "Good choice!" },
      { say: "How many do you want?", tr: "Kaç tane istersin?", pic: "🔢", ok: ["Three, please.", "Five, please."], acc: TK_NUMS, bad: ["Red, please."], react: "OK!" },
      { say: "Here you are. Do you want a banana too?", tr: "Buyur. Bir de muz ister misin?", pic: "🍌", ok: ["Yes, please!", "No, thank you."], acc: TK_YESNO.concat(["please", "thank"]), bad: ["Yes, I can."] },
      { say: "What colour is a lemon?", tr: "Limon ne renk?", pic: "🍋", ok: ["It's yellow."], acc: ["yellow"], bad: ["It's blue."], react: "Yes! Yellow and sour!" },
      { say: "Do you like strawberries?", tr: "Çilek sever misin?", pic: "🍓", ok: ["Yes, I do!", "No, I don't."], acc: TK_YESNO, bad: ["It's red."], react: "They are very sweet!" },
      { say: "That's ten lira, please.", tr: "On lira lütfen.", pic: "💰", ok: ["Here you are.", "Here you go."], acc: ["here"], bad: ["Good night."], react: "Thank you!" },
      { say: "Have a nice day!", tr: "İyi günler!", pic: "😊", ok: ["Thank you! Goodbye!", "You too! Bye!"], acc: TK_THANK.concat(TK_BYE, ["you too"]), bad: ["How old are you?"] },
    ] },
  { id: "zoo", title: "A Day at the Zoo", tr: "Hayvanat Bahçesi", icon: "🦁", who: "grandpa", color: "#F368E0", units: ["animals"],
    turns: [
      { say: "We are at the zoo! What animal is this?", tr: "Hayvanat bahçesindeyiz! Bu hangi hayvan?", pic: "🦁", ok: ["It's a lion.", "A lion!"], acc: ["lion"], bad: ["It's a cat."], react: "Yes! Roar!" },
      { say: "Is the elephant big or small?", tr: "Fil büyük mü küçük mü?", pic: "🐘", ok: ["It's big!", "Very big!"], acc: ["big", "huge"], bad: ["It's small."], react: "Yes, very very big!" },
      { say: "What does the monkey eat?", tr: "Maymun ne yer?", pic: "🐒", ok: ["It eats bananas.", "Bananas!"], acc: ["banana"], bad: ["It eats pizza."], react: "Right!" },
      { say: "Can a snake jump?", tr: "Yılan zıplayabilir mi?", pic: "🐍", ok: ["No, it can't."], acc: ["no", "can not", "cannot", "nope"], bad: ["Yes, it can."], react: "Ha ha, no!" },
      { say: "How many ducks can you see?", tr: "Kaç ördek görüyorsun?", pic: "🦆🦆🦆", ok: ["I can see three ducks.", "Three!"], acc: ["three"], bad: ["Two."], react: "Yes! One, two, three!" },
      { say: "What's your favourite animal?", tr: "En sevdiğin hayvan hangisi?", pic: "🐯🐻🐸", ok: ["My favourite animal is the tiger.", "I like monkeys."], acc: ["lion", "elephant", "monkey", "tiger", "bear", "horse", "cow", "duck", "frog", "snake", "cat", "dog", "bird", "rabbit", "giraffe", "zebra", "penguin", "fish"], bad: ["I like blue."], react: "Me too!" },
      { say: "Are you hungry?", tr: "Acıktın mı?", pic: "😋", ok: ["Yes, I am.", "No, I'm not."], acc: TK_YESNO, bad: ["Yes, I do."] },
      { say: "Let's eat ice cream! Chocolate or strawberry?", tr: "Hadi dondurma yiyelim! Çikolatalı mı çilekli mi?", pic: "🍦", ok: ["Chocolate, please!", "Strawberry, please!"], acc: ["chocolate", "strawberr", "vanilla", "lemon"], bad: ["A lion, please."], react: "Here you are!" },
    ] },
  { id: "weather", title: "What's the Weather Like?", tr: "Hava Nasıl?", icon: "🌦️", who: "mom", color: "#2E86DE", units: ["weather", "clothes"],
    turns: [
      { say: "Good morning! Look outside. What's the weather like?", tr: "Günaydın! Dışarı bak. Hava nasıl?", pic: "🌧️", ok: ["It's rainy."], acc: ["rain"], bad: ["It's sunny."], react: "Yes, it's raining." },
      { say: "Is it cold or hot?", tr: "Hava soğuk mu sıcak mı?", pic: "🥶", ok: ["It's cold."], acc: ["cold"], bad: ["It's hot."], react: "Brr! Yes, it's cold." },
      { say: "What do you wear when it's cold?", tr: "Hava soğukken ne giyersin?", pic: "🧥🧣", ok: ["I wear my coat.", "My coat and my hat."], acc: ["coat", "hat", "scarf", "glove", "boot", "sock", "jacket", "sweater"], bad: ["I wear my sunglasses."], react: "Good idea!" },
      { say: "Where is your umbrella?", tr: "Şemsiyen nerede?", pic: "☂️", ok: ["It's in my bag.", "It's here!"], acc: ["here", "bag", "in the", "on the", "under the"], bad: ["It's blue."], react: "OK, take it with you." },
      { say: "Now look! The sun is out! What can you see in the sky?", tr: "Şimdi bak! Güneş çıktı! Gökyüzünde ne görüyorsun?", pic: "🌈", ok: ["I can see a rainbow!", "A rainbow!"], acc: ["rainbow"], bad: ["I can see a cat."], react: "How beautiful!" },
      { say: "How many colours does a rainbow have?", tr: "Gökkuşağının kaç rengi var?", pic: "🌈", ok: ["Seven!"], acc: ["seven"], bad: ["Two."], react: "Yes! Seven colours!" },
      { say: "Have a nice day at school!", tr: "Okulda iyi günler!", pic: "🏫", ok: ["Thank you, Mom! Bye!", "Bye, Mom!"], acc: TK_THANK.concat(TK_BYE), bad: ["Good night!"] },
    ] },
  { id: "feel", title: "How Do You Feel?", tr: "Nasıl Hissediyorsun?", icon: "😊", who: "ece", color: "#FF6B6B", units: ["feelings", "house"],
    turns: [
      { say: "Hi! How do you feel today?", tr: "Selam! Bugün nasıl hissediyorsun?", pic: "😊😢😠", ok: ["I'm happy!", "I'm tired."], acc: ["happy", "sad", "tired", "sleepy", "angry", "scared", "hungry", "fine", "good", "great", "ok", "okay"], bad: ["I'm eight."], react: "I see!" },
      { say: "Look at me. How do I feel?", tr: "Bana bak. Nasıl hissediyorum?", pic: "😢", ok: ["You are sad."], acc: ["sad", "cry"], bad: ["You are happy."], react: "Yes, I'm sad." },
      { say: "I'm sad because I can't find my teddy bear. Can you help me?", tr: "Üzgünüm çünkü oyuncak ayımı bulamıyorum. Bana yardım eder misin?", pic: "🧸❓", ok: ["Yes, of course!", "Yes, I can."], acc: ["yes", "yeah", "of course", "ok", "okay", "sure", "help"], bad: ["No, it isn't."], react: "Thank you!" },
      { say: "Is it under the bed?", tr: "Yatağın altında mı?", pic: "🛏️🧸", ok: ["Yes, it is! Look!", "Yes! Here it is!"], acc: ["yes", "look", "here"], bad: ["It's a bed."], react: "My teddy bear! Hooray!" },
      { say: "Now how do I feel?", tr: "Şimdi nasıl hissediyorum?", pic: "😊", ok: ["You are happy!"], acc: ["happy", "glad"], bad: ["You are angry."], react: "Yes! I'm very happy!" },
      { say: "When do you feel scared?", tr: "Ne zaman korkarsın?", pic: "😨", ok: ["When it is dark.", "When I see a snake."], acc: ["when", "dark", "snake", "spider", "dog", "monster", "night", "thunder"], bad: ["I like apples."], react: "Me too! But I am brave now." },
      { say: "You are a good friend. Bye!", tr: "Sen iyi bir arkadaşsın. Hoşça kal!", pic: "❤️", ok: ["Bye, Ece!", "See you!"], acc: TK_BYE, bad: ["Good morning!"] },
    ] },
  { id: "party", title: "The Birthday Party", tr: "Doğum Günü Partisi", icon: "🎂", who: "ali", color: "#FF9FF3", units: ["toys", "family", "food"],
    turns: [
      { say: "Hi, {name}! Welcome to my birthday party!", tr: "Selam {name}! Doğum günü partime hoş geldin!", pic: "🎉", ok: ["Happy birthday, Ali!", "Thank you! Happy birthday!"], acc: ["birthday"], bad: ["Good night, Ali!"], react: "Thank you!" },
      { say: "I'm eight today! How old are you?", tr: "Bugün sekiz yaşındayım! Sen kaç yaşındasın?", pic: "🎂", ok: ["I am seven.", "I am eight too!"], acc: ["six", "seven", "eight", "nine", "ten", "years old"], bad: ["It's a cake."] },
      { say: "This is my present. It's a robot! Do you like robots?", tr: "Bu benim hediyem. Bir robot! Robotları sever misin?", pic: "🎁🤖", ok: ["Yes, I do!", "No, I don't."], acc: TK_YESNO, bad: ["It is blue."], react: "It can walk and talk!" },
      { say: "What's your favourite toy?", tr: "En sevdiğin oyuncak ne?", pic: "🧸🪁🚗", ok: ["My favourite toy is my kite.", "I like my teddy bear."], acc: ["doll", "car", "kite", "teddy", "robot", "ball", "train", "balloon", "drum", "lego", "bike"], bad: ["I like soup."], react: "Nice!" },
      { say: "Do you want some cake?", tr: "Biraz pasta ister misin?", pic: "🎂", ok: ["Yes, please!", "No, thank you."], acc: TK_YESNO.concat(["please", "thank"]), bad: ["Yes, I can."] },
      { say: "Chocolate cake or strawberry cake?", tr: "Çikolatalı pasta mı çilekli pasta mı?", pic: "🍫🍓", ok: ["Chocolate, please!", "Strawberry, please!"], acc: ["chocolate", "strawberr"], bad: ["Blue, please!"], react: "Here you are!" },
      { say: "Let's sing! Happy birthday to me!", tr: "Hadi şarkı söyleyelim! Bana mutlu yıllar!", pic: "🎶", ok: ["Happy birthday to you!"], acc: ["birthday", "to you"], bad: ["Goodbye!"], react: "Thank you, {name}!" },
      { say: "Thank you for coming!", tr: "Geldiğin için teşekkürler!", pic: "🎈", ok: ["Thank you! Bye, Ali!", "Bye! See you!"], acc: TK_THANK.concat(TK_BYE), bad: ["I am a cake."] },
    ] },
  { id: "trip", title: "Going to Grandma's", tr: "Büyükanneye Yolculuk", icon: "🚗", who: "dad", color: "#00D2D3", units: ["transport", "family"],
    turns: [
      { say: "We are going to Grandma's house! By car or by bus?", tr: "Büyükannenin evine gidiyoruz! Arabayla mı otobüsle mi?", pic: "🚗🚌", ok: ["By car!", "By bus!"], acc: ["car", "bus"], bad: ["I am fine."], react: "OK, let's go!" },
      { say: "Look! What's that in the sky?", tr: "Bak! Gökyüzündeki ne?", pic: "✈️", ok: ["It's a plane!", "A plane!"], acc: ["plane", "airplane", "aeroplane"], bad: ["It's a ship."], react: "Yes! It's very fast." },
      { say: "And what's that on the sea?", tr: "Peki denizdeki ne?", pic: "🚢", ok: ["It's a ship!", "A boat!"], acc: ["ship", "boat"], bad: ["It's a train."], react: "Right!" },
      { say: "Are you hungry?", tr: "Acıktın mı?", pic: "😋", ok: ["Yes, I am.", "No, I'm not."], acc: TK_YESNO, bad: ["Yes, I do."] },
      { say: "Do you want a sandwich or an apple?", tr: "Sandviç mi istersin elma mı?", pic: "🥪🍎", ok: ["A sandwich, please.", "An apple, please."], acc: ["sandwich", "apple"], bad: ["A plane, please."], react: "Here you are." },
      { say: "We are here! Who is that at the door?", tr: "Geldik! Kapıdaki kim?", pic: "🏡👵", ok: ["It's Grandma!"], acc: ["grandma", "granny", "grandmother", "nana"], bad: ["It's a teacher."], react: "Yes!" },
      { say: "Say hello to Grandma!", tr: "Büyükanneye merhaba de!", pic: "👵", ok: ["Hello, Grandma!", "Hi, Grandma! How are you?"], acc: ["hello", "hi", "hey"], bad: ["Goodbye, Grandma!"], react: "Hello, my dear! Come in!" },
    ] },
];

// ---------- Konuşma tanıma (Android: yerel köprü, iPad/tarayıcı: Web Speech) ----------
const SR_WEB = window.SpeechRecognition || window.webkitSpeechRecognition;
let srWeb = null;
function sttSupported() {
  try { if (window.AndroidTTS && AndroidTTS.sttAvailable) return !!AndroidTTS.sttAvailable(); } catch (e) {}
  return !!SR_WEB;
}
function sttListen(onResult, onError, onState) {
  stopSpeak();
  window.__sttResult = r => { window.__sttResult = null; onResult(r || []); };
  window.__sttError = c => { window.__sttResult = null; onError(String(c)); };
  window.__sttState = s => onState && onState(s);
  if (window.AndroidTTS && AndroidTTS.listen) { AndroidTTS.listen("en-US"); return; }
  if (!SR_WEB) { onError("unavailable"); return; }
  srWeb = new SR_WEB();
  srWeb.lang = "en-US"; srWeb.maxAlternatives = 5; srWeb.interimResults = false; srWeb.continuous = false;
  let got = false;
  srWeb.onstart = () => onState && onState("listening");
  srWeb.onresult = e => { got = true; const r = []; for (let i = 0; i < e.results[0].length; i++) r.push(e.results[0][i].transcript); window.__sttResult && window.__sttResult(r); };
  srWeb.onerror = e => { got = true; window.__sttError && window.__sttError(e.error === "not-allowed" || e.error === "audio-capture" ? "permission" : e.error === "service-not-allowed" ? "unavailable" : e.error === "no-speech" ? "6" : e.error); };
  srWeb.onend = () => { if (!got && window.__sttError) window.__sttError("7"); };
  try { srWeb.start(); } catch (e) { onError("busy"); }
}
function sttStop() {
  window.__sttResult = null; window.__sttError = null; window.__sttState = null;
  try { if (window.AndroidTTS && AndroidTTS.stopListen) AndroidTTS.stopListen(); } catch (e) {}
  try { if (srWeb) srWeb.abort(); } catch (e) {}
}

// ---------- Cevap eşleştirme ----------
const TK_DIGITS = { 0: "zero", 1: "one", 2: "two", 3: "three", 4: "four", 5: "five", 6: "six", 7: "seven", 8: "eight", 9: "nine", 10: "ten", 11: "eleven", 12: "twelve" };
function tkNorm(s) {
  s = " " + String(s).toLowerCase().replace(/[’`]/g, "'") + " ";
  s = s.replace(/\b(\d+)\b/g, (m, d) => TK_DIGITS[+d] || d)
    .replace(/\bi'm\b/g, "i am").replace(/\b(it|what|that|he|she|there|here)'s\b/g, "$1 is").replace(/\b(you|we|they)'re\b/g, "$1 are")
    .replace(/\bcan't\b|\bcannot\b/g, "can not").replace(/\bdon't\b/g, "do not").replace(/\bisn't\b/g, "is not").replace(/\blet's\b/g, "let us")
    .replace(/'/g, " ").replace(/[^a-z ]/g, " ").replace(/\s+/g, " ");
  return s.trim();
}
function tkFill(s) { return String(s).replace(/\{name\}/g, (tk && tk.name) || state.kidName || "Deniz"); }
const TK_STOP = new Set(["i", "am", "is", "are", "it", "a", "an", "the", "my", "you", "your", "do", "please", "too", "very", "and", "to", "s", "m"]);
function tkContent(s) { const t = tkNorm(s).split(" ").filter(Boolean); const c = t.filter(w => !TK_STOP.has(w)); return c.length ? c : t; }
function tkHas(hn, toks, need) { return toks.length && toks.filter(t => hn.includes(" " + t + " ")).length / toks.length >= need; }
function tkMatch(heard, turn) {
  for (const h of heard) {
    const hn = " " + tkNorm(h) + " ";
    if (!hn.trim()) continue;
    // uymayan cevabın anlamlı kelimeleri varsa kabul etme
    if (turn.bad.some(b => tkHas(hn, tkContent(b), 1))) continue;
    const accs = (turn.acc || []).map(tkNorm);
    if (accs.some(a => a && new RegExp("\\b" + a.replace(/ /g, "\\s")).test(hn))) return h;
    for (const o of turn.ok) {
      const c = tkContent(o.replace(/\{name\}/g, ""));
      if (tkHas(hn, c, c.length > 3 ? 0.75 : 1)) return h;
    }
  }
  return null;
}
function tkCaptureName(h) {
  const m = tkNorm(h).match(/(?:my name is|name is|i am|call me)\s+([a-z]+)/);
  if (m && !["fine", "happy", "good", "ok", "okay", "seven", "eight", "six", "nine", "ten", "a"].includes(m[1])) return m[1][0].toUpperCase() + m[1].slice(1);
  return null;
}

// ---------- Ekranlar ----------
let tk = null;
function talkStars(id) { return (state.talks || {})[id] || 0; }
function talkCard(t) {
  const st = talkStars(t.id), c = CAST[t.who];
  return `<button class="unit cartoon-card" style="--c:${t.color}" onclick="go('talk',{tid:'${t.id}'})">
    ${st ? `<span class="done">${"⭐".repeat(st)}</span>` : ""}
    <div class="thumb">${t.icon}<span class="play">🗣️</span></div>
    <div class="t">${esc(t.title)}</div>
    <div class="s">${esc(t.tr)}</div>
    <div class="st">${c.emoji} ${esc(c.tr || c.name)} · ${t.turns.length} soru</div>
  </button>`;
}
function renderTalks() {
  $app.innerHTML = topbar("🗣️ Konuşalım", "Karşılıklı konuşma") +
    `<div class="hero"><div class="big">🗣️</div><div><h2>Haydi konuşalım!</h2>
      <p>Arkadaşın sana İngilizce soru soracak. ${sttSupported() ? "🎤 Mikrofona söyleyerek" : "Seçerek"} cevap ver!</p></div></div>
    <div class="panel tk-namebox"><label>🙋 Adın ne? <small>(Konuşmalarda sana adınla seslenilir)</small></label>
      <div class="row" style="margin:8px 0 0"><input id="kidname" maxlength="16" placeholder="Örn: Deniz" value="${esc(state.kidName || "")}">
      <button class="btn green" onclick="state.kidName=document.getElementById('kidname').value.trim();save();toast('Merhaba ' + (state.kidName||'') + '! 👋')">Kaydet</button></div></div>
    <div class="grid">${TALKS.map(talkCard).join("")}</div>`;
}

function renderTalk() {
  const t = TALKS.find(x => x.id === route.tid);
  const c = CAST[t.who];
  if (!tk || tk.id !== t.id || route.fresh !== false) {
    tk = { id: t.id, t, i: 0, scores: [], spokenN: 0, tries: 0, busy: true, token: (tk ? tk.token + 1 : 1), name: state.kidName || "", phrases: [] };
    route.fresh = false;
  }
  const mic = sttSupported();
  $app.innerHTML = topbar(`${t.icon} ${esc(t.title)}`, esc(t.tr)) +
    `<div class="progress"><i id="tkprog" style="width:0%"></i></div>
    <div class="tk-stage" style="--c:${t.color}">
      <div class="tk-chr" id="tkchr"><div class="tk-face">${c.emoji}</div><b>${esc(c.name)}</b></div>
      <div class="tk-pic" id="tkpic"></div>
      <div class="tk-chr me"><div class="tk-face">🧒</div><b>${esc(state.kidName || "Sen")}</b></div>
    </div>
    <div class="tk-log" id="tklog"></div>
    <div class="tk-ans" id="tkans">
      <div class="tk-wait">🎧 Dinle...</div>
    </div>
    ${mic ? "" : `<p class="hint" style="text-align:center">🎤 Bu cihazda konuşma tanıma yok, cevabı seçerek ver. Yine de cevabı yüksek sesle söylemeyi unutma!</p>`}`;
  tkTurn();
}
function tkSay(text, pitch, fn) {
  const tok = tk.token; let done = false;
  const once = () => { if (done || !tk || tk.token !== tok) return; done = true; fn && fn(); };
  speak(text, state.rate, once, "en-US", pitch);
  setTimeout(once, 1800 + text.split(" ").length * 600 / state.rate);
}
function tkBubble(side, html, cls) {
  const log = document.getElementById("tklog"); if (!log) return;
  const d = document.createElement("div");
  d.className = `bub ${side} ${cls || ""}`; d.innerHTML = html;
  log.appendChild(d);
  d.scrollIntoView({ behavior: "smooth", block: "nearest" });
  return d;
}
function tkPartnerBubble(en, tr) {
  const c = CAST[tk.t.who];
  const b = tkBubble("l", `<span class="who">${c.emoji}</span><div><p>${esc(en)}</p>${tr ? `<p class="tr" hidden>🇹🇷 ${esc(tr)}</p>` : ""}
    <div class="bub-tools"><button onclick="speak('${jsq(en)}', state.rate, null, 'en-US', ${c.pitch})">🔊</button>${tr ? `<button onclick="this.closest('.bub').querySelector('.tr').hidden=false;this.remove()">🇹🇷 Türkçesi</button>` : ""}</div></div>`);
  const chr = document.getElementById("tkchr");
  if (chr) { chr.classList.remove("talking"); void chr.offsetWidth; chr.classList.add("talking"); }
  return b;
}
function tkTurn() {
  const t = tk.t;
  const pg = document.getElementById("tkprog"); if (pg) pg.style.width = (tk.i / t.turns.length * 100) + "%";
  if (tk.i >= t.turns.length) { tkEnd(); return; }
  const turn = t.turns[tk.i], c = CAST[t.who];
  tk.tries = 0; tk.busy = true;
  const pic = document.getElementById("tkpic");
  if (pic) { pic.textContent = turn.pic || ""; pic.classList.remove("a-pop"); void pic.offsetWidth; pic.classList.add("a-pop"); }
  const en = tkFill(turn.say);
  tkPartnerBubble(en, tkFill(turn.tr));
  document.getElementById("tkans").innerHTML = `<div class="tk-wait">🎧 ${esc(c.name)} konuşuyor...</div>`;
  tkSay(en, c.pitch, tkShowAnswers);
}
function tkShowAnswers() {
  const turn = tk.t.turns[tk.i];
  tk.busy = false;
  if (!tk.opts) tk.opts = {};
  const opts = tk.opts[tk.i] || (tk.opts[tk.i] = shuffle([...turn.ok.slice(0, 2).map(o => ({ s: o, ok: true })), { s: turn.bad[0], ok: false }]));
  const mic = sttSupported();
  document.getElementById("tkans").innerHTML = `
    <div class="tk-turn">Sıra sende! ${mic ? "🎤 Söyle ya da seç" : "👇 Seç ve yüksek sesle söyle"}</div>
    ${mic ? `<button class="tk-mic" id="tkmic" onclick="tkMic()"><span>🎤</span><b>Konuşarak cevap ver</b></button><div class="tk-heard" id="tkheard"></div>` : ""}
    <div class="tk-opts">${opts.map((o, k) => `<div class="tk-opt" data-k="${k}">
      <button class="tk-hear" onclick="speak('${jsq(tkFill(o.s))}', state.rate, null, 'en-US', 1.35)" aria-label="Dinle">🔊</button>
      <button class="tk-pick" onclick="tkPick(${k})">${esc(tkFill(o.s))}</button></div>`).join("")}</div>`;
}
window.tkPick = function (k) {
  if (!tk || tk.busy) return;
  const o = tk.opts[tk.i][k];
  const row = document.querySelector(`.tk-opt[data-k="${k}"]`);
  if (!o.ok) {
    tk.tries++; beep(false);
    if (row) { row.classList.remove("wrong"); void row.offsetWidth; row.classList.add("wrong", "used"); }
    const turn = tk.t.turns[tk.i];
    toast(`Bu cevap uymadı 🤔<br><small>Soru: ${esc(tkFill(turn.tr))}</small>`, 1800);
    const tr = document.querySelector("#tklog .bub.l:last-child .tr"); if (tr) tr.hidden = false;
    return;
  }
  if (row) row.classList.add("right");
  tkAnswered(tkFill(o.s), false);
};
window.tkMic = function () {
  if (!tk || tk.busy) return;
  const btn = document.getElementById("tkmic"), heard = document.getElementById("tkheard");
  const tok = tk.token;
  btn.classList.add("on"); btn.querySelector("b").textContent = "Hazırlanıyor...";
  sttListen(res => {
    if (!tk || tk.token !== tok) return;
    btn.classList.remove("on"); btn.querySelector("b").textContent = "Konuşarak cevap ver";
    const turn = tk.t.turns[tk.i];
    const m = tkMatch(res, turn);
    if (m) {
      if (/\{name\}/.test(turn.ok.join(" "))) { const n = tkCaptureName(m); if (n && !tk.name) tk.name = n; }
      tk.spokenN++;
      state.spoken = (state.spoken || 0) + 1; save();
      tkAnswered(m.charAt(0).toUpperCase() + m.slice(1), true);
    } else {
      tk.tries++; beep(false);
      heard.innerHTML = res.length ? `Duyduğum: <i>"${esc(res[0])}"</i><br>Tam anlayamadım 🤔 Tekrar söyle ya da aşağıdan seç.` : "Seni duyamadım 🙉 Tekrar dene.";
    }
  }, code => {
    if (!tk || tk.token !== tok) return;
    btn.classList.remove("on"); btn.querySelector("b").textContent = "Konuşarak cevap ver";
    const msg = code === "permission" ? "Mikrofon izni verilmedi. Telefon ayarlarından izin verebilir ya da seçerek devam edebilirsin."
      : code === "unavailable" ? "Bu cihazda konuşma tanıma yok. Seçerek devam et."
      : (code === "6" || code === "7") ? "Seni duyamadım 🙉 Mikrofona yakın konuş ve tekrar dene."
      : "Bir sorun oldu, tekrar dene ya da seçerek cevap ver.";
    heard.innerHTML = msg;
  }, s => {
    if (!tk || tk.token !== tok) return;
    btn.querySelector("b").textContent = s === "listening" ? "Dinliyorum... konuş! 👂" : "Düşünüyorum... 🤔";
  });
};
function tkAnswered(text, spoken) {
  tk.busy = true; sttStop();
  const turn = tk.t.turns[tk.i];
  tk.scores.push(spoken ? (tk.tries === 0 ? 3 : 2) : (tk.tries === 0 ? 2 : 1));
  tk.phrases.push(tkFill(turn.ok[0]));
  tkBubble("r", `<div><p>${esc(text)}</p></div><span class="who">🧒</span>`, spoken ? "spoken" : "");
  beep(true);
  toast(spoken ? `🎤 ${praise()}` : praise(), 900);
  document.getElementById("tkans").innerHTML = `<div class="tk-wait">${spoken ? "🌟 Harika söyledin!" : "👍 Güzel!"}</div>`;
  const next = () => {
    if (turn.react) {
      const c = CAST[tk.t.who], r = tkFill(turn.react);
      tkPartnerBubble(r, "");
      tkSay(r, c.pitch, () => { tk.i++; tkTurn(); });
    } else { tk.i++; setTimeout(() => tk && tkTurn(), 500); }
  };
  if (spoken) setTimeout(next, 600);
  else tkSay(text, 1.35, next); // seçtiği cevabı çocuk sesiyle örnek olarak okur
}
function tkEnd() {
  const avg = tk.scores.reduce((a, b) => a + b, 0) / tk.scores.length;
  const stars = avg >= 2.5 ? 3 : avg >= 1.7 ? 2 : 1;
  state.talks = state.talks || {};
  state.talks[tk.id] = Math.max(state.talks[tk.id] || 0, stars);
  const st = stats(), fresh = [];
  BADGES.forEach(b => { if (!state.badges.includes(b.id) && b.test(st)) { state.badges.push(b.id); fresh.push(b); } });
  save();
  const t = tk.t, i = TALKS.indexOf(t), nextT = TALKS[i + 1];
  document.getElementById("tkans").innerHTML = `<div class="panel result" style="margin:0">
      <div style="font-size:70px">${stars === 3 ? "🏆" : stars === 2 ? "🎉" : "👍"}</div>
      <h2 style="margin:4px 0">${stars === 3 ? "Süper konuştun!" : stars === 2 ? "Çok iyi!" : "Aferin, devam et!"}</h2>
      <div class="stars-big">${[0, 1, 2].map(k => `<span>${k < stars ? "⭐" : "☆"}</span>`).join("")}</div>
      <p class="hint">${tk.spokenN ? `🎤 ${tk.spokenN} cevabı konuşarak verdin!` : "Bir dahaki sefere 🎤 ile söylemeyi dene, 3 yıldız kazan!"}</p>
      ${fresh.map(b => `<div class="badge" style="max-width:260px;margin:10px auto"><div class="i">${b.icon}</div><b>Yeni rozet: ${b.name}</b><span>${b.desc}</span></div>`).join("")}
      <h3 style="margin:14px 0 6px">📝 Bu konuşmada öğrendiklerin</h3>
      <div class="tk-phr">${tk.phrases.map(p => `<button onclick="speak('${jsq(p)}')">🔊 ${esc(p)}</button>`).join("")}</div>
      <div class="row">
        <button class="btn light" onclick="go('talk',{tid:'${t.id}'},true)">🔁 Tekrar konuş</button>
        ${nextT ? `<button class="btn green" onclick="go('talk',{tid:'${nextT.id}'},true)">${nextT.icon} Sonraki konuşma</button>` : ""}
        <button class="btn orange" onclick="history_=[];go('home',{},true)">🏠 Ana sayfa</button>
      </div></div>`;
  document.getElementById("tkans").scrollIntoView({ behavior: "smooth" });
  confetti();
}
