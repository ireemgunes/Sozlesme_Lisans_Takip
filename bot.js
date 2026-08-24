const TelegramBot = require('node-telegram-bot-api').default || require('node-telegram-bot-api');
const supabase = require('./db/supabase');
const bcrypt = require('bcryptjs');
const { isValidDate, sanitizeString } = require('./utils/validator');

const token = process.env.TELEGRAM_BOT_TOKEN;
const webhookSecret = process.env.TELEGRAM_WEBHOOK_SECRET || '';

let bot = null;

if (token && token !== 'senin_bot_tokenin' && token.trim() !== '') {
  bot = new TelegramBot(token, { polling: true });
  console.log('[Telegram Bot] Başlatıldı.');

  // /start komutu
  bot.onText(/\/start/, (msg) => {
    const chatId = msg.chat.id;
    bot.sendMessage(chatId, "Sözleşme Takip Sistemine Hoş Geldiniz! Lütfen hesabınızı eşleştirmek için:\n/login <kullanici_adi> <sifre>\nkomutunu kullanın.");
  });

  // /login komutu
  bot.onText(/\/login (.+) (.+)/, async (msg, match) => {
    const chatId = msg.chat.id;
    const username = sanitizeString(match[1], 50);
    const password = match[2];

    try {
      const { data: user, error } = await supabase
        .from('users')
        .select('id, username, password_hash, full_name, role')
        .eq('username', username)
        .single();

      if (error || !user) {
        return bot.sendMessage(chatId, 'Kullanıcı adı veya şifre hatalı.');
      }

      const isValid = await bcrypt.compare(password, user.password_hash);
      if (!isValid) {
        return bot.sendMessage(chatId, 'Kullanıcı adı veya şifre hatalı.');
      }

      // chat_id kaydet
      const { error: updateError } = await supabase
        .from('users')
        .update({
          telegram_chat_id: chatId.toString(),
          updated_at: new Date().toISOString()
        })
        .eq('id', user.id);

      if (updateError) {
        return bot.sendMessage(chatId, 'Hesap eşleştirilirken bir hata oluştu.');
      }

      bot.sendMessage(chatId, `Başarıyla giriş yaptınız, ${user.full_name}! Rolünüz: ${user.role}.\n\nKullanabileceğiniz komutlar:\n/sorgula <kelime>${user.role === 'yonetici' || user.role === 'operator' ? '\n/ekle <Sözleşme Adı>, <Başlangıç: YYYY-MM-DD>, <Bitiş: YYYY-MM-DD>' : ''}`);
    } catch (err) {
      console.error('[Telegram Error] Giriş hatası:', err.message);
      bot.sendMessage(chatId, 'Giriş sırasında bir hata oluştu.');
    }
  });

  // Kullanıcıyı Chat ID ile sorgulama
  const getUserByChatId = async (chatId) => {
    const { data: user } = await supabase
      .from('users')
      .select('id, username, full_name, role')
      .eq('telegram_chat_id', chatId.toString())
      .single();
    return user;
  };

  // /sorgula komutu
  bot.onText(/\/sorgula (.+)/, async (msg, match) => {
    const chatId = msg.chat.id;
    const query = sanitizeString(match[1], 100);

    const user = await getUserByChatId(chatId);
    if (!user) {
      return bot.sendMessage(chatId, 'Lütfen önce /login komutu ile giriş yapın.');
    }

    try {
      const { data: contracts, error } = await supabase
        .from('contracts')
        .select('ad, bitis_tarihi, sorumlu')
        .ilike('ad', `%${query}%`)
        .limit(5);

      if (error) throw error;

      if (!contracts || contracts.length === 0) {
        return bot.sendMessage(chatId, `"${query}" ile eşleşen sözleşme bulunamadı.`);
      }

      let response = `🔎 "${query}" için sonuçlar:\n\n`;
      contracts.forEach(c => {
        response += `📄 *${c.ad}*\nBitiş: ${c.bitis_tarihi}\nSorumlu: ${c.sorumlu || '-'}\n\n`;
      });

      bot.sendMessage(chatId, response, { parse_mode: 'Markdown' });
    } catch (err) {
      console.error('[Telegram Error] Sorgulama hatası:', err.message);
      bot.sendMessage(chatId, 'Sorgulama sırasında bir hata oluştu.');
    }
  });

  // /ekle komutu
  bot.onText(/\/ekle (.+),\s*(.+),\s*(.+)/, async (msg, match) => {
    const chatId = msg.chat.id;
    const user = await getUserByChatId(chatId);

    if (!user) {
      return bot.sendMessage(chatId, 'Lütfen önce /login komutu ile giriş yapın.');
    }

    if (user.role !== 'yonetici' && user.role !== 'operator') {
      return bot.sendMessage(chatId, 'Bu komutu kullanmaya yetkiniz yok.');
    }

    const ad = sanitizeString(match[1], 150);
    const baslangic_tarihi = match[2].trim();
    const bitis_tarihi = match[3].trim();

    if (!isValidDate(baslangic_tarihi) || !isValidDate(bitis_tarihi)) {
      return bot.sendMessage(chatId, 'Tarih formatı geçersiz! Lütfen YYYY-MM-DD formatında girin (Örn: 2026-12-31).');
    }

    try {
      const { error } = await supabase
        .from('contracts')
        .insert([{
          ad,
          baslangic_tarihi,
          bitis_tarihi,
          sorumlu: user.full_name
        }]);

      if (error) {
        console.error('[Telegram Error] Ekleme hatası:', error.message);
        return bot.sendMessage(chatId, 'Sözleşme eklenirken veritabanı hatası oluştu.');
      }

      bot.sendMessage(chatId, `✅ "${ad}" başarıyla eklendi!`);
    } catch (err) {
      console.error('[Telegram Error] Ekleme hatası:', err.message);
      bot.sendMessage(chatId, 'Beklenmeyen bir hata oluştu.');
    }
  });

  bot.on('polling_error', (error) => {
    // Polling loglarında token sızdırmadan temiz hata logla
    console.error('[Telegram Bot Error]', error.code || 'POLLING_ERROR');
  });
} else {
  console.log('[Telegram Bot] TELEGRAM_BOT_TOKEN eksik veya varsayılan, bot başlatılmadı.');
}

const sendNotificationToAdmins = async (message) => {
  if (!bot) return;

  try {
    const { data: admins } = await supabase
      .from('users')
      .select('telegram_chat_id')
      .in('role', ['yonetici', 'operator'])
      .not('telegram_chat_id', 'is', null);

    if (admins && admins.length > 0) {
      for (const admin of admins) {
        try {
          await bot.sendMessage(admin.telegram_chat_id, message, { parse_mode: 'Markdown' });
        } catch (e) {
          console.error('[Telegram Error] Mesaj gönderme hatası:', e.code || e.message);
        }
      }
    }
  } catch (err) {
    console.error('[Telegram Error] Bildirim gönderilirken hata:', err.message);
  }
};

/**
 * Webhook İmza / Secret Token Doğrulama Middleware'i
 */
const verifyTelegramWebhook = (req, res, next) => {
  if (!webhookSecret) return next();
  const incomingSecret = req.headers['x-telegram-bot-api-secret-token'];
  if (incomingSecret !== webhookSecret) {
    return res.status(403).json({ error: 'Geçersiz webhook imzası' });
  }
  next();
};

module.exports = {
  bot,
  sendNotificationToAdmins,
  verifyTelegramWebhook
};
