require('dotenv').config();
const express = require('express');
const path = require('path');
const morgan = require('morgan');
const helmet = require('helmet');
const cors = require('cors');
const session = require('express-session');

// Arka plan işleri & Bot
require('./jobs/notificationJob');
require('./jobs/backupJob');
require('./bot');

const { globalLimiter } = require('./middlewares/rateLimiter');

const app = express();

// Reverse proxy (Nginx, Render, Heroku, Cloudflare) arkasında güvenli IP & HTTPS tespiti
app.set('trust proxy', 1);

// ─────────────────────────────────────────────
// 1. GÜVENLİK BAŞLIKLARI (HELMET & CSP)
// ─────────────────────────────────────────────
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'", "https://cdn.tailwindcss.com"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "https://fonts.gstatic.com"],
        imgSrc: ["'self'", "data:", "https:"],
        connectSrc: ["'self'"],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        frameAncestors: ["'none'"]
      }
    },
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: { policy: "cross-origin" }
  })
);

// ─────────────────────────────────────────────
// 2. HTTPS ZORUNLULUĞU (Production)
// ─────────────────────────────────────────────
if (process.env.NODE_ENV === 'production') {
  app.use((req, res, next) => {
    const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
    if (!isHttps) {
      return res.redirect(301, `https://${req.headers.host}${req.url}`);
    }
    next();
  });
}

// ─────────────────────────────────────────────
// 3. CORS KISITLAMASI (Domain Kilitleme)
// ─────────────────────────────────────────────
const allowedOrigins = [
  process.env.APP_URL,
  `http://localhost:${process.env.PORT || 3000}`,
  `http://127.0.0.1:${process.env.PORT || 3000}`
].filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      // Tarayıcı dışı (curl, same-origin, bot) veya izin verilen domainler
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('CORS politikası tarafından engellendi.'));
    },
    credentials: true,
    methods: ['GET', 'POST'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
  })
);

// ─────────────────────────────────────────────
// 4. RATE LIMITING & BODY PARSER LİMİTLERİ
// ─────────────────────────────────────────────
app.use(globalLimiter);

// DoS saldırılarına karşı istek gövde boyutunu sınırla
app.use(express.json({ limit: '50kb' }));
app.use(express.urlencoded({ extended: true, limit: '50kb' }));

// ─────────────────────────────────────────────
// 5. GÜVENLİ LOGLAMA (Hassas Veri Maskeleme)
// ─────────────────────────────────────────────
morgan.token('body-sanitized', (req) => {
  if (!req.body || typeof req.body !== 'object') return '';
  const sanitized = { ...req.body };
  const sensitiveKeys = ['password', 'sifre', 'token', 'secret', 'key', 'telegram_chat_id'];
  for (const k of Object.keys(sanitized)) {
    if (sensitiveKeys.some(s => k.toLowerCase().includes(s))) {
      sanitized[k] = '***';
    }
  }
  return JSON.stringify(sanitized);
});

app.use(morgan(':method :url :status :response-time ms - :body-sanitized'));

// ─────────────────────────────────────────────
// 6. GÜVENLİ OTURUM YÖNETİMİ (SESSION & COOKIE)
// ─────────────────────────────────────────────
const isProd = process.env.NODE_ENV === 'production';

app.use(
  session({
    name: 'sessionId', // Varsayılan 'connect.sid' parmak izini gizle
    secret: process.env.SESSION_SECRET || 'varsayilan-guvenli-anahtar-degistirin',
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true, // XSS ile çerez çalınmasını engeller
      secure: isProd, // Production'da yalnızca HTTPS üzerinden gönderilir
      sameSite: 'lax', // CSRF saldırılarına karşı koruma sağlar
      maxAge: 24 * 60 * 60 * 1000 // 24 saat
    }
  })
);

// Şablonlar için global kullanıcı değişkeni
app.use((req, res, next) => {
  res.locals.user = req.session.user || null;
  next();
});

// View Engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Statik Dosyalar
app.use(express.static(path.join(__dirname, 'public'), { maxAge: '1d' }));
app.use('/resimler', express.static(path.join(__dirname, 'resimler'), { maxAge: '1d' }));

// ─────────────────────────────────────────────
// 7. ROTALAR
// ─────────────────────────────────────────────
const routes = require('./routes');
app.use('/', routes);

// 404 Sayfa Bulunamadı
app.use((req, res) => {
  res.status(404).render('login', {
    error: 'İstediğiniz sayfa bulunamadı (404).'
  });
});

// ─────────────────────────────────────────────
// 8. MERKEZİ GÜVENLİ HATA YAKALAYICI
// ─────────────────────────────────────────────
app.use((err, req, res, next) => {
  // Sunucu tarafında hata logu
  console.error('[App Error]', err.message);

  // İstemciye asla dahili stack trace veya DB şema detaylarını sızdırma
  res.status(err.status || 500).render('login', {
    error: isProd
      ? 'Sunucuda bir hata oluştu. Lütfen daha sonra tekrar deneyiniz.'
      : `Sunucu Hatası: ${err.message}`
  });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Sunucu http://localhost:${PORT} üzerinde güvenli modda çalışıyor`);
});
