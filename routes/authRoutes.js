const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { loginLimiter } = require('../middlewares/rateLimiter');

router.get('/giris', authController.getLoginPage);
router.post('/giris', loginLimiter, authController.postLogin);
router.get('/cikis', authController.logout);

module.exports = router;
