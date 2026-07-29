const isAuthenticated = (req, res, next) => {
    if (req.session && req.session.user) {
        return next();
    }
    return res.redirect('/giris');
};

const isAdmin = (req, res, next) => {
    if (req.session && req.session.user && req.session.user.role === 'yonetici') {
        return next();
    }
    return res.status(403).send('Bu sayfaya erişim yetkiniz yok.');
};

module.exports = { isAuthenticated, isAdmin };
