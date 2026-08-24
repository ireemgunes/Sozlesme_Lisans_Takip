const { getStatusInfo } = require('../utils/statusColor');
const { tarihFormatla } = require('../utils/dateHelpers');
const supabase = require('../db/supabase');
const { isPositiveInt, isValidDate, sanitizeString, sanitizePrice } = require('../utils/validator');

/**
 * DB'den gelen snake_case alanlarını view'ların beklediği camelCase'e dönüştürür.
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
    const [
      { data: contractsData, error: errContracts },
      { data: suppliersData }
    ] = await Promise.all([
      supabase.from('contracts').select('*, suppliers(id, unvan)').order('bitis_tarihi', { ascending: true }),
      supabase.from('suppliers').select('id, unvan').order('unvan', { ascending: true })
    ]);

    if (errContracts) throw errContracts;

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
    console.error('[Contract] Sözleşmeler yüklenemedi:', err.message);
    res.render('contracts', { user, contracts: [], suppliers: [], currentPage: 'kayitlar' });
  }
};

exports.getContractDetail = async (req, res) => {
  const user = req.session?.user || null;
  const idStr = req.params.id;

  if (!isPositiveInt(idStr)) {
    return res.status(404).send('Geçersiz sözleşme kimliği');
  }

  const id = parseInt(idStr);

  try {
    const [
      { data: contract, error },
      { data: suppliersData },
      { data: yenilemeRaw },
      { data: uyarilarRaw }
    ] = await Promise.all([
      supabase.from('contracts').select('*, suppliers(id, unvan)').eq('id', id).single(),
      supabase.from('suppliers').select('id, unvan').order('unvan', { ascending: true }),
      supabase.from('renewal_history').select('*').eq('contract_id', id).order('created_at', { ascending: false }),
      supabase.from('notification_logs').select('*').eq('contract_id', id).order('created_at', { ascending: false })
    ]);

    if (error || !contract) {
      return res.status(404).send('Sözleşme bulunamadı');
    }

    const processedContract = {
      ...mapContract(contract),
      status: getStatusInfo(contract.bitis_tarihi)
    };

    let yenilemeGecmisi = (yenilemeRaw || []).map(r => ({
      eskiBaslangic: tarihFormatla(r.eski_baslangic),
      eskiBitis: tarihFormatla(r.eski_bitis),
      ucret: r.ucret || 0,
      yenilemeTarihi: tarihFormatla(r.yenileme_tarihi)
    }));

    let uyarilar = (uyarilarRaw || []).map(n => ({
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
    console.error('[Contract] Sözleşme detayı yüklenemedi:', err.message);
    res.status(500).send('Sunucu hatası');
  }
};

exports.createContract = async (req, res) => {
  const ad = sanitizeString(req.body.ad || req.body.kayit_adi, 150);
  const tur = sanitizeString(req.body.tur || req.body.turu, 50);
  const tedarikci_id = req.body.tedarikci_id || req.body.tedarikci;
  const baslangic_tarihi = req.body.baslangic_tarihi;
  const bitis_tarihi = req.body.bitis_tarihi;
  const ucret = sanitizePrice(req.body.ucret, 0);
  const kategori = sanitizeString(req.body.kategori || 'Genel', 50);
  const sorumlu = sanitizeString(req.body.sorumlu || (req.session?.user?.fullName || 'Belirtilmedi'), 100);
  const departman = sanitizeString(req.body.departman || 'Genel', 50);
  const ikon = sanitizeString(req.body.ikon || (tur === 'SSL' || tur === 'SSL Sertifikası' ? 'security' : tur === 'Bakım' ? 'build' : 'description'), 30);

  if (!ad || !isValidDate(baslangic_tarihi) || !isValidDate(bitis_tarihi)) {
    console.error('[Contract] Geçersiz girdi: ad, geçerli başlangıç ve bitiş tarihi zorunludur');
    return res.redirect('/kayitlar');
  }

  try {
    const { data: insertedContract, error } = await supabase
      .from('contracts')
      .insert([{
        ad,
        kategori,
        tur,
        tedarikci_id: isPositiveInt(tedarikci_id) ? parseInt(tedarikci_id) : null,
        baslangic_tarihi,
        bitis_tarihi,
        ucret,
        sorumlu,
        departman,
        ikon
      }])
      .select('*')
      .single();

    if (error) {
      console.error('[Contract] Sözleşme oluşturulamadı:', error.message);
    } else if (insertedContract) {
      console.log(`[Contract] Yeni sözleşme oluşturuldu: ${ad}`);
      const todayStr = new Date().toISOString().split('T')[0];
      const emailName = sorumlu ? sorumlu.toLowerCase().replace(/\s+/g, '.').replace(/ğ/g,'g').replace(/ü/g,'u').replace(/ş/g,'s').replace(/ı/g,'i').replace(/ö/g,'o').replace(/ç/g,'c') + '@sirket.com' : 'it@sirket.com';

      await supabase.from('notification_logs').insert([{
        contract_id: insertedContract.id,
        tarih: todayStr,
        alici: emailName,
        durum: 'Gönderildi'
      }]);
    }
  } catch (err) {
    console.error('[Contract] Sözleşme oluşturma hatası:', err.message);
  }

  res.redirect('/kayitlar');
};

exports.updateContract = async (req, res) => {
  const idStr = req.params.id;
  if (!isPositiveInt(idStr)) {
    return res.redirect('/kayitlar');
  }

  const id = parseInt(idStr);
  const ad = sanitizeString(req.body.ad || req.body.kayit_adi, 150);
  const tur = sanitizeString(req.body.tur || req.body.turu, 50);
  const tedarikci_id = req.body.tedarikci_id || req.body.tedarikci;
  const baslangic_tarihi = req.body.baslangic_tarihi;
  const bitis_tarihi = req.body.bitis_tarihi;
  const ucret = req.body.ucret;
  const kategori = sanitizeString(req.body.kategori, 50);
  const sorumlu = sanitizeString(req.body.sorumlu, 100);
  const departman = sanitizeString(req.body.departman, 50);

  try {
    const updateData = { updated_at: new Date().toISOString() };
    if (ad) updateData.ad = ad;
    if (tur) updateData.tur = tur;
    if (tedarikci_id !== undefined) updateData.tedarikci_id = isPositiveInt(tedarikci_id) ? parseInt(tedarikci_id) : null;
    if (isValidDate(baslangic_tarihi)) updateData.baslangic_tarihi = baslangic_tarihi;
    if (isValidDate(bitis_tarihi)) updateData.bitis_tarihi = bitis_tarihi;
    if (ucret !== undefined && ucret !== '') updateData.ucret = sanitizePrice(ucret, 0);
    if (kategori) updateData.kategori = kategori;
    if (sorumlu) updateData.sorumlu = sorumlu;
    if (departman) updateData.departman = departman;

    const { error } = await supabase
      .from('contracts')
      .update(updateData)
      .eq('id', id);

    if (error) throw error;
    console.log(`[Contract] Sözleşme #${id} güncellendi`);
  } catch (err) {
    console.error('[Contract] Sözleşme güncelleme hatası:', err.message);
  }

  res.redirect(`/kayitlar/${id}`);
};

exports.renewContract = async (req, res) => {
  const idStr = req.params.id;
  if (!isPositiveInt(idStr)) {
    return res.redirect('/kayitlar');
  }

  const id = parseInt(idStr);
  const { yeni_baslangic, yeni_bitis, ucret } = req.body;

  if (!isValidDate(yeni_bitis)) {
    console.error('[Contract] Yenileme için geçerli bir bitiş tarihi gereklidir');
    return res.redirect(`/kayitlar/${id}`);
  }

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
    const newPrice = ucret !== undefined && ucret !== '' ? sanitizePrice(ucret, currentContract.ucret) : currentContract.ucret;

    // 1. Yenileme geçmişine ekle
    await supabase.from('renewal_history').insert([{
      contract_id: id,
      eski_baslangic: currentContract.baslangic_tarihi,
      eski_bitis: currentContract.bitis_tarihi,
      ucret: currentContract.ucret,
      yenileme_tarihi: todayStr
    }]);

    // 2. Bildirim loglarına yenileme onayı ekle
    const emailName = currentContract.sorumlu ? currentContract.sorumlu.toLowerCase().replace(/\s+/g, '.').replace(/ğ/g,'g').replace(/ü/g,'u').replace(/ş/g,'s').replace(/ı/g,'i').replace(/ö/g,'o').replace(/ç/g,'c') + '@sirket.com' : 'it@sirket.com';
    await supabase.from('notification_logs').insert([{
      contract_id: id,
      tarih: todayStr,
      alici: emailName,
      durum: 'Gönderildi'
    }]);

    // 3. Ana sözleşmeyi güncelle
    await supabase
      .from('contracts')
      .update({
        baslangic_tarihi: isValidDate(yeni_baslangic) ? yeni_baslangic : currentContract.bitis_tarihi,
        bitis_tarihi: yeni_bitis,
        ucret: newPrice,
        updated_at: new Date().toISOString()
      })
      .eq('id', id);

    console.log(`[Contract] Sözleşme #${id} başarıyla yenilendi`);
  } catch (err) {
    console.error('[Contract] Yenileme hatası:', err.message);
  }

  res.redirect(`/kayitlar/${id}`);
};

exports.deleteContract = async (req, res) => {
  const idStr = req.params.id;
  if (!isPositiveInt(idStr)) {
    return res.redirect('/kayitlar');
  }

  const id = parseInt(idStr);

  try {
    const { error } = await supabase
      .from('contracts')
      .delete()
      .eq('id', id);

    if (error) throw error;
    console.log(`[Contract] Sözleşme #${id} silindi`);
  } catch (err) {
    console.error('[Contract] Silme hatası:', err.message);
  }

  res.redirect('/kayitlar');
};
