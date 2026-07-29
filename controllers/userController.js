const supabase = require('../db/supabase');
const bcrypt = require('bcryptjs');

exports.getUsersPage = async (req, res) => {
    try {
        const { data: users, error } = await supabase
            .from('users')
            .select('id, username, full_name, role, telegram_chat_id')
            .order('id', { ascending: true });

        if (error) throw error;

        res.render('users', {
            user: req.session?.user || null,
            currentPage: 'kullanicilar',
            users: users || [],
            error: null,
            success: null
        });
    } catch (err) {
        console.error('Kullanıcıları getirme hatası:', err);
        res.render('users', {
            user: req.session?.user || null,
            currentPage: 'kullanicilar',
            users: [],
            error: 'Kullanıcılar yüklenirken bir hata oluştu.',
            success: null
        });
    }
};

exports.updateTelegramId = async (req, res) => {
    const { id } = req.params;
    const { telegram_chat_id } = req.body;

    try {
        const { error } = await supabase
            .from('users')
            .update({ telegram_chat_id: telegram_chat_id || null })
            .eq('id', id);

        if (error) throw error;

        res.redirect('/kullanicilar');
    } catch (err) {
        console.error('Telegram ID güncelleme hatası:', err);
        res.redirect('/kullanicilar');
    }
};

exports.createUser = async (req, res) => {
    const { username, full_name, role, password, telegram_chat_id } = req.body;

    try {
        const password_hash = await bcrypt.hash(password, 10);

        const { error } = await supabase
            .from('users')
            .insert([{ 
                username, 
                full_name, 
                role, 
                password_hash, 
                telegram_chat_id: telegram_chat_id || null 
            }]);

        if (error) throw error;

        res.redirect('/kullanicilar');
    } catch (err) {
        console.error('Kullanıcı ekleme hatası:', err);
        res.redirect('/kullanicilar');
    }
};

exports.updateUserInfo = async (req, res) => {
    const { id } = req.params;
    const { username, full_name, role, password, telegram_chat_id } = req.body;

    try {
        const updates = { 
            username, 
            full_name, 
            role, 
            telegram_chat_id: telegram_chat_id || null 
        };

        if (password && password.trim() !== '') {
            updates.password_hash = await bcrypt.hash(password, 10);
        }

        const { error } = await supabase
            .from('users')
            .update(updates)
            .eq('id', id);

        if (error) throw error;

        res.redirect('/kullanicilar');
    } catch (err) {
        console.error('Kullanıcı güncelleme hatası:', err);
        res.redirect('/kullanicilar');
    }
};

exports.deleteUser = async (req, res) => {
    const { id } = req.params;

    try {
        const { error } = await supabase
            .from('users')
            .delete()
            .eq('id', id);

        if (error) throw error;

        res.redirect('/kullanicilar');
    } catch (err) {
        console.error('Kullanıcı silme hatası:', err);
        res.redirect('/kullanicilar');
    }
};
