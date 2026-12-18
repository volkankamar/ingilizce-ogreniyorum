// Animasyonlu öğretici için sahne ayarları ve hikaye çevirileri.

// Hikaye cümlelerinin Türkçe çevirileri (sırası data.js'teki story.text ile aynı)
const STORY_TR = {
  words: ["Merhaba!", "Ben Ali'yim.", "Pizzayı severim.", "Pastayı da severim.", "Bir topum var.", "Hadi futbol oynayalım!", "Hoşça kal!"],
  friends: ["Bu Elif.", "O bir kız.", "Bu Can.", "O bir erkek çocuk.", "Onlar arkadaş.", "Elif der ki: \"Merhaba Can! Nasılsın?\"", "Can der ki: \"İyiyim, teşekkür ederim!\""],
  classroom: ["Çantama bak.", "Çantam kırmızı.", "Çantamda bir kitap ve bir kurşun kalem var.", "Bir cetvelim de var.", "Sandalyeme otururum.", "Öğretmenim der ki: \"Pencereyi açın lütfen.\"", "Pencereyi açarım."],
  numbers: ["Bir kedim var.", "İki köpeğim var.", "Üç kuş görüyorum.", "Sayıyorum: bir, iki, üç, dört, beş!", "Erkek kardeşimin on topu var.", "Vay!"],
  colors: ["Güneş sarıdır.", "Gökyüzü mavidir.", "Çimen yeşildir.", "Elmam kırmızı.", "Kırmızıyla sarıyı karıştır.", "Turuncu oldu!", "Renkleri çok severim."],
  playground: ["Oyun parkındayız.", "Mert hızlı koşabilir.", "Zeynep yükseğe zıplayabilir.", "Ben tırmanabilirim.", "Sen yüzebilir misin?", "Hayır, yüzemem.", "Ama dans edebilirim!", "Hadi oynayalım!"],
  body: ["Bu benim robotum.", "Bir başı var.", "İki gözü ve iki kulağı var.", "Bir burnu ve bir ağzı var.", "İki kolu ve iki bacağı var.", "Burnuna dokun!"],
  pets: ["Bir evcil hayvanım var.", "O bir kedi.", "Onun adı Pamuk.", "Beyaz ve küçük.", "Pamuk balığı sever.", "Arkadaşımın bir köpeği var.", "Köpek büyük ve kahverengi."],
  fruit: ["Acıktım.", "Bir elma istiyorum.", "Annem bana bir muz veriyor.", "Nefis!", "Kız kardeşim çilekleri sever.", "Erkek kardeşim üzümü sever.", "Meyve sağlığına iyi gelir."],
  animals: ["Hayvanat bahçesindeyiz.", "Bak! Bir aslan.", "Kükrüyor!", "Fil çok büyük.", "Maymun komik.", "Bir muz yiyor.", "Hayvanat bahçesini severim!"],
  family: ["Bu benim ailem.", "Bu benim annem.", "O bir doktor.", "Bu benim babam.", "O uzun boylu.", "Bir kız kardeşim ve bir erkek kardeşim var.", "Büyükannem pasta yapıyor.", "Ailemi çok severim."],
  food: ["Sabah oldu.", "Ekmek ve peynir yerim.", "Süt içerim.", "Öğle yemeğinde çorba içerim.", "Çok sıcak!", "Akşam yemeğinden sonra dondurma yerim.", "Dondurma soğuktur."],
  toys: ["Bugün benim doğum günüm!", "Yeni bir uçurtmam var.", "Mavi ve kırmızı.", "Kız kardeşimin bir oyuncak bebeği var.", "Erkek kardeşimin bir robotu var.", "Bir balonla oynuyoruz.", "Çok mutluyuz!"],
  clothes: ["Bugün hava soğuk.", "Montumu giyerim.", "Şapkamı ve eldivenlerimi giyerim.", "Çoraplarımı ve ayakkabılarımı giyerim.", "Şimdi hazırım.", "Hadi okula gidelim!"],
  weather: ["Pencereden dışarı bak.", "Hava yağmurlu.", "Bulutlar görüyorum.", "Sonra güneş çıkıyor.", "Bak! Bir gökkuşağı!", "Kırmızı, turuncu, sarı, yeşil, mavi ve mor.", "Ne kadar güzel!"],
  feelings: ["Ece üzgün.", "Oyuncak ayısını bulamıyor.", "Bak! Köpek yatağın altında.", "Oyuncak ayı da orada!", "Şimdi Ece mutlu.", "Köpek de mutlu."],
  house: ["Bu benim evim.", "Evim büyük.", "Annem mutfakta çorba yapıyor.", "Oturma odasında bir kanepe ve bir lamba var.", "Yatağım benim odamda.", "Evimi çok severim."],
  transport: ["Okula nasıl gidersin?", "Ben otobüsle giderim.", "Arkadaşım bisikletle gider.", "Babam işe arabayla gider.", "Gökyüzünde bir uçak görüyorum.", "Bir gün roketle uzaya gitmek istiyorum!"],
};

// Sahne: gökyüzü, zemin rengi, dekor emojileri, kelimeleri tanıtma kalıbı
const OUT = { sky: "linear-gradient(#8FD3FF,#D8F1FF)", ground: "#8BD46E" };
const IN = { sky: "linear-gradient(#FFF4DC,#FFE7C2)", ground: "#D6A26B", indoor: true };
const SCENES = {
  words:      { ...OUT, deco: ["🏠", "🌳", "🌼"], kind: "words" },
  friends:    { ...OUT, deco: ["🏫", "🌳", "🌷"] },
  classroom:  { ...IN,  deco: ["🪟", "📚", "🕰️"] },
  numbers:    { ...OUT, deco: ["🌳", "🌼", "🌻"], kind: "number" },
  colors:     { ...OUT, deco: ["🌈", "🌷", "🌳"], kind: "color" },
  playground: { ...OUT, deco: ["🛝", "🌳", "⛲"], kind: "verb" },
  body:       { sky: "linear-gradient(#E3E8FF,#F3F5FF)", ground: "#AEB9D6", indoor: true, deco: ["⚙️", "💡", "🔧"] },
  pets:       { ...OUT, deco: ["🏡", "🌼", "🦴"] },
  fruit:      { ...IN,  deco: ["🧺", "🌿", "🍽️"] },
  animals:    { sky: "linear-gradient(#9ADCFF,#E2F6FF)", ground: "#C9B26B", deco: ["🌴", "🌳", "🌵"] },
  family:     { ...OUT, deco: ["🏡", "🌳", "🌷"], kind: "family" },
  food:       { ...IN,  deco: ["🍳", "🪟", "🕰️"] },
  toys:       { sky: "linear-gradient(#FFD6F0,#FFF0FA)", ground: "#F7B2D9", indoor: true, deco: ["🎁", "🎉", "🎈"] },
  clothes:    { sky: "linear-gradient(#BFD9FF,#EEF5FF)", ground: "#FFFFFF", deco: ["⛄", "🌲", "❄️"] },
  weather:    { sky: "linear-gradient(#A7C7E7,#E4F0FA)", ground: "#8BD46E", deco: ["🌳", "🏠", "🌷"], kind: "weather" },
  feelings:   { sky: "linear-gradient(#E7DDFF,#F7F2FF)", ground: "#C8B6F2", indoor: true, deco: ["🛏️", "🪟", "💡"], kind: "feeling" },
  house:      { ...OUT, deco: ["🏠", "🌳", "🌼"] },
  transport:  { sky: "linear-gradient(#9FD8FF,#E6F6FF)", ground: "#9AA3AD", deco: ["🏢", "🚦", "🏬"] },
};

// Hikayedeki isimler için karakterler
const NAME_EMOJI = { ali: "👦", elif: "👧", can: "👦🏻", mert: "🧒", zeynep: "👧🏽", pamuk: "🐱", ece: "👧🏼" };

// Sayılamayan / çoğul kelimeler (doğru cümle kurmak için)
const UNCOUNT = ["milk", "water", "juice", "soup", "bread", "cheese", "ice cream", "chocolate", "pizza", "hair", "television"];
const PLURAL = ["scissors", "grapes", "shoes", "socks", "gloves"];

// Baykuş öğretmenin her kelime için söylediği cümle
function teachLine(unitId, w) {
  const en = w[0], kind = (SCENES[unitId] || {}).kind;
  if (en === "hello") return "Hello! Hello!";
  if (en === "goodbye") return "Goodbye! See you!";
  if (en === "rainbow") return "Look! A rainbow!";
  switch (kind) {
    case "number": return `Number ${en}!`;
    case "color": return `This is ${en}.`;
    case "verb": return `I can ${en}!`;
    case "feeling": return `I am ${en}.`;
    case "weather": return `It is ${en}.`;
    case "family": return en === "family" || en === "home" ? `This is my ${en}.` : `This is my ${en}.`;
  }
  if (PLURAL.includes(en)) return `These are ${en}.`;
  if (UNCOUNT.includes(en)) return en === "television" ? "This is a television." : `This is ${en}.`;
  return `This is ${/^[aeiou]/.test(en) ? "an" : "a"} ${en}.`;
}
