const { getStatusInfo } = require('../utils/statusColor');
const { tarihFormatla } = require('../utils/dateHelpers');
const supabase = require('../db/supabase');

/**
 * DB'den gelen snake_case alanlarını view'ların beklediği camelCase'e dönüştürür.
 * Görsel tarihler DD.MM.YYYY formatına çevrilir, ham tarihler de edit modalları için saklanır.
 */
function mapContract(c) {
  return {
    id: c.id,
    ad: c.ad,
    kategori: c.kategori || 'Genel',
    tur: c.tur || 'Lisans',
    tedarikci: c.suppliers?.unvan || 'Belirtilmemiş',
    tedarikci_id: c.tedarikci_id,
    baslangicTarihi: tarihFormatla(c.baslangic_tarihi),
    bitisTarihi: tarihFormatla(c.bitis_tarihi),
    rawBaslangicTarihi: c.baslangic_tarihi,
    rawBitisTarihi: c.bitis_tarihi,
    ucret: c.ucret || 0,
    sorumlu: c.sorumlu || 'Belirtilmedi',
    departman: c.departman || 'Genel',
    ikon: c.ikon || 'description',
    referansNo: `REF-${1000 + c.id}`,
    odemePeriodu: 'Yıllık',
    aciklama: `${c.ad} - ${c.kategori} kapsamında ${c.tur} takibi.`
  };
}

exports.getContracts = async (req, res) => {
  const user = req.session?.user || null;

  try {
    const { data: contractsData, error: errContracts } = await supabase
      .from('contracts')
      .select('*, suppliers(id, unvan)')
      .order('bitis_tarihi', { ascending: true });

    if (errContracts) throw errContracts;

    const { data: suppliersData } = await supabase
      .from('suppliers')
      .select('id, unvan')
      .order('unvan', { ascending: true });

    const processedContracts = (contractsData || []).map(c => ({
      ...mapContract(c),
      status: getStatusInfo(c.bitis_tarihi)
    }));

    res.render('contracts', {
      user,
      contracts: processedContracts,
      suppliers: suppliersData || [],
      currentPage: 'kayitlar'
    });
  } catch (err) {
    console.error('Sözleşmeler yüklenemedi:', err.message);
    res.render('contracts', { user, contracts: [], suppliers: [], currentPage: 'kayitlar' });
  }
};

exports.getContractDetail = async (req, res) => {
  const user = req.session?.user || null;
  const id = parseInt(req.params.id);

  try {
    const { data: contract, error } = await supabase
      .from('contracts')
      .select('*, suppliers(id, unvan)')
      .eq('id', id)
      .single();

    if (error || !contract) {
      return res.status(404).send('Sözleşme bulunamadı');
    }

    const { data: suppliersData } = await supabase
      .from('suppliers')
      .select('id, unvan')
      .order('unvan', { ascending: true });

    const { data: yenilemeRaw } = await supabase
      .from('renewal_history')
      .select('*')
      .eq('contract_id', id)
      .order('created_at', { ascending: false });

    const { data: uyarilarRaw } = await supabase
      .from('notification_logs')
      .select('*')
      .eq('contract_id', id)
      .order('created_at', { ascending: false });

    const processedContract = {
      ...mapContract(contract),
      status: getStatusInfo(contract.bitis_tarihi)
    };

    const yenilemeGecmisi = (yenilemeRaw || []).map(r => ({
      eskiBaslangic: tarihFormatla(r.eski_baslangic),
      eskiBitis: tarihFormatla(r.eski_bitis),
      ucret: r.ucret || 0,
      yenilemeTarihi: tarihFormatla(r.yenileme_tarihi)
    }));

    const uyarilar = (uyarilarRaw || []).map(n => ({
      tarih: tarihFormatla(n.tarih),
      alici: n.alici,
      durum: n.durum
    }));

    res.render('contractDetail', {
      user,
      contract: processedContract,
      suppliers: suppliersData || [],
      yenilemeGecmisi,
      uyarilar,
      currentPage: 'kayitlar'
    });
  } catch (err) {
    console.error('Sözleşme detayı yüklenemedi:', err.message);
    res.status(500).send('Sunucu hatası');
  }
};

exports.createContract = async (req, res) => {
  const ad = req.body.ad || req.body.kayit_adi;
  const tur = req.body.tur || req.body.turu;
  const tedarikci_id = req.body.tedarikci_id || req.body.tedarikci;
  const baslangic_tarihi = req.body.baslangic_tarihi;
  const bitis_tarihi = req.body.bitis_tarihi;
  const ucret = req.body.ucret;
  const kategori = req.body.kategori || 'Genel';
  const sorumlu = req.body.sorumlu || (req.session?.user?.fullName || 'Belirtilmedi');
  const departman = req.body.departman || 'Genel';
  const ikon = req.body.ikon || (tur === 'SSL' ? 'security' : tur === 'Bakım' ? 'build' : 'description');

  if (!ad || !baslangic_tarihi || !bitis_tarihi) {
    console.error('❌ Eksik alan var: ad, başlangıç tarihi veya bitiş tarihi boş olamaz');
    return res.redirect('/kayitlar');
  }

  try {
    const { error } = await supabase
      .from('contracts')
      .insert([{
        ad,
        kategori,
        tur,
        tedarikci_id: tedarikci_id ? parseInt(tedarikci_id) : null,
        baslangic_tarihi,
        bitis_tarihi,
        ucret: ucret ? parseFloat(ucret) : 0,
        sorumlu,
        departman,
        ikon
      }]);

    if (error) {
      console.error('❌ Sözleşme oluşturulamadı:', error.message);
    } else {
      console.log(`✅ Yeni sözleşme oluşturuldu: ${ad}`);
    }
  } catch (err) {
    console.error('💥 Sözleşme oluşturma hatası:', err.message);
  }

  res.redirect('/kayitlar');
};

exports.updateContract = async (req, res) => {
  const id = parseInt(req.params.id);
  const ad = req.body.ad || req.body.kayit_adi;
  const tur = req.body.tur || req.body.turu;
  const tedarikci_id = req.body.tedarikci_id || req.body.tedarikci;
  const baslangic_tarihi = req.body.baslangic_tarihi;
  const bitis_tarihi = req.body.bitis_tarihi;
  const ucret = req.body.ucret;
  const kategori = req.body.kategori || 'Genel';
  const sorumlu = req.body.sorumlu;
  const departman = req.body.departman;

  try {
    const updateData = { updated_at: new Date().toISOString() };
    if (ad) updateData.ad = ad;
    if (tur) updateData.tur = tur;
    if (tedarikci_id) updateData.tedarikci_id = parseInt(tedarikci_id);
    if (baslangic_tarihi) updateData.baslangic_tarihi = baslangic_tarihi;
    if (bitis_tarihi) updateData.bitis_tarihi = bitis_tarihi;
    if (ucret !== undefined && ucret !== '') updateData.ucret = parseFloat(ucret);
    if (kategori) updateData.kategori = kategori;
    if (sorumlu) updateData.sorumlu = sorumlu;
    if (departman) updateData.departman = departman;

    const { error } = await supabase
      .from('contracts')
      .update(updateData)
      .eq('id', id);

    if (error) throw error;
    console.log(`✅ Sözleşme #${id} güncellendi`);
  } catch (err) {
    console.error('💥 Sözleşme güncelleme hatası:', err.message);
  }

  res.redirect(`/kayitlar/${id}`);
};

exports.renewContract = async (req, res) => {
  const id = parseInt(req.params.id);
  const { yeni_baslangic, yeni_bitis, ucret } = req.body;

  try {
    const { data: currentContract, error: errFetch } = await supabase
      .from('contracts')
      .select('*')
      .eq('id', id)
      .single();

    if (errFetch || !currentContract) {
      return res.status(404).send('Sözleşme bulunamadı');
    }

    const todayStr = new Date().toISOString().split('T')[0];

    await supabase.from('renewal_history').insert([{
      contract_id: id,
      eski_baslangic: currentContract.baslangic_tarihi,
      eski_bitis: currentContract.bitis_tarihi,
      ucret: currentContract.ucret,
      yenileme_tarihi: todayStr
    }]);

    await supabase
      .from('contracts')
      .update({
        baslangic_tarihi: yeni_baslangic || currentContract.bitis_tarihi,
        bitis_tarihi: yeni_bitis,
        ucret: ucret ? parseFloat(ucret) : currentContract.ucret,
        updated_at: new Date().toISOString()
      })
      .eq('id', id);

    console.log(`✅ Sözleşme #${id} başarıyla yenilendi`);
  } catch (err) {
    console.error('💥 Yenileme hatası:', err.message);
  }

  res.redirect(`/kayitlar/${id}`);
};

exports.deleteContract = async (req, res) => {
  const id = parseInt(req.params.id);

  try {
    const { error } = await supabase
      .from('contracts')
      .delete()
      .eq('id', id);

    if (error) throw error;
    console.log(`✅ Sözleşme #${id} silindi`);
  } catch (err) {
    console.error('💥 Silme hatası:', err.message);
  }

  res.redirect('/kayitlar');
};
