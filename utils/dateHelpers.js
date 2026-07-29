function kalanGunHesapla(bitisTarihi) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const bitis = new Date(bitisTarihi);
    bitis.setHours(0, 0, 0, 0);
    const timeDiff = bitis.getTime() - today.getTime();
    return Math.ceil(timeDiff / (1000 * 3600 * 24));
}

function tarihFormatla(date, format = 'DD.MM.YYYY') {
    if (!date) return '';
    const d = new Date(date);
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    
    if (format === 'DD MMM YYYY') {
        const months = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
        return `${day} ${months[d.getMonth()]} ${year}`;
    }
    
    return `${day}.${month}.${year}`;
}

module.exports = { kalanGunHesapla, tarihFormatla };
