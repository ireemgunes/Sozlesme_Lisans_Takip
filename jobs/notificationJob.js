const cron = require('node-cron');
const supabase = require('../db/supabase');
const { sendNotificationToAdmins } = require('../bot');

const BUDGET_THRESHOLD_TOTAL = parseFloat(process.env.BUDGET_THRESHOLD_TOTAL) || 250000; // Toplam bütçe eşiği
const BUDGET_THRESHOLD_SINGLE = parseFloat(process.env.BUDGET_THRESHOLD_SINGLE) || 50000; // Tekil sözleşme yüksek harcama eşiği

const task = cron.schedule('0 8 * * *', async () => {
  const timestamp = new Date().toISOString();
  console.log(`[CRON ${timestamp}] Günlük sözleşme süresi ve bütçe kontrolleri yürütülüyor...`);

  try {
    const today = new Date();
    const thirtyDaysLater = new Date();
    thirtyDaysLater.setDate(today.getDate() + 30);

    const todayStr = today.toISOString().split('T')[0];
    const thirtyDaysStr = thirtyDaysLater.toISOString().split('T')[0];

    // 1. Süresi 30 gün içinde dolacak sözleşmeleri çek
    const { data: contracts, error } = await supabase
      .from('contracts')
      .select('id, ad, bitis_tarihi, sorumlu, departman, ucret')
      .gte('bitis_tarihi', todayStr)
      .lte('bitis_tarihi', thirtyDaysStr);

    if (error) throw error;

    if (contracts && contracts.length > 0) {
      // Bildirim loglarını oluştur
      const logs = contracts.map(c => ({
        contract_id: c.id,
        tarih: todayStr,
        alici: 'it@sirket.com',
        durum: 'Planlandı'
      }));

      await supabase.from('notification_logs').insert(logs);

      let telegramMessage = `⚠️ *Süresi Yaklaşan Sözleşmeler (${contracts.length} Adet)*\n\n`;
      for (const c of contracts) {
        telegramMessage += `📄 *${c.ad}*\n📅 Bitiş: ${c.bitis_tarihi}\n👤 Sorumlu: ${c.sorumlu || '-'}\n🏢 Departman: ${c.departman || '-'}\n\n`;
      }

      await sendNotificationToAdmins(telegramMessage);
    }

    // 2. Harcama ve Bütçe Kontrolü (Harcama Uyarısı)
    const { data: allContracts, error: errAll } = await supabase
      .from('contracts')
      .select('ad, ucret, bitis_tarihi')
      .gte('bitis_tarihi', todayStr);

    if (!errAll && allContracts) {
      const totalSpending = allContracts.reduce((sum, c) => sum + (parseFloat(c.ucret) || 0), 0);
      const highCostContracts = allContracts.filter(c => parseFloat(c.ucret) >= BUDGET_THRESHOLD_SINGLE);

      if (totalSpending >= BUDGET_THRESHOLD_TOTAL) {
        const budgetWarningMsg = `🚨 *BÜTÇE UYARISI:* Aktif sözleşmelerin toplam yıllık maliyeti belirlenen eşiği aştı!\n\n` +
          `💰 *Toplam Maliyet:* ${totalSpending.toLocaleString('tr-TR')} ₺\n` +
          `📊 *Tanımlı Eşik:* ${BUDGET_THRESHOLD_TOTAL.toLocaleString('tr-TR')} ₺\n` +
          `Lütfen finans ve sözleşme panelini kontrol ediniz.`;

        await sendNotificationToAdmins(budgetWarningMsg);
      }

      if (highCostContracts.length > 0) {
        console.log(`[CRON] ${highCostContracts.length} adet yüksek maliyetli sözleşme tespit edildi.`);
      }
    }

    console.log('[CRON] Günlük kontrol başarıyla tamamlandı.');
  } catch (err) {
    console.error('[CRON Error]', err.message);
  }
});

console.log('[CRON] Bildirim ve bütçe kontrol görevi zamanlandı: Her gün 08:00');

module.exports = task;
