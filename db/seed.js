require('dotenv').config();
const bcrypt = require('bcryptjs');
const supabase = require('./supabase');

function daysFromNow(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

async function seed() {
  console.log('🌱 Seed işlemi başlıyor...\n');

  // ─────────────────────────────────────────────
  // 1. KULLANICILAR
  // ─────────────────────────────────────────────
  console.log('👤 Kullanıcılar ekleniyor...');

  const usersData = [
    { username: 'admin',    password: 'admin123',  full_name: 'Ahmet Yılmaz', role: 'yonetici' },
    { username: 'operator', password: 'op123',     full_name: 'Selin Aktaş',  role: 'operator' },
    { username: 'viewer',   password: 'view123',   full_name: 'Caner Demir',  role: 'goruntuleyen' }
  ];

  for (const u of usersData) {
    const password_hash = await bcrypt.hash(u.password, 10);
    const { error } = await supabase
      .from('users')
      .upsert(
        [{ username: u.username, password_hash, full_name: u.full_name, role: u.role }],
        { onConflict: 'username' }
      );
    if (error) console.error(`  ❌ ${u.username}: ${error.message}`);
    else        console.log(`  ✅ ${u.username} (${u.role})`);
  }

  // ─────────────────────────────────────────────
  // 2. TEDARİKÇİLER
  // ─────────────────────────────────────────────
  console.log('\n🏢 Tedarikçiler ekleniyor...');

  // Mevcut tedarikçileri temizle
  await supabase.from('notification_logs').delete().neq('id', 0);
  await supabase.from('renewal_history').delete().neq('id', 0);
  await supabase.from('contracts').delete().neq('id', 0);
  await supabase.from('suppliers').delete().neq('id', 0);

  const suppliersData = [
    { unvan: 'GlobalSign Inc.',          kisaltma: 'GS',  ilgili_kisi: 'John Smith',   telefon: '+1 800 123 4567',     eposta: 'support@globalsign.com',    notlar: 'SSL sertifika tedarikçisi' },
    { unvan: 'Adobe Systems',            kisaltma: 'AD',  ilgili_kisi: 'Jane Doe',     telefon: '+1 800 833 6687',     eposta: 'support@adobe.com',         notlar: 'Yaratıcı yazılım lisansları' },
    { unvan: 'Amazon Web Services',      kisaltma: 'AWS', ilgili_kisi: 'AWS Support',  telefon: '+1 888 280 4232',     eposta: 'aws-support@amazon.com',    notlar: 'Bulut altyapı hizmetleri' },
    { unvan: 'Microsoft TR',             kisaltma: 'MS',  ilgili_kisi: 'Murat Kaya',   telefon: '+90 (212) 335 6000',  eposta: 'murat.kaya@microsoft.com',  notlar: 'Ofis yazılımları ve lisanslar' },
    { unvan: 'Google Cloud',             kisaltma: 'GC',  ilgili_kisi: 'Google Destek',telefon: '+1 855 836 3987',     eposta: 'cloud-support@google.com',  notlar: 'G Suite ve bulut hizmetleri' },
    { unvan: 'Oracle Turkey',            kisaltma: 'OT',  ilgili_kisi: 'Deniz Arslan', telefon: '+90 (212) 900 4000',  eposta: 'deniz.arslan@oracle.com',   notlar: 'Veritabanı lisansları' },
    { unvan: 'GitHub B.V.',              kisaltma: 'GH',  ilgili_kisi: 'GitHub Destek',telefon: '+1 877 448 4820',     eposta: 'support@github.com',        notlar: 'Yazılım geliştirme araçları' },
    { unvan: 'Daikin Teknik Servis',     kisaltma: 'DK',  ilgili_kisi: 'Ahmet Çelik',  telefon: '+90 (216) 578 0000',  eposta: 'teknik@daikin.com.tr',      notlar: 'İklimlendirme bakım sözleşmesi' },
    { unvan: 'Global Teknoloji A.Ş.',    kisaltma: 'GT',  ilgili_kisi: 'Ayşe Demir',   telefon: '+90 (216) 444 0987',  eposta: 'ademir@globaltek.com.tr',   notlar: 'Ağ güvenliği çözümleri' },
    { unvan: 'Anadolu Sistem Ltd. Şti.', kisaltma: 'AS',  ilgili_kisi: 'Mehmet Yılmaz',telefon: '+90 (212) 555 0123',  eposta: 'mehmet@anadolusistem.com',  notlar: 'Donanım bakım ve destek' }
  ];

  const { data: insertedSuppliers, error: suppliersError } = await supabase
    .from('suppliers')
    .insert(suppliersData)
    .select();

  if (suppliersError) {
    console.error('  ❌ Tedarikçiler eklenemedi:', suppliersError.message);
    process.exit(1);
  }
  console.log(`  ✅ ${insertedSuppliers.length} tedarikçi eklendi`);

  // Tedarikçi adı → id eşlemesi
  const supplierMap = {};
  for (const s of insertedSuppliers) supplierMap[s.unvan] = s.id;

  // ─────────────────────────────────────────────
  // 3. SÖZLEŞMELER
  // ─────────────────────────────────────────────
  console.log('\n📋 Sözleşmeler ekleniyor...');

  const contractsRaw = [
    { ad: 'SSL Sertifikası (GlobalSign)', kategori: 'Altyapı Güvenliği', tur: 'SSL',    tedarikci: 'GlobalSign Inc.',          days: -5,   baslangic: -365, ucret: 1200,  sorumlu: 'Ahmet Yılmaz', departman: 'IT',           ikon: 'security' },
    { ad: 'Adobe Creative Cloud',         kategori: 'Tasarım Araçları',   tur: 'Lisans', tedarikci: 'Adobe Systems',            days: -2,   baslangic: -180, ucret: 3500,  sorumlu: 'Selin Aktaş',  departman: 'Tasarım',       ikon: 'brush' },
    { ad: 'AWS Hosting',                  kategori: 'Bulut Altyapı',      tur: 'Bakım',  tedarikci: 'Amazon Web Services',      days:  4,   baslangic: -300, ucret: 45000, sorumlu: 'Caner Demir',  departman: 'IT',           ikon: 'cloud' },
    { ad: 'Microsoft 365',                kategori: 'Ofis Yazılımları',   tur: 'Lisans', tedarikci: 'Microsoft TR',             days:  6,   baslangic: -200, ucret: 12000, sorumlu: 'Ahmet Yılmaz', departman: 'Genel',         ikon: 'apps' },
    { ad: 'Google Workspace',             kategori: 'İletişim',           tur: 'Lisans', tedarikci: 'Google Cloud',             days:  15,  baslangic: -100, ucret: 8500,  sorumlu: 'Selin Aktaş',  departman: 'Genel',         ikon: 'mail' },
    { ad: 'Oracle Database',              kategori: 'Veritabanı',         tur: 'Lisans', tedarikci: 'Oracle Turkey',            days:  25,  baslangic: -500, ucret: 65000, sorumlu: 'Caner Demir',  departman: 'IT',           ikon: 'storage' },
    { ad: 'GitHub Enterprise',            kategori: 'Yazılım Geliştirme', tur: 'Lisans', tedarikci: 'GitHub B.V.',              days:  335, baslangic: -30,  ucret: 5000,  sorumlu: 'Ahmet Yılmaz', departman: 'IT',           ikon: 'code' },
    { ad: 'Klima Bakım Sözleşmesi',       kategori: 'Tesis Yönetimi',     tur: 'Bakım',  tedarikci: 'Daikin Teknik Servis',     days:  215, baslangic: -150, ucret: 2500,  sorumlu: 'Selin Aktaş',  departman: 'İdari İşler',   ikon: 'ac_unit' },
    { ad: 'Güvenlik Duvarı Lisansı',      kategori: 'Ağ Güvenliği',       tur: 'Lisans', tedarikci: 'Global Teknoloji A.Ş.',    days:  115, baslangic: -250, ucret: 15000, sorumlu: 'Caner Demir',  departman: 'IT',           ikon: 'shield' },
    { ad: 'Sunucu Bakım Anlaşması',       kategori: 'Donanım',            tur: 'Bakım',  tedarikci: 'Anadolu Sistem Ltd. Şti.', days:  275, baslangic: -90,  ucret: 8000,  sorumlu: 'Ahmet Yılmaz', departman: 'IT',           ikon: 'dns' }
  ];

  const contractsToInsert = contractsRaw.map(c => ({
    ad: c.ad,
    kategori: c.kategori,
    tur: c.tur,
    tedarikci_id: supplierMap[c.tedarikci] || null,
    baslangic_tarihi: daysFromNow(c.baslangic),
    bitis_tarihi: daysFromNow(c.days),
    ucret: c.ucret,
    sorumlu: c.sorumlu,
    departman: c.departman,
    ikon: c.ikon
  }));

  const { data: insertedContracts, error: contractsError } = await supabase
    .from('contracts')
    .insert(contractsToInsert)
    .select();

  if (contractsError) {
    console.error('  ❌ Sözleşmeler eklenemedi:', contractsError.message);
    process.exit(1);
  }
  console.log(`  ✅ ${insertedContracts.length} sözleşme eklendi`);

  // ─────────────────────────────────────────────
  // 4. YENİLEME GEÇMİŞİ
  // ─────────────────────────────────────────────
  // 4. YENİLEME GEÇMİŞİ & BİLDİRİM LOGLARI
  // ─────────────────────────────────────────────
  console.log('\n🔄 Yenileme geçmişi ve bildirim logları ekleniyor...');

  const renewalsToInsert = [];
  const notificationsToInsert = [];

  for (const c of insertedContracts) {
    const baseFee = parseFloat(c.ucret) || 5000;
    const emailName = c.sorumlu ? c.sorumlu.toLowerCase().replace(/\s+/g, '.').replace(/ğ/g,'g').replace(/ü/g,'u').replace(/ş/g,'s').replace(/ı/g,'i').replace(/ö/g,'o').replace(/ç/g,'c') + '@sirket.com' : 'it@sirket.com';

    renewalsToInsert.push({
      contract_id: c.id,
      eski_baslangic: daysFromNow(-730),
      eski_bitis: daysFromNow(-365),
      ucret: Math.round(baseFee * 0.85),
      yenileme_tarihi: daysFromNow(-370)
    });
    renewalsToInsert.push({
      contract_id: c.id,
      eski_baslangic: daysFromNow(-1095),
      eski_bitis: daysFromNow(-730),
      ucret: Math.round(baseFee * 0.75),
      yenileme_tarihi: daysFromNow(-735)
    });

    notificationsToInsert.push({
      contract_id: c.id,
      tarih: daysFromNow(-30),
      alici: emailName,
      durum: 'Gönderildi'
    });
    notificationsToInsert.push({
      contract_id: c.id,
      tarih: daysFromNow(-7),
      alici: 'it@sirket.com',
      durum: 'Gönderildi'
    });
  }

  const { error: renewalError } = await supabase.from('renewal_history').insert(renewalsToInsert);
  if (renewalError) console.error('  ❌ Yenileme geçmişi eklenemedi:', renewalError.message);
  else console.log(`  ✅ ${renewalsToInsert.length} yenileme geçmişi kaydı eklendi`);

  const { error: notifError } = await supabase.from('notification_logs').insert(notificationsToInsert);
  if (notifError) console.error('  ❌ Bildirim logları eklenemedi:', notifError.message);
  else console.log(`  ✅ ${notificationsToInsert.length} bildirim logu eklendi`);

  // ─────────────────────────────────────────────
  // ÖZET
  // ─────────────────────────────────────────────
  console.log('\n══════════════════════════════════');
  console.log('  ✅ Seed işlemi tamamlandı!');
  console.log('══════════════════════════════════');
  console.log('\n🔐 Giriş bilgileri:');
  console.log('  👑 Yönetici    → admin    / admin123');
  console.log('  🔧 Operatör    → operator / op123');
  console.log('  👁️  Görüntüleyen → viewer   / view123');
  console.log('\n🚀 Uygulamayı başlatmak için: npm run dev\n');
}

seed().catch(err => {
  console.error('💥 Seed hatası:', err.message);
  process.exit(1);
});
