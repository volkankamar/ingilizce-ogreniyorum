"use strict";
// ================== HİKAYE KİTAPLARI (Stage 1 tarzı, uzun, resimli) ==================
// Sayfa: { cast: [karakterler], props: [resimler], s: [[İngilizce, Türkçe, konuşan?, hareket?], ...] }

const P = (cast, props, ...s) => ({ cast, props, s });

const BOOKS = {
  words: { title: "Ali's Busy Day", tr: "Ali'nin Yoğun Günü", cover: "👦", scene: "words",
    pages: [
      P(["ali", "mom"], ["☀️"], ["It is morning.", "Sabah oldu."], ["Ali wakes up and says, \"Hello, Mom!\"", "Ali uyanır ve \"Merhaba anne!\" der.", "ali", "jump"]),
      P(["ali", "mom"], ["🍫", "☕"], ["Mom gives Ali a cup of hot chocolate.", "Annesi Ali'ye bir fincan sıcak çikolata verir.", "mom"], ["Ali says, \"Thank you, Mom. It is yummy!\"", "Ali \"Teşekkürler anne. Çok lezzetli!\" der.", "ali"]),
      P(["ali"], ["📺"], ["Ali turns on the television.", "Ali televizyonu açar."], ["There is a football match on the television.", "Televizyonda bir futbol maçı var."]),
      P(["ali"], ["⚽"], ["Ali wants to play football too.", "Ali de futbol oynamak ister."], ["He takes his ball and runs to the door.", "Topunu alır ve kapıya koşar.", "ali", "jump"]),
      P(["ali", "mom"], ["🚕"], ["\"Wait, Ali!\" says Mom.", "\"Bekle Ali!\" der annesi.", "mom"], ["\"We are going to Grandma's house by taxi.\"", "\"Büyükannenin evine taksiyle gidiyoruz.\"", "mom"]),
      P(["ali", "mom"], ["🚕", "💨"], ["The yellow taxi comes.", "Sarı taksi gelir."], ["Ali and Mom get in the taxi and say \"Hello!\" to the driver.", "Ali ve annesi taksiye biner ve şoföre \"Merhaba!\" derler.", "ali"]),
      P(["ali", "mom", "grandma"], ["🏡"], ["Grandma is at the door.", "Büyükanne kapıda."], ["She is very happy to see Ali.", "Ali'yi gördüğüne çok sevinir.", "grandma", "dance"]),
      P(["ali", "grandma"], ["🍕"], ["Grandma has a big pizza for lunch.", "Büyükannenin öğle yemeği için kocaman bir pizzası var.", "grandma"], ["Ali likes pizza very much.", "Ali pizzayı çok sever.", "ali", "jump"]),
      P(["ali", "grandma"], ["🎂"], ["After lunch, Grandma brings a cake.", "Öğle yemeğinden sonra büyükanne bir pasta getirir.", "grandma"], ["It is a chocolate cake!", "Çikolatalı bir pasta!", "ali", "jump"]),
      P(["ali", "grandma"], ["⚽", "🌳"], ["Then Ali and Grandma play with the ball in the garden.", "Sonra Ali ve büyükanne bahçede topla oynarlar."], ["Grandma can kick the ball very well!", "Büyükanne topa çok iyi vurur!", "grandma", "jump"]),
      P(["ali", "mom", "grandma"], ["🌙"], ["It is late now.", "Artık geç oldu."], ["Ali says, \"Goodbye, Grandma! I love you!\"", "Ali \"Hoşça kal büyükanne! Seni seviyorum!\" der.", "ali"]),
      P(["ali"], ["🛏️", "⭐"], ["What a busy day!", "Ne kadar yoğun bir gün!"], ["Ali is tired, and he goes to sleep.", "Ali yorgun ve uyumaya gider."]),
    ],
    q: "Büyükanne öğle yemeğinde ne verdi?", options: [["pizza", "🍕"], ["soup", "🍲"], ["bread", "🍞"]], answer: 0 },

  friends: { title: "A New Friend", names: { "Can": "Can (isim)" }, tr: "Yeni Bir Arkadaş", cover: "🧑‍🤝‍🧑", scene: "classroom",
    pages: [
      P(["teacher", "can"], ["🏫"], ["It is Monday morning at school.", "Okulda pazartesi sabahı."], ["The children are in the classroom.", "Çocuklar sınıftalar."]),
      P(["teacher", "can", "elif"], ["🚪"], ["The teacher comes in with a new girl.", "Öğretmen yeni bir kızla içeri girer."], ["\"Class, this is Elif. She is our new friend.\"", "\"Çocuklar, bu Elif. O bizim yeni arkadaşımız.\"", "teacher"]),
      P(["teacher", "can", "elif"], ["😳"], ["Elif is a little shy.", "Elif biraz utangaç."], ["She says, \"Hello. My name is Elif.\"", "\"Merhaba. Benim adım Elif.\" der.", "elif"]),
      P(["can", "elif"], ["👋"], ["Can smiles and waves at Elif.", "Can gülümser ve Elif'e el sallar.", "can", "jump"], ["\"Hi, Elif! My name is Can. How are you?\"", "\"Selam Elif! Benim adım Can. Nasılsın?\"", "can"]),
      P(["can", "elif"], ["😊"], ["\"I am fine, thank you,\" says Elif.", "\"İyiyim, teşekkür ederim\" der Elif.", "elif"], ["\"How old are you?\" asks Can.", "\"Kaç yaşındasın?\" diye sorar Can.", "can"]),
      P(["can", "elif"], ["8️⃣"], ["\"I am eight years old,\" says Elif.", "\"Sekiz yaşındayım\" der Elif.", "elif"], ["\"Me too!\" says Can, and they both laugh.", "\"Ben de!\" der Can ve ikisi de güler.", "can", "jump"]),
      P(["can", "elif"], ["🔔"], ["The bell rings, and it is break time.", "Zil çalar ve teneffüs zamanı gelir."], ["Can and Elif go out to the playground.", "Can ve Elif oyun bahçesine çıkar."]),
      P(["zeynep", "can", "elif", "mert"], ["🛝"], ["Can says, \"These are my friends, Zeynep and Mert.\"", "Can \"Bunlar benim arkadaşlarım, Zeynep ve Mert\" der.", "can"], ["\"Nice to meet you!\" says Elif.", "\"Tanıştığıma memnun oldum!\" der Elif.", "elif"]),
      P(["zeynep", "can", "elif", "mert"], ["⚽", "🏃"], ["The four friends play a game together.", "Dört arkadaş birlikte bir oyun oynar.", "mert", "jump"], ["They run, jump and laugh.", "Koşarlar, zıplarlar ve gülerler.", "zeynep", "dance"]),
      P(["zeynep", "can", "elif", "mert"], ["🔔", "😊"], ["The bell rings again.", "Zil yine çalar."], ["Elif is not shy now. She is happy!", "Elif artık utangaç değil. Mutlu!", "elif", "dance"]),
      P(["can", "elif"], ["❤️"], ["After school, Elif says, \"Goodbye, Can! See you tomorrow!\"", "Okuldan sonra Elif \"Hoşça kal Can! Yarın görüşürüz!\" der.", "elif"], ["Can says, \"Goodbye, my new friend!\"", "Can \"Hoşça kal yeni arkadaşım!\" der.", "can", "jump"]),
    ],
    q: "Elif kaç yaşında?", options: [["eight", "8️⃣"], ["six", "6️⃣"], ["ten", "🔟"]], answer: 0 },

  classroom: { title: "The Missing Pencil", names: { "Can": "Can (isim)" }, tr: "Kayıp Kalem", cover: "✏️", scene: "classroom",
    pages: [
      P(["teacher", "can", "elif"], ["📚"], ["The children are in the classroom.", "Çocuklar sınıftalar."], ["The teacher says, \"Please take out your books and pencils.\"", "Öğretmen \"Lütfen kitaplarınızı ve kalemlerinizi çıkarın\" der.", "teacher"]),
      P(["can"], ["🎒"], ["Can opens his bag.", "Can çantasını açar."], ["He takes out his book, his ruler and his eraser.", "Kitabını, cetvelini ve silgisini çıkarır."]),
      P(["can"], ["❓", "✏️"], ["But where is his pencil?", "Ama kalemi nerede?", "can", "shake"], ["It is not in his bag!", "Çantasında değil!"]),
      P(["can"], ["🪑"], ["Can looks under his chair.", "Can sandalyesinin altına bakar."], ["There is no pencil under the chair.", "Sandalyenin altında kalem yok.", "can", "shake"]),
      P(["can"], ["🚪", "🪟"], ["He looks near the door and near the window.", "Kapının ve pencerenin yanına bakar."], ["No pencil there!", "Orada da kalem yok!", "can", "shake"]),
      P(["can"], ["😢"], ["Can is sad.", "Can üzgün."], ["\"I can't write without a pencil,\" he says.", "\"Kalemsiz yazamam\" der.", "can"]),
      P(["can", "elif"], ["✏️", "✏️"], ["Elif sees Can and says, \"Don't worry, Can.\"", "Elif Can'ı görür ve \"Merak etme Can\" der.", "elif"], ["\"I have two pencils. You can use my blue pencil.\"", "\"Benim iki kalemim var. Mavi kalemimi kullanabilirsin.\"", "elif"]),
      P(["can", "elif"], ["💙"], ["\"Thank you, Elif! You are a good friend,\" says Can.", "\"Teşekkürler Elif! Sen iyi bir arkadaşsın\" der Can.", "can", "jump"]),
      P(["teacher", "can", "elif"], ["🖍️", "✂️"], ["Then the teacher says, \"Now, take your crayons and scissors.\"", "Sonra öğretmen \"Şimdi pastel boyalarınızı ve makaslarınızı alın\" der.", "teacher"], ["\"Let's make a big, colorful picture!\"", "\"Haydi büyük, renkli bir resim yapalım!\"", "teacher", "dance"]),
      P(["can"], ["👝"], ["Can opens his pencil case to find his crayons.", "Can pastel boyalarını bulmak için kalem kutusunu açar."], ["And look! His pencil is in the pencil case!", "Ve bak! Kalemi kalem kutusunun içinde!", "can", "jump"]),
      P(["teacher", "can", "elif"], ["😂", "✏️", "✏️"], ["Can laughs, and Elif laughs too.", "Can güler, Elif de güler."], ["\"Now I have two pencils!\" says Can.", "\"Şimdi benim iki kalemim var!\" der Can.", "can", "dance"]),
    ],
    q: "Kalem sonunda nerede çıktı?", options: [["pencil case", "👝"], ["chair", "🪑"], ["door", "🚪"]], answer: 0 },

  numbers: { title: "Grandpa's Ducks", tr: "Dedemin Ördekleri", cover: "🦆", scene: "numbers",
    pages: [
      P(["grandpa", "mert"], ["🦆"], ["Mert visits Grandpa's farm on Saturday.", "Mert cumartesi günü dedesinin çiftliğini ziyaret eder."], ["Grandpa has many ducks.", "Dedesinin çok ördeği var."]),
      P(["grandpa", "mert"], ["🌅"], ["\"Every morning, I count my ducks,\" says Grandpa.", "\"Her sabah ördeklerimi sayarım\" der dede.", "grandpa"], ["\"Can you help me, Mert?\"", "\"Bana yardım eder misin Mert?\"", "grandpa"]),
      P(["mert"], ["🦆", "🦆", "🦆"], ["\"Yes, I can!\" says Mert.", "\"Evet, ederim!\" der Mert.", "mert", "jump"], ["\"One, two, three ducks are in the pond.\"", "\"Bir, iki, üç ördek gölette.\"", "mert"]),
      P(["mert"], Array(6).fill("🦆"), ["\"Four, five, six ducks are on the grass.\"", "\"Dört, beş, altı ördek çimenlerin üstünde.\"", "mert"]),
      P(["mert"], Array(9).fill("🦆"), ["\"Seven, eight, nine ducks are near the tree.\"", "\"Yedi, sekiz, dokuz ördek ağacın yanında.\"", "mert"]),
      P(["grandpa", "mert"], ["9️⃣", "❓"], ["\"Nine ducks,\" says Mert.", "\"Dokuz ördek\" der Mert.", "mert"], ["Grandpa says, \"Oh no! I have ten ducks. One duck is missing!\"", "Dede \"Eyvah! Benim on ördeğim var. Bir ördek kayıp!\" der.", "grandpa", "shake"]),
      P(["grandpa", "mert"], ["🔍"], ["Mert and Grandpa look for the little duck.", "Mert ve dede küçük ördeği ararlar."], ["It is not in the barn, and it is not in the garden.", "Ahırda değil, bahçede de değil.", "mert", "shake"]),
      P(["grandpa", "mert"], ["👂"], ["Then Mert hears a sound: \"Quack, quack!\"", "Sonra Mert bir ses duyar: \"Vak vak!\"", "mert", "jump"]),
      P(["mert"], ["🧺", "🦆", "🥚"], ["The little duck is in Grandpa's big basket!", "Küçük ördek dedenin büyük sepetinin içinde!"], ["It is sleeping on the eggs.", "Yumurtaların üstünde uyuyor."]),
      P(["grandpa", "mert"], ["🔟", "🦆"], ["\"Ten ducks!\" says Mert, and Grandpa laughs.", "\"On ördek!\" der Mert ve dede güler.", "mert", "dance"], ["\"Thank you, Mert. You are very good at numbers!\"", "\"Teşekkürler Mert. Sayılarda çok iyisin!\"", "grandpa"]),
    ],
    q: "Dedenin kaç ördeği var?", options: [["ten", "🔟"], ["nine", "9️⃣"], ["five", "5️⃣"]], answer: 0 },

  colors: { title: "The Rainbow Fence", tr: "Gökkuşağı Çit", cover: "🌈", scene: "colors",
    pages: [
      P(["zeynep", "grandpa"], ["🟤"], ["Zeynep and Grandpa are in the garden.", "Zeynep ve dedesi bahçede."], ["The old fence is brown and dirty.", "Eski çit kahverengi ve kirli."]),
      P(["zeynep", "grandpa"], ["🎨", "🖌️"], ["\"Let's paint the fence,\" says Grandpa.", "\"Haydi çiti boyayalım\" der dede.", "grandpa"], ["\"What color do you like, Zeynep?\"", "\"Hangi rengi seversin Zeynep?\"", "grandpa"]),
      P(["zeynep", "grandpa"], ["🌈"], ["\"I like all the colors!\" says Zeynep.", "\"Bütün renkleri severim!\" der Zeynep.", "zeynep", "jump"], ["\"Let's make a rainbow fence!\"", "\"Haydi gökkuşağı gibi bir çit yapalım!\"", "zeynep"]),
      P(["zeynep"], ["🔴", "🍓"], ["First, Zeynep paints the fence red, like a strawberry.", "Önce Zeynep çiti çilek gibi kırmızıya boyar.", "zeynep"]),
      P(["grandpa"], ["🟠", "🍊"], ["Then Grandpa paints it orange, like an orange.", "Sonra dede onu portakal gibi turuncuya boyar.", "grandpa"]),
      P(["zeynep"], ["🟡", "☀️"], ["Zeynep paints the next part yellow, like the sun.", "Zeynep sonraki kısmı güneş gibi sarıya boyar.", "zeynep"]),
      P(["grandpa"], ["🟢", "🐸"], ["Grandpa paints it green, like a frog.", "Dede onu kurbağa gibi yeşile boyar.", "grandpa"]),
      P(["zeynep"], ["🔵", "🟣", "🍇"], ["Zeynep paints it blue, like the sky, and purple, like grapes.", "Zeynep onu gökyüzü gibi maviye ve üzüm gibi mora boyar.", "zeynep", "dance"]),
      P(["zeynep", "grandpa", "max"], ["😮"], ["Oh no! Here comes Max, the little white dog.", "Eyvah! İşte küçük beyaz köpek Max geliyor."], ["He runs into the paint!", "Boyanın içine dalıyor!", "max", "jump"]),
      P(["max"], ["🔴", "🟡", "🟢", "🔵"], ["Now Max is not white.", "Artık Max beyaz değil."], ["He is red, yellow, green and blue!", "Kırmızı, sarı, yeşil ve mavi oldu!", "max", "spin"]),
      P(["zeynep", "grandpa", "max"], ["😂", "🌈"], ["Zeynep and Grandpa laugh and laugh.", "Zeynep ve dede gülüp dururlar."], ["\"Look, Grandpa! Max is a rainbow dog!\"", "\"Bak dede! Max bir gökkuşağı köpeği!\"", "zeynep", "jump"]),
    ],
    q: "Max önce hangi renkti?", options: [["white", "⚪"], ["black", "⚫"], ["brown", "🟤"]], answer: 0 },

  playground: { title: "Fun at the Park", tr: "Parkta Eğlence", cover: "🛝", scene: "playground",
    pages: [
      P(["mom", "mert", "ece"], ["☀️"], ["It is a sunny Sunday.", "Güneşli bir pazar günü."], ["Mom takes Mert and Ece to the park.", "Annesi Mert'i ve Ece'yi parka götürür."]),
      P(["mert"], ["🏃", "💨"], ["Mert can run very fast.", "Mert çok hızlı koşabilir.", "mert", "jump"], ["He runs to the big slide.", "Büyük kaydırağa koşar."]),
      P(["mert"], ["🛝"], ["He climbs up, up, up and slides down.", "Yukarı, yukarı tırmanır ve aşağı kayar.", "mert", "spin"], ["\"Wheee!\" says Mert.", "\"Viiii!\" der Mert.", "mert", "jump"]),
      P(["ece"], ["🤸"], ["Ece can jump very high.", "Ece çok yükseğe zıplayabilir.", "ece", "jump"], ["She jumps over a little puddle.", "Küçük bir su birikintisinin üstünden atlar.", "ece", "jump"]),
      P(["mom", "mert", "ece"], ["🚲", "🚲"], ["Then they ride their bikes around the park.", "Sonra parkın etrafında bisiklet sürerler."], ["Mom walks with them.", "Annesi onlarla yürür."]),
      P(["mert", "ece"], ["🦆", "🦆"], ["They see some ducks in the lake.", "Gölde birkaç ördek görürler."], ["\"Look, the ducks can swim!\" says Ece.", "\"Bak, ördekler yüzebiliyor!\" der Ece.", "ece"]),
      P(["mert", "ece"], ["🏊", "❌"], ["\"I can't swim,\" says Mert.", "\"Ben yüzemem\" der Mert.", "mert", "shake"], ["\"But I can dance!\" And he dances like a duck.", "\"Ama dans edebilirim!\" Ve bir ördek gibi dans eder.", "mert", "dance"]),
      P(["mom", "mert", "ece"], ["🎤", "🎶"], ["Ece sings a song, and Mom claps her hands.", "Ece bir şarkı söyler, annesi de el çırpar.", "ece", "dance"]),
      P(["mert", "ece"], ["🌳", "📖", "🎨"], ["Then they sit under a tree.", "Sonra bir ağacın altına otururlar."], ["Ece reads a book, and Mert draws a picture of the ducks.", "Ece kitap okur, Mert de ördeklerin resmini çizer."]),
      P(["mom", "mert", "ece"], ["🏠"], ["\"It is time to go home,\" says Mom.", "\"Eve gitme zamanı\" der annesi.", "mom"], ["\"Can we come again tomorrow?\" ask the children.", "\"Yarın yine gelebilir miyiz?\" diye sorar çocuklar.", "ece"]),
      P(["mom", "mert", "ece"], ["😊"], ["Mom smiles and says, \"Yes, you can!\"", "Annesi gülümser ve \"Evet, gelebilirsiniz!\" der.", "mom", "dance"]),
    ],
    q: "Mert ne yapamıyor?", options: [["swim", "🏊"], ["run", "🏃"], ["dance", "💃"]], answer: 0 },

  body: { title: "Robo Plays a Game", tr: "Robo Oyun Oynuyor", cover: "🤖", scene: "body",
    pages: [
      P(["elif", "robo"], ["👤", "👀"], ["Elif has a robot. His name is Robo.", "Elif'in bir robotu var. Adı Robo."], ["Robo has a square head and two big eyes.", "Robo'nun kare bir başı ve iki büyük gözü var.", "robo", "spin"]),
      P(["elif", "robo"], ["🎲"], ["\"Let's play a game, Robo,\" says Elif.", "\"Haydi bir oyun oynayalım Robo\" der Elif.", "elif"], ["\"I say, and you do. Are you ready?\"", "\"Ben söylerim, sen yaparsın. Hazır mısın?\"", "elif"]),
      P(["elif", "robo"], ["⚡"], ["\"Beep! I am ready!\" says Robo.", "\"Bip! Hazırım!\" der Robo.", "robo", "jump"]),
      P(["elif", "robo"], ["✋", "👤"], ["\"Touch your head with your hand!\"", "\"Elinle başına dokun!\"", "elif"], ["Robo touches his head. Beep!", "Robo başına dokunur. Bip!", "robo", "jump"]),
      P(["elif", "robo"], ["👂", "👂"], ["\"Touch your ears!\"", "\"Kulaklarına dokun!\"", "elif"], ["Robo touches his ears. Beep, beep!", "Robo kulaklarına dokunur. Bip bip!", "robo", "spin"]),
      P(["elif", "robo"], ["💪", "💪"], ["\"Wave your arms up and down!\"", "\"Kollarını yukarı aşağı salla!\"", "elif"], ["Robo waves his long arms. He looks very funny!", "Robo uzun kollarını sallar. Çok komik görünüyor!", "robo", "dance"]),
      P(["elif", "robo"], ["🦶", "💥"], ["\"Stand on one leg!\"", "\"Tek ayak üstünde dur!\"", "elif"], ["Robo stands on one foot and falls down! Crash!", "Robo tek ayak üstünde durur ve düşer! Güm!", "robo", "shake"]),
      P(["elif", "robo"], ["😟"], ["\"Are you OK, Robo?\" asks Elif.", "\"İyi misin Robo?\" diye sorar Elif.", "elif"], ["\"Yes, I am OK. Beep!\" says Robo.", "\"Evet, iyiyim. Bip!\" der Robo.", "robo", "jump"]),
      P(["elif", "robo"], ["👃", "❓"], ["\"Now touch your nose!\" says Elif.", "\"Şimdi burnuna dokun!\" der Elif.", "elif"], ["Robo looks and looks. \"I don't have a nose!\"", "Robo bakar da bakar. \"Benim burnum yok ki!\"", "robo", "shake"]),
      P(["elif", "robo"], ["🥕"], ["Elif takes a small orange carrot from the kitchen.", "Elif mutfaktan küçük, turuncu bir havuç alır.", "elif"], ["She puts it on Robo's face. \"Now you have a nose!\"", "Onu Robo'nun yüzüne koyar. \"Artık bir burnun var!\"", "elif", "jump"]),
      P(["elif", "robo"], ["😂", "🥕"], ["Robo touches his new nose and laughs.", "Robo yeni burnuna dokunur ve güler.", "robo", "dance"], ["\"Beep! I love my carrot nose!\"", "\"Bip! Havuç burnumu çok sevdim!\"", "robo", "spin"]),
    ],
    q: "Robo'nun yeni burnu ne?", options: [["carrot", "🥕"], ["apple", "🍎"], ["banana", "🍌"]], answer: 0 },

  pets: { title: "Where Is Pamuk?", tr: "Pamuk Nerede?", cover: "🐱", scene: "pets",
    pages: [
      P(["ece", "pamuk"], ["🤍"], ["Ece has a little white cat. Her name is Pamuk.", "Ece'nin küçük beyaz bir kedisi var. Adı Pamuk."], ["Pamuk has a pink nose and soft white fur.", "Pamuk'un pembe bir burnu ve yumuşacık beyaz tüyleri var.", "pamuk", "jump"]),
      P(["ece"], ["🔍"], ["One morning, Ece can't find Pamuk.", "Bir sabah Ece Pamuk'u bulamaz.", "ece", "shake"], ["\"Pamuk! Where are you?\" she calls.", "\"Pamuk! Neredesin?\" diye seslenir.", "ece"]),
      P(["ece"], ["🛏️", "⚽", "🧦"], ["She looks under her bed.", "Yatağının altına bakar."], ["There is a ball and a sock, but there is no cat.", "Bir top ve bir çorap var ama kedi yok.", "ece", "shake"]),
      P(["ece", "bobo"], ["❓"], ["She asks Bobo, the brown dog, \"Bobo, where is Pamuk?\"", "Kahverengi köpek Bobo'ya sorar: \"Bobo, Pamuk nerede?\"", "ece"], ["Bobo says \"Woof!\" and runs to the kitchen.", "Bobo \"Hav!\" der ve mutfağa koşar.", "bobo", "jump"]),
      P(["ece", "bobo"], ["🍳", "🐟"], ["In the kitchen, there is a fish in a bowl.", "Mutfakta kavanozda bir balık var."], ["The fish is there, but Pamuk is not.", "Balık orada ama Pamuk yok.", "bobo", "shake"]),
      P(["ece", "bobo", "tweety"], ["🌳", "🎶"], ["Then they go into the garden.", "Sonra bahçeye çıkarlar."], ["Tweety the bird is singing in the tree.", "Kuş Tweety ağaçta şarkı söylüyor.", "tweety", "spin"]),
      P(["ece", "bobo", "tweety"], ["⬆️"], ["\"Tweet, tweet! Look up!\" says Tweety.", "\"Cik cik! Yukarı bakın!\" der Tweety.", "tweety", "jump"]),
      P(["ece", "pamuk"], ["🌳", "😿"], ["Ece looks up. Pamuk is in the tree!", "Ece yukarı bakar. Pamuk ağaçta!", "ece", "jump"], ["She can climb up, but she can't come down.", "Yukarı tırmanabiliyor ama aşağı inemiyor.", "pamuk", "shake"]),
      P(["ece", "pamuk"], ["🪜"], ["Ece gets a ladder and climbs up slowly.", "Ece bir merdiven getirir ve yavaşça tırmanır.", "ece"], ["She holds Pamuk in her arms.", "Pamuk'u kollarına alır.", "ece", "dance"]),
      P(["ece", "pamuk", "bobo"], ["🥛", "❤️"], ["Back in the house, Pamuk drinks some milk.", "Eve dönünce Pamuk biraz süt içer."], ["\"Meow!\" says Pamuk. It means \"Thank you!\"", "\"Miyav!\" der Pamuk. Bu \"Teşekkürler!\" demek.", "pamuk", "jump"]),
    ],
    q: "Pamuk neredeydi?", options: [["tree", "🌳"], ["kitchen", "🍳"], ["bed", "🛏️"]], answer: 0 },

  fruit: { title: "The Big Fruit Salad", names: { "Can": "Can (isim)" }, tr: "Kocaman Meyve Salatası", cover: "🥗", scene: "fruit",
    pages: [
      P(["mom", "can", "zeynep"], ["🥗"], ["Today, Can and Zeynep want to help Mom in the kitchen.", "Bugün Can ve Zeynep mutfakta annelerine yardım etmek istiyor."], ["\"Let's make a big fruit salad!\" says Mom.", "\"Haydi kocaman bir meyve salatası yapalım!\" der annesi.", "mom"]),
      P(["mom", "can", "zeynep"], ["🧺"], ["Mom puts a basket of fruit on the table.", "Annesi masaya bir sepet meyve koyar.", "mom"]),
      P(["can"], ["🍎", "🍌"], ["Can takes a red apple and a long yellow banana.", "Can kırmızı bir elma ve uzun sarı bir muz alır.", "can"]),
      P(["zeynep"], ["🍓", "🍒"], ["Zeynep takes some strawberries and cherries.", "Zeynep biraz çilek ve kiraz alır.", "zeynep"], ["\"I love red fruit!\" she says.", "\"Kırmızı meyveleri çok severim!\" der.", "zeynep", "jump"]),
      P(["mom"], ["🍊", "🍐", "🍑"], ["Mom cuts an orange, a pear and a peach.", "Annesi bir portakal, bir armut ve bir şeftali keser.", "mom"]),
      P(["can"], ["🍇"], ["Can washes the green grapes.", "Can yeşil üzümleri yıkar.", "can"], ["He eats one grape, then two, then three!", "Bir üzüm yer, sonra iki, sonra üç!", "can", "jump"]),
      P(["can", "zeynep"], ["😄"], ["\"Can! Stop eating the grapes!\" says Zeynep.", "\"Can! Üzümleri yemeyi bırak!\" der Zeynep.", "zeynep", "shake"], ["Can laughs. \"Sorry! They are so sweet.\"", "Can güler. \"Özür dilerim! Çok tatlılar.\"", "can", "dance"]),
      P(["mom", "can", "zeynep"], ["🥣", "🍋"], ["They put all the fruit in a big bowl.", "Bütün meyveleri büyük bir kaseye koyarlar."], ["Mom puts some lemon juice on it.", "Annesi üstüne biraz limon suyu koyar.", "mom"]),
      P(["mom", "can", "zeynep", "grandpa"], ["👃"], ["Then Grandpa comes into the kitchen.", "Sonra dede mutfağa gelir."], ["\"Mmm! What is this?\" he asks.", "\"Mmm! Bu ne?\" diye sorar.", "grandpa"]),
      P(["mom", "can", "zeynep", "grandpa"], ["🥗", "😋"], ["\"It is our fruit salad!\" say the children.", "\"Bizim meyve salatamız!\" der çocuklar.", "zeynep", "jump"], ["Everyone eats the fruit salad. It is very yummy!", "Herkes meyve salatasını yer. Çok lezzetli!", "can", "dance"]),
      P(["grandpa"], ["🍉"], ["\"Next time, let's put a watermelon in it!\" says Grandpa.", "\"Bir dahaki sefere içine karpuz da koyalım!\" der dede.", "grandpa", "jump"]),
    ],
    q: "Can hangi meyveyi yiyip duruyor?", options: [["grapes", "🍇"], ["apple", "🍎"], ["lemon", "🍋"]], answer: 0 },

  animals: { title: "The Noisy Zoo", tr: "Gürültülü Hayvanat Bahçesi", cover: "🦁", scene: "animals",
    pages: [
      P(["ali", "grandpa"], ["🦓", "🎟️"], ["Ali and Grandpa go to the zoo.", "Ali ve dede hayvanat bahçesine gider."], ["There are many animals at the zoo.", "Hayvanat bahçesinde birçok hayvan var.", "ali", "jump"]),
      P(["ali", "leo"], ["🔊"], ["First, they see a big lion.", "Önce büyük bir aslan görürler."], ["The lion opens his mouth and says, \"Roar!\"", "Aslan ağzını açar ve \"Kükreee!\" der.", "leo", "jump"]),
      P(["ali", "ella"], ["💧"], ["Next, they see an elephant with big ears and a long nose.", "Sonra büyük kulaklı ve uzun burunlu bir fil görürler."], ["The elephant drinks water with her long nose.", "Fil uzun burnuyla su içer.", "ella", "dance"]),
      P(["ali", "momo"], ["🌴", "🍌"], ["The monkeys are very funny.", "Maymunlar çok komik.", "momo", "spin"], ["They jump from tree to tree and eat bananas.", "Ağaçtan ağaca atlarlar ve muz yerler.", "momo", "jump"]),
      P(["ali"], ["🐯", "😴"], ["The tiger is orange and black.", "Kaplan turuncu ve siyah."], ["It is sleeping in the sun.", "Güneşte uyuyor."]),
      P(["ali", "grandpa"], ["🐍"], ["\"Look, Grandpa! A long green snake!\" says Ali.", "\"Bak dede! Uzun yeşil bir yılan!\" der Ali.", "ali", "shake"], ["\"Don't be scared. It is behind the glass,\" says Grandpa.", "\"Korkma. Camın arkasında\" der dede.", "grandpa"]),
      P(["ali", "grandpa"], ["🐻", "🍯"], ["Then they see a brown bear.", "Sonra kahverengi bir ayı görürler."], ["The bear is eating honey. It is a happy bear!", "Ayı bal yiyor. Mutlu bir ayı!", "ali", "jump"]),
      P(["ali"], ["🦆", "🐸"], ["Near the lake, there are ducks and frogs.", "Gölün yanında ördekler ve kurbağalar var."], ["\"Quack, quack!\" say the ducks. \"Ribbit!\" say the frogs.", "Ördekler \"Vak vak!\" der. Kurbağalar \"Vırak!\" der.", "ali", "dance"]),
      P(["ali", "grandpa"], ["🔊", "😂"], ["\"This zoo is very noisy!\" laughs Grandpa.", "\"Bu hayvanat bahçesi çok gürültülü!\" diye güler dede.", "grandpa", "jump"]),
      P(["ali"], ["🛏️", "🌙"], ["Ali is tired, and they go home.", "Ali yorgundur ve eve giderler."], ["In bed, Ali says, \"Roar! Quack! Ribbit! Good night, animals!\"", "Yatağında Ali \"Kükreee! Vak vak! Vırak! İyi geceler hayvanlar!\" der.", "ali"]),
    ],
    q: "Aslan ne der?", options: [["roar", "🦁"], ["quack", "🦆"], ["ribbit", "🐸"]], answer: 0 },
};

// Ekstra ünitelerin kısa hikayelerini de aynı kitap biçimine çevir
const LEVELS = {
  1: { name: "Kolay", stars: "⭐", desc: "Kısa ve basit cümleler" },
  2: { name: "Orta", stars: "⭐⭐", desc: "Uzun, resimli hikayeler" },
  3: { name: "Zor", stars: "⭐⭐⭐", desc: "Bağlaçlı cümleler: because, so, when, while..." },
};
function getBook(u) { return BOOKS[u.id] || easyBook(u); }
function bookFor(u, lvl) { return lvl === 1 ? easyBook(u) : lvl === 3 ? HARD_BOOKS[u.id] : getBook(u); }
function easyBook(u) {
  if (!u._book) {
    const trs = STORY_TR[u.id] || [];
    const pages = [];
    for (let i = 0; i < u.story.text.length; i += 2) {
      const s = u.story.text.slice(i, i + 2).map((en, k) => [en, trs[i + k] || ""]);
      const props = [u.story.pic].concat(...s.map(x => storyEmojis(u, x[0]))).filter((e, k, a) => a.indexOf(e) === k).slice(0, 4);
      pages.push({ cast: [], props, s });
    }
    u._book = { title: u.story.title, tr: u.tr, cover: u.story.pic, scene: u.id, pages, q: u.story.q, options: u.story.options, answer: u.story.answer, names: u.story.names };
  }
  return u._book;
}
// Kitaptaki tüm karakter isimleri sözlükte "(isim)" olarak görünsün
(function () {
  Object.values(CAST).forEach(c => { if (c.name && !DICT[c.name.toLowerCase()]) DICT[c.name.toLowerCase()] = c.name + " (isim)"; });
})();

/* ================== Kitap okuyucu ================== */
let bk = null; // { u, book, page, playing, token, est }

function renderStory() {
  const u = unitById(route.id), lvl = route.lvl || 2;
  const book = bookFor(u, lvl) || getBook(u);
  if (route.phase === "question") return renderStoryQuestion(u);
  const total = book.pages.length;
  const page = Math.max(0, Math.min(total + 1, route.page || 0));
  if (!bk || bk.u !== u || bk.lvl !== lvl) bk = { u, lvl, book, playing: route.play !== false, token: 0 };
  bk.page = page; bk.token++;
  const sc = SCENES[book.scene] || {};
  let inner;
  if (page === 0) {
    inner = `<div class="bk-cover" style="--c:${u.color}">
      <div class="bk-cover-pic a-pop">${book.cover}</div>
      <div class="bk-title">${esc(book.title)}</div>
      <div class="bk-sub">${esc(book.tr)} · ${total} sayfa</div>
      <div class="lvlbadge l${lvl}">${LEVELS[lvl].stars} ${LEVELS[lvl].name}</div>
      <div class="row" style="margin-top:16px">
        <button class="btn green" onclick="bookStart(true)">🎧 Bana oku</button>
        <button class="btn" onclick="bookStart(false)">📖 Kendim okuyacağım</button>
      </div>
    </div>`;
  } else if (page === total + 1) {
    inner = `<div class="bk-cover" style="--c:${u.color}">
      <div class="bk-cover-pic a-spin">🏁</div>
      <div class="bk-title">The End</div>
      <div class="bk-sub">Hikaye bitti! Şimdi bir soru 🤔</div>
      <div class="row">
        <button class="btn light" onclick="bookGo(1)">🔁 Baştan oku</button>
        <button class="btn green" onclick="go('story',{id:'${u.id}',lvl:${lvl},phase:'question',tries:0},true)">Soruya geç ➡️</button>
      </div>
    </div>`;
  } else {
    const pg = book.pages[page - 1];
    const prevCast = page > 1 ? book.pages[page - 2].cast : [];
    const cast = pg.cast || [];
    const n = cast.length;
    const chars = cast.map((id, k) => {
      const ch = CAST[id], left = n === 1 ? 50 : 14 + k * (72 / (n - 1));
      const isNew = !prevCast.includes(id);
      return `<div class="chr bk-chr ${isNew ? (left < 50 ? "a-left" : "a-right") : ""}" data-id="${id}" style="left:${left}%">
        <div class="body"><span>${ch.emoji}</span></div><div class="nm">${esc(ch.name)}</div></div>`;
    }).join("");
    const props = (pg.props || []);
    let tokIdx = 0;
    storyTokens = [];
    const text = pg.s.map((sent, si) => {
      let off = 0;
      const html = tokenize(sent[0], book.names).map(t => {
        const start = off; off += t.text.length;
        if (!t.key) return esc(t.text);
        storyTokens.push(t);
        const cj = lvl === 3 && CONJ[t.key] ? " conj" : "";
        return `<span class="w${cj}" data-t="${storyTokens.length - 1}" data-s="${start}" data-e="${off}">${esc(t.text)}</span>`;
      }).join("");
      return `<span class="sent" data-si="${si}">${html}<button class="trchip" data-si="${si}" aria-label="Türkçesi">🇹🇷</button></span>`;
    }).join(" ");
    inner = `<div class="stage cartoon bk-stage ${sc.indoor ? "indoor" : ""}" style="--sky:${sc.sky || "#cfefff"};--ground:${sc.ground || "#8BD46E"};--c:${u.color}">
        ${sc.indoor ? `<div class="wall-stripe"></div>` : `<div class="sun">☀️</div><div class="cloud c1">☁️</div>`}
        <div class="ground"></div>
        ${(sc.deco || []).slice(0, 2).map((d, k) => `<div class="deco d${k}">${d}</div>`).join("")}
        <div class="props ${props.length > 5 ? "many" : ""} ${n ? "" : "solo"}">${props.map((p, k) => `<span class="a-pop" style="animation-delay:${0.3 + k * 0.12}s"><i>${p}</i></span>`).join("")}</div>
        ${chars}
      </div>
      <div class="bk-text" id="bktext">${text}</div>
      <div class="bk-num">${page} / ${total}</div>`;
  }
  const playing = bk.playing;
  $app.innerHTML = topbar("📚 Hikaye Kitabı", esc(book.tr)) +
    `<div class="book-wrap">
      <div class="book" id="book" style="--c:${u.color}">
        <div class="bk-page ${route.dir === -1 ? "turn-back" : route.dir === 1 ? "turn" : ""}">${inner}</div>
      </div>
      <button class="bk-arrow left" ${page === 0 ? "disabled" : ""} onclick="bookGo(${page - 1}, true)" aria-label="Önceki sayfa">◀</button>
      <button class="bk-arrow right" ${page === total + 1 ? "disabled" : ""} onclick="bookGo(${page + 1}, true)" aria-label="Sonraki sayfa">▶</button>
    </div>
    ${page >= 1 && page <= total ? `<div class="row bk-tools">
      <button class="btn ${playing ? "orange" : "green"}" id="bkplay" onclick="bookPlay()">${playing ? "⏸️ Durdur" : "🎧 Bana oku"}</button>
      <button class="btn light" onclick="bookReadPage(false)">🔊 Bu sayfayı oku</button>
    </div>
    <p class="hint" style="text-align:center">👆 Kelimeye dokun: anlamı · 🇹🇷'ye dokun ya da cümleye basılı tut: Türkçesi${lvl === 3 ? `<br><span class="w conj" style="cursor:default">because</span> gibi renkli kelimeler <b>bağlaç</b>tır 🔗` : ""}</p>` : ""}`;
  bindBookText();
  bindSwipe(page);
  if (page >= 1 && page <= total && playing) setTimeout(() => bookReadPage(true), 900);
}

function bindSwipe(page) {
  const book = document.getElementById("book");
  let sx = null, sy = null;
  book.addEventListener("touchstart", e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  book.addEventListener("touchend", e => {
    if (sx === null) return;
    const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    sx = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) bookGo(page + (dx < 0 ? 1 : -1), true);
  });
}

// Kelimeye dokun = anlam, 🇹🇷 ya da basılı tut = cümlenin Türkçesi
function bindBookText() {
  const box = document.getElementById("bktext");
  if (!box) return;
  let timer = null, longDone = false;
  const startPress = e => {
    const sent = e.target.closest(".sent"); if (!sent) return;
    longDone = false;
    timer = setTimeout(() => { longDone = true; bookPause(); showSentence(+sent.dataset.si); }, 550);
  };
  const cancel = () => clearTimeout(timer);
  box.addEventListener("touchstart", startPress, { passive: true });
  box.addEventListener("mousedown", startPress);
  ["touchend", "touchmove", "mouseup", "mouseleave"].forEach(ev => box.addEventListener(ev, cancel, { passive: true }));
  box.addEventListener("contextmenu", e => e.preventDefault());
  box.addEventListener("click", e => {
    if (longDone) { longDone = false; return; }
    const chip = e.target.closest(".trchip");
    if (chip) { bookPause(); showSentence(+chip.dataset.si); return; }
    const w = e.target.closest(".w");
    if (w) { bookPause(); showWord(+w.dataset.t, w); }
  });
}

function showSentence(si) {
  const s = bk.book.pages[bk.page - 1].s[si];
  document.querySelectorAll(".sent.sel").forEach(x => x.classList.remove("sel"));
  const el = document.querySelector(`.sent[data-si="${si}"]`); if (el) el.classList.add("sel");
  document.querySelectorAll(".sheet-bg").forEach(x => x.remove());
  const bg = document.createElement("div"); bg.className = "sheet-bg";
  bg.onclick = e => { if (e.target === bg) closeSheet(); };
  bg.innerHTML = `<div class="sheet">
    <div class="sen-en">🇬🇧 ${esc(s[0])}</div>
    <div class="sen-tr">🇹🇷 ${esc(s[1])}</div>
    <div class="row">
      <button class="btn light" onclick="speak(bk.book.pages[bk.page-1].s[${si}][0])">🔊 İngilizce</button>
      <button class="btn orange" onclick="speak(bk.book.pages[bk.page-1].s[${si}][1], state.rate, null, 'tr-TR')">🔊 Türkçe</button>
      <button class="btn" onclick="closeSheet()">Tamam 👍</button>
    </div>
  </div>`;
  document.body.appendChild(bg);
}

// Sayfayı cümle cümle oku: okunan cümle sarı, okunan kelime parlak
function bookReadPage(auto) {
  if (!bk || route.name !== "story") return;
  const page = bk.page, pg = bk.book.pages[page - 1];
  if (!pg) return;
  const tok = ++bk.token;
  const readSent = si => {
    if (!bk || tok !== bk.token) return;
    clearHighlight();
    if (si >= pg.s.length) {
      if (auto && bk.playing) setTimeout(() => { if (bk && tok === bk.token && bk.playing) bookGo(page + 1); }, 1400);
      return;
    }
    const s = pg.s[si];
    const sentEl = document.querySelector(`.sent[data-si="${si}"]`);
    if (sentEl) sentEl.classList.add("reading");
    // konuşan karakter
    document.querySelectorAll(".bk-chr").forEach(el => el.classList.remove("talking", "act-jump", "act-spin", "act-shake", "act-dance"));
    if (s[2]) {
      const c = document.querySelector(`.bk-chr[data-id="${s[2]}"]`);
      if (c) { c.classList.add("talking"); if (s[3]) { void c.offsetWidth; c.classList.add("act-" + s[3]); } }
    }
    const words = sentEl ? [...sentEl.querySelectorAll(".w")] : [];
    let gotBoundary = false, estTimer = null;
    window.__ttsWord = (start) => {
      if (!bk || tok !== bk.token) return;
      gotBoundary = true; clearTimeout(estTimer);
      words.forEach(w => w.classList.toggle("now", +w.dataset.s <= start && start < +w.dataset.e));
    };
    // ses motoru kelime bilgisi vermezse tahmini vurgulama
    const estimate = (k) => {
      if (!bk || tok !== bk.token || gotBoundary || k >= words.length) return;
      words.forEach((w, j) => w.classList.toggle("now", j === k));
      const len = words[k].textContent.length;
      estTimer = setTimeout(() => estimate(k + 1), (180 + len * 62) / state.rate);
    };
    setTimeout(() => { if (!gotBoundary) estimate(0); }, 450);
    let finished = false;
    const next = () => {
      if (finished) return; finished = true; clearTimeout(estTimer);
      if (!bk || tok !== bk.token) return;
      setTimeout(() => readSent(si + 1), 500);
    };
    const pitch = s[2] && CAST[s[2]] ? Math.max(0.8, Math.min(1.4, CAST[s[2]].pitch)) : 1;
    speak(s[0], state.rate, next, "en-US", pitch);
    setTimeout(next, 2200 + s[0].length * 85 / state.rate);
  };
  readSent(0);
}
function clearHighlight() {
  document.querySelectorAll(".sent.reading").forEach(x => x.classList.remove("reading"));
  document.querySelectorAll(".w.now").forEach(x => x.classList.remove("now"));
}
function bookPause() {
  if (!bk) return;
  bk.playing = false; bk.token++; stopSpeak(); clearHighlight();
  document.querySelectorAll(".bk-chr").forEach(el => el.classList.remove("talking"));
  const b = document.getElementById("bkplay"); if (b) { b.className = "btn green"; b.textContent = "🎧 Bana oku"; }
}
window.bookPlay = function () {
  if (!bk) return;
  if (bk.playing) { bookPause(); return; }
  bk.playing = true;
  const b = document.getElementById("bkplay"); if (b) { b.className = "btn orange"; b.textContent = "⏸️ Durdur"; }
  closeSheet(); bookReadPage(true);
};
window.bookStart = function (play) { bk.playing = play; bookGo(1); };
window.bookGo = function (p, manual) {
  if (!bk) return;
  const total = bk.book.pages.length;
  if (p < 0 || p > total + 1) return;
  if (manual && bk.playing && p > total) bk.playing = false;
  route.dir = p > (route.page || 0) ? 1 : -1;
  route.page = p;
  stopSpeak(); closeSheet();
  renderStory();
};

function renderStoryQuestion(u) {
  const lvl = route.lvl || 2, book = bookFor(u, lvl) || getBook(u);
  if (!route.order) route.order = shuffle(book.options.map((_, k) => k));
  $app.innerHTML = topbar("📚 Hikaye Sorusu", esc(u.tr)) +
    `<div class="panel">
      <div style="font-size:64px">${book.cover}</div>
      <p class="hint">Hikayeyi hatırla 🤔</p>
      <h2 style="margin:6px 0 0">${esc(book.q)}</h2>
      <div class="opts">${route.order.map(k => `<button class="opt" onclick="answerStory(this,${k})">${book.options[k][1]}<small>${esc(book.options[k][0])}</small></button>`).join("")}</div>
      <div class="row"><button class="btn light" onclick="go('story',{id:'${u.id}',lvl:${lvl},page:1,play:false},true)">📖 Hikayeye dön</button></div>
    </div>`;
}
window.answerStory = function (el, k) {
  const u = unitById(route.id), lvl = route.lvl || 2, book = bookFor(u, lvl) || getBook(u);
  if (route.answered) return;
  if (k === book.answer) {
    route.answered = true; el.classList.add("right"); beep(true); speak(book.options[k][0]);
    const stars = route.tries === 0 ? 3 : route.tries === 1 ? 2 : 1;
    setTimeout(() => {
      if (lvl === 2) return finishStep(u.id, "story", stars, "Hikayeyi okudun ve soruyu bildin!");
      state.books = state.books || {};
      const key = u.id + ":" + lvl;
      state.books[key] = Math.max(state.books[key] || 0, stars);
      const st = stats(), fresh = [];
      BADGES.forEach(b => { if (!state.badges.includes(b.id) && b.test(st)) { state.badges.push(b.id); fresh.push(b.id); } });
      save();
      go("result", { id: u.id, step: "story", stars, note: `${LEVELS[lvl].stars} ${LEVELS[lvl].name} kitabı bitirdin!`, fresh }, true);
    }, 1000);
  } else {
    route.tries++; el.classList.remove("wrong"); void el.offsetWidth; el.classList.add("wrong"); beep(false);
    toast("Tekrar dene! 💪", 900);
  }
};

/* ================== Kitaplığım ================== */
function bookStars(u, lvl) { return lvl === 2 ? (state.steps[u.id] || {}).story : (state.books || {})[u.id + ":" + lvl]; }
function bookCard(u, lvl) {
  const bkk = bookFor(u, lvl); if (!bkk) return "";
  const done = bookStars(u, lvl);
  return `<button class="bookcard" style="--c:${u.color}" onclick="go('story',{id:'${u.id}',lvl:${lvl}})">
    ${done ? `<span class="done">✅</span>` : ""}
    <div class="bc-cover">${bkk.cover}<span class="bc-lvl l${lvl}">${LEVELS[lvl].stars}</span></div>
    <div class="bc-t">${esc(bkk.title)}</div><div class="bc-s">${esc(bkk.tr)} · ${bkk.pages.length} sayfa</div></button>`;
}
function renderLibrary() {
  const lvl = route.lvl || 1;
  const list = UNITS.filter(u => bookFor(u, lvl));
  $app.innerHTML = topbar("📚 Kitaplığım", "Kolaydan zora sesli kitaplar") +
    `<div class="lvltabs">${[1, 2, 3].map(l => `<button class="lvltab l${l} ${l === lvl ? "on" : ""}" onclick="route.lvl=${l};renderLibrary()">
      <b>${LEVELS[l].stars}</b><span>${LEVELS[l].name}</span></button>`).join("")}</div>
    <p class="hint" style="text-align:center">${LEVELS[lvl].desc}</p>
    <div class="shelf">${list.map(u => bookCard(u, lvl)).join("")}</div>`;
}
function levelCards() {
  return `<div class="lvlcards">${[1, 2, 3].map(l => {
    const list = UNITS.filter(u => bookFor(u, l)), done = list.filter(u => bookStars(u, l)).length;
    return `<button class="lvlcard l${l}" onclick="go('library',{lvl:${l}})">
      <div class="lc-st">${LEVELS[l].stars}</div><div class="lc-n">${LEVELS[l].name}</div>
      <div class="lc-d">${list.length} kitap · ✅ ${done}</div></button>`;
  }).join("")}</div>`;
}

// Kitaplar için ek sözlük
Object.assign(DICT, {
  // kalıplar
  "wakes up": "uyanır", "turns on": "açar (cihazı)", "get in": "binerler", "take out": "çıkarın", "takes out": "çıkarır",
  "pencil case": "kalem kutusu", "fruit salad": "meyve salatası", "hot chocolate": "sıcak çikolata", "good night": "iyi geceler",
  "nice to meet you": "tanıştığıma memnun oldum", "break time": "teneffüs", "don't worry": "merak etme", "years old": "yaşında",
  "see you tomorrow": "yarın görüşürüz", "look for": "aramak", "falls down": "düşer", "come down": "aşağı inmek",
  "climbs up": "yukarı tırmanır", "slides down": "aşağı kayar", "up and down": "yukarı aşağı", "very well": "çok iyi",
  "a little shy": "biraz utangaç", "how old": "kaç yaşında", "comes in": "içeri girer", "come again": "tekrar gelmek", "next time": "bir dahaki sefere",
  "it means": "bu ... demek", "good at": "-de iyi", "too": "de, da; ayrıca",
  // kelimeler
  "again": "tekrar", "all": "hepsi, bütün", "animals": "hayvanlar", "around": "etrafında", "ask": "sormak", "asks": "sorar",
  "back": "geri", "barn": "ahır", "basket": "sepet", "be": "olmak", "beep": "bip (robot sesi)", "behind": "arkasında",
  "bell": "zil", "both": "ikisi de", "bowl": "kase, kavanoz", "break": "teneffüs, ara", "brings": "getirir", "busy": "yoğun, meşgul",
  "calls": "seslenir", "carrot": "havuç", "case": "kutu", "cherries": "kirazlar", "children": "çocuklar", "claps": "çırpar (el)",
  "class": "sınıf (öğrenciler)", "classroom": "sınıf", "color": "renk", "colorful": "renkli", "come": "gelmek", "comes": "gelir",
  "crash": "güm! (düşme sesi)", "cup": "fincan", "cuts": "keser", "day": "gün", "dirty": "kirli", "don't": "-me, -ma (yapma)",
  "down": "aşağı", "driver": "şoför", "eating": "yiyor", "eraser": "silgi", "every": "her", "everyone": "herkes", "face": "yüz",
  "falls": "düşer", "farm": "çiftlik", "fence": "çit", "first": "önce, ilk", "from": "-den, -dan", "fur": "tüy, kürk",
  "game": "oyun", "garden": "bahçe", "get": "almak, getirmek", "gets": "getirir, alır", "glass": "cam", "going": "gidiyor",
  "grandma's": "büyükannenin", "grandpa's": "dedenin", "grape": "üzüm (tane)", "hears": "duyar", "help": "yardım etmek",
  "here": "işte, burada", "hi": "selam", "his": "onun (erkek)", "holds": "tutar", "honey": "bal", "into": "içine", "kick": "tekmelemek, vurmak",
  "ladder": "merdiven", "lake": "göl", "late": "geç", "laugh": "gülmek", "laughs": "güler", "little": "küçük", "long": "uzun",
  "make": "yapmak", "many": "birçok, çok", "match": "maç", "means": "anlamına gelir", "meet": "tanışmak", "meow": "miyav",
  "missing": "kayıp", "mmm": "mmm (lezzetli!)", "monday": "pazartesi", "much": "çok", "near": "yanında, yakınında", "next": "sonra, sonraki",
  "nice": "güzel, hoş", "night": "gece", "noisy": "gürültülü", "not": "değil", "numbers": "sayılar", "of": "-in, -ın (bir ... dolusu)",
  "oh": "ah! oh!", "ok": "iyi, tamam", "old": "eski; yaşlı", "our": "bizim", "over": "üzerinden", "paint": "boya; boyamak", "paints": "boyar",
  "park": "park", "part": "kısım, parça", "picture": "resim", "pond": "gölet", "puddle": "su birikintisi", "put": "koymak", "puts": "koyar",
  "quack": "vak (ördek sesi)", "ribbit": "vırak (kurbağa sesi)", "rings": "çalar", "robo's": "Robo'nun", "salad": "salata",
  "saturday": "cumartesi", "say": "söylemek, demek", "shy": "utangaç", "singing": "şarkı söylüyor", "sleep": "uyumak", "sleeping": "uyuyor",
  "slide": "kaydırak; kaymak", "slides": "kayar", "slowly": "yavaşça", "smiles": "gülümser", "so": "çok, öyle", "sock": "çorap",
  "soft": "yumuşak", "some": "biraz, birkaç", "song": "şarkı", "sorry": "özür dilerim", "sound": "ses", "square": "kare",
  "stand": "durmak, ayakta durmak", "stands": "durur", "stop": "dur; bırak", "sunday": "pazar", "sweet": "tatlı", "take": "almak", "takes": "alır",
  "their": "onların", "them": "onları, onlarla", "these": "bunlar", "time": "zaman", "together": "birlikte", "tomorrow": "yarın",
  "touches": "dokunur", "tree": "ağaç", "turns": "çevirir, açar", "tweet": "cik (kuş sesi)", "use": "kullanmak", "visits": "ziyaret eder",
  "wait": "bekle", "wakes": "uyanır", "washes": "yıkar", "wave": "el sallamak; sallamak", "waves": "el sallar; sallar", "well": "iyi",
  "wheee": "viii! (eğlence sesi)", "without": "olmadan, -sız", "woof": "hav (köpek sesi)", "worry": "endişelenmek", "write": "yazmak",
  "years": "yıllar", "ms": "Bayan (öğretmen)", "ay": "Ay (isim)",
});

// ================== EKSTRA KONULARIN UZUN KİTAPLARI ==================
CAST.dad = { name: "Dad", tr: "Baba", emoji: "👨", pitch: 0.8 };

Object.assign(BOOKS, {
  family: { title: "Our Family Picnic", tr: "Ailemizle Piknik", cover: "🧺", scene: "family",
    pages: [
      P(["mom", "dad", "mert", "ece"], ["☀️", "🧺"], ["It is Saturday, and the sun is shining.", "Cumartesi ve güneş parlıyor."], ["Mert's family is going on a picnic today.", "Mert'in ailesi bugün pikniğe gidiyor.", "mert", "jump"]),
      P(["mom"], ["🥪", "🧃"], ["Mother makes sandwiches and puts some juice in the basket.", "Annesi sandviç yapar ve sepete biraz meyve suyu koyar.", "mom"]),
      P(["dad"], ["🚗", "🧺"], ["Father puts the basket in the car.", "Babası sepeti arabaya koyar.", "dad"], ["\"Is everyone ready?\" he asks.", "\"Herkes hazır mı?\" diye sorar.", "dad"]),
      P(["mert", "ece"], ["🙋", "🙋"], ["\"We are ready!\" say Mert and his sister Ece.", "\"Hazırız!\" der Mert ve kız kardeşi Ece.", "mert", "jump"]),
      P(["grandma", "mert", "ece", "grandpa"], ["🏡", "🎂", "🪁"], ["First, they go to Grandma and Grandpa's house.", "Önce büyükanne ve dedenin evine giderler."], ["Grandma has a big cake, and Grandpa has a kite.", "Büyükannenin kocaman bir pastası, dedenin de bir uçurtması var.", "grandpa", "dance"]),
      P(["mom", "dad", "grandma", "grandpa"], ["🌳", "🍎", "🥪"], ["The family sits under a big tree near the river.", "Aile nehrin yanındaki büyük bir ağacın altına oturur."], ["They eat sandwiches, apples and cake.", "Sandviç, elma ve pasta yerler.", "grandma"]),
      P(["grandpa", "mert"], ["🪁", "💨"], ["After lunch, Grandpa and Mert fly the kite.", "Öğle yemeğinden sonra dede ve Mert uçurtma uçurur.", "grandpa"], ["It goes up, up, up into the blue sky!", "Yukarı, yukarı, mavi gökyüzüne yükselir!", "mert", "jump"]),
      P(["ece", "grandma", "mom"], ["🌸", "🌼"], ["Ece and Grandma pick some flowers for Mother.", "Ece ve büyükanne anne için biraz çiçek toplar.", "ece"], ["\"Thank you, my sweet girl!\" says Mother.", "\"Teşekkürler tatlı kızım!\" der annesi.", "mom", "dance"]),
      P(["dad", "mert", "ece"], ["⚽", "🥅"], ["Then Father plays football with the children.", "Sonra babası çocuklarla futbol oynar.", "dad"], ["Ece kicks the ball, and she scores a goal!", "Ece topa vurur ve gol atar!", "ece", "jump"]),
      P(["mom", "dad", "mert", "ece"], ["📸"], ["At the end of the day, Father takes a photo.", "Günün sonunda babası bir fotoğraf çeker.", "dad"], ["\"Everyone, say cheese!\"", "\"Herkes, gülümseyin!\"", "dad", "jump"]),
      P(["mom", "dad", "mert", "ece"], ["❤️", "🏠"], ["They go home happy and tired.", "Eve mutlu ve yorgun dönerler."], ["Mert says, \"I love my family!\"", "Mert \"Ailemi çok seviyorum!\" der.", "mert", "dance"]),
    ],
    q: "Uçurtmayı kim getirdi?", options: [["Grandpa", "👴"], ["Mother", "👩"], ["Ece", "👧🏼"]], answer: 0 },

  food: { title: "Breakfast for Grandma", tr: "Büyükanneye Kahvaltı", cover: "🍳", scene: "food", names: { "Can": "Can (isim)" },
    pages: [
      P(["can", "zeynep"], ["🌅"], ["It is Sunday morning, and Grandma is still sleeping.", "Pazar sabahı ve büyükanne hâlâ uyuyor."], ["\"Let's make breakfast for Grandma!\" says Zeynep.", "\"Haydi büyükanneye kahvaltı hazırlayalım!\" der Zeynep.", "zeynep", "jump"]),
      P(["can"], ["🍞", "🧀"], ["Can puts some bread and cheese on a plate.", "Can bir tabağa biraz ekmek ve peynir koyar.", "can"]),
      P(["zeynep"], ["🥚", "❓"], ["Zeynep wants to cook some eggs, but she can't use the stove.", "Zeynep biraz yumurta pişirmek istiyor ama ocağı kullanamıyor.", "zeynep", "shake"]),
      P(["zeynep", "dad"], ["🍳"], ["So Father helps her.", "Bu yüzden babası ona yardım eder."], ["He cooks the eggs in a pan.", "Yumurtaları tavada pişirir.", "dad"]),
      P(["can"], ["🥛", "🧃"], ["Can pours a glass of milk and a glass of orange juice.", "Can bir bardak süt ve bir bardak portakal suyu doldurur.", "can"], ["Oops! There is some milk on the table.", "Hoppala! Masada biraz süt var.", "can", "shake"]),
      P(["zeynep"], ["🍯", "🫒", "🍅"], ["Zeynep puts honey, olives and tomatoes on the table.", "Zeynep masaya bal, zeytin ve domates koyar.", "zeynep"]),
      P(["can", "zeynep", "dad"], ["🌼", "💧"], ["Then she puts a little flower in a glass of water.", "Sonra bir bardak suya küçük bir çiçek koyar.", "zeynep"], ["Now the table is beautiful.", "Artık masa çok güzel.", "can", "dance"]),
      P(["can", "zeynep", "grandma"], ["😮"], ["Grandma comes into the kitchen.", "Büyükanne mutfağa gelir."], ["\"Oh! What a big breakfast!\" she says.", "\"Aa! Ne kocaman bir kahvaltı!\" der.", "grandma", "jump"]),
      P(["can", "zeynep", "grandma", "dad"], ["😋", "🍳", "🍞"], ["Everyone sits down and eats together.", "Herkes oturur ve birlikte yer."], ["The eggs are hot, and the bread is fresh.", "Yumurtalar sıcak, ekmek taze.", "dad"]),
      P(["grandma"], ["🍦"], ["\"Thank you, my dears,\" says Grandma.", "\"Teşekkür ederim canlarım\" der büyükanne.", "grandma"], ["\"After lunch, I will buy you some ice cream!\"", "\"Öğle yemeğinden sonra size dondurma alacağım!\"", "grandma", "dance"]),
      P(["can", "zeynep"], ["🎉", "🍦"], ["\"Hooray!\" shout Can and Zeynep.", "\"Yaşasın!\" diye bağırır Can ve Zeynep.", "can", "jump"]),
    ],
    q: "Yumurtaları kim pişirdi?", options: [["Father", "👨"], ["Can", "👦🏻"], ["Grandma", "👵"]], answer: 0 },

  toys: { title: "The Toy Shop", tr: "Oyuncakçı Dükkanı", cover: "🧸", scene: "toys",
    pages: [
      P(["grandpa", "ece", "mert"], ["🏪"], ["Grandpa takes Ece and Mert to the toy shop.", "Dede Ece'yi ve Mert'i oyuncakçıya götürür."], ["\"You can choose one toy each,\" he says.", "\"Her biriniz bir oyuncak seçebilirsiniz\" der.", "grandpa"]),
      P(["ece", "mert"], ["🧸", "🚗", "🤖", "🪆"], ["The shop is full of toys.", "Dükkan oyuncaklarla dolu."], ["There are dolls, cars, robots and teddy bears.", "Oyuncak bebekler, arabalar, robotlar ve oyuncak ayılar var.", "mert", "jump"]),
      P(["mert"], ["🚂"], ["Mert sees a long red train.", "Mert uzun, kırmızı bir tren görür."], ["\"Choo choo! I want this train!\" he says.", "\"Çuf çuf! Bu treni istiyorum!\" der.", "mert", "dance"]),
      P(["ece"], ["🪆", "🪁"], ["Ece looks at a doll with a pink dress.", "Ece pembe elbiseli bir oyuncak bebeğe bakar.", "ece"], ["Then she looks at a big blue kite.", "Sonra büyük mavi bir uçurtmaya bakar.", "ece"]),
      P(["ece"], ["🤔"], ["\"I can't choose! I like the doll and the kite,\" says Ece.", "\"Seçemiyorum! Oyuncak bebeği de uçurtmayı da seviyorum\" der Ece.", "ece", "shake"]),
      P(["grandpa", "mert"], ["🥁", "🔊"], ["Mert finds a drum and plays it. Boom, boom, boom!", "Mert bir davul bulur ve çalar. Bum, bum, bum!", "mert", "jump"], ["\"Mert, that is very noisy!\" laughs Grandpa.", "\"Mert, bu çok gürültülü!\" diye güler dede.", "grandpa"]),
      P(["ece", "grandpa"], ["💡"], ["Grandpa has an idea.", "Dedenin aklına bir fikir gelir."], ["\"Ece, the kite is a good toy for a windy day. We can fly it together.\"", "\"Ece, uçurtma rüzgârlı bir gün için güzel bir oyuncak. Birlikte uçurabiliriz.\"", "grandpa"]),
      P(["ece", "grandpa"], ["🪁"], ["\"Yes! I want the kite!\" says Ece.", "\"Evet! Uçurtmayı istiyorum!\" der Ece.", "ece", "jump"]),
      P(["grandpa", "ece", "mert"], ["🎈"], ["The shopkeeper gives them a balloon too.", "Dükkancı onlara bir de balon verir."], ["\"Thank you!\" say the children.", "\"Teşekkürler!\" der çocuklar.", "mert", "jump"]),
      P(["grandpa", "ece", "mert"], ["🚂", "🪁", "🌳"], ["At home, Mert plays with his new train.", "Evde Mert yeni treniyle oynar.", "mert"], ["And on Saturday, Ece and Grandpa fly the kite in the park.", "Cumartesi günü de Ece ve dede parkta uçurtma uçurur.", "ece", "dance"]),
    ],
    q: "Mert hangi oyuncağı aldı?", options: [["train", "🚂"], ["drum", "🥁"], ["doll", "🪆"]], answer: 0 },

  clothes: { title: "Snow Day!", tr: "Karlı Gün!", cover: "⛄", scene: "clothes",
    pages: [
      P(["ali"], ["❄️", "🪟"], ["Ali looks out of the window.", "Ali pencereden dışarı bakar."], ["Everything is white. It is snowing!", "Her yer beyaz. Kar yağıyor!", "ali", "jump"]),
      P(["ali", "mom"], ["⛄"], ["\"Mom, can I play in the snow?\" asks Ali.", "\"Anne, karda oynayabilir miyim?\" diye sorar Ali.", "ali"], ["\"Yes, but it is very cold. Put on your warm clothes,\" says Mom.", "\"Evet, ama hava çok soğuk. Sıcak tutan kıyafetlerini giy\" der annesi.", "mom"]),
      P(["ali"], ["👕", "👖"], ["Ali puts on his shirt and his trousers.", "Ali tişörtünü ve pantolonunu giyer.", "ali"]),
      P(["ali"], ["🧦", "🧦", "🥾"], ["He puts on two pairs of socks.", "İki çift çorap giyer."], ["Then he puts on his big boots.", "Sonra büyük botlarını giyer.", "ali", "jump"]),
      P(["ali"], ["🧥", "🧣", "🧢"], ["He puts on his coat, his scarf and his hat.", "Montunu, atkısını ve şapkasını giyer.", "ali", "spin"]),
      P(["ali", "mom"], ["😂", "🥾"], ["\"Mom, I am ready!\" says Ali.", "\"Anne, hazırım!\" der Ali.", "ali", "jump"], ["Mom laughs. \"Ali, your boots are on the wrong feet!\"", "Annesi güler. \"Ali, botların ters ayaklarında!\"", "mom", "dance"]),
      P(["ali"], ["🥾", "🔄"], ["Ali looks down and laughs too.", "Ali aşağı bakar ve o da güler."], ["He changes his boots. Now they are on the right feet.", "Botlarını değiştirir. Artık doğru ayaklarda.", "ali", "spin"]),
      P(["ali", "mom"], ["🧤"], ["\"Don't forget your gloves!\" says Mom.", "\"Eldivenlerini unutma!\" der annesi.", "mom"], ["Ali puts on his red gloves.", "Ali kırmızı eldivenlerini giyer.", "ali"]),
      P(["ali", "max"], ["⛄", "🥕", "🎩"], ["Outside, Ali makes a big snowman with his dog, Max.", "Dışarıda Ali köpeği Max ile kocaman bir kardan adam yapar.", "ali", "dance"], ["The snowman has a carrot nose and Ali's old hat.", "Kardan adamın havuçtan bir burnu ve Ali'nin eski şapkası var.", "max", "jump"]),
      P(["ali", "mom"], ["☕", "🍫"], ["After an hour, Ali comes in. His nose is red, and his hands are cold.", "Bir saat sonra Ali içeri gelir. Burnu kırmızı, elleri soğuk.", "ali", "shake"], ["Mom gives him a cup of hot chocolate. \"Thank you, Mom!\"", "Annesi ona bir fincan sıcak çikolata verir. \"Teşekkürler anne!\"", "ali", "jump"]),
    ],
    q: "Ali neyi ters giydi?", options: [["boots", "🥾"], ["hat", "🧢"], ["coat", "🧥"]], answer: 0 },

  weather: { title: "Ece's Weather Week", tr: "Ece'nin Hava Durumu Haftası", cover: "🌦️", scene: "weather",
    pages: [
      P(["ece", "grandma"], ["📅", "🖍️"], ["Ece has a weather chart in her room.", "Ece'nin odasında bir hava durumu tablosu var."], ["Every day, she looks out of the window and draws the weather.", "Her gün pencereden dışarı bakar ve hava durumunu çizer.", "ece"]),
      P(["ece"], ["☀️", "😎"], ["On Monday, it is sunny and hot.", "Pazartesi hava güneşli ve sıcak."], ["Ece wears her sunglasses and her hat.", "Ece güneş gözlüğünü takar ve şapkasını giyer.", "ece", "dance"]),
      P(["ece"], ["🌧️", "☂️"], ["On Tuesday, it is rainy.", "Salı günü hava yağmurlu."], ["Ece takes her umbrella and jumps in the puddles. Splash!", "Ece şemsiyesini alır ve su birikintilerine zıplar. Şap!", "ece", "jump"]),
      P(["ece"], ["☁️", "☁️"], ["On Wednesday, it is cloudy and grey.", "Çarşamba günü hava bulutlu ve gri."], ["There is no sun in the sky.", "Gökyüzünde güneş yok.", "ece", "shake"]),
      P(["ece", "grandma"], ["🌬️", "🧢"], ["On Thursday, it is very windy.", "Perşembe günü hava çok rüzgârlı."], ["The wind blows Grandma's hat away!", "Rüzgâr büyükannenin şapkasını uçurur!", "grandma", "spin"]),
      P(["ece", "grandma"], ["🏃", "🧢"], ["Ece runs after the hat and catches it.", "Ece şapkanın peşinden koşar ve onu yakalar.", "ece", "jump"], ["\"Thank you, Ece!\" says Grandma.", "\"Teşekkürler Ece!\" der büyükanne.", "grandma"]),
      P(["ece"], ["❄️", "⛄"], ["On Friday, it is snowy and cold.", "Cuma günü hava karlı ve soğuk."], ["Ece makes a little snowman in the garden.", "Ece bahçede küçük bir kardan adam yapar.", "ece", "dance"]),
      P(["ece", "grandma"], ["🌦️"], ["On Saturday, it is sunny and rainy at the same time.", "Cumartesi günü hava aynı anda hem güneşli hem yağmurlu."], ["\"What is the weather like today?\" asks Grandma.", "\"Bugün hava nasıl?\" diye sorar büyükanne.", "grandma"]),
      P(["ece", "grandma"], ["🌈"], ["Ece looks up and smiles. \"Look, Grandma! A rainbow!\"", "Ece yukarı bakar ve gülümser. \"Bak büyükanne! Bir gökkuşağı!\"", "ece", "jump"]),
      P(["ece", "grandma"], ["📅", "🌈"], ["Ece draws a big rainbow on her weather chart.", "Ece hava durumu tablosuna kocaman bir gökkuşağı çizer.", "ece"], ["\"This is my favorite weather!\" she says.", "\"Bu benim en sevdiğim hava!\" der.", "ece", "dance"]),
    ],
    q: "Rüzgârlı günde ne uçtu?", options: [["hat", "🧢"], ["umbrella", "☂️"], ["kite", "🪁"]], answer: 0 },

  feelings: { title: "Mert's Big Day", tr: "Mert'in Büyük Günü", cover: "😊", scene: "feelings", names: { "Can": "Can (isim)" },
    pages: [
      P(["mert"], ["😴"], ["Mert wakes up. He is very sleepy.", "Mert uyanır. Çok uykulu.", "mert"], ["\"I don't want to go to school today,\" he says.", "\"Bugün okula gitmek istemiyorum\" der.", "mert", "shake"]),
      P(["mert", "mom"], ["😨", "📝"], ["\"Why, Mert?\" asks Mom.", "\"Neden Mert?\" diye sorar annesi.", "mom"], ["\"Today we have a test. I am scared,\" says Mert.", "\"Bugün sınavımız var. Korkuyorum\" der Mert.", "mert", "shake"]),
      P(["mert", "mom"], ["🤗", "❤️"], ["Mom gives him a big hug.", "Annesi ona kocaman sarılır.", "mom"], ["\"Don't be scared. You can do it!\" she says.", "\"Korkma. Sen yapabilirsin!\" der.", "mom", "dance"]),
      P(["mert", "can"], ["😠", "⚽"], ["At school, Can takes Mert's ball and runs away.", "Okulda Can, Mert'in topunu alır ve kaçar.", "can", "jump"], ["Mert is angry! \"Give me my ball!\"", "Mert kızgın! \"Topumu ver!\"", "mert", "shake"]),
      P(["mert", "can"], ["😔", "⚽"], ["Can stops and says, \"Sorry, Mert. It is only a game.\"", "Can durur ve \"Özür dilerim Mert. Sadece bir oyun\" der.", "can"], ["Mert is not angry now. \"OK, let's play together.\"", "Mert artık kızgın değil. \"Tamam, birlikte oynayalım.\"", "mert", "jump"]),
      P(["teacher", "mert", "can"], ["📝"], ["In the classroom, the teacher gives the test.", "Sınıfta öğretmen sınavı dağıtır.", "teacher"], ["Mert reads the questions. They are easy!", "Mert soruları okur. Kolaylar!", "mert", "jump"]),
      P(["mert"], ["😮", "✅"], ["Mert is surprised. \"I know all the answers!\"", "Mert şaşırır. \"Bütün cevapları biliyorum!\"", "mert", "spin"]),
      P(["mert", "can"], ["😋", "🍲", "🍞"], ["At lunch time, Mert is very hungry.", "Öğle yemeği vaktinde Mert çok aç."], ["He eats all his soup and bread.", "Bütün çorbasını ve ekmeğini yer.", "mert"]),
      P(["teacher", "mert"], ["🌟"], ["In the afternoon, the teacher says, \"Mert, very good! You have a star!\"", "Öğleden sonra öğretmen \"Mert, çok güzel! Bir yıldız kazandın!\" der.", "teacher"], ["Mert is so happy!", "Mert çok mutlu!", "mert", "dance"]),
      P(["mert", "mom"], ["😊", "🏠"], ["At home, Mert tells Mom about his day.", "Evde Mert annesine gününü anlatır.", "mert"], ["\"I was sleepy, scared and angry. But now I am happy!\"", "\"Uykuluydum, korkmuştum ve kızgındım. Ama şimdi mutluyum!\"", "mert", "jump"]),
    ],
    q: "Can topu alınca Mert nasıl hissetti?", options: [["angry", "😠"], ["happy", "😊"], ["sleepy", "😴"]], answer: 0 },

  house: { title: "Hide and Seek", tr: "Saklambaç", cover: "🙈", scene: "house",
    pages: [
      P(["elif", "ali"], ["🏠", "🌧️"], ["It is raining, so Elif and Ali play inside the house.", "Yağmur yağıyor, bu yüzden Elif ve Ali evin içinde oynar."], ["\"Let's play hide and seek!\" says Ali.", "\"Haydi saklambaç oynayalım!\" der Ali.", "ali", "jump"]),
      P(["elif"], ["🙈", "🔟"], ["Elif closes her eyes and counts to ten.", "Elif gözlerini kapatır ve ona kadar sayar.", "elif"], ["\"One, two, three, ten! Ready or not, here I come!\"", "\"Bir, iki, üç, on! Hazır olsan da olmasan da geliyorum!\"", "elif", "jump"]),
      P(["elif"], ["🛋️"], ["First, she looks in the living room.", "Önce oturma odasına bakar."], ["She looks behind the sofa, but Ali is not there.", "Kanepenin arkasına bakar ama Ali orada değil.", "elif", "shake"]),
      P(["elif"], ["🍽️", "🐱"], ["Then she goes into the kitchen.", "Sonra mutfağa gider."], ["She looks under the table. There is only a cat!", "Masanın altına bakar. Sadece bir kedi var!", "elif", "spin"]),
      P(["elif"], ["🛁", "🦆"], ["She opens the bathroom door.", "Banyo kapısını açar.", "elif"], ["There is a yellow duck in the bath, but there is no Ali.", "Küvette sarı bir ördek var ama Ali yok.", "elif", "shake"]),
      P(["elif"], ["🛏️"], ["Next, she goes into the bedroom.", "Sonra yatak odasına girer."], ["Is Ali under the bed? No, he isn't.", "Ali yatağın altında mı? Hayır, değil.", "elif", "shake"]),
      P(["elif", "max"], ["🚪"], ["Then Max the dog comes and barks, \"Woof, woof!\"", "Sonra köpek Max gelir ve havlar: \"Hav hav!\"", "max", "jump"], ["He runs to the big cupboard.", "Büyük dolaba koşar.", "max"]),
      P(["elif", "max"], ["🚪", "👟", "👟"], ["Elif sees two shoes under the cupboard door.", "Elif dolap kapısının altında iki ayakkabı görür.", "elif"]),
      P(["elif", "ali", "max"], ["😂"], ["She opens the door. \"I can see you, Ali!\"", "Kapıyı açar. \"Seni görüyorum Ali!\"", "elif", "jump"], ["Ali laughs. \"Max, you are a very good detective!\"", "Ali güler. \"Max, sen çok iyi bir dedektifsin!\"", "ali", "dance"]),
      P(["elif", "ali", "max"], ["💡", "🛋️"], ["Now it is Ali's turn to count.", "Şimdi sayma sırası Ali'de.", "ali"], ["Where can Elif hide? Maybe behind the lamp!", "Elif nereye saklanabilir? Belki lambanın arkasına!", "elif", "spin"]),
    ],
    q: "Ali nerede saklanıyordu?", options: [["cupboard", "🚪"], ["bed", "🛏️"], ["bathroom", "🛁"]], answer: 0 },

  transport: { title: "The Big Trip", tr: "Büyük Yolculuk", cover: "🚂", scene: "transport",
    pages: [
      P(["zeynep", "dad", "mom"], ["🧳"], ["Zeynep's family is going to visit Grandma in another city.", "Zeynep'in ailesi başka bir şehirdeki büyükanneyi ziyarete gidiyor."], ["Zeynep packs her bag. She is very excited!", "Zeynep çantasını hazırlar. Çok heyecanlı!", "zeynep", "jump"]),
      P(["zeynep", "dad", "mom"], ["🚕"], ["First, they go to the station by taxi.", "Önce taksiyle istasyona giderler.", "dad"]),
      P(["zeynep", "dad"], ["🚂", "🐄", "🐴"], ["Then they get on a long, fast train.", "Sonra uzun ve hızlı bir trene binerler."], ["Zeynep looks out of the window and sees cows and horses.", "Zeynep pencereden dışarı bakar ve inekler ile atlar görür.", "zeynep"]),
      P(["zeynep", "mom"], ["🚢", "🐦", "⛵"], ["After the train, they take a big ship across the sea.", "Trenden sonra denizi büyük bir gemiyle geçerler."], ["Zeynep sees some birds and a little boat.", "Zeynep birkaç kuş ve küçük bir tekne görür.", "zeynep"]),
      P(["zeynep", "mom"], ["🐬", "🐬"], ["\"Look, Mom! Dolphins!\" says Zeynep.", "\"Bak anne! Yunuslar!\" der Zeynep.", "zeynep", "jump"]),
      P(["zeynep", "dad"], ["🚌", "🚚", "⛰️"], ["On the other side, they get on a red bus.", "Karşı tarafta kırmızı bir otobüse binerler."], ["The bus goes up a hill and past a big truck.", "Otobüs bir tepeye çıkar ve büyük bir kamyonun yanından geçer.", "dad"]),
      P(["zeynep"], ["✈️", "🚁"], ["In the sky, Zeynep sees a plane and a helicopter.", "Gökyüzünde Zeynep bir uçak ve bir helikopter görür."], ["\"One day, I want to fly a plane!\" she says.", "\"Bir gün uçak uçurmak istiyorum!\" der.", "zeynep", "dance"]),
      P(["zeynep", "dad", "mom", "ali"], ["🚲"], ["Near Grandma's house, they see a boy on a bike.", "Büyükannenin evinin yakınında bisikletli bir çocuk görürler."], ["It is Zeynep's cousin, Ali!", "Bu Zeynep'in kuzeni Ali!", "ali", "jump"]),
      P(["zeynep", "ali", "grandma"], ["🏡", "🤗"], ["Grandma runs out of the house and hugs everyone.", "Büyükanne evden koşarak çıkar ve herkese sarılır.", "grandma", "dance"], ["\"How was your trip?\" she asks.", "\"Yolculuğunuz nasıldı?\" diye sorar.", "grandma"]),
      P(["zeynep", "grandma"], ["🚕", "🚂", "🚢", "🚌"], ["\"We came by taxi, train, ship and bus!\" says Zeynep.", "\"Taksiyle, trenle, gemiyle ve otobüsle geldik!\" der Zeynep.", "zeynep", "jump"], ["\"Next time, let's come by rocket!\"", "\"Bir dahaki sefere roketle gelelim!\"", "zeynep", "spin"]),
    ],
    q: "Denizi neyle geçtiler?", options: [["ship", "🚢"], ["bus", "🚌"], ["plane", "✈️"]], answer: 0 },
});
DICT["dad"] = "baba";
Object.assign(DICT, {
  "teddy bears": "oyuncak ayılar", "hide and seek": "saklambaç", "say cheese": "gülümseyin (fotoğrafta)", "runs away": "kaçar",
  "at the same time": "aynı anda", "puts on": "giyer", "put on": "giy", "living room": "oturma odası", "ready or not": "hazır olsan da olmasan da",
  "here i come": "geliyorum", "orange juice": "portakal suyu", "weather chart": "hava durumu tablosu", "snowman": "kardan adam",
  "about": "hakkında", "across": "karşıya, boyunca", "afternoon": "öğleden sonra", "ali's": "Ali'nin", "another": "başka bir",
  "answers": "cevaplar", "away": "uzağa", "barks": "havlar", "bath": "küvet, banyo", "bedroom": "yatak odası", "blows": "eser, uçurur",
  "boom": "bum (davul sesi)", "boots": "botlar", "breakfast": "kahvaltı", "buy": "satın almak", "came": "geldik, geldi", "catches": "yakalar",
  "changes": "değiştirir", "chart": "tablo", "choo": "çuf (tren sesi)", "choose": "seçmek", "city": "şehir", "closes": "kapatır",
  "clothes": "kıyafetler", "cook": "pişirmek", "cooks": "pişirir", "cousin": "kuzen", "cupboard": "dolap", "dears": "canlarım",
  "detective": "dedektif", "dolphins": "yunuslar", "each": "her biri", "easy": "kolay", "end": "son", "everything": "her şey",
  "excited": "heyecanlı", "favorite": "en sevilen", "feet": "ayaklar", "flower": "çiçek", "flowers": "çiçekler", "fly": "uçurmak, uçmak",
  "forget": "unutmak", "fresh": "taze", "friday": "cuma", "full": "dolu", "give": "vermek", "goal": "gol", "grey": "gri", "hide": "saklanmak",
  "hill": "tepe", "him": "onu, ona (erkek)", "hooray": "yaşasın!", "hour": "saat (süre)", "hug": "sarılma", "hugs": "sarılır", "idea": "fikir",
  "inside": "içeride", "isn't": "değil", "know": "bilmek", "maybe": "belki", "mert's": "Mert'in", "olives": "zeytinler", "only": "sadece",
  "oops": "hoppala!", "or": "veya", "other": "diğer", "outside": "dışarıda", "packs": "hazırlar (çanta)", "pairs": "çift", "pan": "tava",
  "past": "yanından geçerek", "photo": "fotoğraf", "pick": "toplamak, seçmek", "picnic": "piknik", "plate": "tabak", "pours": "doldurur, döker",
  "questions": "sorular", "raining": "yağmur yağıyor", "right": "doğru", "river": "nehir", "same": "aynı", "sandwiches": "sandviçler",
  "scores": "atar (gol)", "sea": "deniz", "seek": "aramak", "shining": "parlıyor", "shop": "dükkan", "shopkeeper": "dükkancı",
  "shout": "bağırırlar", "side": "taraf", "snowing": "kar yağıyor", "splash": "şap! (su sesi)", "star": "yıldız", "station": "istasyon",
  "still": "hâlâ", "stove": "ocak", "sunglasses": "güneş gözlüğü", "teddy": "oyuncak ayı", "tells": "anlatır", "test": "sınav", "that": "şu, bu",
  "thursday": "perşembe", "tomatoes": "domatesler", "toy": "oyuncak", "toys": "oyuncaklar", "trip": "yolculuk", "trousers": "pantolon",
  "tuesday": "salı", "turn": "sıra", "umbrella": "şemsiye", "visit": "ziyaret etmek", "warm": "sıcak tutan, ılık", "was": "idi, -di",
  "weather": "hava durumu", "wednesday": "çarşamba", "why": "neden", "will": "-ecek, -acak", "wind": "rüzgâr", "wrong": "yanlış, ters",
  "zeynep's": "Zeynep'in",
});
