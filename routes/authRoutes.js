const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');

router.get('/giris', authController.getLoginPage);
router.post('/giris', authController.postLogin);
router.get('/cikis', authController.logout);

module.exports = router;
