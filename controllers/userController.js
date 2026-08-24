const supabase = require('../db/supabase');
const bcrypt = require('bcryptjs');
const { isPositiveInt, sanitizeString, isValidRole } = require('../utils/validator');

exports.getUsersPage = async (req, res) => {
  try {
    const { data: users, error } = await supabase
      .from('users')
      .select('id, username, full_name, role, telegram_chat_id, created_at')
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
    console.error('[User] Kullanıcıları getirme hatası:', err.message);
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
  const id = req.params.id;
  if (!isPositiveInt(id)) {
    return res.redirect('/kullanicilar');
  }

  const telegram_chat_id = sanitizeString(req.body.telegram_chat_id, 50);

  try {
    const { error } = await supabase
      .from('users')
      .update({
        telegram_chat_id: telegram_chat_id || null,
        updated_at: new Date().toISOString()
      })
      .eq('id', parseInt(id));

    if (error) throw error;
  } catch (err) {
    console.error('[User] Telegram ID güncelleme hatası:', err.message);
  }

  res.redirect('/kullanicilar');
};

exports.createUser = async (req, res) => {
  const username = sanitizeString(req.body.username, 50);
  const full_name = sanitizeString(req.body.full_name, 100);
  const role = req.body.role;
  const password = req.body.password;
  const telegram_chat_id = sanitizeString(req.body.telegram_chat_id, 50);

  if (!username || !full_name || !password || !isValidRole(role)) {
    console.error('[User] Geçersiz kullanıcı oluşturma girdisi');
    return res.redirect('/kullanicilar');
  }

  if (password.length < 6) {
    console.error('[User] Şifre en az 6 karakter olmalıdır');
    return res.redirect('/kullanicilar');
  }

  try {
    const password_hash = await bcrypt.hash(password, 10);

    const { error } = await supabase
      .from('users')
      .insert([{
        username,
        full_name,
        role: role.trim().toLowerCase(),
        password_hash,
        telegram_chat_id: telegram_chat_id || null
      }]);

    if (error) throw error;
  } catch (err) {
    console.error('[User] Kullanıcı ekleme hatası:', err.message);
  }

  res.redirect('/kullanicilar');
};

exports.updateUserInfo = async (req, res) => {
  const id = req.params.id;
  if (!isPositiveInt(id)) {
    return res.redirect('/kullanicilar');
  }

  const username = sanitizeString(req.body.username, 50);
  const full_name = sanitizeString(req.body.full_name, 100);
  const role = req.body.role;
  const password = req.body.password;
  const telegram_chat_id = sanitizeString(req.body.telegram_chat_id, 50);

  try {
    const updates = { updated_at: new Date().toISOString() };
    if (username) updates.username = username;
    if (full_name) updates.full_name = full_name;
    if (isValidRole(role)) updates.role = role.trim().toLowerCase();
    if (telegram_chat_id !== undefined) updates.telegram_chat_id = telegram_chat_id || null;

    if (password && typeof password === 'string' && password.trim().length >= 6) {
      updates.password_hash = await bcrypt.hash(password.trim(), 10);
    }

    const { error } = await supabase
      .from('users')
      .update(updates)
      .eq('id', parseInt(id));

    if (error) throw error;
  } catch (err) {
    console.error('[User] Kullanıcı güncelleme hatası:', err.message);
  }

  res.redirect('/kullanicilar');
};

exports.deleteUser = async (req, res) => {
  const id = req.params.id;
  if (!isPositiveInt(id)) {
    return res.redirect('/kullanicilar');
  }

  const targetId = parseInt(id);
  const currentUserId = req.session?.user?.id;

  // Güvenlik Önlemi: Aktif oturumdaki kullanıcı kendi hesabını silemez
  if (currentUserId && currentUserId === targetId) {
    console.warn(`[User] Oturumdaki yönetici (${currentUserId}) kendi hesabını silemez.`);
    return res.redirect('/kullanicilar');
  }

  try {
    const { error } = await supabase
      .from('users')
      .delete()
      .eq('id', targetId);

    if (error) throw error;
    console.log(`[User] Kullanıcı #${targetId} başarıyla silindi.`);
  } catch (err) {
    console.error('[User] Kullanıcı silme hatası:', err.message);
  }

  res.redirect('/kullanicilar');
};
