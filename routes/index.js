const express = require('express');
const router = express.Router();

const { isAuthenticated } = require('../middlewares/authMiddleware');

// Note: Ensure you create these route files before running the application,
// or comment them out if they are not yet created.
const authRoutes = require('./authRoutes');
const dashboardRoutes = require('./dashboardRoutes');
const contractRoutes = require('./contractRoutes');
const supplierRoutes = require('./supplierRoutes');
const reportRoutes = require('./reportRoutes');
const userRoutes = require('./userRoutes');

router.use('/', authRoutes);
router.use('/', isAuthenticated, dashboardRoutes);
router.use('/kayitlar', isAuthenticated, contractRoutes);
router.use('/tedarikciler', isAuthenticated, supplierRoutes);
router.use('/raporlar', isAuthenticated, reportRoutes);
router.use('/kullanicilar', isAuthenticated, userRoutes);

module.exports = router;
