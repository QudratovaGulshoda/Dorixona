# 🏥 Dorixona Platformasi (FarmaPlus)

Dorixona (apteka) tarmog'i uchun **boshqaruv platformasi** — moliya, ombor, xodimlar KPI tizimi, davomat nazorati va mijozlar bilan ishlash uchun **Telegram bot**.

> **Status:** 🟢 MVP ishlamoqda! Next.js + PostgreSQL to'liq stack qurildi: login, 8 ta sahifa (real ma'lumotlar bazasidan), POS kassa va Telegram bot. Boshlang'ich dizayn maketi `design/` papkasida saqlangan.

---

## ⚡ Tez ishga tushirish (Quick start)

Talablar: **Node.js 20+** va **PostgreSQL** o'rnatilgan bo'lishi kerak.

```bash
# 1. Paketlarni o'rnatish
npm install

# 2. .env faylini sozlash (DATABASE_URL ni o'z parolingizga moslang)
#    DATABASE_URL="postgresql://postgres:PAROL@localhost:5432/dorixona?schema=public"

# 3. Ma'lumotlar bazasini yaratish va jadvallarni qo'yish
npx prisma migrate dev

# 4. Namuna ma'lumotlar bilan to'ldirish
npm run db:seed

# 5. Dasturni ishga tushirish
npm run dev          # → http://localhost:3000

# 6. (ixtiyoriy) Telegram botni ishga tushirish
#    .env ga TELEGRAM_BOT_TOKEN ni qo'ygach:
npm run bot
```

**Test uchun kirish:** `admin@dorixona.uz` / `admin123`

### Asosiy `npm` buyruqlari
| Buyruq | Vazifasi |
|--------|----------|
| `npm run dev` | Dasturni dev rejimida ishga tushiradi |
| `npm run build` | Production build |
| `npm run db:seed` | Namuna ma'lumotlarni qayta yuklaydi |
| `npm run db:studio` | Prisma Studio (bazani ko'rish) |
| `npm run bot` | Telegram botni ishga tushiradi |

---

## 📑 Mundarija

- [Loyiha haqida](#-loyiha-haqida)
- [Hozirgi holat](#-hozirgi-holat)
- [Maqsadlar va talablar](#-maqsadlar-va-talablar)
- [Texnologiyalar (Tech stack)](#-texnologiyalar-tech-stack)
- [Arxitektura](#-arxitektura)
- [Telegram bot](#-telegram-bot)
- [Apteka dasturiga integratsiya](#-apteka-dasturiga-integratsiya)
- [Bonus / sodiqlik tizimi](#-bonus--sodiqlik-tizimi)
- [Rivojlanish bosqichlari (Roadmap)](#-rivojlanish-bosqichlari-roadmap)
- [Loyiha tuzilishi](#-loyiha-tuzilishi-rejalashtirilgan)
- [Ishga tushirish](#-ishga-tushirish)

---

## 📖 Loyiha haqida

FarmaPlus — dorixona egasi va menejerlari uchun **yagona boshqaruv tizimi**. Asosiy g'oya: savdo, ombor, xodimlar va mijozlarni bitta joyda kuzatish, KPI orqali xodimlarni adolatli baholash va Telegram bot orqali mijozlarni jalb qilib, sodiqlik bonuslari berish.

**Til:** Butun platforma va bot **sof o'zbek tilida** bo'ladi.

---

## 🔍 Hozirgi holat

`dorixona_platform_dashboard.html` — bitta statik HTML fayl:

- ✅ 7 ta sahifa dizayni tayyor: Moliya, Harajatlar, Ombor, Xodimlar, KPI, Davomat, Hisobotlar
- ✅ Chart.js grafiklari (savdo, toifalar, foyda, korrelyatsiya)
- ✅ KPI baholash tizimi konsepsiyasi (Savdo 40% + Marja 20% + Davomat 15% + Intizom 10% + Mijoz 15%)
- ❌ Backend yo'q — barcha ma'lumotlar qattiq yozilgan (hardcoded)
- ❌ Ma'lumotlar bazasi yo'q
- ❌ Foydalanuvchi autentifikatsiyasi yo'q
- ❌ Telegram bot yo'q
- ❌ Real interaktivlik yo'q (faqat sahifa almashtirish)

---

## 🎯 Maqsadlar va talablar

### Asosiy talablar
- [ ] **Ombor analitikasi** — chuqur tahlil: qoldiq dinamikasi, eng ko'p sotilgan dorilar, muddati tugashini bashorat qilish, ABC-tahlil, kam qoldiq ogohlantirishlari
- [ ] **Telegram bot** — mijozni taniydigan, ro'yxatdan o'tkazadigan bot
- [ ] **Mijoz ro'yxatdan o'tishi** — bot orqali oson registratsiya
- [ ] **Bonus tizimi** — ro'yxatdan o'tgan va xarid qilgan mijozga bonus/chegirma
- [ ] **Apteka dasturiga integratsiya** — mavjud POS/savdo dasturidan ma'lumot olish (texnik imkoniyat o'rganiladi)
- [ ] **Sof o'zbek tili** — butun interfeys va bot xabarlar o'zbekcha

### Backend (prototipni real qilish uchun)
- [ ] Ma'lumotlar bazasi (savdo, ombor, xodim, mijoz, KPI)
- [ ] REST/GraphQL API
- [ ] Autentifikatsiya va rollar (egasi / menejer / farmatsevt / kassir)
- [ ] Dashboard'ni real ma'lumotlar bilan ulash

---

## 🛠 Texnologiyalar (Tech stack)

> Quyidagilar **taklif** — birgalikda kelishib o'zgartirishimiz mumkin.

| Qatlam | Texnologiya | Izoh |
|--------|-------------|------|
| Frontend | React / Next.js + Chart.js | Mavjud HTML dizayni asos sifatida |
| Backend | Node.js (NestJS / Express) yoki Python (FastAPI) | API server |
| Ma'lumotlar bazasi | PostgreSQL | Asosiy ma'lumotlar |
| Telegram bot | `node-telegram-bot-api` / `grammY` yoki `aiogram` (Python) | Mijoz boti |
| Auth | JWT | Rollarga asoslangan kirish |
| Hosting | VPS / Railway / Render | Deploy |

---

## 🏗 Arxitektura

```
                    ┌──────────────────────┐
                    │   Dashboard (Web)     │
                    │  React / Next.js      │
                    └──────────┬───────────┘
                               │ REST API
                    ┌──────────▼───────────┐        ┌─────────────────┐
                    │     Backend API       │◄──────►│   PostgreSQL    │
                    │  (Node.js / FastAPI)  │        │   (ma'lumotlar)  │
                    └──────────┬───────────┘        └─────────────────┘
                               │
              ┌────────────────┼─────────────────┐
              │                │                 │
   ┌──────────▼─────┐  ┌───────▼────────┐  ┌─────▼──────────────┐
   │ Telegram bot   │  │  POS / Savdo   │  │  Analitika moduli  │
   │ (mijozlar)     │  │    moduli      │  │  (ombor, KPI)      │
   └────────────────┘  └────────────────┘  └────────────────────┘
```

---

## 🤖 Telegram bot

Mijozlar bilan ishlash uchun asosiy kanal.

### Funksiyalar
1. **Ro'yxatdan o'tish** — `/start` → ism + telefon raqami (Telegram kontakt orqali)
2. **Mijozni tanish** — telefon raqami yoki Telegram ID orqali takroriy mijozni aniqlash
3. **Bonus balansi** — mijoz o'z ballarini ko'radi
4. **Aksiyalar va eslatmalar** — yangi chegirmalar, dori kelishi haqida xabar
5. **Buyurtma / so'rov** — (kelajakda) dori mavjudligini so'rash

### Ro'yxatdan o'tish jarayoni (flow)
```
Mijoz → /start
Bot   → "Assalomu alaykum! Ro'yxatdan o'tish uchun telefon raqamingizni yuboring 📱"
Mijoz → [Kontakt ulashish tugmasi]
Bot   → "Rahmat! Siz ro'yxatdan o'tdingiz 🎉
         Sovg'a: birinchi xaridingizga 5% chegirma!
         Sizning bonus kartangiz: #FP-00123"
```

### Admin va xodim buyruqlari
Bot bitta — lekin kim yozayotganiga qarab boshqacha javob beradi. Adminlar
`TELEGRAM_ADMIN_IDS` orqali, xodimlar Mini App'ga bir marta email/parol bilan
kirganda Telegram'i akkauntga bog'lanib aniqlanadi.

| Buyruq | Nima ko'rsatadi | Ruxsat |
| --- | --- | --- |
| `/panel` | To'liq Mini App | — |
| `/qarzlar` | Ochiq qarzlar, muddatlar, qoldiq summalar | `qarzlar` |
| `/savdo` | Bugungi va oylik savdo, naqd/karta ajratilgan | `savdo` |
| `/ombor` | Kam qoldiq va muddati yaqin dorilar | `ombor` |
| `/narxlar` | Raqobatchidan qimmat turgan dorilar | `narxlar` |
| `/hisobot` | Kunlik jamlanma (savdo + qarz + ombor) | `moliya` |
| `/id` | Telegram ID (admin qilish uchun) | — |

Xodim faqat o'ziga berilgan bo'limni ko'radi; ruxsati bo'lmasa bot qisqa rad
javobini qaytaradi.

Shu buyruqlar pastdagi doimiy klaviaturada tugma bo'lib ham turadi. Ataylab
inline tugma ishlatilmaydi: inline tugma bosilishi Telegram'ga `callback_query`
bo'lib keladi va u webhook'ning `allowed_updates` ro'yxatida bo'lmasa umuman
yetib kelmaydi — tugma jim turadi. Pastki klaviatura esa oddiy xabar yuboradi,
shuning uchun hech qanday sozlashsiz ishlayveradi.

### Bot profili
Bot surati va bo'sh suhbat rasmi ERP logotipidan yasaladi:

```
node scripts/generate-bot-avatar.mjs
```

Chiqadi: `public/icons/bot-avatar.png` (512x512) va `public/icons/bot-cover.png`
(640x360). Avatar alohida yasaladi, chunki Telegram profil suratini doira qilib
qirqadi — belgi kichraytirilib markazga suriladi, yurakning uchi kesilmaydi.

Deploy bo'lgach, ikkalasi ham to'g'ridan-to'g'ri ochiladi:
`/icons/bot-avatar.png` va `/icons/bot-cover.png`.

### Xodimni telefon raqamidan tanish
Bot `/start` da telefon raqamini so'raydi. Raqam ERP dagi **xodim** raqamiga
mos kelsa, u mijoz sifatida ro'yxatdan o'tkazilmaydi: Telegram'i xodimning
login akkauntiga bog'lanadi va panel ochiladi. Keyingi safar `/start` bosishning
o'zi kifoya.

Solishtirish faqat raqamlar bo'yicha va oxirgi 9 ta bilan ketadi, shuning uchun
`+998 90 123 45 67`, `998901234567` va `(90) 123-45-67` bir xil hisoblanadi.
Ishdan bo'shagan xodimlar (`INACTIVE`) hisobga olinmaydi.

Raqam Xodimlar bo'limida kiritiladi — ro'yxatda ism ostida ko'rinadi, yo'q
bo'lsa "telefon yo'q" deb turadi. Xodimning ERP logini bo'lmasa, bot buni
aytadi va admin Sozlamalardan akkaunt ochishi kerak bo'ladi.

### Telegram eslatmalari
Uchta avtomatik xabar bor. Hammasini dorixona kompyuteridagi relay chaqiradi
(har 15 daqiqada), vaqtini esa server o'zi hal qiladi — kerakli soat bo'lgandan
keyin kuniga bir marta yuboriladi.

| Xabar | Qachon | Kim oladi | Endpoint |
| --- | --- | --- | --- |
| Qarz eslatmasi | muddati yaqin qarz bo'lsa | `qarzlar` | `/api/notifications/debts` |
| Kunlik xulosa | 21:00 dan keyin | `moliya` | `/api/notifications/kunlik` |
| Ombor ogohlantirishi | 09:00 dan keyin | `ombor` | `/api/notifications/ombor` |

Ombor xabari faqat tugab qolgan yoki muddati 30 kun ichida tugaydigan dori
bo'lsa yuboriladi. Har birida `?tekshir=1` holatni ko'rsatadi (xabar
yubormaydi), `?majburan=1` esa soat va "bugun yuborilgan" tekshiruvini
chetlab o'tadi.

### Qarz eslatmasi
Muddati yaqin qarzlar Telegram'ga o'zi keladi:

- 🔴 muddati o'tgan yoki **10 kundan kam** qolgan
- 🟡 **20 kundan kam** qolgan

Kim oladi: adminlar + `qarzlar` ruxsati bo'lgan, Telegram'i bog'langan xodimlar.

Ikki joydan chaqiriladi — Vercel Cron (`vercel.json`, kuniga bir marta) va
dorixona kompyuteridagi relay skript. Server kuniga bir martadan ortiq
yubormaydi, shuning uchun takror xabar bo'lmaydi.

Nega kelmayapti degan savol tug'ilsa, holatni ko'rsatadigan tekshiruv bor
(xabar yubormaydi):

```
/api/notifications/debts?token=<FAPTEKA_SITE_TOKEN>&tekshir=1
```

Javobda: qarzlar jadvali bormi, nechta ochiq qarzda muddat qo'yilgan, kimlarga
ketishi kerak va bot tokeni sozlanganmi — hammasi ko'rinadi. Majburan qayta
yuborish: `&majburan=1`.

### Eslatma
- Mijoz ma'lumotlari (telefon) **shaxsiy ma'lumot** — ruxsat (consent) so'raladi va xavfsiz saqlanadi.

---

## 🔌 Apteka dasturiga integratsiya

> 🌸 ning savoli: *"Bzani apteka pragrammasiga integratsiya bo'ladimi?"*

**✅ Joriy qaror:** F-Apteka dorixona uchun asosiy savdo/ombor manbai bo'ladi. Bizning ERP esa F-Apteka'dan ma'lumot olib, analitika, KPI, Telegram bot, bonus va hisobotlarni yuritadi.

Write API dokumentatsiyasi yo'q, shuning uchun F-Apteka'dan kelgan mahsulot/qoldiq/savdo ERP'da read-only sifatida ko'riladi. Mahsulot narxi, qoldiq va savdo F-Apteka ichida o'zgartiriladi, ERP esa ikki yo'l bilan yangilanadi:

- `REPORT.exe` pull: ERP F-Apteka serveridagi XML reportlarni o'zi o'qiydi.
- `SITE.exe` push: F-Apteka ERP'ning public URL'iga joriy qoldiq XML yuboradi.

`SITE.exe` uchun URL: `/api/integrations/fapteka/site`, token esa `.env` dagi `FAPTEKA_SITE_TOKEN`.

| F-Apteka report | ERP dagi joyi |
|-----------------|---------------|
| `report_id=188` — mahsulot spravochnigi | `Product.name`, `Product.unit`, `Product.sku = FA:<id>` |
| `report_id=6` — joriy qoldiq | `Product.stock`, `Product.salePrice`, `Product.expiryDate` |
| `report_id=11` — kirim Ver.2 | `StockMovement(IN)`, `Product.costPrice` |
| `report_id=12` — qaytarish Ver.2 | `StockMovement(OUT)` |
| `report_id=3` — hisobdan chiqarish | `StockMovement(ADJUST)` |
| `report_id=14` — chakana savdo Ver.2 | `Sale`, `SaleItem` |
| `report_id=15` — sug'urta savdosi Ver.2 | `Sale`, `SaleItem` |
| `report_id=189` — tashkilotlar | filial/supplier/insurance mapping uchun asos |

`SITE.exe` XML mapping:

| SITE.exe XML | ERP dagi joyi |
|--------------|---------------|
| `I` — mahsulot ID | `Product.sku = FA:<I>` |
| `N` — mahsulot nomi | `Product.name` |
| `K` — qoldiq | `Product.stock` |
| `P` — chakana narx | `Product.salePrice` |
| `UN` / `E` — birlik | `Product.unit` |

---

## 🎁 Bonus / sodiqlik tizimi

> 🌸: *"Ro'yxatdan o'tish uchun bonus qilish kerak."*

> **✅ Qaror:** Ikkala usul ham qo'llaniladi — **ball to'plash + daraja chegirmalari**.

### Model
- **Ro'yxatdan o'tish bonusi:** birinchi xaridga 5% chegirma + kirish ballari
- **Xarid ballari:** har 10 000 so'm xaridga 1 ball (sozlanadigan)
- **Ballarni ishlatish:** to'plangan ballarni keyingi xaridda chegirma sifatida
- **Darajalar (tier):** xarid hajmiga qarab mijoz darajasi oshadi, har darajada doimiy chegirma:
  | Daraja | Shart (jami xarid) | Doimiy chegirma |
  |--------|--------------------|-----------------|
  | 🥉 Bronza | 0+ | 0% (faqat ball) |
  | 🥈 Kumush | 500 000+ so'm | 3% |
  | 🥇 Oltin | 2 000 000+ so'm | 5% |
- **Tug'ilgan kun bonusi:** maxsus chegirma

### Texnik tomoni
- Har bir mijoz uchun `bonus_balance` ustuni
- Har xaridda ball qo'shish/ayirish tranzaksiyalari log qilinadi
- Bot orqali balansni ko'rish

---

## 🗺 Rivojlanish bosqichlari (Roadmap)

### 1-bosqich — Asos (MVP)
- [ ] GitHub repo yaratish va ulash
- [ ] Backend + PostgreSQL sxemasi
- [ ] Mavjud HTML dashboard'ni real API'ga ulash
- [ ] Autentifikatsiya (egasi / menejer)

### 2-bosqich — Ombor analitikasi
- [ ] Qoldiq dinamikasi grafiklari
- [ ] Eng ko'p / kam sotilgan dorilar
- [ ] Muddati tugashini bashorat qilish
- [ ] ABC-tahlil va kam qoldiq ogohlantirishlari

### 3-bosqich — Telegram bot
- [ ] Bot ro'yxatdan o'tkazish
- [ ] Mijozni tanish (telefon/ID)
- [ ] Bonus tizimi
- [ ] Aksiya eslatmalari

### 4-bosqich — POS / Savdo moduli
- [ ] Sotuv oynasi (kassir uchun): dori qidirish, savatcha, to'lov
- [ ] Har savdoda ombor qoldig'i avtomatik kamayadi
- [ ] Mijoz bonus ballari savdoga bog'lanadi

### 5-bosqich — Yaxshilash
- [ ] Hisobot eksporti (real xlsx/pdf/csv)
- [ ] AI tavsiyalar (real tahlil asosida)
- [ ] Mobil moslashuv (responsive)

---

## 📁 Loyiha tuzilishi (haqiqiy)

Monolit Next.js (full-stack) + ulashilgan Prisma bazasi:

```
Dorixona/
├── README.md
├── prisma/
│   ├── schema.prisma        # Ma'lumotlar bazasi sxemasi (barcha modellar)
│   ├── migrations/          # Migratsiyalar
│   └── seed.ts              # Namuna ma'lumotlar
├── src/
│   ├── app/
│   │   ├── login/           # Kirish sahifasi
│   │   ├── (dashboard)/     # Himoyalangan sahifalar (sidebar layout)
│   │   │   ├── moliya/  harajatlar/  ombor/  pos/
│   │   │   ├── xodimlar/  kpi/  davomat/  hisobotlar/
│   │   └── api/auth/        # NextAuth handler
│   ├── components/          # Sidebar, charts, UI, PosTerminal
│   ├── lib/
│   │   ├── db.ts            # Prisma client (pg adapter)
│   │   ├── queries.ts       # Bazadan analitik so'rovlar
│   │   ├── kpi.ts  loyalty.ts  format.ts
│   │   └── actions/         # Server actions (auth, pos)
│   ├── auth.ts  auth.config.ts  middleware.ts
│   └── generated/prisma/    # Prisma client (auto, git'ga kirmaydi)
├── bot/index.ts             # Telegram bot (grammY)
└── design/                  # Boshlang'ich HTML maket
```

---

## 🚀 Ishga tushirish

To'liq qo'llanma yuqoridagi [⚡ Tez ishga tushirish](#-tez-ishga-tushirish-quick-start) bo'limida.

Boshlang'ich HTML maketni ko'rish uchun: `design/dorixona_platform_dashboard.html` ni brauzerda oching.

---

## ✅ Qabul qilingan qarorlar

- **Apteka dasturi:** yo'q → o'z POS/savdo modulimizni noldan quramiz
- **Bonus tizimi:** ball to'plash + daraja chegirmalari (Bronza/Kumush/Oltin)
- **Filiallar:** hozircha **1 ta** (lekin baza ko'p filialga tayyor bo'lsin)

## 📝 Hali aniqlanishi kerak

1. Dashboard'dan kimlar foydalanadi (rollar: egasi / menejer / farmatsevt / kassir)?
2. Bot faqat mijozlar uchunmi yoki xodimlar uchun ham (masalan, davomat belgilash)?
3. Ball kursi va chegirma foizlari yakuniy shumi (yuqoridagi jadval) yoki o'zgartiramizmi?

---

*Bu reja boshlang'ich — birgalikda muhokama qilib to'ldiramiz.*


### Dorilar va xarid nazorati (3-bosqich)

Ombor → **Dorilar va xarid nazorati** (`/ombor/aqlli-nazorat`) qoldiq yetadigan
kun, buyurtma tavsiyasi, sotuvsiz qoldiq qiymati, filiallararo taqsimlash,
partiya muddati va topilmagan dori so‘rovlarini ko‘rsatadi. API yoki model
chaqirig‘i talab qilinmaydi; hisob deterministik va har mahsulotda izohlanadi.

Ishga tushirishdan oldin odatdagi migratsiya jarayonida
`20261130160000_inventory_control` migratsiyasini qo‘llang
(`npx prisma migrate deploy`). Bu `InventoryControlEntry` yordamchi jadvalini
yaratadi; F-Apteka qoldig‘i va savdo tarixi o‘zgarmaydi. Jadval yo‘qligi bo‘sh
natija sifatida talqin qilinmaydi. Prisma’dagi POLICY va BATCH uchun qisman
unikal indekslar migratsiya SQL’ida saqlanadi.

Har dori × dorixona uchun yetkazish, xavfsizlik va qo‘shimcha qoplash kunlarini
kiriting; mavjud ochiq buyurtmalarning kelish sanasi va qolgan miqdorini qayd
qiling. Tezlik = oldingi 30 tugallangan kalendar kunidagi sotilgan miqdor / 30.
Maqsad = tezlik × (yetkazish + xavfsizlik + qoplash kunlari).
Buyurtma = yuqoriga yaxlitlangan max(0, maqsad − qoldiq − maqsad davrida
keladigan ochiq buyurtmalar). Kechikkan buyurtmalar alohida belgilanadi.
Qisman kelgan buyurtmani yoping va qolgan qismini yangi qayd sifatida kiriting.
Nol sotuv, filial bo‘yicha savdo yo‘qligi, sozlama yo‘qligi yoki 24 soatdan eski
qoldiqda buyurtma miqdori taxmin qilinmaydi. Importning to‘liqligi hali
avtomatik tasdiqlanmaydi; import uzilishlari natijani kamaytirishi mumkin.

Omborni ko‘rish/o‘zgartirish ruxsatlari serverda tekshiriladi. Xodim faqat
biriktirilgan dorixonasi bilan ishlaydi; filiallararo ko‘rinish OWNER/MANAGER
uchun ochiq. Tavsiyani ombor tahrir ruxsati bor PHARMACIST, MANAGER yoki OWNER
izoh bilan ma’qullaydi/rad etadi. Tekshiruvchi, sana, qaror va hisobning
fingerprint’i saqlanadi; hisob o‘zgarsa eski ma’qullash joriy tavsiyaga
ko‘chmaydi. Bu tashqi yetkazib beruvchiga buyurtma yubormaydi.

Partiya qoldiqlari alohida qo‘lda kuzatiladi; bir xil raqamni qayta kiritish
uni yangilaydi, nol qoldiq partiyani yopadi. Ular avtomatik ravishda sotuvga
bog‘lanmagan. Transfer takliflari donorning maqsad zaxirasini saqlaydi va
bir qoldiqni takror taqsimlamaydi; ular xarid tavsiyasidan avtomatik ayirilmaydi.

Tekshiruv: `node --import tsx --test src/lib/inventory-control/engine.test.ts`.
