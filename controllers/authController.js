const MOCK_USERS = [
  { id: 1, username: 'admin', password: 'admin123', fullName: 'Ahmet Yılmaz', role: 'yonetici' },
  { id: 2, username: 'operator', password: 'op123', fullName: 'Selin Aktaş', role: 'operator' },
  { id: 3, username: 'viewer', password: 'view123', fullName: 'Caner Demir', role: 'goruntuleyen' }
];

exports.getLoginPage = (req, res) => {
  if (req.session && req.session.user) {
    return res.redirect('/');
  }
  res.render('login', { error: null });
};

exports.postLogin = (req, res) => {
  const { username, password, remember } = req.body;
  const user = MOCK_USERS.find(u => u.username === username && u.password === password);
  if (user) {
    if (remember) {
      req.session.cookie.maxAge = 30 * 24 * 60 * 60 * 1000; // 30 Gün
    } else {
      req.session.cookie.maxAge = 24 * 60 * 60 * 1000; // 1 Gün
    }
    req.session.user = { id: user.id, username: user.username, fullName: user.fullName, role: user.role };
    return res.redirect('/');
  }
  res.render('login', { error: 'Kullanıcı adı veya şifre hatalı.' });
};

exports.logout = (req, res) => {
  if (req.session) {
    req.session.destroy();
  }
  res.redirect('/giris');
};
