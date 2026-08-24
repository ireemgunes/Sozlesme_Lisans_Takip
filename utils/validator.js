/**
 * Sunucu Tarafı Girdi Doğrulama ve Güvenlik Temizleme Yardımcısı (Input Validation & Sanitization)
 */

// Sayısal ID doğrulama (Pozitif tamsayı)
function isPositiveInt(val) {
  const num = Number(val);
  return Number.isInteger(num) && num > 0;
}

// Tarih formatı ve geçerlilik doğrulama (YYYY-MM-DD)
function isValidDate(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') return false;
  const regex = /^\d{4}-\d{2}-\d{2}$/;
  if (!regex.test(dateStr)) return false;
  const d = new Date(dateStr);
  return d instanceof Date && !isNaN(d.getTime()) && dateStr === d.toISOString().split('T')[0];
}

// Metin temizleme & uzunluk sınırlama
function sanitizeString(str, maxLength = 255) {
  if (str === null || str === undefined) return '';
  if (typeof str !== 'string') str = String(str);
  // Boşlukları kırp ve kontrol karakterlerini temizle
  const cleaned = str.trim().replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');
  return cleaned.substring(0, maxLength);
}

// Geçerli kullanıcı rolleri
const VALID_ROLES = ['yonetici', 'operator', 'goruntuleyen'];
function isValidRole(role) {
  return typeof role === 'string' && VALID_ROLES.includes(role.trim().toLowerCase());
}

// E-posta format doğrulaması
function isValidEmail(email) {
  if (!email || typeof email !== 'string') return false;
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  return emailRegex.test(email.trim()) && email.length <= 254;
}

// Sayısal ücret / bütçe doğrulama
function sanitizePrice(val, defaultVal = 0) {
  if (val === null || val === undefined || val === '') return defaultVal;
  const num = parseFloat(val);
  if (isNaN(num) || !isFinite(num) || num < 0) return defaultVal;
  return Math.min(num, 999999999999.99); // Max numeric
}

module.exports = {
  isPositiveInt,
  isValidDate,
  sanitizeString,
  isValidRole,
  isValidEmail,
  sanitizePrice,
  VALID_ROLES
};
