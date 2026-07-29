const supabase = require('../db/supabase');

exports.getSuppliers = async (req, res) => {
  const user = req.session?.user || null;

  try {
    const { data: rawSuppliers, error } = await supabase
      .from('suppliers')
      .select('*')
      .order('unvan', { ascending: true });

    if (error) throw error;

    const suppliers = (rawSuppliers || []).map(s => ({
      id: s.id,
      unvan: s.unvan,
      kisaltma: s.kisaltma || s.unvan.substring(0, 2).toUpperCase(),
      ilgiliKisi: s.ilgili_kisi || 'Belirtilmedi',
      telefon: s.telefon || '-',
      eposta: s.eposta || '-',
      notlar: s.notlar || ''
    }));

    res.render('suppliers', { user, suppliers, currentPage: 'tedarikciler' });
  } catch (err) {
    console.error('Tedarikçiler yüklenemedi:', err.message);
    res.render('suppliers', { user, suppliers: [], currentPage: 'tedarikciler' });
  }
};

exports.getReports = async (req, res) => {
  const user = req.session?.user || null;

  try {
    const { data: contracts, error } = await supabase
      .from('contracts')
      .select('*, suppliers(id, unvan)');

    if (error) throw error;

    const today = new Date();

    const aktifKontratlar = (contracts || []).filter(c => new Date(c.bitis_tarihi) >= today);
    const bitenKontratlar = (contracts || []).filter(c => new Date(c.bitis_tarihi) < today);

    const toplamYillikMaliyet = (contracts || [])
      .reduce((sum, c) => sum + (parseFloat(c.ucret) || 0), 0);

    const aktifTedarikciIds = new Set(
      aktifKontratlar.map(c => c.tedarikci_id).filter(Boolean)
    );

    const turMap = {};
    for (const c of contracts || []) {
      const tur = c.tur || 'Diğer';
      turMap[tur] = (turMap[tur] || 0) + (parseFloat(c.ucret) || 0);
    }
    const turTotal = Object.values(turMap).reduce((a, b) => a + b, 0);
    const hizmetTipineMaliyet = Object.entries(turMap)
      .map(([tip, tutar]) => ({
        tip,
        tutar,
        yuzde: turTotal > 0 ? Math.round((tutar / turTotal) * 100) : 0
      }))
      .sort((a, b) => b.tutar - a.tutar);

    const supplierMap = {};
    for (const c of contracts || []) {
      const unvan = c.suppliers?.unvan || 'Belirtilmemiş';
      supplierMap[unvan] = (supplierMap[unvan] || 0) + (parseFloat(c.ucret) || 0);
    }
    const enYuksekHarcama = Object.entries(supplierMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([unvan, tutar], i) => ({ sira: i + 1, unvan, tutar }));

    const reportData = {
      toplamYillikMaliyet,
      aktifTedarikciSayisi: aktifTedarikciIds.size,
      bitenKontratSayisi: bitenKontratlar.length,
      hizmetTipineMaliyet,
      enYuksekHarcama
    };

    res.render('reports', { user, reportData, currentPage: 'raporlar' });
  } catch (err) {
    console.error('Raporlar yüklenemedi:', err.message);
    const reportData = {
      toplamYillikMaliyet: 0,
      aktifTedarikciSayisi: 0,
      bitenKontratSayisi: 0,
      hizmetTipineMaliyet: [],
      enYuksekHarcama: []
    };
    res.render('reports', { user, reportData, currentPage: 'raporlar' });
  }
};

exports.handleSupplierPost = async (req, res) => {
  const unvan = req.body.unvan;
  const kisaltma = req.body.kisaltma || (unvan ? unvan.substring(0, 2).toUpperCase() : 'TD');
  const ilgili_kisi = req.body.ilgili_kisi || req.body.ilgiliKisi;
  const telefon = req.body.telefon;
  const eposta = req.body.eposta;
  const notlar = req.body.notlar;

  if (!unvan) {
    console.error('❌ Tedarikçi unvanı boş olamaz');
    return res.redirect('/tedarikciler');
  }

  try {
    const { error } = await supabase
      .from('suppliers')
      .insert([{ unvan, kisaltma, ilgili_kisi, telefon, eposta, notlar }]);

    if (error) {
      console.error('❌ Tedarikçi eklenemedi:', error.message);
    } else {
      console.log(`✅ Yeni tedarikçi eklendi: ${unvan}`);
    }
  } catch (err) {
    console.error('💥 Tedarikçi ekleme hatası:', err.message);
  }

  res.redirect('/tedarikciler');
};

exports.deleteSupplier = async (req, res) => {
  const id = parseInt(req.params.id);

  try {
    const { error } = await supabase
      .from('suppliers')
      .delete()
      .eq('id', id);

    if (error) throw error;
    console.log(`✅ Tedarikçi #${id} silindi`);
  } catch (err) {
    console.error('💥 Tedarikçi silme hatası:', err.message);
  }

  res.redirect('/tedarikciler');
};
