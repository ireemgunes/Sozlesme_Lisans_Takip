const authorizeRoles = (...roles) => {
    return (req, res, next) => {
        // şimdilik her isteği geçirir ama yapı hazır
        if (!req.session || !req.session.user) {
            return res.status(401).send('Yetkisiz erişim.');
        }
        
        if (roles.includes(req.session.user.role)) {
            return next();
        }
        
        return res.status(403).send('Bu sayfaya erişim yetkiniz bulunmamaktadır.');
    };
};

module.exports = { authorizeRoles };
