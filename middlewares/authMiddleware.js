const isAuthenticated = (req, res, next) => {
    // This will check JWT or session token when Supabase is integrated
    if (req.session && req.session.user) {
        return next();
    }
    return res.redirect('/giris');
};

module.exports = { isAuthenticated };
