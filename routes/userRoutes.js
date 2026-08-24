const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { isAdmin } = require('../middlewares/authMiddleware');
const { mutationLimiter } = require('../middlewares/rateLimiter');

// Tüm kullanıcı yönetimi uçları yalnızca yöneticilere açıktır
router.get('/', isAdmin, userController.getUsersPage);
router.post('/telegram-guncelle/:id', isAdmin, mutationLimiter, userController.updateTelegramId);
router.post('/ekle', isAdmin, mutationLimiter, userController.createUser);
router.post('/genel-guncelle/:id', isAdmin, mutationLimiter, userController.updateUserInfo);
router.post('/sil/:id', isAdmin, mutationLimiter, userController.deleteUser);

module.exports = router;
