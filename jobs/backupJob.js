const cron = require('node-cron');
const { performBackup } = require('../utils/backup');

// Her gece saat 02:00'de otomatik veritabanı yedeği al
const backupTask = cron.schedule('0 2 * * *', async () => {
  console.log('[CRON] Otomatik gece veritabanı yedeği başlatılıyor...');
  await performBackup();
});

console.log('[CRON] Otomatik yedekleme görevi zamanlandı: Her gece 02:00');

module.exports = backupTask;
