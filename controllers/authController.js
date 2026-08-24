const bcrypt = require('bcryptjs');
const supabase = require('../db/supabase');
const { sanitizeString } = require('../utils/validator');

exports.getLoginPage = (req, res) => {
  if (req.session && req.session.user) {
    return res.redirect('/');
  }
  res.render('login', { error: null });
};

exports.postLogin = async (req, res) => {
  const username = sanitizeString(req.body.username, 50);
  const password = req.body.password;
  const remember = req.body.remember === 'true' || req.body.remember === true;

  if (!username || !password) {
    return res.status(400).render('login', { error: 'Kullanıcı adı ve şifre gereklidir.' });
  }

  try {
    const { data: user, error } = await supabase
      .from('users')
      .select('id, username, password_hash, full_name, role')
      .eq('username', username)
      .single();

    if (error || !user) {
      return res.status(401).render('login', { error: 'Kullanıcı adı veya şifre hatalı.' });
    }

    const isValid = await bcrypt.compare(password, user.password_hash);
    if (!isValid) {
      return res.status(401).render('login', { error: 'Kullanıcı adı veya şifre hatalı.' });
    }

    // Session fixation önleme: Session'ı yeniden oluştur
    req.session.regenerate((err) => {
      if (err) {
        console.error('[Auth] Session yeniden oluşturulamadı:', err.message);
        return res.status(500).render('login', { error: 'Oturum oluşturulurken bir hata oluştu.' });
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

      req.session.save((saveErr) => {
        if (saveErr) {
          console.error('[Auth] Session kaydedilemedi:', saveErr.message);
          return res.status(500).render('login', { error: 'Giriş yapılamadı.' });
        }
        res.redirect('/');
      });
    });
  } catch (err) {
    console.error('[Auth Error]', err.message);
    res.status(500).render('login', { error: 'Giriş yapılırken beklenmedik bir hata oluştu.' });
  }
};

exports.logout = (req, res) => {
  if (req.session) {
    req.session.destroy((err) => {
      if (err) console.error('[Auth] Çıkış hatası:', err.message);
      res.clearCookie('sessionId');
      res.clearCookie('connect.sid');
      res.redirect('/giris');
    });
  } else {
    res.redirect('/giris');
  }
};
