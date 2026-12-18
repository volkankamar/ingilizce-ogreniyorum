// İçerik: MEB 2. sınıf İngilizce üniteleri + müfredat dışı ekstra konular.
// Her kelime: [ingilizce, türkçe, emoji]

const UNITS = [
  // ---------- MEB 2. SINIF MÜFREDATI ----------
  { id: "words", title: "Words", tr: "Kelimeler", icon: "👋", color: "#FF6B6B", meb: true,
    words: [["hello","merhaba","👋"],["goodbye","hoşça kal","🙋"],["ball","top","⚽"],["cake","pasta","🎂"],
            ["pizza","pizza","🍕"],["taxi","taksi","🚕"],["television","televizyon","📺"],["chocolate","çikolata","🍫"]],
    story: { title: "Ali Likes Pizza", pic: "🍕",
      text: ["Hello!", "I am Ali.", "I like pizza.", "I like cake too.", "I have a ball.", "Let's play football!", "Goodbye!"],
      q: "Ali neyi seviyor?", options: [["pizza","🍕"],["taxi","🚕"],["television","📺"]], answer: 0 } },

  { id: "friends", title: "Friends", tr: "Arkadaşlar", icon: "🧑‍🤝‍🧑", color: "#FF9F43", meb: true,
    words: [["friend","arkadaş","🧑‍🤝‍🧑"],["boy","erkek çocuk","👦"],["girl","kız çocuk","👧"],["name","isim","📛"],
            ["teacher","öğretmen","🧑‍🏫"],["baby","bebek","👶"],["man","adam","👨"],["woman","kadın","👩"]],
    story: { title: "Elif and Can", pic: "🧑‍🤝‍🧑", names: { "Can": "Can (isim)" },
      text: ["This is Elif.", "She is a girl.", "This is Can.", "He is a boy.", "They are friends.", "Elif says, \"Hello, Can! How are you?\"", "Can says, \"I am fine, thank you!\""],
      q: "Elif ve Can ne oluyor?", options: [["friends","🧑‍🤝‍🧑"],["teachers","🧑‍🏫"],["babies","👶"]], answer: 0 } },

  { id: "classroom", title: "In the Classroom", tr: "Sınıfta", icon: "🎒", color: "#FECA57", meb: true,
    words: [["book","kitap","📕"],["pencil","kurşun kalem","✏️"],["pen","tükenmez kalem","🖊️"],["bag","çanta","🎒"],
            ["chair","sandalye","🪑"],["ruler","cetvel","📏"],["door","kapı","🚪"],["window","pencere","🪟"],["scissors","makas","✂️"],["crayon","pastel boya","🖍️"]],
    story: { title: "My School Bag", pic: "🎒",
      text: ["Look at my bag.", "It is red.", "In my bag, I have a book and a pencil.", "I have a ruler too.", "I sit on my chair.", "My teacher says, \"Open the window, please.\"", "I open the window."],
      q: "Çantam ne renk?", options: [["red","🔴"],["blue","🔵"],["green","🟢"]], answer: 0 } },

  { id: "numbers", title: "Numbers", tr: "Sayılar", icon: "🔢", color: "#1DD1A1", meb: true,
    words: [["one","bir","1️⃣"],["two","iki","2️⃣"],["three","üç","3️⃣"],["four","dört","4️⃣"],["five","beş","5️⃣"],
            ["six","altı","6️⃣"],["seven","yedi","7️⃣"],["eight","sekiz","8️⃣"],["nine","dokuz","9️⃣"],["ten","on","🔟"]],
    story: { title: "Let's Count!", pic: "🔢",
      text: ["I have one cat.", "I have two dogs.", "I see three birds.", "I count: one, two, three, four, five!", "My brother has ten balls.", "Wow!"],
      q: "Kaç köpeğim var?", options: [["two","2️⃣"],["three","3️⃣"],["one","1️⃣"]], answer: 0 } },

  { id: "colors", title: "Colors", tr: "Renkler", icon: "🎨", color: "#54A0FF", meb: true,
    words: [["red","kırmızı","🔴"],["blue","mavi","🔵"],["green","yeşil","🟢"],["yellow","sarı","🟡"],["orange","turuncu","🟠"],
            ["purple","mor","🟣"],["black","siyah","⚫"],["white","beyaz","⚪"],["brown","kahverengi","🟤"],["pink","pembe","🌸"]],
    story: { title: "I Love Colors", pic: "🌈",
      text: ["The sun is yellow.", "The sky is blue.", "The grass is green.", "My apple is red.", "Mix red and yellow.", "It is orange!", "I love colors."],
      q: "Gökyüzü ne renk?", options: [["blue","🔵"],["green","🟢"],["yellow","🟡"]], answer: 0 } },

  { id: "playground", title: "At the Playground", tr: "Oyun Parkında", icon: "🛝", color: "#5F27CD", meb: true,
    words: [["run","koşmak","🏃"],["jump","zıplamak","🤸"],["swim","yüzmek","🏊"],["dance","dans etmek","💃"],["climb","tırmanmak","🧗"],
            ["ride","sürmek","🚲"],["sing","şarkı söylemek","🎤"],["draw","resim çizmek","🎨"],["read","okumak","📖"],["walk","yürümek","🚶"]],
    story: { title: "At the Playground", pic: "🛝",
      text: ["We are at the playground.", "Mert can run fast.", "Zeynep can jump high.", "I can climb.", "Can you swim?", "No, I can't.", "But I can dance!", "Let's play!"],
      q: "Zeynep ne yapabiliyor?", options: [["jump","🤸"],["swim","🏊"],["sing","🎤"]], answer: 0 } },

  { id: "body", title: "Body Parts", tr: "Vücudumuz", icon: "🧍", color: "#EE5253", meb: true,
    words: [["head","baş","👤"],["eye","göz","👁️"],["ear","kulak","👂"],["nose","burun","👃"],["mouth","ağız","👄"],
            ["hand","el","✋"],["arm","kol","💪"],["leg","bacak","🦵"],["foot","ayak","🦶"],["hair","saç","💇"]],
    story: { title: "My Robot", pic: "🤖",
      text: ["This is my robot.", "It has one head.", "It has two eyes and two ears.", "It has one nose and one mouth.", "It has two arms and two legs.", "Touch your nose!"],
      q: "Robotun kaç gözü var?", options: [["two","2️⃣"],["one","1️⃣"],["three","3️⃣"]], answer: 0 } },

  { id: "pets", title: "Pets", tr: "Evcil Hayvanlar", icon: "🐶", color: "#10AC84", meb: true,
    words: [["cat","kedi","🐱"],["dog","köpek","🐶"],["fish","balık","🐟"],["bird","kuş","🐦"],["rabbit","tavşan","🐰"],
            ["turtle","kaplumbağa","🐢"],["hamster","hamster","🐹"],["parrot","papağan","🦜"]],
    story: { title: "My Cat Pamuk", pic: "🐱",
      text: ["I have a pet.", "It is a cat.", "Its name is Pamuk.", "It is white and small.", "Pamuk likes fish.", "My friend has a dog.", "The dog is big and brown."],
      q: "Pamuk ne?", options: [["cat","🐱"],["dog","🐶"],["bird","🐦"]], answer: 0 } },

  { id: "fruit", title: "Fruit", tr: "Meyveler", icon: "🍎", color: "#FF6B81", meb: true,
    words: [["apple","elma","🍎"],["banana","muz","🍌"],["orange","portakal","🍊"],["grapes","üzüm","🍇"],["strawberry","çilek","🍓"],
            ["cherry","kiraz","🍒"],["lemon","limon","🍋"],["watermelon","karpuz","🍉"],["pear","armut","🍐"],["peach","şeftali","🍑"]],
    story: { title: "Yummy Fruit", pic: "🍓",
      text: ["I am hungry.", "I want an apple.", "Mom gives me a banana.", "Yummy!", "My sister likes strawberries.", "My brother likes grapes.", "Fruit is good for you."],
      q: "Kız kardeşim neyi seviyor?", options: [["strawberries","🍓"],["grapes","🍇"],["bananas","🍌"]], answer: 0 } },

  { id: "animals", title: "Animals", tr: "Hayvanlar", icon: "🦁", color: "#F79F1F", meb: true,
    words: [["lion","aslan","🦁"],["elephant","fil","🐘"],["monkey","maymun","🐒"],["tiger","kaplan","🐯"],["bear","ayı","🐻"],
            ["horse","at","🐴"],["cow","inek","🐄"],["duck","ördek","🦆"],["frog","kurbağa","🐸"],["snake","yılan","🐍"]],
    story: { title: "At the Zoo", pic: "🦁",
      text: ["We are at the zoo.", "Look! A lion.", "It says roar!", "The elephant is very big.", "The monkey is funny.", "It eats a banana.", "I like the zoo!"],
      q: "Maymun ne yiyor?", options: [["banana","🍌"],["apple","🍎"],["cake","🎂"]], answer: 0 } },

  // ---------- EKSTRA (MÜFREDAT DIŞI) ----------
  { id: "family", title: "My Family", tr: "Ailem", icon: "👨‍👩‍👧", color: "#A55EEA", meb: false,
    words: [["mother","anne","👩"],["father","baba","👨"],["sister","kız kardeş","👧"],["brother","erkek kardeş","👦"],
            ["grandma","büyükanne","👵"],["grandpa","büyükbaba","👴"],["family","aile","👨‍👩‍👧"],["home","ev, yuva","🏡"]],
    story: { title: "My Family", pic: "👨‍👩‍👧",
      text: ["This is my family.", "This is my mother.", "She is a doctor.", "This is my father.", "He is tall.", "I have a sister and a brother.", "My grandma makes a cake.", "I love my family."],
      q: "Büyükanne ne yapıyor?", options: [["a cake","🎂"],["a pizza","🍕"],["a kite","🪁"]], answer: 0 } },

  { id: "food", title: "Food and Drinks", tr: "Yiyecek ve İçecekler", icon: "🍞", color: "#E67E22", meb: false,
    words: [["bread","ekmek","🍞"],["milk","süt","🥛"],["water","su","💧"],["egg","yumurta","🥚"],["cheese","peynir","🧀"],
            ["juice","meyve suyu","🧃"],["soup","çorba","🍲"],["ice cream","dondurma","🍦"]],
    story: { title: "My Day of Food", pic: "🍲",
      text: ["It is morning.", "I eat bread and cheese.", "I drink milk.", "At lunch, I eat soup.", "It is hot!", "After dinner, I eat ice cream.", "Ice cream is cold."],
      q: "Sabah ne içiyorum?", options: [["milk","🥛"],["juice","🧃"],["water","💧"]], answer: 0 } },

  { id: "toys", title: "Toys", tr: "Oyuncaklar", icon: "🧸", color: "#2ECC71", meb: false,
    words: [["doll","oyuncak bebek","🪆"],["car","araba","🚗"],["kite","uçurtma","🪁"],["teddy bear","oyuncak ayı","🧸"],
            ["robot","robot","🤖"],["balloon","balon","🎈"],["train","tren","🚂"],["drum","davul","🥁"]],
    story: { title: "My Birthday", pic: "🎈",
      text: ["It is my birthday!", "I have a new kite.", "It is blue and red.", "My sister has a doll.", "My brother has a robot.", "We play with a balloon.", "We are happy!"],
      q: "Benim yeni oyuncağım ne?", options: [["kite","🪁"],["doll","🪆"],["robot","🤖"]], answer: 0 } },

  { id: "clothes", title: "Clothes", tr: "Kıyafetler", icon: "👕", color: "#0ABDE3", meb: false,
    words: [["shirt","tişört","👕"],["dress","elbise","👗"],["shoes","ayakkabı","👟"],["hat","şapka","🧢"],
            ["socks","çorap","🧦"],["coat","mont","🧥"],["gloves","eldiven","🧤"],["scarf","atkı","🧣"]],
    story: { title: "A Cold Day", pic: "🧥",
      text: ["It is cold today.", "I wear my coat.", "I wear my hat and gloves.", "I wear socks and shoes.", "Now I am ready.", "Let's go to school!"],
      q: "Bugün hava nasıl?", options: [["cold","🥶"],["hot","🥵"],["rainy","🌧️"]], answer: 0 } },

  { id: "weather", title: "Weather", tr: "Hava Durumu", icon: "🌦️", color: "#48DBFB", meb: false,
    words: [["sunny","güneşli","☀️"],["rainy","yağmurlu","🌧️"],["snowy","karlı","❄️"],["cloudy","bulutlu","☁️"],
            ["windy","rüzgârlı","🌬️"],["hot","sıcak","🥵"],["cold","soğuk","🥶"],["rainbow","gökkuşağı","🌈"]],
    story: { title: "The Rainbow", pic: "🌈",
      text: ["Look out the window.", "It is rainy.", "I see clouds.", "Then the sun comes out.", "Look! A rainbow!", "It is red, orange, yellow, green, blue and purple.", "How beautiful!"],
      q: "Güneş çıkınca ne gördüm?", options: [["a rainbow","🌈"],["snow","❄️"],["a cat","🐱"]], answer: 0 } },

  { id: "feelings", title: "Feelings", tr: "Duygular", icon: "😊", color: "#FD79A8", meb: false,
    words: [["happy","mutlu","😊"],["sad","üzgün","😢"],["angry","kızgın","😠"],["tired","yorgun","😫"],
            ["scared","korkmuş","😨"],["sleepy","uykulu","😴"],["hungry","aç","😋"],["surprised","şaşırmış","😮"]],
    story: { title: "Where Is Teddy?", pic: "🧸",
      text: ["Ece is sad.", "She can't find her teddy bear.", "Look! The dog is under the bed.", "The teddy bear is there too!", "Now Ece is happy.", "The dog is happy too."],
      q: "Sonunda Ece nasıl hissediyor?", options: [["happy","😊"],["sad","😢"],["angry","😠"]], answer: 0 } },

  { id: "house", title: "My House", tr: "Evim", icon: "🏠", color: "#B53471", meb: false,
    words: [["house","ev","🏠"],["bed","yatak","🛏️"],["kitchen","mutfak","🍳"],["bathroom","banyo","🛁"],
            ["sofa","kanepe","🛋️"],["lamp","lamba","💡"],["table","masa","🍽️"],["key","anahtar","🔑"]],
    story: { title: "My House", pic: "🏠",
      text: ["This is my house.", "It is big.", "In the kitchen, Mom makes soup.", "In the living room, there is a sofa and a lamp.", "My bed is in my room.", "I love my house."],
      q: "Annem mutfakta ne yapıyor?", options: [["soup","🍲"],["cake","🎂"],["pizza","🍕"]], answer: 0 } },

  { id: "transport", title: "Transport", tr: "Taşıtlar", icon: "🚌", color: "#3742FA", meb: false,
    words: [["bus","otobüs","🚌"],["plane","uçak","✈️"],["ship","gemi","🚢"],["bike","bisiklet","🚲"],
            ["boat","tekne","⛵"],["truck","kamyon","🚚"],["helicopter","helikopter","🚁"],["rocket","roket","🚀"]],
    story: { title: "Going Places", pic: "🚀",
      text: ["How do you go to school?", "I go by bus.", "My friend goes by bike.", "My father goes to work by car.", "In the sky, I see a plane.", "One day, I want to go to space in a rocket!"],
      q: "Ben okula neyle gidiyorum?", options: [["bus","🚌"],["bike","🚲"],["car","🚗"]], answer: 0 } },
];

// Hikayelerdeki tüm kelimelerin Türkçe anlamları (kelimeye dokununca görünür).
const DICT = {
  // iki kelimelik ifadeler
  "thank you": "teşekkür ederim", "teddy bear": "oyuncak ayı", "ice cream": "dondurma", "living room": "oturma odası",
  "how are you": "nasılsın", "comes out": "çıkıyor, ortaya çıkıyor", "good for you": "sağlığına iyi gelir",
  "can't find": "bulamıyor", "one day": "bir gün", "look at": "bak, bakın", "look out": "dışarı bak",
  // tek kelimeler
  "a": "bir", "an": "bir", "the": "(belirli tanımlık: -ı/-i)", "i": "ben", "you": "sen, siz", "he": "o (erkek)", "she": "o (kız)",
  "it": "o (eşya/hayvan)", "we": "biz", "they": "onlar", "my": "benim", "your": "senin", "her": "onun (kız)", "its": "onun (eşya/hayvan)",
  "this": "bu", "is": "-dır, -dir (dır)", "am": "(ben) -ım", "are": "-sın, -lar (dır)", "and": "ve", "too": "de, da; ayrıca",
  "very": "çok", "but": "ama", "no": "hayır", "yes": "evet", "now": "şimdi", "then": "sonra", "there": "orada",
  "in": "içinde, -de", "on": "üstünde", "under": "altında", "at": "-de, -da", "to": "-e, -a", "by": "ile (taşıtla)", "for": "için", "with": "ile",
  "how": "nasıl", "where": "nerede", "what": "ne", "after": "sonra", "out": "dışarı", "up": "yukarı",
  "like": "sevmek, hoşlanmak", "likes": "seviyor", "have": "sahip olmak, -si var", "has": "-si var", "see": "görmek", "look": "bak!",
  "let's": "hadi ...elim", "play": "oynamak", "says": "diyor", "open": "açmak, aç", "sit": "oturmak", "count": "saymak",
  "mix": "karıştır", "love": "çok sevmek", "can": "-ebilir (yapabilmek)", "can't": "-emez (yapamaz)", "touch": "dokun",
  "want": "istemek", "gives": "veriyor", "me": "bana, beni", "eats": "yiyor", "eat": "yemek", "drink": "içmek",
  "makes": "yapıyor", "wear": "giymek", "go": "gitmek", "goes": "gidiyor", "do": "(soru yardımcısı)", "find": "bulmak",
  "fine": "iyi", "please": "lütfen", "wow": "vay!", "yummy": "nefis!", "roar": "kükreme (aslan sesi)",
  "fast": "hızlı", "high": "yükseğe", "big": "büyük", "small": "küçük", "funny": "komik", "tall": "uzun boylu", "new": "yeni",
  "ready": "hazır", "beautiful": "güzel", "good": "iyi", "today": "bugün", "morning": "sabah", "lunch": "öğle yemeği", "dinner": "akşam yemeği",
  "birthday": "doğum günü", "school": "okul", "work": "iş", "sky": "gökyüzü", "space": "uzay", "sun": "güneş", "grass": "çimen",
  "clouds": "bulutlar", "zoo": "hayvanat bahçesi", "room": "oda", "pet": "evcil hayvan", "doctor": "doktor", "football": "futbol",
  "mom": "anne", "dogs": "köpekler", "birds": "kuşlar", "balls": "toplar", "eyes": "gözler", "ears": "kulaklar", "arms": "kollar", "legs": "bacaklar",
  "friends": "arkadaşlar", "teachers": "öğretmenler", "babies": "bebekler", "strawberries": "çilekler", "bananas": "muzlar",
  "colors": "renkler", "fruit": "meyve", "playground": "oyun parkı", "robot": "robot",
  "ali": "Ali (isim)", "elif": "Elif (isim)", "mert": "Mert (isim)", "zeynep": "Zeynep (isim)",
  "pamuk": "Pamuk (isim)", "ece": "Ece (isim)",
};

// Ünite kelimelerini sözlüğe ekle (zaten yoksa)
UNITS.forEach(u => u.words.forEach(([en, tr]) => { if (!DICT[en.toLowerCase()]) DICT[en.toLowerCase()] = tr; }));
DICT["orange"] = "turuncu; portakal";
DICT["hot"] = "sıcak";
DICT["cold"] = "soğuk";
DICT["snow"] = "kar";

// Emoji karşılıkları (sözlük penceresinde gösterilir)
const EMOJI = {};
UNITS.forEach(u => u.words.forEach(([en, , em]) => { if (!EMOJI[en.toLowerCase()]) EMOJI[en.toLowerCase()] = em; }));
Object.assign(EMOJI, { dogs: "🐶", birds: "🐦", balls: "⚽", eyes: "👀", ears: "👂", strawberries: "🍓", sun: "☀️", sky: "🌌",
  grass: "🌱", clouds: "☁️", zoo: "🦓", school: "🏫", space: "🌌", birthday: "🎉", doctor: "🧑‍⚕️", football: "⚽", pet: "🐾",
  mom: "👩", morning: "🌅", lunch: "🍽️", dinner: "🌙", "teddy bear": "🧸", "ice cream": "🍦", "living room": "🛋️", fruit: "🍎",
  love: "❤️", eat: "🍽️", eats: "🍽️", drink: "🥤", happy: "😊", sad: "😢", friends: "🧑‍🤝‍🧑", roar: "🦁" });

const BADGES = [
  { id: "first", icon: "🌟", name: "İlk Adım", desc: "İlk yıldızını kazan", test: s => s.totalStars >= 1 },
  { id: "s10", icon: "⭐", name: "Yıldız Avcısı", desc: "10 yıldız topla", test: s => s.totalStars >= 10 },
  { id: "s30", icon: "🏅", name: "Süper Öğrenci", desc: "40 yıldız topla", test: s => s.totalStars >= 40 },
  { id: "s75", icon: "🏆", name: "Şampiyon", desc: "100 yıldız topla", test: s => s.totalStars >= 100 },
  { id: "s150", icon: "👑", name: "İngilizce Kralı", desc: "200 yıldız topla", test: s => s.totalStars >= 200 },
  { id: "u1", icon: "🎓", name: "İlk Ünite", desc: "Bir ünitenin tüm adımlarını bitir", test: s => s.unitsDone >= 1 },
  { id: "u5", icon: "📚", name: "Kitap Kurdu", desc: "5 ünite bitir", test: s => s.unitsDone >= 5 },
  { id: "meb", icon: "🇹🇷", name: "Müfredat Ustası", desc: "Tüm 2. sınıf ünitelerini bitir", test: s => s.mebDone >= 10 },
  { id: "all", icon: "🚀", name: "Uzay Kaşifi", desc: "Bütün üniteleri bitir", test: s => s.unitsDone >= UNITS.length },
  { id: "story5", icon: "📖", name: "Hikaye Sever", desc: "5 hikaye oku", test: s => s.storiesDone >= 5 },
  { id: "watch3", icon: "🎬", name: "Sinemacı", desc: "3 animasyon izle", test: s => s.watchDone >= 3 },
  { id: "mem5", icon: "🧠", name: "Hafıza Ustası", desc: "5 hafıza oyunu bitir", test: s => s.memDone >= 5 },
  { id: "film3", icon: "🍿", name: "Film Kurdu", desc: "3 çizgi film izle", test: s => s.cartoonsDone >= 3 },
  { id: "filmall", icon: "🎞️", name: "Sinema Yıldızı", desc: "Bütün çizgi filmleri izle", test: s => s.cartoonsDone >= CARTOONS.length },
  { id: "hard3", icon: "🔗", name: "Bağlaç Ustası", desc: "3 zor kitap bitir", test: s => Object.keys(state.books || {}).filter(k => k.endsWith(":3")).length >= 3 },
  { id: "exam1", icon: "📝", name: "Sınav Cesuru", desc: "İlk deneme sınavını çöz", test: s => (state.examHistory || []).length >= 1 },
  { id: "exam90", icon: "🥇", name: "Deneme Şampiyonu", desc: "Bir denemeden 90+ puan al", test: s => Object.values(state.exams || {}).some(e => e.best >= 90) },
  { id: "talk3", icon: "🗣️", name: "Konuşkan", desc: "3 konuşmayı bitir", test: s => Object.keys(state.talks || {}).length >= 3 },
  { id: "mic10", icon: "🎤", name: "Mikrofon Yıldızı", desc: "10 cevabı konuşarak ver", test: s => (state.spoken || 0) >= 10 },
  { id: "write5", icon: "✍️", name: "Yazar", desc: "5 yazma görevini bitir", test: s => s.writesDone >= 5 },
];
