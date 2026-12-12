# Samovar.digital

Samovar.digital — QR menyu, mijoz buyurtmalari, ofitsiant chaqiruvi va admin boshqaruv paneliga ega web ilova. Mahsulotlar, ombor qoldig‘i va buyurtmalar PostgreSQL’da saqlanadi. Buyurtma yaratish va zaxirani kamaytirish serverda bitta tranzaksiyada bajariladi.

## Texnologiyalar

- **Frontend:** HTML, CSS va vanilla JavaScript; Vite lokal ishlab chiqish va production build uchun.
- **Backend:** Node.js (ES modules) va Express 5 REST API.
- **Ma’lumotlar bazasi:** PostgreSQL (`pg` klienti); lokal Docker Compose yoki ishlab chiqish uchun PGlite.
- **Production:** Vite build’ini Express `dist/` papkasidan xizmat qiladi; Render Blueprint konfiguratsiyasi `render.yaml` da.

Loyiha JavaScript/Node.js’da yozilgan, shuning uchun `requirements.txt` (Python) kerak emas. Bog‘liqliklar `package.json` va `package-lock.json` orqali o‘rnatiladi.

## Talablar

- Node.js **20.19.0 yoki undan yangi** va npm.
- Tavsiya etiladi: Docker va Docker Compose (PostgreSQL’ni lokal ishga tushirish uchun).
- Docker ishlatmasangiz, PGlite ichki PostgreSQL-simon lokal serveri ham mavjud.

Versiyalarni tekshiring:

```bash
node --version
npm --version
```

## Lokal ishga tushirish

### 1. Kod va bog‘liqliklar

```bash
git clone https://github.com/Davron2009/samovar.git
cd samovar
npm ci
```

`npm ci` lockfile’dagi aniq versiyalarni o‘rnatadi. Agar lockfile bilan ishlamayotgan bo‘lsangiz, `npm install` dan foydalaning.

### 2. Muhit sozlamalari

`.env.example` faylidan lokal `.env` yarating.

macOS/Linux:

```bash
cp .env.example .env
```

Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

`.env` ichidagi `ADMIN_PASSWORD` ni kamida 12 belgili, taxmin qilish qiyin parolga almashtiring. Namunadagi `change-this...` qiymati ataylab yaroqsiz; uni almashtirmasdan API ishga tushmaydi. `.env` ni Git’ga qo‘shmang.

### 3. PostgreSQL’ni ishga tushirish

Docker Compose bilan (tavsiya etiladi):

```bash
docker compose up -d
docker compose ps
```

`postgres` xizmati `healthy` bo‘lgach, `.env.example` dagi `DATABASE_URL` mos keladi. Compose’dagi `samovar_local` parol faqat lokal ishlab chiqish uchun; uni production’da ishlatmang.

Docker bo‘lmasa, PGlite’ni alohida terminalda ishga tushiring:

```bash
npm run db:dev
```

Bunda `.env` файlidagi `DATABASE_URL` ni quyidagiga o‘zgartiring:

```dotenv
DATABASE_URL=postgres://postgres:postgres@127.0.0.1:5432/postgres
```

PGlite ma’lumotlarni `.local-pg/` ichida saqlaydi va lokal ishlab chiqish/sinov uchun mo‘ljallangan; production bazasi o‘rnini bosmaydi.

### 4. API va frontend

API’ni bir terminalda ishga tushiring:

```bash
npm run api
```

Birinchi ishga tushishda `api/schema.sql` jadvallarni yaratadi va `api/seed.sql` boshlang‘ich menyu ma’lumotlarini qo‘shadi. API `http://localhost:3001` manzilida ishlaydi.

Frontend’ni ikkinchi terminalda ishga tushiring:

```bash
npm run dev
```

Mijoz menyusi: <http://localhost:3000>. Admin panel: <http://localhost:3000/admin>. Lokal Vite serveri `/api` so‘rovlarini `localhost:3001` dagi API’ga uzatadi.

### Docker bo‘lmasa ham PostgreSQL bo‘lsa

Mavjud PostgreSQL serveringizda `samovar` bazasi va unga ulana oladigan foydalanuvchi yarating, so‘ng `.env` dagi `DATABASE_URL` ni shu serverga moslang. Keyin yuqoridagi API va frontend bosqichlarini bajaring.

## Tekshiruv va production build

```bash
npm test
npm run build
```

Production’da avval `.env` yoki platforma muhitida `DATABASE_URL`, `ADMIN_USERNAME`, `ADMIN_PASSWORD` (kamida 12 belgi) va `NODE_ENV=production` ni sozlang. So‘ng `npm run build` va `npm start` ni bajaring. Server `PORT` berilgan bo‘lsa shu portni, aks holda `API_PORT` ni ishlatadi; production’da `PORT` hosting platformasi tomonidan belgilanadi. `npm start` frontend build’i mavjud bo‘lishini talab qiladi.

Render sinov deployi uchun GitHub repozitoriysini Blueprint sifatida ulang va `render.yaml` dan foydalaning. Deploy vaqtida kuchli `ADMIN_PASSWORD` kiriting. Render Free xizmatlari uxlab qolishi, bepul PostgreSQL esa muddati tugashi mumkin; doimiy production uchun pullik reja va zaxira nusxalarni sozlang.

## Asosiy API

- `GET /api/health` — API va ma’lumotlar bazasi holati.
- `GET /api/products` — ommaviy mahsulotlar ro‘yxati.
- `POST /api/orders` — buyurtma yaratish; server narx va ombor qoldig‘ini tekshiradi.
- `GET /api/orders/:id/status` — buyurtma holati.
- `POST /api/waiter-calls` — ofitsiant chaqiruvi.
- `/api/admin/*` — admin autentifikatsiyasi, buyurtmalar, chaqiruvlar va mahsulotlarni boshqarish.

Admin sessiyasi HttpOnly, SameSite cookie bilan saqlanadi. To‘lov usuli buyurtmaga yoziladi, ammo onlayn to‘lov provayderi ulanmagan; chop etiladigan buyurtma xulosasi fiskal chek emas.

## Muhim fayllar

- `index.html`, `js/`, `css/`, `assets/` — frontend.
- `api/server.js`, `api/validation.js` — API va server tomonidagi tekshiruvlar.
- `api/schema.sql`, `api/seed.sql` — ma’lumotlar bazasi sxemasi va boshlang‘ich ma’lumotlar.
- `package.json`, `package-lock.json` — Node.js skriptlari va bog‘liqliklar.
- `.env.example` — lokal sozlamalar namunasi; haqiqiy `.env` repozitoriyga kiritilmaydi.
- `docker-compose.yml`, `render.yaml` — lokal PostgreSQL va Render deploy konfiguratsiyalari.
