# 📋 Sözleşme & Lisans Takip Sistemi

> Şirket içi sözleşme, lisans ve tedarikçi yönetimi için geliştirilmiş, Telegram bot entegrasyonlu dahili web yönetim paneli.

---

## 📌 İçindekiler

- [Özellikler](#-özellikler)
- [Teknoloji Yığını](#-teknoloji-yığını)
- [Proje Mimarisi](#-proje-mimarisi)
- [Veritabanı Şeması](#-veritabanı-şeması)
- [Kullanıcı Rolleri ve Yetkiler](#-kullanıcı-rolleri-ve-yetkiler)
- [Sayfalar & Rotalar](#-sayfalar--rotalar)
- [Telegram Bot Komutları](#-telegram-bot-komutları)
- [Otomatik Bildirim Sistemi](#-otomatik-bildirim-sistemi)
- [Kurulum](#-kurulum)
- [Ortam Değişkenleri](#-ortam-değişkenleri)
- [Dizin Yapısı](#-dizin-yapısı)

---

## ✨ Özellikler

| Özellik | Açıklama |
|---|---|
| 🗂 Sözleşme & Lisans Yönetimi | Kayıt oluşturma, düzenleme, silme ve yenileme |
| 📅 Durum Takibi | Otomatik renk kodlu durum (Aktif / Yaklaşıyor / Süresi Dolmuş) |
| 🏢 Tedarikçi Yönetimi | Tedarikçi firma bilgilerini kaydetme ve sözleşmelerle ilişkilendirme |
| 👥 Kullanıcı Yönetimi | Rol tabanlı kullanıcı yönetimi (Yönetici / Operatör / Görüntüleyen) |
| 📊 Raporlama | Sözleşme durumu, maliyet ve departman bazlı grafikler |
| 🤖 Telegram Bot | Mobil üzerinden sorgulama, kayıt ekleme ve anlık bildirim alma |
| ⏰ Zamanlanmış Bildirimler | Her sabah 08:00'de süresi 30 gün içinde dolacak kayıtlar için otomatik uyarı |
| 🔒 Oturum Yönetimi | Express Session tabanlı güvenli kimlik doğrulama |
| 📜 Yenileme Geçmişi | Her sözleşmenin önceki dönemlerini kayıt altına alma |

---

## 🛠 Teknoloji Yığını

| Katman | Teknoloji |
|---|---|
| **Çalışma Ortamı** | Node.js |
| **Web Framework** | Express.js v4 |
| **Şablon Motoru** | EJS (Embedded JavaScript) |
| **Veritabanı** | PostgreSQL (Supabase üzerinde) |
| **ORM / Client** | @supabase/supabase-js v2 |
| **Kimlik Doğrulama** | express-session + bcryptjs |
| **Bot Entegrasyonu** | node-telegram-bot-api |
| **Zamanlayıcı** | node-cron |
| **Loglama** | morgan |
| **Geliştirme** | nodemon |

---

## 🏗 Proje Mimarisi

Proje, **MVC (Model-View-Controller)** deseni üzerine kurulmuştur:

```
┌─────────────────────────────────────────────────────────┐
│                    Kullanıcı / Tarayıcı                 │
└──────────────────────────┬──────────────────────────────┘
                           │ HTTP
┌──────────────────────────▼──────────────────────────────┐
│                   Express.js (app.js)                    │
│   Session · Static Files · EJS View Engine · Morgan     │
└──────────────────────────┬──────────────────────────────┘
                           │
┌──────────────────────────▼──────────────────────────────┐
│                    Routes (routes/)                      │
│  auth · dashboard · contracts · suppliers · users ·     │
│  reports                                                 │
└──────────────────────────┬──────────────────────────────┘
                           │
┌──────────────────────────▼──────────────────────────────┐
│              Middlewares (middlewares/)                   │
│    isAuthenticated (session) · authorizeRoles (rol)      │
└──────────────────────────┬──────────────────────────────┘
                           │
┌──────────────────────────▼──────────────────────────────┐
│              Controllers (controllers/)                   │
│  authController · contractController · dashboardCtrl ·  │
│  supplierController · userController                     │
└──────────────────────────┬──────────────────────────────┘
                           │
┌──────────────────────────▼──────────────────────────────┐
│            Supabase PostgreSQL (db/supabase.js)          │
│   users · contracts · suppliers · renewal_history ·     │
│   notification_logs                                      │
└─────────────────────────────────────────────────────────┘

     ┌─────────────┐       ┌───────────────────────────┐
     │  bot.js     │◄─────►│  Telegram Bot API          │
     │ (Polling)   │       │  /start /login /sorgula   │
     └──────┬──────┘       │  /ekle /komutlar           │
            │              └───────────────────────────┘
     ┌──────▼──────┐
     │ jobs/       │  ← Her gün 08:00 çalışır (node-cron)
     │ notification│    30 gün içinde dolacak kayıtları
     │ Job.js      │    Telegram'a bildirim gönderir
     └─────────────┘
```

---

## 🗄 Veritabanı Şeması

Veritabanı Supabase üzerindeki PostgreSQL'de çalışmaktadır. Şemayı uygulamak için `db/schema.sql` dosyasını Supabase Studio → SQL Editor'da çalıştırın.

### Tablolar

#### `users` — Kullanıcılar
| Kolon | Tür | Açıklama |
|---|---|---|
| `id` | SERIAL PK | Birincil anahtar |
| `username` | TEXT UNIQUE | Kullanıcı adı |
| `password_hash` | TEXT | bcryptjs ile hashlenmiş şifre |
| `full_name` | TEXT | Ad soyad |
| `role` | TEXT | `yonetici` / `operator` / `goruntuleyen` |
| `telegram_chat_id` | TEXT | Telegram hesap eşleştirme ID'si |
| `created_at` | TIMESTAMPTZ | Oluşturulma tarihi |

#### `suppliers` — Tedarikçiler
| Kolon | Tür | Açıklama |
|---|---|---|
| `id` | SERIAL PK | Birincil anahtar |
| `unvan` | TEXT | Firma unvanı |
| `kisaltma` | TEXT | Kısa isim |
| `ilgili_kisi` | TEXT | İletişim kişisi |
| `telefon` | TEXT | Telefon numarası |
| `eposta` | TEXT | E-posta adresi |
| `notlar` | TEXT | Serbest notlar |

#### `contracts` — Sözleşmeler / Lisanslar
| Kolon | Tür | Açıklama |
|---|---|---|
| `id` | SERIAL PK | Birincil anahtar |
| `ad` | TEXT | Kayıt adı |
| `kategori` | TEXT | Kategori (Yazılım, Donanım, vb.) |
| `tur` | TEXT | Tür (Lisans, Bakım, SSL, vb.) |
| `tedarikci_id` | INTEGER FK | `suppliers.id` referansı |
| `baslangic_tarihi` | DATE | Başlangıç tarihi |
| `bitis_tarihi` | DATE | Bitiş tarihi |
| `ucret` | NUMERIC(15,2) | Sözleşme ücreti |
| `sorumlu` | TEXT | Sorumlu kişi adı |
| `departman` | TEXT | Departman |
| `ikon` | TEXT | Material Icons ikon adı |

#### `renewal_history` — Yenileme Geçmişi
| Kolon | Tür | Açıklama |
|---|---|---|
| `id` | SERIAL PK | Birincil anahtar |
| `contract_id` | INTEGER FK | İlgili sözleşme |
| `eski_baslangic` | DATE | Önceki dönem başlangıcı |
| `eski_bitis` | DATE | Önceki dönem bitişi |
| `ucret` | NUMERIC(15,2) | O dönemdeki ücret |
| `yenileme_tarihi` | DATE | Yenilemenin yapıldığı tarih |

#### `notification_logs` — Bildirim Kayıtları
| Kolon | Tür | Açıklama |
|---|---|---|
| `id` | SERIAL PK | Birincil anahtar |
| `contract_id` | INTEGER FK | İlgili sözleşme |
| `tarih` | DATE | Bildirim tarihi |
| `alici` | TEXT | Alıcı e-posta adresi |
| `durum` | TEXT | `Gönderildi` / `Planlandı` |

> **Not:** Tüm tablolarda Row Level Security (RLS) aktiftir. Uygulama `service_role` key kullanarak RLS'i bypass eder.

---

## 👥 Kullanıcı Rolleri ve Yetkiler

| İşlem | 🔴 Yönetici | 🟡 Operatör | 🔵 Görüntüleyen |
|---|:---:|:---:|:---:|
| Dashboard görüntüleme | ✅ | ✅ | ✅ |
| Sözleşme listeleme | ✅ | ✅ | ✅ |
| Sözleşme oluşturma | ✅ | ✅ | ❌ |
| Sözleşme düzenleme | ✅ | ✅ | ❌ |
| Sözleşme silme | ✅ | ✅ | ❌ |
| Sözleşme yenileme | ✅ | ✅ | ❌ |
| Tedarikçi yönetimi | ✅ | ✅ | ✅ |
| Kullanıcı yönetimi | ✅ | ❌ | ❌ |
| Raporlar | ✅ | ✅ | ✅ |
| Telegram bot - kayıt ekleme | ✅ | ✅ | ❌ |
| Telegram bot - sorgulama | ✅ | ✅ | ✅ |

---

## 🛣 Sayfalar & Rotalar

| Rota | Sayfa | Controller | Açıklama |
|---|---|---|---|
| `GET /giris` | `login.ejs` | authController | Giriş ekranı |
| `POST /giris` | — | authController | Oturum açma işlemi |
| `GET /cikis` | — | authController | Oturumu sonlandırma |
| `GET /` | `dashboard.ejs` | dashboardController | Ana panel, özet istatistikler |
| `GET /kayitlar` | `contracts.ejs` | contractController | Sözleşme listesi + filtreleme |
| `POST /kayitlar` | — | contractController | Yeni sözleşme oluşturma |
| `GET /kayitlar/:id` | `contractDetail.ejs` | contractController | Sözleşme detay sayfası |
| `POST /kayitlar/:id/guncelle` | — | contractController | Sözleşme güncelleme |
| `POST /kayitlar/:id/yenile` | — | contractController | Sözleşme yenileme |
| `POST /kayitlar/:id/sil` | — | contractController | Sözleşme silme |
| `GET /tedarikciler` | `suppliers.ejs` | supplierController | Tedarikçi listesi |
| `POST /tedarikciler` | — | supplierController | Tedarikçi ekleme |
| `POST /tedarikciler/:id/sil` | — | supplierController | Tedarikçi silme |
| `GET /kullanicilar` | `users.ejs` | userController | Kullanıcı listesi (Yönetici) |
| `POST /kullanicilar` | — | userController | Yeni kullanıcı oluşturma |
| `GET /raporlar` | `reports.ejs` | — | İstatistik ve grafik sayfası |

---

## 🤖 Telegram Bot Komutları

Botun kullanılabilmesi için önce hesap eşleştirmesi (`/login`) yapılmalıdır.

| Komut | Yetki | Açıklama |
|---|---|---|
| `/start` | Herkese açık | Karşılama mesajı ve kullanım talimatları |
| `/komutlar` | Herkese açık | Kullanılabilir komutların listesi |
| `/login <kullanici_adi> <sifre>` | Herkese açık | Telegram hesabını sisteme bağlar |
| `/sorgula <kelime>` | Giriş yapılmış | İsme göre sözleşme arar (maks. 5 sonuç) |
| `/ekle <Ad>, <Başlangıç>, <Bitiş>` | Yönetici / Operatör | Yeni sözleşme kaydı oluşturur |

**Örnek kullanım:**
```
/login admin 1234
/sorgula Microsoft
/ekle Office 365 Lisansı, 2025-01-01, 2026-01-01
```

> **Not:** `/ekle` komutunda tarihler `YYYY-MM-DD` formatında olmalıdır.

---

## ⏰ Otomatik Bildirim Sistemi

`jobs/notificationJob.js` dosyasındaki cron görevi uygulama başladığında aktive olur ve **her gün saat 08:00**'de çalışır.

**Ne yapar?**
1. Bitiş tarihi bugün ile 30 gün sonrası arasında kalan tüm sözleşmeleri sorgular.
2. Her sözleşme için `notification_logs` tablosuna kayıt oluşturur.
3. Yönetici ve Operatör rolündeki, Telegram hesabı eşleştirilmiş tüm kullanıcılara otomatik mesaj gönderir.

```
Cron Expression: 0 8 * * *  →  Her gün saat 08:00
```

---

## 🚀 Kurulum

### Gereksinimler

- Node.js v18 veya üzeri
- Supabase projesi (ücretsiz tier yeterlidir)
- Telegram Bot Token (opsiyonel)

### Adımlar

**1. Depoyu klonlayın:**
```bash
git clone https://github.com/Arda2332/Sozlesme_lisans_takip.git
cd Sozlesme_lisans_takip
```

**2. Bağımlılıkları yükleyin:**
```bash
npm install
```

**3. Ortam değişkenlerini ayarlayın:**
```bash
cp .env.example .env
# .env dosyasını düzenleyerek kendi değerlerinizi girin
```

**4. Veritabanı şemasını oluşturun:**

Supabase Studio → SQL Editor'a gidin ve `db/schema.sql` dosyasının içeriğini yapıştırıp çalıştırın.

**5. (Opsiyonel) Örnek veri yükleyin:**
```bash
node db/seed.js
```

**6. Uygulamayı başlatın:**
```bash
# Geliştirme modu (nodemon ile otomatik yeniden başlatma)
npm run dev

# Üretim modu
npm start
```

Uygulama varsayılan olarak `http://localhost:3000` adresinde çalışır.

---

## ⚙️ Ortam Değişkenleri

`.env.example` dosyasını kopyalayarak `.env` oluşturun ve aşağıdaki değerleri doldurun:

```env
# Uygulama
PORT=3000
SESSION_SECRET=cok-gizli-bir-anahtar-buraya
NODE_ENV=development

# Supabase PostgreSQL
SUPABASE_URL=https://PROJE_REF.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJhbGci...   # Settings → API → service_role (secret)
SUPABASE_ANON_KEY=sb_publishable_...    # Settings → API → anon (public)

# Telegram Bot (opsiyonel)
TELEGRAM_BOT_TOKEN=senin_bot_tokenin
```

> **Güvenlik Uyarısı:** `.env` dosyasını asla Git'e commit etmeyin. `.gitignore` dosyasına eklendiğinden emin olun.

---

## 📁 Dizin Yapısı

```
sozlesme-lisans-takip/
│
├── app.js                    # Express uygulaması giriş noktası
├── bot.js                    # Telegram bot mantığı ve komut tanımları
├── package.json
│
├── controllers/              # İş mantığı (MVC - Controller katmanı)
│   ├── authController.js     # Giriş / çıkış işlemleri
│   ├── contractController.js # Sözleşme CRUD + yenileme
│   ├── dashboardController.js# Ana panel istatistikleri
│   ├── supplierController.js # Tedarikçi CRUD
│   └── userController.js     # Kullanıcı yönetimi
│
├── routes/                   # URL yönlendirme tanımları
│   ├── index.js              # Ana router (middleware uygulaması)
│   ├── authRoutes.js         # /giris, /cikis
│   ├── contractRoutes.js     # /kayitlar/**
│   ├── dashboardRoutes.js    # /
│   ├── supplierRoutes.js     # /tedarikciler/**
│   ├── userRoutes.js         # /kullanicilar/**
│   └── reportRoutes.js       # /raporlar
│
├── views/                    # EJS şablonları (MVC - View katmanı)
│   ├── login.ejs             # Giriş sayfası
│   ├── dashboard.ejs         # Ana panel
│   ├── contracts.ejs         # Sözleşme listesi
│   ├── contractDetail.ejs    # Sözleşme detay + yenileme
│   ├── suppliers.ejs         # Tedarikçi listesi
│   ├── users.ejs             # Kullanıcı yönetimi
│   ├── reports.ejs           # Raporlar ve grafikler
│   └── partials/             # Yeniden kullanılabilir parçalar
│       ├── head.ejs          # HTML head, CSS, Material Icons
│       ├── sidebar.ejs       # Sol navigasyon menüsü
│       ├── topbar.ejs        # Üst bar (kullanıcı bilgisi)
│       ├── footer.ejs        # Sayfa altı
│       ├── newRecordModal.ejs # Yeni kayıt modalı
│       └── editRecordModal.ejs# Düzenleme modalı
│
├── middlewares/              # Express middleware'leri
│   ├── authMiddleware.js     # isAuthenticated, isAdmin kontrolleri
│   └── roleMiddleware.js     # authorizeRoles() - rol tabanlı erişim
│
├── db/                       # Veritabanı katmanı
│   ├── supabase.js           # Supabase client başlatma
│   ├── schema.sql            # Tablo oluşturma SQL scripti
│   └── seed.js               # Örnek veri yükleme scripti
│
├── jobs/                     # Arka plan görevleri
│   └── notificationJob.js    # Günlük 08:00 cron bildirimleri
│
├── utils/                    # Yardımcı fonksiyonlar
│   ├── dateHelpers.js        # Türkçe tarih formatlama
│   └── statusColor.js        # Durum renk/ikon belirleme (Aktif/Yaklaşıyor/Süresi Dolmuş)
│
├── public/                   # Statik dosyalar (CSS, JS, görseller)
├── resimler/                 # Proje görselleri
│
├── .env                      # Ortam değişkenleri (Git'e eklenmez)
├── .env.example              # Ortam değişkeni şablonu
└── .gitignore
```

---

## 🔐 Güvenlik Notları

- Şifreler veritabanında **bcryptjs** ile hashlenerek saklanır; düz metin şifre hiçbir zaman depolanmaz.
- Oturumlar **express-session** ile yönetilir; cookie süresi 24 saat olarak ayarlanmıştır.
- Supabase tarafında **Row Level Security (RLS)** aktiftir; uygulama `service_role` anahtarıyla çalışır.
- Telegram bot komutlarında kimlik doğrulama zorunludur; her korumalı komut önce `telegram_chat_id` eşleştirmesini kontrol eder.
- Rol tabanlı yetkilendirme hem web arayüzünde hem de bot komutlarında uygulanmaktadır.

---

## 📝 Lisans

Bu proje dahili kullanım amacıyla geliştirilmiştir.