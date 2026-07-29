const mockSuppliers = [
  { id: 1, unvan: 'Anadolu Sistem Ltd. Şti.', kisaltma: 'AS', ilgiliKisi: 'Mehmet Yılmaz', telefon: '+90 (212) 555 0123', eposta: 'mehmet@anadolusistem.com', notlar: 'Donanım tedariği ön...' },
  { id: 2, unvan: 'Global Teknoloji A.Ş.', kisaltma: 'GT', ilgiliKisi: 'Ayşe Demir', telefon: '+90 (216) 444 0987', eposta: 'ademir@globaltek.com.tr', notlar: 'Yazılım lisans yenile...' },
  { id: 3, unvan: 'Bilgi Partners', kisaltma: 'BP', ilgiliKisi: 'Burak Özkan', telefon: '+90 (312) 333 4455', eposta: 'burak@bilgipartners.com', notlar: 'Danışmanlık ve dene...' }
];

const reportData = {
  toplamYillikMaliyet: 1450000,
  aktifTedarikciSayisi: 42,
  bitenKontratSayisi: 8,
  hizmetTipineMaliyet: [
    { tip: 'Yazılım Lisansları', tutar: 620000, yuzde: 43 },
    { tip: 'Donanım Bakım', tutar: 380000, yuzde: 26 },
    { tip: 'Danışmanlık', tutar: 250000, yuzde: 17 },
    { tip: 'Bulut Servisleri', tutar: 200000, yuzde: 14 }
  ],
  enYuksekHarcama: [
    { sira: 1, unvan: 'Global Teknoloji A.Ş.', tutar: 450000 },
    { sira: 2, unvan: 'Anadolu Sistem Ltd.', tutar: 320000 },
    { sira: 3, unvan: 'VeriMerkezi Bulut', tutar: 210000 },
    { sira: 4, unvan: 'Bilgi Partners', tutar: 180000 }
  ]
};

exports.getSuppliers = (req, res) => {
  const user = req.session ? req.session.user : null;
  res.render('suppliers', { user, suppliers: mockSuppliers, currentPage: 'tedarikciler' });
};

exports.getReports = (req, res) => {
  const user = req.session ? req.session.user : null;
  res.render('reports', { user, reportData, currentPage: 'raporlar' });
};

exports.handleSupplierPost = (req, res) => {
  // Şimdilik sadece yönlendirme yapıyoruz (mock db). İleride Supabase'e kayıt eklenecek.
  res.redirect('/tedarikciler');
};
