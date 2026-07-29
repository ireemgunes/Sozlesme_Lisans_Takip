const cron = require('node-cron');
const supabase = require('../db/supabase');
const { sendNotificationToAdmins } = require('../bot');

const task = cron.schedule('0 8 * * *', async () => {
  const timestamp = new Date().toISOString();
  console.log(`[CRON ${timestamp}] Süresi yaklaşan sözleşmeler kontrol ediliyor...`);

  try {
    const today = new Date();
    const thirtyDaysLater = new Date();
    thirtyDaysLater.setDate(today.getDate() + 30);

    const todayStr = today.toISOString().split('T')[0];
    const thirtyDaysStr = thirtyDaysLater.toISOString().split('T')[0];

    // Süresi 30 gün içinde dolacak sözleşmeleri çek
    const { data: contracts, error } = await supabase
      .from('contracts')
      .select('id, ad, bitis_tarihi, sorumlu, departman')
      .gte('bitis_tarihi', todayStr)
      .lte('bitis_tarihi', thirtyDaysStr);

    if (error) throw error;

    if (!contracts || contracts.length === 0) {
      console.log('[CRON] Yaklaşan sözleşme bulunamadı.');
      return;
    }

    // Her sözleşme için bildirim logu oluştur
    const logs = contracts.map(c => ({
      contract_id: c.id,
      tarih: todayStr,
      alici: 'admin@sirket.com', // TODO: gerçek e-posta ekle
      durum: 'Planlandı'
    }));

    const { error: logError } = await supabase
      .from('notification_logs')
      .insert(logs);

    if (logError) {
      console.error('[CRON] Log kayıt hatası:', logError.message);
    } else {
      console.log(`[CRON] ${contracts.length} sözleşme için bildirim logu oluşturuldu:`);
      
      let telegramMessage = `⚠️ *Süresi Yaklaşan Sözleşmeler*\n\n`;
      
      for (const c of contracts) {
        console.log(`  📋 ${c.ad} → Bitiş: ${c.bitis_tarihi}`);
        telegramMessage += `📄 *${c.ad}*\nBitiş: ${c.bitis_tarihi}\nSorumlu: ${c.sorumlu || '-'}\nDepartman: ${c.departman || '-'}\n\n`;
      }
      
      // Telegram üzerinden yetkililere mesajı gönder
      await sendNotificationToAdmins(telegramMessage);
    }
  } catch (err) {
    console.error('[CRON] Beklenmedik hata:', err.message);
  }
});

console.log('[CRON] Bildirim görevi zamanlandı: Her gün 08:00');

module.exports = task;
