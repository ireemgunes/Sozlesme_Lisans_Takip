/**
 * Rol Tabanlı Erişim Kontrolü (Role-Based Access Control - RBAC)
 */
const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.session || !req.session.user) {
      return res.status(401).redirect('/giris');
    }

    const userRole = req.session.user.role;
    if (roles.includes(userRole)) {
      return next();
    }

    return res.status(403).render('login', {
      error: 'Bu işlemi gerçekleştirmek için yetkiniz bulunmamaktadır.'
    });
  };
};

module.exports = { authorizeRoles };
