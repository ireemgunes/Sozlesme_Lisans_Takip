const TelegramBot = require('node-telegram-bot-api').default || require('node-telegram-bot-api');
const supabase = require('./db/supabase');
const bcrypt = require('bcryptjs');

const token = process.env.TELEGRAM_BOT_TOKEN;

let bot = null;

if (token && token !== 'senin_bot_tokenin') {
    bot = new TelegramBot(token, { polling: true });
    console.log('[Telegram Bot] Başlatıldı.');

    // /start command
    bot.onText(/\/start/, (msg) => {
        const chatId = msg.chat.id;
        bot.sendMessage(chatId, "Sözleşme Takip Sistemine Hoş Geldiniz! Lütfen hesabınızı eşleştirmek için:\n/login <kullanici_adi> <sifre>\nkomutunu kullanın.");
    });

    // /login command
    bot.onText(/\/login (.+) (.+)/, async (msg, match) => {
        const chatId = msg.chat.id;
        const username = match[1];
        const password = match[2];

        try {
            const { data: user, error } = await supabase
                .from('users')
                .select('*')
                .eq('username', username)
                .single();

            if (error || !user) {
                return bot.sendMessage(chatId, 'Kullanıcı adı veya şifre hatalı.');
            }

            const isValid = await bcrypt.compare(password, user.password_hash);
            if (!isValid) {
                return bot.sendMessage(chatId, 'Kullanıcı adı veya şifre hatalı.');
            }

            // Save chat_id
            const { error: updateError } = await supabase
                .from('users')
                .update({ telegram_chat_id: chatId.toString() })
                .eq('id', user.id);

            if (updateError) {
                return bot.sendMessage(chatId, 'Hesap eşleştirilirken bir hata oluştu.');
            }

            bot.sendMessage(chatId, `Başarıyla giriş yaptınız, ${user.full_name}! Rütbeniz: ${user.role}.\n\nKullanabileceğiniz komutlar:\n/sorgula <kelime>${user.role === 'yonetici' || user.role === 'operator' ? '\n/ekle <Sözleşme Adı>, <Başlangıç: YYYY-MM-DD>, <Bitiş: YYYY-MM-DD>' : ''}`);
        } catch (err) {
            console.error(err);
            bot.sendMessage(chatId, 'Bir hata oluştu.');
        }
    });

    // Helper function to get user by chat ID
    const getUserByChatId = async (chatId) => {
        const { data: user } = await supabase
            .from('users')
            .select('*')
            .eq('telegram_chat_id', chatId.toString())
            .single();
        return user;
    };

    // /sorgula command
    bot.onText(/\/sorgula (.+)/, async (msg, match) => {
        const chatId = msg.chat.id;
        const query = match[1];

        const user = await getUserByChatId(chatId);
        if (!user) {
            return bot.sendMessage(chatId, 'Lütfen önce /login komutu ile giriş yapın.');
        }

        try {
            const { data: contracts, error } = await supabase
                .from('contracts')
                .select('*')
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
            console.error(err);
            bot.sendMessage(chatId, 'Sorgulama sırasında bir hata oluştu.');
        }
    });

    // /ekle command
    bot.onText(/\/ekle (.+),\s*(.+),\s*(.+)/, async (msg, match) => {
        const chatId = msg.chat.id;
        const user = await getUserByChatId(chatId);

        if (!user) {
            return bot.sendMessage(chatId, 'Lütfen önce /login komutu ile giriş yapın.');
        }

        if (user.role !== 'yonetici' && user.role !== 'operator') {
            return bot.sendMessage(chatId, 'Bu komutu kullanmaya yetkiniz yok.');
        }

        const ad = match[1].trim();
        const baslangic_tarihi = match[2].trim();
        const bitis_tarihi = match[3].trim();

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
                console.error(error);
                return bot.sendMessage(chatId, 'Sözleşme eklenirken veritabanı hatası oluştu. Tarih formatının YYYY-MM-DD olduğundan emin olun.');
            }

            bot.sendMessage(chatId, `✅ "${ad}" başarıyla eklendi!`);
        } catch (err) {
            console.error(err);
            bot.sendMessage(chatId, 'Beklenmeyen bir hata oluştu.');
        }
    });

    bot.on('polling_error', (error) => {
        console.error('[Telegram Bot Error]', error);
    });
} else {
    console.log('[Telegram Bot] TELEGRAM_BOT_TOKEN eksik, bot başlatılmadı.');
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
                    console.error('Mesaj gönderme hatası:', e.message);
                }
            }
        }
    } catch (err) {
        console.error('Bildirim gönderilirken hata:', err);
    }
};

module.exports = {
    bot,
    sendNotificationToAdmins
};
