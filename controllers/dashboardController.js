const { getStatusInfo } = require('../utils/statusColor');
const { kalanGunHesapla, tarihFormatla } = require('../utils/dateHelpers');

function daysFromNow(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

const mockContracts = [
  { id: 1, ad: 'SSL Sertifikası (GlobalSign)', kategori: 'Altyapı Güvenliği', tur: 'SSL', tedarikci: 'GlobalSign Inc.', baslangicTarihi: daysFromNow(-365), bitisTarihi: daysFromNow(-5), ucret: 1200, sorumlu: 'Ahmet Yılmaz', departman: 'IT', ikon: 'security' },
  { id: 2, ad: 'Adobe Creative Cloud', kategori: 'Tasarım Araçları', tur: 'Lisans', tedarikci: 'Adobe Systems', baslangicTarihi: daysFromNow(-180), bitisTarihi: daysFromNow(-2), ucret: 3500, sorumlu: 'Selin Aktaş', departman: 'Tasarım', ikon: 'brush' },
  { id: 3, ad: 'AWS Hosting', kategori: 'Bulut Altyapı', tur: 'Bakım', tedarikci: 'Amazon Web Services', baslangicTarihi: daysFromNow(-300), bitisTarihi: daysFromNow(4), ucret: 45000, sorumlu: 'Caner Demir', departman: 'IT', ikon: 'cloud' },
  { id: 4, ad: 'Microsoft 365', kategori: 'Ofis Yazılımları', tur: 'Lisans', tedarikci: 'Microsoft TR', baslangicTarihi: daysFromNow(-200), bitisTarihi: daysFromNow(6), ucret: 12000, sorumlu: 'Ahmet Yılmaz', departman: 'Genel', ikon: 'apps' },
  { id: 5, ad: 'Google Workspace', kategori: 'İletişim', tur: 'Lisans', tedarikci: 'Google Cloud', baslangicTarihi: daysFromNow(-100), bitisTarihi: daysFromNow(15), ucret: 8500, sorumlu: 'Selin Aktaş', departman: 'Genel', ikon: 'mail' },
  { id: 6, ad: 'Oracle Database', kategori: 'Veritabanı', tur: 'Lisans', tedarikci: 'Oracle Turkey', baslangicTarihi: daysFromNow(-500), bitisTarihi: daysFromNow(25), ucret: 65000, sorumlu: 'Caner Demir', departman: 'IT', ikon: 'storage' },
  { id: 7, ad: 'GitHub Enterprise', kategori: 'Yazılım Geliştirme', tur: 'Lisans', tedarikci: 'GitHub B.V.', baslangicTarihi: daysFromNow(-30), bitisTarihi: daysFromNow(335), ucret: 5000, sorumlu: 'Ahmet Yılmaz', departman: 'IT', ikon: 'code' },
  { id: 8, ad: 'Klima Bakım Sözleşmesi', kategori: 'Tesis Yönetimi', tur: 'Bakım', tedarikci: 'Daikin Teknik Servis', baslangicTarihi: daysFromNow(-150), bitisTarihi: daysFromNow(215), ucret: 2500, sorumlu: 'Selin Aktaş', departman: 'İdari İşler', ikon: 'ac_unit' },
  { id: 9, ad: 'Güvenlik Duvarı Lisansı', kategori: 'Ağ Güvenliği', tur: 'Lisans', tedarikci: 'Global Teknoloji A.Ş.', baslangicTarihi: daysFromNow(-250), bitisTarihi: daysFromNow(115), ucret: 15000, sorumlu: 'Caner Demir', departman: 'IT', ikon: 'shield' },
  { id: 10, ad: 'Sunucu Bakım Anlaşması', kategori: 'Donanım', tur: 'Bakım', tedarikci: 'Anadolu Sistem Ltd. Şti.', baslangicTarihi: daysFromNow(-90), bitisTarihi: daysFromNow(275), ucret: 8000, sorumlu: 'Ahmet Yılmaz', departman: 'IT', ikon: 'dns' }
];

exports.getDashboard = (req, res) => {
  const user = req.session ? req.session.user : null;
  
  let stats = {
    toplam: 0,
    yaklasan: 0,
    kritik: 0,
    suresiDolmus: 0
  };

  const processedContracts = mockContracts.map(contract => {
    const status = getStatusInfo(contract.bitisTarihi);
    
    stats.toplam++;
    if (status.kalanGun < 0) stats.suresiDolmus++;
    else if (status.kalanGun <= 7) stats.kritik++;
    else if (status.kalanGun <= 30) stats.yaklasan++;

    return { ...contract, status };
  });

  processedContracts.sort((a, b) => a.status.kalanGun - b.status.kalanGun);

  const topContracts = processedContracts.slice(0, 10);

  res.render('dashboard', { user, stats, contracts: topContracts, currentPage: 'dashboard' });
};
