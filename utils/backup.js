require('dotenv').config();
const fs = require('fs');
const path = require('path');
const supabase = require('../db/supabase');

const BACKUP_DIR = path.join(__dirname, '..', 'backups');

// Yedekleme dizini yoksa oluştur
if (!fs.existsSync(BACKUP_DIR)) {
  try {
    fs.mkdirSync(BACKUP_DIR, { recursive: true });
  } catch (err) {
    console.error('[Backup] Yedekleme dizini oluşturulamadı:', err.message);
  }
}

/**
 * Tüm veritabanı tablolarını JSON formatında yedekler
 */
async function performBackup() {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  console.log(`[Backup ${timestamp}] Otomatik veritabanı yedeği alınıyor...`);

  try {
    const tables = ['contracts', 'suppliers', 'renewal_history', 'notification_logs'];
    const backupData = {
      backupDate: new Date().toISOString(),
      version: '1.0.0',
      tables: {}
    };

    for (const table of tables) {
      const { data, error } = await supabase.from(table).select('*');
      if (error) {
        console.error(`[Backup] ${table} tablosu çekilemedi:`, error.message);
      } else {
        backupData.tables[table] = data || [];
      }
    }

    // Kullanıcılar tablosunu şifre hash'leri ile güvenli şekilde yedekle
    const { data: usersData, error: userError } = await supabase
      .from('users')
      .select('id, username, full_name, role, telegram_chat_id, created_at');

    if (!userError && usersData) {
      backupData.tables['users'] = usersData;
    }

    const backupFilePath = path.join(BACKUP_DIR, `backup-${timestamp}.json`);
    fs.writeFileSync(backupFilePath, JSON.stringify(backupData, null, 2), 'utf-8');

    console.log(`[Backup] ✅ Yedekleme tamamlandı: ${backupFilePath}`);

    // 30 günden eski yedek dosyalarını temizle (Storage tasarrufu)
    cleanupOldBackups(30);

    return { success: true, file: backupFilePath };
  } catch (err) {
    console.error('[Backup] ❌ Yedekleme hatası:', err.message);
    return { success: false, error: err.message };
  }
}

/**
 * Belirli günden eski yedek dosyalarını temizler
 */
function cleanupOldBackups(maxAgeDays = 30) {
  try {
    const files = fs.readdirSync(BACKUP_DIR);
    const now = Date.now();
    const maxAgeMs = maxAgeDays * 24 * 60 * 60 * 1000;

    for (const file of files) {
      if (file.startsWith('backup-') && file.endsWith('.json')) {
        const filePath = path.join(BACKUP_DIR, file);
        const stats = fs.statSync(filePath);
        if (now - stats.mtimeMs > maxAgeMs) {
          fs.unlinkSync(filePath);
          console.log(`[Backup Cleanup] Eski yedek silindi: ${file}`);
        }
      }
    }
  } catch (err) {
    console.error('[Backup Cleanup] Temizleme hatası:', err.message);
  }
}

module.exports = {
  performBackup,
  cleanupOldBackups
};
