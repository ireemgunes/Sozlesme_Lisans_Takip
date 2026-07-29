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
        const welcomeMessage = `🏢 *Sözleşme & Lisans Takip Sistemi*\n\nHoş geldiniz! 👋\nSistemi Telegram üzerinden kullanabilmek ve anlık bildirimler almak için hesabınızı eşleştirmeniz gerekmektedir.\n\n🔑 *Giriş yapmak için komutu kopyalayarak doldurun:*\n\`/login kullanici_adi sifre\``;
        bot.sendMessage(chatId, welcomeMessage, { parse_mode: 'Markdown' });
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

    // /komutlar command
    bot.onText(/\/komutlar/, async (msg) => {
        const chatId = msg.chat.id;
        
        try {
            const user = await getUserByChatId(chatId);
            
            let komutlarMsg = `📋 *Sistem Komutları*\n\n`;
            komutlarMsg += `🔓 \`/login <kullanici_adi> <sifre>\` - Hesabınızı eşleştirir.\n`;
            
            if (user) {
                komutlarMsg += `🔍 \`/sorgula <kelime>\` - İlgili kelimeyi içeren kayıtları listeler.\n`;
                if (user.role === 'yonetici' || user.role === 'operator') {
                    komutlarMsg += `➕ \`/ekle <Sözleşme Adı>, <Başlangıç>, <Bitiş>\` - Hızlıca yeni bir kayıt oluşturur.\n`;
                }
            } else {
                komutlarMsg += `\n_Diğer komutları görebilmek için lütfen giriş yapınız._`;
            }

            bot.sendMessage(chatId, komutlarMsg, { parse_mode: 'Markdown' });
        } catch (err) {
            console.error(err);
            bot.sendMessage(chatId, '⚠️ *Hata:* Komutlar yüklenirken bir sorun oluştu.', { parse_mode: 'Markdown' });
        }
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
                return bot.sendMessage(chatId, '❌ *Hata:* Kullanıcı adı veya şifre hatalı.', { parse_mode: 'Markdown' });
            }

            const isValid = await bcrypt.compare(password, user.password_hash);
            if (!isValid) {
                return bot.sendMessage(chatId, '❌ *Hata:* Kullanıcı adı veya şifre hatalı.', { parse_mode: 'Markdown' });
            }

            // Save chat_id
            const { error: updateError } = await supabase
                .from('users')
                .update({ telegram_chat_id: chatId.toString() })
                .eq('id', user.id);

            if (updateError) {
                return bot.sendMessage(chatId, '⚠️ *Uyarı:* Hesap eşleştirilirken bir hata oluştu.', { parse_mode: 'Markdown' });
            }

            let successMessage = `✅ *Hesap Eşleştirildi!*\n\nHoş geldin, *${user.full_name}* 👤\nYetki Seviyeniz: _${user.role.charAt(0).toUpperCase() + user.role.slice(1)}_\n\n`;
            successMessage += `📌 *Kullanabileceğiniz Hızlı Komutlar:*\n`;
            successMessage += `🔍 \`/sorgula <kelime>\` - İlgili kelimeyi içeren kayıtları listeler.\n`;
            
            if (user.role === 'yonetici' || user.role === 'operator') {
                successMessage += `➕ \`/ekle <Sözleşme Adı>, <Başlangıç>, <Bitiş>\` - Hızlıca yeni bir kayıt oluşturur.\n`;
            }

            bot.sendMessage(chatId, successMessage, { parse_mode: 'Markdown' });
        } catch (err) {
            console.error(err);
            bot.sendMessage(chatId, '⚠️ *Sistem Hatası:* İşleminiz şu anda gerçekleştirilemiyor.', { parse_mode: 'Markdown' });
        }
    });

    // /sorgula command
    bot.onText(/\/sorgula (.+)/, async (msg, match) => {
        const chatId = msg.chat.id;
        const query = match[1];

        const user = await getUserByChatId(chatId);
        if (!user) {
            return bot.sendMessage(chatId, '🚫 *Yetkisiz Erişim:*\nLütfen önce `/login <kullanici_adi> <sifre>` komutu ile giriş yapın.', { parse_mode: 'Markdown' });
        }

        try {
            const { data: contracts, error } = await supabase
                .from('contracts')
                .select('*')
                .ilike('ad', `%${query}%`)
                .limit(5);

            if (error) throw error;

            if (!contracts || contracts.length === 0) {
                return bot.sendMessage(chatId, `ℹ️ _"${query}"_ ile eşleşen aktif bir sözleşme veya lisans bulunamadı.`, { parse_mode: 'Markdown' });
            }

            let response = `🔎 *Arama Sonuçları:* _"${query}"_\n\n`;
            contracts.forEach(c => {
                response += `📄 *${c.ad}*\n`;
                response += `   🗓 Bitiş Tarihi: \`${c.bitis_tarihi}\`\n`;
                response += `   👤 Sorumlu: _${c.sorumlu || 'Atanmamış'}_\n\n`;
            });

            bot.sendMessage(chatId, response, { parse_mode: 'Markdown' });
        } catch (err) {
            console.error(err);
            bot.sendMessage(chatId, '⚠️ *Hata:* Sorgulama sırasında veritabanına ulaşılamadı.', { parse_mode: 'Markdown' });
        }
    });

    // /ekle command
    bot.onText(/\/ekle (.+),\s*(.+),\s*(.+)/, async (msg, match) => {
        const chatId = msg.chat.id;
        const user = await getUserByChatId(chatId);

        if (!user) {
            return bot.sendMessage(chatId, '🚫 *Yetkisiz Erişim:*\nLütfen önce `/login <kullanici_adi> <sifre>` komutu ile giriş yapın.', { parse_mode: 'Markdown' });
        }

        if (user.role !== 'yonetici' && user.role !== 'operator') {
            return bot.sendMessage(chatId, '🚫 *Erişim Reddedildi:*\nBu işlemi gerçekleştirmek için yeterli yetkiniz bulunmuyor.', { parse_mode: 'Markdown' });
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
                return bot.sendMessage(chatId, '❌ *Hata:* Kayıt eklenemedi. Lütfen tarih formatının `YYYY-MM-DD` olduğuna emin olun.', { parse_mode: 'Markdown' });
            }

            const successMsg = `✅ *Yeni Kayıt Oluşturuldu!*\n\n📄 *Kayıt Adı:* ${ad}\n🟢 *Başlangıç:* \`${baslangic_tarihi}\`\n🔴 *Bitiş:* \`${bitis_tarihi}\`\n👤 *Oluşturan:* _${user.full_name}_`;
            bot.sendMessage(chatId, successMsg, { parse_mode: 'Markdown' });
        } catch (err) {
            console.error(err);
            bot.sendMessage(chatId, '⚠️ *Hata:* Beklenmeyen bir sistem hatası oluştu.', { parse_mode: 'Markdown' });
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
