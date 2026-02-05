CREATE TABLE IF NOT EXISTS animals (
    id INTEGER PRIMARY KEY AUTOINCREMENT,

    -- === KİMLİK BİLGİLERİ ===
    ear_tag VARCHAR(50) UNIQUE NOT NULL,         -- Kulak küpesi numarası (TR0-XXXX-XXXX)
    name VARCHAR(100),                            -- Hayvan adı
    national_id VARCHAR(50),                      -- Ulusal hayvan kimlik numarası
    passport_no VARCHAR(50),                      -- Hayvan pasaport numarası
    chip_no VARCHAR(50),                          -- Mikroçip numarası

    -- === FİZİKSEL ÖZELLİKLER ===
    breed VARCHAR(100),                           -- Irk (Simental, Holstein, Angus vb.)
    crossbreed_detail VARCHAR(100),               -- Melez detayı (ör. %50 Simental %50 Holstein)
    gender VARCHAR(10) NOT NULL CHECK (gender IN ('Erkek', 'Dişi')),
    birth_date DATE,                              -- Doğum tarihi
    birth_weight DECIMAL(6,2),                    -- Doğum ağırlığı (kg)
    weight DECIMAL(6,2),                          -- Güncel ağırlık (kg)
    height DECIMAL(5,2),                          -- Cidago yüksekliği (cm)
    color VARCHAR(50),                            -- Renk/desen
    horn_status VARCHAR(20) DEFAULT 'Var' CHECK (horn_status IN ('Var', 'Yok', 'Boynuzsuzlaştırılmış')),
    body_score DECIMAL(2,1),                      -- Vücut kondisyon skoru (1-5)
    birth_type VARCHAR(20) DEFAULT 'Normal' CHECK (birth_type IN ('Normal', 'Sezaryen', 'Güç Doğum', 'Bilinmiyor')),
    is_twin INTEGER DEFAULT 0,                    -- İkiz doğum mu? (0/1)

    -- === SOY BİLGİLERİ ===
    mother_ear_tag VARCHAR(50),                   -- Anne kulak küpesi
    father_ear_tag VARCHAR(50),                   -- Baba kulak küpesi
    blood_line VARCHAR(100),                      -- Kan hattı / soy adı
    generation INTEGER,                           -- Nesil (1, 2, 3...)
    pedigree_no VARCHAR(50),                      -- Pedigri (soy kütüğü) numarası

    -- === EDİNİM BİLGİLERİ ===
    acquisition_date DATE NOT NULL,               -- Edinim tarihi
    acquisition_type VARCHAR(20) DEFAULT 'Satın Alma' CHECK (acquisition_type IN ('Satın Alma', 'Doğum', 'Hibe', 'Takas', 'Diğer')),
    acquisition_price DECIMAL(10,2),              -- Alım fiyatı (TL)
    acquisition_source VARCHAR(200),              -- Alım kaynağı (çiftlik adı / satıcı)
    insurance_no VARCHAR(50),                     -- Sigorta poliçe numarası
    insurance_expiry DATE,                        -- Sigorta bitiş tarihi

    -- === KONUM / GRUPLANDIRMA ===
    barn VARCHAR(100),                            -- Ahır / barınak adı
    paddock VARCHAR(100),                         -- Padok / bölme numarası
    group_name VARCHAR(100),                      -- Grup adı (Sağmal, Kuru, Düve, Besi vb.)

    -- === ÜREMEBİLGİLERİ (Dişi) ===
    is_pregnant INTEGER DEFAULT 0,                -- Gebe mi? (0/1)
    pregnancy_date DATE,                          -- Gebelik başlangıç tarihi
    expected_birth_date DATE,                     -- Tahmini doğum tarihi
    insemination_type VARCHAR(20) CHECK (insemination_type IN ('Suni', 'Doğal', NULL)),
    insemination_bull VARCHAR(100),               -- Tohumlama boğası (isim / küpe no)
    lactation_count INTEGER DEFAULT 0,            -- Laktasyon sayısı
    daily_milk_yield DECIMAL(6,2),                -- Günlük süt verimi (litre)
    total_calves INTEGER DEFAULT 0,               -- Toplam buzağı sayısı
    last_calving_date DATE,                       -- Son doğum tarihi
    dry_off_date DATE,                            -- Kuruya çıkma tarihi

    -- === BESİ BİLGİLERİ (Erkek) ===
    target_weight DECIMAL(6,2),                   -- Hedef besi ağırlığı (kg)
    daily_weight_gain DECIMAL(4,2),               -- Günlük canlı ağırlık artışı (kg)
    feed_type VARCHAR(100),                       -- Yem tipi

    -- === DURUM ===
    status VARCHAR(20) DEFAULT 'Aktif' CHECK (status IN ('Aktif', 'Satıldı', 'Öldü', 'Kesim', 'Karantina', 'Tedavide')),
    departure_date DATE,                          -- Çıkış tarihi (satış/ölüm/kesim)
    departure_reason TEXT,                        -- Çıkış sebebi
    sale_price DECIMAL(10,2),                     -- Satış fiyatı (TL)

    -- === GENEL ===
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS vet_operations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    animal_id INTEGER NOT NULL,
    operation_type VARCHAR(50) NOT NULL CHECK (operation_type IN ('Aşı', 'Tedavi', 'Muayene', 'Doğum', 'Parazit', 'Diğer')),
    operation_date DATE NOT NULL,
    veterinarian VARCHAR(100),
    diagnosis TEXT,
    treatment TEXT,
    medication TEXT,
    dosage VARCHAR(100),
    cost DECIMAL(10,2),
    next_visit_date DATE,
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (animal_id) REFERENCES animals(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_animals_ear_tag ON animals(ear_tag);
CREATE INDEX IF NOT EXISTS idx_animals_status ON animals(status);
CREATE INDEX IF NOT EXISTS idx_animals_breed ON animals(breed);
CREATE INDEX IF NOT EXISTS idx_animals_gender ON animals(gender);
CREATE INDEX IF NOT EXISTS idx_animals_group ON animals(group_name);
CREATE INDEX IF NOT EXISTS idx_animals_barn ON animals(barn);
CREATE INDEX IF NOT EXISTS idx_animals_pregnant ON animals(is_pregnant);
CREATE INDEX IF NOT EXISTS idx_vet_animal_id ON vet_operations(animal_id);
CREATE INDEX IF NOT EXISTS idx_vet_date ON vet_operations(operation_date);
CREATE INDEX IF NOT EXISTS idx_vet_type ON vet_operations(operation_type);
