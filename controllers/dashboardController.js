const { getStatusInfo } = require('../utils/statusColor');
const { tarihFormatla } = require('../utils/dateHelpers');
const supabase = require('../db/supabase');

exports.getDashboard = async (req, res) => {
  const user = req.session?.user || null;

  try {
    const { data: contractsData, error } = await supabase
      .from('contracts')
      .select('*, suppliers(id, unvan)')
      .order('bitis_tarihi', { ascending: true });

    if (error) throw error;

    const { data: suppliersData } = await supabase
      .from('suppliers')
      .select('id, unvan')
      .order('unvan', { ascending: true });

    let stats = {
      toplam: 0,
      yaklasan: 0,
      kritik: 0,
      suresiDolmus: 0
    };

    const processedContracts = (contractsData || []).map(c => {
      const status = getStatusInfo(c.bitis_tarihi);

      stats.toplam++;
      if (status.kalanGun < 0) stats.suresiDolmus++;
      else if (status.kalanGun <= 7) stats.kritik++;
      else if (status.kalanGun <= 30) stats.yaklasan++;

      return {
        id: c.id,
        ad: c.ad,
        kategori: c.kategori,
        tur: c.tur,
        tedarikci: c.suppliers?.unvan || 'Belirtilmemiş',
        baslangicTarihi: tarihFormatla(c.baslangic_tarihi),
        bitisTarihi: tarihFormatla(c.bitis_tarihi),
        rawBaslangicTarihi: c.baslangic_tarihi,
        rawBitisTarihi: c.bitis_tarihi,
        ucret: c.ucret,
        sorumlu: c.sorumlu,
        departman: c.departman,
        ikon: c.ikon || 'description',
        status
      };
    });

    const topContracts = processedContracts.slice(0, 10);

    res.render('dashboard', {
      user,
      stats,
      contracts: topContracts,
      suppliers: suppliersData || [],
      currentPage: 'dashboard'
    });
  } catch (err) {
    console.error('Dashboard yüklenemedi:', err.message);
    res.render('dashboard', {
      user,
      stats: { toplam: 0, yaklasan: 0, kritik: 0, suresiDolmus: 0 },
      contracts: [],
      suppliers: [],
      currentPage: 'dashboard'
    });
  }
};
