# منصة Botrix — Robotics & AI (الموقع + Manager + Admin + Supabase)

منصة متكاملة من 3 بوابات مربوطة بقاعدة بيانات **Supabase (PostgreSQL)** واحدة، وتعمل فوراً في وضع **التجربة الحية (Demo Live Sync)** قبل ربط حساب Supabase.

## 1. تشغيل المشروع محلياً
```bash
npm install
npm run dev
```
ثم افتح المتصفح على:
- **موقع العميل:** `http://localhost:5173/`
- **لوحة الـ Manager (صلاحيات كاملة):** `http://localhost:5173/manager`
- **لوحة الـ Admin (عرض الطلبات والرد على الرسائل فقط):** `http://localhost:5173/admin`

### حسابات التجربة السريعة (قبل ربط Supabase)
- **Manager:** `manager@botrix.com` / `manager123`
- **Admin:** `admin@botrix.com` / `admin123`
- **Client:** `ahmed@student.com` / `client123`

> في وضع التجربة، أي تعديل في الأسعار أو الكورسات من لوحة Manager يسمّع لحظياً في تاب موقع العميل!

---

## 2. ربط Supabase الحقيقي (في 5 دقائق)
1. اعمل مشروع جديد على [supabase.com](https://supabase.com).
2. افتح **SQL Editor → New Query**، والصق محتوى الملف [`supabase/schema.sql`](./supabase/schema.sql) واضغط **Run**.
   - ده هينشئ كل الجداول + الـ Row Level Security (اللي تمنع الـ Admin من تعديل الأسعار أو الكورسات من قاعدة البيانات نفسها) + Storage Buckets + Realtime + البيانات الأساسية.
3. انسخ `.env.example` إلى `.env` وحط بيانات مشروعك من **Project Settings → API**:
   ```env
   VITE_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
   VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
   VITE_PORTAL=all
   ```
4. سجّل حسابك من الموقع، وبعدها رقّي حسابك لـ `manager` أو `admin` من SQL Editor:
   ```sql
   update public.profiles set role = 'manager' where email = 'your-email@domain.com';
   update public.profiles set role = 'admin' where email = 'admin-email@domain.com';
   ```

---

## 3. رفع الـ 3 مواقع على 3 دومينات منفصلة (Vercel / Netlify)
يمكنك رفع نفس المشروع 3 مرات مع تغيير متغير `VITE_PORTAL` فقط:
- **موقع العميل** (`botrix.com`): `VITE_PORTAL=client`
- **موقع Manager** (`manager.botrix.com`): `VITE_PORTAL=manager`
- **موقع Admin** (`admin.botrix.com`): `VITE_PORTAL=admin`

أو ارفعه مرة واحدة بـ `VITE_PORTAL=all` وهيشتغل بـ `/`, `/manager`, `/admin`.
