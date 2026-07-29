-- ============================================================
-- Sözleşme ve Lisans Takip Sistemi - Veritabanı Şeması
-- Supabase Studio → SQL Editor'da bu kodu çalıştırın
-- ============================================================

-- 1. Kullanıcılar tablosu
CREATE TABLE IF NOT EXISTS users (
  id        SERIAL PRIMARY KEY,
  username  TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  full_name TEXT NOT NULL,
  role      TEXT NOT NULL CHECK (role IN ('yonetici', 'operator', 'goruntuleyen')),
  telegram_chat_id TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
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
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Sözleşmeler tablosu
CREATE TABLE IF NOT EXISTS contracts (
  id               SERIAL PRIMARY KEY,
  ad               TEXT NOT NULL,
  kategori         TEXT,
  tur              TEXT,
  tedarikci_id     INTEGER REFERENCES suppliers(id) ON DELETE SET NULL,
  baslangic_tarihi DATE NOT NULL,
  bitis_tarihi     DATE NOT NULL,
  ucret            NUMERIC(15, 2),
  sorumlu          TEXT,
  departman        TEXT,
  ikon             TEXT DEFAULT 'description',
  created_at       TIMESTAMPTZ DEFAULT NOW(),
  updated_at       TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Yenileme geçmişi tablosu
CREATE TABLE IF NOT EXISTS renewal_history (
  id            SERIAL PRIMARY KEY,
  contract_id   INTEGER REFERENCES contracts(id) ON DELETE CASCADE,
  eski_baslangic DATE,
  eski_bitis     DATE,
  ucret          NUMERIC(15, 2),
  yenileme_tarihi DATE,
  created_at     TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Bildirim logları tablosu
CREATE TABLE IF NOT EXISTS notification_logs (
  id           SERIAL PRIMARY KEY,
  contract_id  INTEGER REFERENCES contracts(id) ON DELETE CASCADE,
  tarih        DATE,
  alici        TEXT,
  durum        TEXT DEFAULT 'Gönderildi',
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

-- Row Level Security aktifleştir
-- (Uygulama service_role key kullandığı için RLS bypass edilir)
ALTER TABLE users            ENABLE ROW LEVEL SECURITY;
ALTER TABLE suppliers        ENABLE ROW LEVEL SECURITY;
ALTER TABLE contracts        ENABLE ROW LEVEL SECURITY;
ALTER TABLE renewal_history  ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_logs ENABLE ROW LEVEL SECURITY;
