/*
 * ─────────────────────────────────────────────────────────────
 *  ХУВИЙН БҮХ ҮГ ЭНЭ ФАЙЛД БАЙНА.
 *  [ ] хаалттай бүх зүйл түр орлуулга — өөрийнхөө үгээр солиорой.
 *
 *  All the personal text lives in this file. Everything in [brackets]
 *  is a temporary placeholder for you to replace with your own words.
 * ─────────────────────────────────────────────────────────────
 *
 *  • Захидал: гацуур дээр хамгийн ихдээ 6 багтана. Нэмэх бол доорх
 *    захидлын блокийг хуулж тавиарай; хасах бол устгаарай.
 *  • `body` — догол мөр бүр тусдаа "..." мөр.
 *  • `date` хоосон ("") бол огноо харагдахгүй.
 *  • `password` — тухайн захидлын 6 оронтой нууц үг (зөвхөн тоо).
 *    Захидал бүрт өөр өөр байж болно. Хоосон ("") бол нууц үггүй нээгдэнэ.
 *    Одоо зөвхөн 4-р захидал нууц үгтэй (060813).
 */
window.GIFT_CONTENT = {
  letters: [
    {
      label: "",
      password: "",
      date: "",
      greeting: "Үзэсгэлэнт Номинд",
      body: [
        "Чамд шинэ жилийн баярын мэнд хүргэе! ;)",
        "Чи минь сайн уу? Одоо 2026 он солигдож, бүх зүйлсийн шинэ эхлэл тавигдах гэж байна. Энэ жил хамгийн сайнаараа хичээж, хамгийн мундаг нь байж, хийхийг хүссэн зүйлсээ хийж, амжилтад хүрч, огт харамсах зүйлгүйгээр өнгөрүүлснийг чинь өөрт тань дахин сануулахыг хүссэн юм.",
        "Хамгийн хайртай зүйлээ хийхдээ гаргадаг тэр харцанд чинь хайртай. Үргэлж гэрэлтдэг тэр нүд дотоод амар амгаланд минь одоо ч оршсоор л байна. Ирэх жил ч гэсэн чи минь шинэ зүйлсийг туршиж, түүндээ дурлаж, улам тод гэрэлтээсэй гэж хүсэж байна. Тэнгэрт гялалзах оддын тоогоор жаргалтай бүх зүйл чам дээр минь буугаасай...",
        "Хэзээ ч битгий шантраарай. Хэзээ ч битгий бууж өгөөрэй, хөөрхөн өө. 💖🌌"
      ],
      signoff: "",
      signature: ""
    },
    {
      label: "",
      password: "",
      date: "",
      greeting: "You are so special to me.",
      body: [
        "I still find myself wondering how I was ever lucky enough to meet someone like you. You are truly one of a kind, and I feel incredibly lucky to have had the chance to see and appreciate just how special you are…",
        "Do you remember? The little pinky promise you made to me? The promise you made while we were walking together. I hope that in the coming year, you will fulfill that promise and come to see me. I want to see you there… and I’ll be waiting for you in Osaka.",
        "There is one thing I have come to realize: I could never stop loving you. My love for you will never fade or grow old. Even now, I still hold you close in my heart with a love that is just as precious as ever, and I still find myself missing you.",
        "Happy New Year, my destiny. 💗"
      ],
      signoff: "",
      signature: ""
    },
    {
      // 3-р захидал: текстийн оронд гэрэл зургийн жижиг овоо.
      // Зургаа assets/photos/ хавтсанд хийгээд `src`-д замыг нь бичнэ
      // (жишээ нь "assets/photos/01.jpg"). `src` хоосон бол түр орлуулга харагдана.
      // `caption` — зургийн доор гараар бичсэн мэт жижиг үг (хүсвэл).
      // `alt` — зургийг харж чадахгүй хүнд зориулсан товч тайлбар (хүсвэл).
      // 5–6 зураг тохиромжтой (хамгийн ихдээ 8).
      label: "",
      password: "",
      date: "",
      greeting: "",
      photos: [
        { src: "assets/photos/01.jpg", caption: "", alt: "Сарнай барьсан муур" },
        { src: "assets/photos/02.jpg", caption: "", alt: "Хамтдаа авахуулсан зураг" },
        { src: "assets/photos/03.jpg", caption: "", alt: "Хамтдаа авахуулсан зураг" },
        { src: "assets/photos/04.jpg", caption: "", alt: "Хамтдаа авахуулсан зураг" },
        { src: "assets/photos/05.jpg", caption: "", alt: "Хамтдаа авахуулсан хар цагаан зураг" },
        { src: "assets/photos/06.jpg", caption: "", alt: "Хамтдаа авахуулсан шар хүрээтэй зураг" }
      ],
      signoff: "",
      signature: ""
    },
    {
      // 4-р захидал: зурагтай открытка. Нүүрэнд нь зураг, ар талд нь доорх үгс.
      // Зургаа солих: assets/photos/postcard.jpg файлыг өөр зургаар дарж
      // бичих, эсвэл `src`-ийн замыг өөрчилнө.
      postcard: { src: "assets/photos/postcard.jpg", alt: "Открытканы зураг" },
      label: "",
      password: "060813",
      date: "",
      greeting: "",
      body: [
        "Харанхуйд гялалзах чиний төрх",
        "Харцанд чинь уусах миний зүрх",
        "Бодолд минь ургаж",
        "Дурсамжид минь тодорно"
      ],
      signoff: "Хүндэтгэсэн",
      signature: "Мөнхбилгүүн"
    }
  ],

  // Салют дуусах үед тэнгэрт гарч ирэх бичиг. Хоосон бол юу ч гарахгүй.
  fireworksText: "I love you",

  // Гацуур дээрх жижигхэн цагтай чимэглэлд нуугдсан үг.
  secret: {
    title: "",        // хүсвэл энд гарчиг бичнэ
    text: ""          // хүсвэл энд бичнэ; хоёулаа хоосон бол зөвхөн тоолуур харагдана
  }
};

// Арын хөгжим: тоглуулагч энэ файлыг тоглуулна. Файл олдохгүй бол
// хөгжмийн хайрцаг (Нам гүм шөнө) тоглоно.
window.GIFT_MUSIC_SRC = "assets/music/mystery-of-love.mp3";
window.GIFT_MUSIC_TITLE = "Mystery of Love";
window.GIFT_MUSIC_SUBTITLE = "Sufjan Stevens";
