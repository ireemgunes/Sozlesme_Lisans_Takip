-- ============================================================
-- Sözleşme ve Lisans Takip Sistemi - Veritabanı Şeması & Güvenlik Politikaları
-- Supabase Studio → SQL Editor'da bu kodu çalıştırın
-- ============================================================

-- 1. Kullanıcılar tablosu
CREATE TABLE IF NOT EXISTS users (
  id               SERIAL PRIMARY KEY,
  username         TEXT UNIQUE NOT NULL,
  password_hash    TEXT NOT NULL,
  full_name        TEXT NOT NULL,
  role             TEXT NOT NULL CHECK (role IN ('yonetici', 'operator', 'goruntuleyen')),
  telegram_chat_id TEXT,
  created_at       TIMESTAMPTZ DEFAULT NOW(),
  updated_at       TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Tedarikçiler tablosu
CREATE TABLE IF NOT EXISTS suppliers (
  id          SERIAL PRIMARY KEY,
  unvan       TEXT NOT NULL,
  kisaltma    TEXT,
  ilgili_kisi TEXT,
  telefon     TEXT,
  eposta      TEXT,
  notlar      TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Sözleşmeler tablosu
CREATE TABLE IF NOT EXISTS contracts (
  id               SERIAL PRIMARY KEY,
  ad               TEXT NOT NULL,
  kategori         TEXT DEFAULT 'Genel',
  tur              TEXT DEFAULT 'Lisans',
  tedarikci_id     INTEGER REFERENCES suppliers(id) ON DELETE SET NULL,
  baslangic_tarihi DATE NOT NULL,
  bitis_tarihi     DATE NOT NULL,
  ucret            NUMERIC(15, 2) DEFAULT 0,
  sorumlu          TEXT,
  departman        TEXT DEFAULT 'Genel',
  ikon             TEXT DEFAULT 'description',
  created_at       TIMESTAMPTZ DEFAULT NOW(),
  updated_at       TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Yenileme geçmişi tablosu
CREATE TABLE IF NOT EXISTS renewal_history (
  id              SERIAL PRIMARY KEY,
  contract_id     INTEGER NOT NULL REFERENCES contracts(id) ON DELETE CASCADE,
  eski_baslangic  DATE,
  eski_bitis      DATE,
  ucret           NUMERIC(15, 2) DEFAULT 0,
  yenileme_tarihi DATE DEFAULT CURRENT_DATE,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Bildirim logları tablosu
CREATE TABLE IF NOT EXISTS notification_logs (
  id           SERIAL PRIMARY KEY,
  contract_id  INTEGER NOT NULL REFERENCES contracts(id) ON DELETE CASCADE,
  tarih        DATE DEFAULT CURRENT_DATE,
  alici        TEXT NOT NULL,
  durum        TEXT DEFAULT 'Gönderildi',
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Performans ve DoS Önleme İndeksleri
CREATE INDEX IF NOT EXISTS idx_contracts_bitis_tarihi ON contracts(bitis_tarihi);
CREATE INDEX IF NOT EXISTS idx_contracts_tedarikci_id ON contracts(tedarikci_id);
CREATE INDEX IF NOT EXISTS idx_contracts_ad ON contracts(ad);
CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
CREATE INDEX IF NOT EXISTS idx_renewal_contract_id ON renewal_history(contract_id);
CREATE INDEX IF NOT EXISTS idx_notification_contract_id ON notification_logs(contract_id);

-- ============================================================
-- 🛡️ ROW LEVEL SECURITY (RLS) POLİTİKALARI
-- ============================================================

-- RLS'i tüm tablolarda aktifleştir
ALTER TABLE users            ENABLE ROW LEVEL SECURITY;
ALTER TABLE suppliers        ENABLE ROW LEVEL SECURITY;
ALTER TABLE contracts        ENABLE ROW LEVEL SECURITY;
ALTER TABLE renewal_history  ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_logs ENABLE ROW LEVEL SECURITY;

-- Eski politikaları temizle (varsa)
DROP POLICY IF EXISTS "Service role full access on users" ON users;
DROP POLICY IF EXISTS "Service role full access on suppliers" ON suppliers;
DROP POLICY IF EXISTS "Service role full access on contracts" ON contracts;
DROP POLICY IF EXISTS "Service role full access on renewal_history" ON renewal_history;
DROP POLICY IF EXISTS "Service role full access on notification_logs" ON notification_logs;

DROP POLICY IF EXISTS "Deny anon access on users" ON users;
DROP POLICY IF EXISTS "Deny anon access on suppliers" ON suppliers;
DROP POLICY IF EXISTS "Deny anon access on contracts" ON contracts;
DROP POLICY IF EXISTS "Deny anon access on renewal_history" ON renewal_history;
DROP POLICY IF EXISTS "Deny anon access on notification_logs" ON notification_logs;

-- Service Role için tam yetki (Backend sunucumuz için)
CREATE POLICY "Service role full access on users"
  ON users FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Service role full access on suppliers"
  ON suppliers FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Service role full access on contracts"
  ON contracts FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Service role full access on renewal_history"
  ON renewal_history FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Service role full access on notification_logs"
  ON notification_logs FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Anonim genel erişimi tamamen engelle (Dışarıdan doğrudan DB sorgulamasını reddet)
CREATE POLICY "Deny anon access on users"
  ON users FOR ALL
  TO anon
  USING (false);

CREATE POLICY "Deny anon access on suppliers"
  ON suppliers FOR ALL
  TO anon
  USING (false);

CREATE POLICY "Deny anon access on contracts"
  ON contracts FOR ALL
  TO anon
  USING (false);

CREATE POLICY "Deny anon access on renewal_history"
  ON renewal_history FOR ALL
  TO anon
  USING (false);

CREATE POLICY "Deny anon access on notification_logs"
  ON notification_logs FOR ALL
  TO anon
  USING (false);
