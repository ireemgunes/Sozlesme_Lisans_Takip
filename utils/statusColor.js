function getStatusInfo(bitisTarihi) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const bitis = new Date(bitisTarihi);
    bitis.setHours(0, 0, 0, 0);
    
    const timeDiff = bitis.getTime() - today.getTime();
    const kalanGun = Math.ceil(timeDiff / (1000 * 3600 * 24));
    
    if (kalanGun < 0) {
        return { label: 'SÜRESİ DOLDU', color: '#1e293b', bgClass: 'bg-gray-900', textClass: 'text-white', kalanGun };
    }
    if (kalanGun <= 7) {
        return { label: 'KRİTİK', color: '#dc2626', bgClass: 'bg-red-100', textClass: 'text-red-800', kalanGun };
    }
    if (kalanGun <= 30) {
        return { label: 'YAKLAŞAN', color: '#ea580c', bgClass: 'bg-orange-100', textClass: 'text-orange-800', kalanGun };
    }
    return { label: 'NORMAL', color: '#16a34a', bgClass: 'bg-green-100', textClass: 'text-green-800', kalanGun };
}

module.exports = { getStatusInfo };
module.exports.default = getStatusInfo;
