const rateLimit = require('express-rate-limit');

// Giriş denemeleri için sıkı hız sınırlayıcı (Brute-force / Kaba kuvvet koruması)
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 dakika
  max: 5, // IP başına maksimum 5 başarısız/toplam deneme
  standardHeaders: true, // `RateLimit-*` başlıklarını ekle
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).render('login', {
      error: 'Çok fazla başarısız giriş denemesi yapıldı. Lütfen 15 dakika sonra tekrar deneyin.'
    });
  }
});

// Genel uygulama hız sınırlayıcı (DDoS & Web Scraping koruması)
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 dakika
  max: 300, // IP başına 300 istek
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    status: 429,
    message: 'Çok fazla istek gönderildi. Lütfen bir süre sonra tekrar deneyin.'
  }
});

// Form POST / Mutasyon işlemleri için hız sınırlayıcı
const mutationLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 dakika
  max: 30, // 1 dakikada max 30 işlem
  standardHeaders: true,
  legacyHeaders: false,
  message: 'İşlem sınırı aşıldı. Lütfen birkaç saniye bekleyin.'
});

module.exports = {
  loginLimiter,
  globalLimiter,
  mutationLimiter
};
