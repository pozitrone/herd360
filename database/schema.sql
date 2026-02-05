CREATE TABLE IF NOT EXISTS animals (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ear_tag VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(100),
    breed VARCHAR(100),
    gender VARCHAR(10) NOT NULL CHECK (gender IN ('Erkek', 'Dişi')),
    birth_date DATE,
    weight DECIMAL(6,2),
    color VARCHAR(50),
    acquisition_date DATE NOT NULL,
    acquisition_type VARCHAR(20) DEFAULT 'Satın Alma' CHECK (acquisition_type IN ('Satın Alma', 'Doğum', 'Diğer')),
    status VARCHAR(20) DEFAULT 'Aktif' CHECK (status IN ('Aktif', 'Satıldı', 'Öldü', 'Kesim')),
    mother_ear_tag VARCHAR(50),
    father_ear_tag VARCHAR(50),
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS vet_operations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    animal_id INTEGER NOT NULL,
    operation_type VARCHAR(50) NOT NULL CHECK (operation_type IN ('Aşı', 'Tedavi', 'Muayene', 'Doğum', 'Diğer')),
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
CREATE INDEX IF NOT EXISTS idx_vet_animal_id ON vet_operations(animal_id);
CREATE INDEX IF NOT EXISTS idx_vet_date ON vet_operations(operation_date);
CREATE INDEX IF NOT EXISTS idx_vet_type ON vet_operations(operation_type);
