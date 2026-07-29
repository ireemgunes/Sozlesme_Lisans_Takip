function getStatusInfo(bitisTarihi) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const bitis = new Date(bitisTarihi);
    bitis.setHours(0, 0, 0, 0);
    
    const timeDiff = bitis.getTime() - today.getTime();
    const kalanGun = Math.ceil(timeDiff / (1000 * 3600 * 24));
    
    if (kalanGun < 0) {
        return { 
            label: 'SÜRESİ DOLDU', 
            color: '#e11d48', 
            bgClass: 'bg-rose-100 dark:bg-rose-950/60', 
            textClass: 'text-rose-700 dark:text-rose-300', 
            kalanGun 
        };
    }
    if (kalanGun <= 7) {
        return { 
            label: 'KRİTİK', 
            color: '#dc2626', 
            bgClass: 'bg-red-100 dark:bg-red-950/60', 
            textClass: 'text-red-700 dark:text-red-300', 
            kalanGun 
        };
    }
    if (kalanGun <= 30) {
        return { 
            label: 'YAKLAŞAN', 
            color: '#ea580c', 
            bgClass: 'bg-amber-100 dark:bg-amber-950/60', 
            textClass: 'text-amber-800 dark:text-amber-300', 
            kalanGun 
        };
    }
    return { 
        label: 'NORMAL', 
        color: '#16a34a', 
        bgClass: 'bg-emerald-100 dark:bg-emerald-950/60', 
        textClass: 'text-emerald-800 dark:text-emerald-300', 
        kalanGun 
    };
}

module.exports = { getStatusInfo };
module.exports.default = getStatusInfo;
