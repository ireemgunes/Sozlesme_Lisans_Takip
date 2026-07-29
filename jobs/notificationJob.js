const cron = require('node-cron');

const task = cron.schedule('0 8 * * *', () => {
    const timestamp = new Date().toISOString();
    console.log(`[CRON ${timestamp}] Uyarı mailleri kontrol ediliyor...`);
    // TODO: süresi yaklaşan sözleşmeleri kontrol et
    // TODO: ilgili kişilere e-posta gönder
    // TODO: log kaydı oluştur
});

console.log('[CRON] Bildirim görevi zamanlandı: Her gün 08:00');

module.exports = task;
