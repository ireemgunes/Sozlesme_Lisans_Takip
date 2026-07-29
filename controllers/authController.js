const bcrypt = require('bcryptjs');
const supabase = require('../db/supabase');

exports.getLoginPage = (req, res) => {
  if (req.session && req.session.user) {
    return res.redirect('/');
  }
  res.render('login', { error: null });
};

exports.postLogin = async (req, res) => {
  const { username, password, remember } = req.body;

  try {
    const { data: user, error } = await supabase
      .from('users')
      .select('*')
      .eq('username', username)
      .single();

    if (error || !user) {
      return res.render('login', { error: 'Kullanıcı adı veya şifre hatalı.' });
    }

    const isValid = await bcrypt.compare(password, user.password_hash);

    if (!isValid) {
      return res.render('login', { error: 'Kullanıcı adı veya şifre hatalı.' });
    }

    if (remember) {
      req.session.cookie.maxAge = 30 * 24 * 60 * 60 * 1000; // 30 gün
    } else {
      req.session.cookie.maxAge = 24 * 60 * 60 * 1000; // 1 gün
    }

    req.session.user = {
      id: user.id,
      username: user.username,
      fullName: user.full_name,
      role: user.role
    };

    return res.redirect('/');
  } catch (err) {
    console.error('Login hatası:', err);
    res.render('login', { error: 'Bir hata oluştu. Lütfen tekrar deneyin.' });
  }
};

exports.logout = (req, res) => {
  if (req.session) {
    req.session.destroy();
  }
  res.redirect('/giris');
};
