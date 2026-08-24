# 📋 Sözleşme & Lisans Takip Sistemi

[![Node.js](https://img.shields.io/badge/Node.js-v18+-68a063?style=flat-square&logo=node.js)](https://nodejs.org/)
[![Express.js](https://img.shields.io/badge/Express.js-v4-000000?style=flat-square&logo=express)](https://expressjs.com/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Supabase-336791?style=flat-square&logo=postgresql)](https://supabase.com/)
[![Security Hardened](https://img.shields.io/badge/Security-Helmet%20%7C%20RateLimit%20%7C%20RLS-4c1?style=flat-square&logo=shield)](https://github.com/)
[![License](https://img.shields.io/badge/License-MIT-blue?style=flat-square)](LICENSE)

> Kurumsal düzeyde sözleşme, yazılım lisansı, bakım anlaşması ve tedarikçi yönetimini merkezileştiren; Telegram bot entegrasyonlu, otomatik bildirimli ve kurumsal güvenlik standartlarında geliştirilmiş web yönetim paneli.

---

## 📌 İçindekiler

- [Öne Çıkan Özellikler](#-öne-çıkan-özellikler)
- [Güvenlik Mimarisi](#-güvenlik-mimarisi-security-hardening)
- [Teknoloji Yığını](#-teknoloji-yığını)
- [Proje Mimarisi](#-proje-mimarisi)
- [Veritabanı Şeması & RLS](#-veritabanı-şeması--rls)
- [Kullanıcı Rolleri ve Yetkilendirme (RBAC)](#-kullanıcı-rolleri-ve-yetkilendirme-rbac)
- [Telegram Bot Entegrasyonu](#-telegram-bot-entegrasyonu)
- [Otomatik Arka Plan Görevleri](#-otomatik-arka-plan-görevleri-cron)
- [Kurulum & Hızlı Başlangıç](#-kurulum--hızlı-başlangıç)
- [Ortam Değişkenleri (.env)](#-ortam-değişkenleri-env)
- [Dizin Yapısı](#-dizin-yapısı)
- [Sayfalar ve Rotalar](#-sayfalar-ve-rotalar)
- [Lisans](#-lisans)

---

## ✨ Öne Çıkan Özellikler

| Özellik | Açıklama |
|---|---|
| 🗂 **Sözleşme & Lisans Yönetimi** | Sözleşme oluşturma, düzenleme, yenileme, dinamik arama ve filtreleme. |
| 📅 **Akıllı Durum Takibi** | Kalan güne göre otomatik renk kodlaması (*Aktif*, *30 Gün Kaldı*, *Süresi Doldu*). |
| 🏢 **Tedarikçi Yönetimi** | Tedarikçi firma bilgilerini, iletişim detaylarını ve sözleşme ilişkilerini yönetme. |
| 👥 **Rol Tabanlı Yönetim (RBAC)** | *Yönetici*, *Operatör* ve *Görüntüleyen* rolleri ile sunucu tarafında kilitlenmiş yetkilendirme. |
| 📊 **İnteraktif Raporlama** | Kategori dağılımı, yıllık toplam bütçe analizi, en yüksek harcama yapılan tedarikçiler. |
| 🤖 **Telegram Bot Entegrasyonu** | Mobil üzerinden sözleşme sorgulama (`/sorgula`), yeni kayıt ekleme (`/ekle`) ve eşleştirme (`/login`). |
| ⏰ **Zamanlanmış Bildirimler** | Her gün 08:00'de yaklaşan sözleşmeler için otomatik Telegram ve sistem bildirimleri. |
| 🚨 **Bütçe & Harcama Uyarıları** | Toplam harcama veya tekil sözleşme bedeli belirlenen eşiği aştığında otomatik alarm. |
| 💾 **Otomatik Veritabanı Yedeği** | Her gece 02:00'de tüm tabloları JSON formatında otomatik yedekleyen ve eski yedekleri temizleyen sistem. |
| 🌓 **Koyu / Açık Mod** | View Transitions API destekli, modern karanlık ve aydınlık tema desteği. |

---

## 🛡️ Güvenlik Mimarisi (Security Hardening)

Uygulama, üretim ve açık kaynak ortamlarında en üst düzey güvenlik sağlayacak şekilde sertleştirilmiştir:

1. **Row Level Security (RLS):** Supabase PostgreSQL üzerinde anonim dış erişimler tamamen reddedilir, tüm tablolar RLS politikaları ile korunur.
2. **Kaba Kuvvet (Brute-Force) Koruması:** `express-rate-limit` ile `/giris` rotasına 15 dakikada maksimum 5 başarısız deneme sınırı getirilmiştir.
3. **DDoS & DoS Önleme:** Genel uygulama için IP bazlı istek sınırlaması ve `50kb` JSON/URL-Encoded gövde boyutu limiti uygulanır.
4. **Güvenlik Başlıkları (Helmet):** Content Security Policy (CSP), X-Frame-Options (`SAMEORIGIN`), X-Content-Type-Options (`nosniff`) ve Referrer-Policy aktiftir.
5. **Güvenli Oturumlar (Session Security):** `httpOnly: true`, `sameSite: 'lax'`, `secure: isProd` çerez yapılandırması ve giriş anında *Session Fixation* önleme (`req.session.regenerate`).
6. **Şifreleme & Maskeleme:** Tüm şifreler `bcryptjs` (salt 10) ile tek yönlü hashlenir. Morgan loglarında şifre, token ve kimlik bilgileri `***` ile filtrelenir.
7. **Girdi Doğrulama & Sanitization:** [validator.js](utils/validator.js) ile XSS karakterleri temizlenir, tarih (`YYYY-MM-DD`) ve ID tipleri sunucuda doğrulanır.
8. **Parametreli Sorgular & XSS Koruması:** Tüm veritabanı sorguları parametreli yürütülür; EJS şablonlarında dinamik veriler HTML-escape edilerek basılır.

---

## 🛠 Teknoloji Yığını

| Katman | Teknoloji / Kütüphane | Kullanım Amacı |
|---|---|---|
| **Runtime** | Node.js (v18+) | Sunucu çalışma ortamı |
| **Framework** | Express.js v4 | Web sunucusu ve REST API |
| **Veritabanı** | PostgreSQL (Supabase) | İlişkisel veritabanı |
| **Client / ORM** | @supabase/supabase-js v2 | Parametreli veritabanı iletişimi |
| **Şablon Motoru** | EJS (Embedded JavaScript) | Sunucu taraflı render (SSR) |
| **CSS & Stil** | Tailwind CSS + Material Symbols | Modern ve duyarlı kullanıcı arayüzü |
| **Kimlik Doğrulama** | express-session + bcryptjs | Güvenli oturum ve şifre hashleme |
| **Güvenlik** | Helmet + CORS + Express-Rate-Limit | Güvenlik başlıkları, hız limiti ve domain kilidi |
| **Bot Entegrasyonu** | node-telegram-bot-api | Telegram yönetim ve bildirim botu |
| **Zamanlayıcı** | node-cron | Otomatik bildirim ve gece yedekleme görevleri |

---

## 🏗 Proje Mimarisi

Proje **MVC (Model-View-Controller)** mimari deseni üzerine kurulmuştur:

```
┌─────────────────────────────────────────────────────────────┐
│                   Kullanıcı / Web Tarayıcısı                 │
└──────────────────────────────┬──────────────────────────────┘
                               │ HTTPS / HTTP
┌──────────────────────────────▼──────────────────────────────┐
│                    Express.js (app.js)                      │
│   Helmet · CORS · RateLimit · Session · Morgan Logger       │
└──────────────────────────────┬──────────────────────────────┘
                               │
┌──────────────────────────────▼──────────────────────────────┐
│                      Routes (routes/)                       │
│   auth · dashboard · contracts · suppliers · users · report │
└──────────────────────────────┬──────────────────────────────┘
                               │
┌──────────────────────────────▼──────────────────────────────┐
│                 Middlewares (middlewares/)                  │
│    isAuthenticated · authorizeRoles · rateLimiter           │
└──────────────────────────────┬──────────────────────────────┘
                               │
┌──────────────────────────────▼──────────────────────────────┐
│                 Controllers (controllers/)                  │
│   authCtrl · contractCtrl · supplierCtrl · userCtrl         │
└──────────────────────────────┬──────────────────────────────┘
                               │
┌──────────────────────────────▼──────────────────────────────┐
│             Supabase PostgreSQL (db/supabase.js)            │
│   contracts · suppliers · users · renewal · notification    │
│            [ Row Level Security (RLS) Aktif ]               │
└─────────────────────────────────────────────────────────────┘

      ┌─────────────┐       ┌───────────────────────────┐
      │  bot.js     │◄─────►│    Telegram Bot API       │
      │ (Polling/WH)│       │  /start /login /sorgula   │
      └──────┬──────┘       │  /ekle /komutlar          │
             │              └───────────────────────────┘
      ┌──────▼──────────────────────────────────────────┐
      │                   jobs/                         │
      │ • notificationJob.js (Her gün 08:00 Bildirimler) │
      │ • backupJob.js       (Her gece 02:00 Otomatik DB)│
      └─────────────────────────────────────────────────┘
```

---

## 🗄 Veritabanı Şeması & RLS

Veritabanı şemasını oluşturmak için [db/schema.sql](db/schema.sql) dosyasını Supabase Studio → SQL Editor'da çalıştırmanız yeterlidir.

### Tablolar:
- **`users`**: Kullanıcı hesapları, roller (`yonetici`, `operator`, `goruntuleyen`), şifre hash'leri ve Telegram chat ID'leri.
- **`suppliers`**: Tedarikçi firmalar, yetkili kişiler ve iletişim bilgileri.
- **`contracts`**: Sözleşmeler, lisanslar, kategoriler, başlangıç/bitiş tarihleri, ücret ve sorumlu departmanlar.
- **`renewal_history`**: Sözleşmelerin geçmiş dönem yenileme kayıtları ve ücret değişimleri.
- **`notification_logs`**: Gönderilen veya planlanan otomatik uyarı kayıtları.

---

## 👥 Kullanıcı Rolleri ve Yetkilendirme (RBAC)

| Yetki / İşlem | 👑 Yönetici (`yonetici`) | 🔧 Operatör (`operator`) | 👁️ Görüntüleyen (`goruntuleyen`) |
|---|:---:|:---:|:---:|
| Ana Pano & İstatistikler | ✅ | ✅ | ✅ |
| Sözleşme Listeleme & Detay | ✅ | ✅ | ✅ |
| Sözleşme Ekleme / Düzenleme | ✅ | ✅ | ❌ |
| Sözleşme Yenileme & Silme | ✅ | ✅ | ❌ |
| Tedarikçi Ekleme & Silme | ✅ | ✅ | ❌ |
| Kullanıcı Ekleme / Silme / Rol | ✅ | ❌ | ❌ |
| Raporlar & Grafikler | ✅ | ✅ | ✅ |
| Telegram Bot Sorgulama | ✅ | ✅ | ✅ |
| Telegram Bot Sözleşme Ekleme | ✅ | ✅ | ❌ |

---

## 🤖 Telegram Bot Entegrasyonu

Telegram botu, kullanıcıların paneldeki hesaplarıyla eşleşerek mobil üzerinden anlık yönetim ve sorgulama yapmasını sağlar.

### Kullanılabilir Komutlar:
```text
/start                          → Karşılama mesajı ve kullanım talimatları
/login <kullanıcı_adı> <şifre>  → Telegram hesabını panele bağlar
/sorgula <kelime>               → Sözleşmelerde akıllı arama yapar
/ekle <Ad>, <Başlangıç>, <Bitiş>→ Yeni sözleşme kaydı oluşturur (Yönetici/Operatör)
```

**Örnek Kullanım:**
```text
/login admin admin123
/sorgula Google Workspace
/ekle Yeni SSL Sertifikası, 2026-01-01, 2027-01-01
```

---

## ⏰ Otomatik Arka Plan Görevleri (Cron)

- **Günlük Sözleşme Kontrolü (`jobs/notificationJob.js`):**
  - Her sabah **08:00**'de çalışır.
  - Bitişine 30 gün veya daha az kalan sözleşmeleri tespit eder.
  - Telegram botu üzerinden yöneticilere ve operatörlere anlık bildirim iletir.
  - Toplam bütçe veya tekil harcama eşiği aşıldığında bütçe alarmı üretir.
- **Otomatik Yedekleme (`jobs/backupJob.js`):**
  - Her gece **02:00**'de çalışır.
  - Tüm tabloları `backups/backup-[timestamp].json` formatında yedekler.
  - 30 günden eski yedek dosyalarını disk tasarrufu için otomatik temizler.

---

## 🚀 Kurulum & Hızlı Başlangıç

### Gereksinimler
- **Node.js:** v18.0.0 veya üzeri
- **NPM:** v9.0.0 veya üzeri
- **Supabase Hesabı:** (Ücretsiz paket yeterlidir)
- **Telegram Bot Token:** (@BotFather üzerinden alınabilir - opsiyonel)

### Adım Adım Kurulum

**1. Depoyu Klonlayın:**
```bash
git clone https://github.com/Arda2332/Sozlesme_lisans_takip.git
cd Sozlesme_lisans_takip
```

**2. Bağımlılıkları Yükleyin:**
```bash
npm install
```

**3. Ortam Değişkenlerini Tanımlayın:**
```bash
cp .env.example .env
```
`.env` dosyasını açarak Supabase bağlantı anahtarlarınızı ve oturum şifrenizi girin.

**4. Veritabanını Kurun:**
Supabase Studio paneline gidin, **SQL Editor** sekmesini açın ve `db/schema.sql` dosyasının içeriğini yapıştırıp çalıştırın.

**5. (Opsiyonel) Örnek Verileri Yükleyin:**
```bash
node db/seed.js
```
*Bu komut test amaçlı 3 farklı rolde kullanıcı, 10 tedarikçi ve örnek sözleşmeler yükler.*

**6. Uygulamayı Başlatın:**
```bash
# Geliştirme Modu (Hot-Reload ile)
npm run dev

# Üretim Modu
npm start
```

Uygulamanız varsayılan olarak **`http://localhost:3000`** adresinde çalışmaya başlayacaktır.

---

## ⚙️ Ortam Değişkenleri (.env)

| Değişken | Açıklama | Örnek Değer |
|---|---|---|
| `PORT` | Web sunucu portu | `3000` |
| `NODE_ENV` | Çalışma ortamı | `development` / `production` |
| `APP_URL` | Uygulama ana URL adresi (CORS için) | `http://localhost:3000` |
| `SESSION_SECRET` | Express session imzalama anahtarı | `rastgele-guclu-anahtar` |
| `SUPABASE_URL` | Supabase proje URL adresi | `https://xxxx.supabase.co` |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase Service Role gizli anahtarı | `eyJhbGci...` |
| `SUPABASE_ANON_KEY` | Supabase Anonim genel anahtarı | `sb_publishable_...` |
| `TELEGRAM_BOT_TOKEN` | Telegram bot tokenı | `123456:ABC-DEF...` |
| `BUDGET_THRESHOLD_TOTAL` | Yıllık toplam harcama uyarı limiti (TL) | `250000` |
| `BUDGET_THRESHOLD_SINGLE` | Tekil sözleşme yüksek harcama limiti (TL) | `50000` |

---

## 📁 Dizin Yapısı

```
Sozlesme_lisans_takip/
│
├── app.js                    # Express uygulama yapılandırması & middleware'ler
├── bot.js                    # Telegram bot mantığı ve komut yöneticisi
├── package.json              # Bağımlılıklar ve npm scriptleri
├── .env.example              # Ortam değişkenleri şablonu
├── .gitignore                # Git yoksayma listesi
│
├── controllers/              # MVC Controller Katmanı
│   ├── authController.js     # Giriş / çıkış ve oturum yönetimi
│   ├── contractController.js # Sözleşme CRUD & yenileme
│   ├── dashboardController.js# Ana panel özet istatistikleri
│   ├── supplierController.js # Tedarikçi yönetimi & raporlama
│   └── userController.js     # Kullanıcı CRUD ve RBAC
│
├── routes/                   # Rota Tanımları
│   ├── index.js              # Ana yönlendirici
│   ├── authRoutes.js         # /giris, /cikis
│   ├── contractRoutes.js     # /kayitlar/**
│   ├── dashboardRoutes.js    # /
│   ├── supplierRoutes.js     # /tedarikciler/**
│   ├── userRoutes.js         # /kullanicilar/**
│   └── reportRoutes.js       # /raporlar
│
├── views/                    # EJS Görünüm Şablonları
│   ├── login.ejs             # Giriş ekranı
│   ├── dashboard.ejs         # Ana gösterge paneli
│   ├── contracts.ejs         # Sözleşme ve lisans listesi
│   ├── contractDetail.ejs    # Detay ve yenileme geçmişi
│   ├── suppliers.ejs         # Tedarikçi rehberi
│   ├── users.ejs             # Kullanıcı ve yetki paneli
│   ├── reports.ejs           # Grafikler ve bütçe raporları
│   └── partials/             # Ortak bileşenler (head, sidebar, topbar, modals)
│
├── middlewares/              # Express Güvenlik Middleware'leri
│   ├── authMiddleware.js     # isAuthenticated, isAdmin kontrolleri
│   ├── roleMiddleware.js     # authorizeRoles RBAC kontrolü
│   └── rateLimiter.js        # Brute-force ve DoS hız sınırlandırması
│
├── db/                       # Veritabanı Katmanı
│   ├── supabase.js           # Supabase client bağlantısı
│   ├── schema.sql            # PostgreSQL tabloları ve RLS politikaları
│   └── seed.js               # Test verisi yükleme aracı
│
├── jobs/                     # Arka Plan Zamanlanmış Görevler (node-cron)
│   ├── notificationJob.js    # Günlük sözleşme ve bütçe kontrolleri (08:00)
│   └── backupJob.js          # Gece otomatik veritabanı yedeği (02:00)
│
├── utils/                    # Yardımcı Modüller
│   ├── validator.js          # Sunucu taraflı girdi doğrulama & temizleme
│   ├── backup.js             # Veritabanı JSON dışa aktarma & temizlik
│   ├── dateHelpers.js        # Türkçe tarih formatlayıcı
│   └── statusColor.js        # Dinamik durum ve renk hesaplayıcı
│
├── public/                   # Statik Dosyalar (CSS, Vektörel Logo)
└── backups/                  # Otomatik veritabanı yedek dizini (.gitignore'da)
```

---

## 🛣 Sayfalar ve Rotalar

| Rota | Metot | Erişim Rolü | Açıklama |
|---|:---:|:---:|---|
| `/giris` | `GET` | Herkes | Giriş sayfası |
| `/giris` | `POST` | Herkes (Rate Limited) | Kullanıcı kimlik doğrulama |
| `/cikis` | `GET` | Oturum Açmış | Güvenli çıkış yapma ve çerez temizleme |
| `/` | `GET` | Oturum Açmış | Ana Pano ve durum kartları |
| `/kayitlar` | `GET` | Oturum Açmış | Sözleşme/lisans listesi ve arama |
| `/kayitlar` | `POST` | Yönetici / Operatör | Yeni sözleşme kaydı ekleme |
| `/kayitlar/:id` | `GET` | Oturum Açmış | Sözleşme detay, yenileme ve log geçmişi |
| `/kayitlar/:id/edit` | `POST` | Yönetici / Operatör | Sözleşme bilgilerini güncelleme |
| `/kayitlar/:id/renew`| `POST` | Yönetici / Operatör | Sözleşme periyodunu yenileme |
| `/kayitlar/:id/delete`| `POST`| Yönetici / Operatör | Sözleşmeyi silme |
| `/tedarikciler` | `GET` | Oturum Açmış | Tedarikçi listesi |
| `/tedarikciler` | `POST` | Yönetici / Operatör | Yeni tedarikçi kaydetme |
| `/tedarikciler/:id/delete`| `POST`| Yönetici / Operatör | Tedarikçiyi silme |
| `/kullanicilar` | `GET` | Yalnızca Yönetici | Kullanıcı listesi ve rol yönetimi |
| `/kullanicilar/ekle` | `POST` | Yalnızca Yönetici | Yeni kullanıcı oluşturma |
| `/kullanicilar/genel-guncelle/:id` | `POST` | Yalnızca Yönetici | Kullanıcı bilgilerini ve rolünü güncelleme |
| `/kullanicilar/sil/:id` | `POST` | Yalnızca Yönetici | Kullanıcı hesabını silme (Kendini silme korumalı) |
| `/raporlar` | `GET` | Oturum Açmış | Maliyet, kategori ve tedarikçi raporları |

---

## 📝 Lisans

Bu proje [MIT Lisansı](LICENSE) altında lisanslanmıştır. Dilediğiniz gibi kullanabilir ve geliştirebilirsiniz.