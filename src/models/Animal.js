const { getDatabase } = require('../../config/database');

const MAX_ANIMALS = 2500;

const ALL_FIELDS = [
  // Kimlik
  'ear_tag', 'name', 'national_id', 'passport_no', 'chip_no',
  // Fiziksel
  'breed', 'crossbreed_detail', 'gender', 'birth_date', 'birth_weight',
  'weight', 'height', 'color', 'horn_status', 'body_score', 'birth_type', 'is_twin',
  // Soy
  'mother_ear_tag', 'father_ear_tag', 'blood_line', 'generation', 'pedigree_no',
  // Edinim
  'acquisition_date', 'acquisition_type', 'acquisition_price', 'acquisition_source',
  'insurance_no', 'insurance_expiry',
  // Konum
  'barn', 'paddock', 'group_name',
  // Üreme (Dişi)
  'is_pregnant', 'pregnancy_date', 'expected_birth_date', 'insemination_type',
  'insemination_bull', 'lactation_count', 'daily_milk_yield', 'total_calves',
  'last_calving_date', 'dry_off_date',
  // Besi (Erkek)
  'target_weight', 'daily_weight_gain', 'feed_type',
  // Durum
  'status', 'departure_date', 'departure_reason', 'sale_price',
  // Genel
  'notes'
];

class Animal {
  static getAll({ search, breed, gender, status, group_name, barn, is_pregnant, page = 1, limit = 25 } = {}) {
    const db = getDatabase();
    const conditions = [];
    const params = {};

    if (search) {
      conditions.push('(a.ear_tag LIKE @search OR a.name LIKE @search OR a.national_id LIKE @search)');
      params.search = `%${search}%`;
    }
    if (breed) {
      conditions.push('a.breed = @breed');
      params.breed = breed;
    }
    if (gender) {
      conditions.push('a.gender = @gender');
      params.gender = gender;
    }
    if (status) {
      conditions.push('a.status = @status');
      params.status = status;
    }
    if (group_name) {
      conditions.push('a.group_name = @group_name');
      params.group_name = group_name;
    }
    if (barn) {
      conditions.push('a.barn = @barn');
      params.barn = barn;
    }
    if (is_pregnant !== undefined && is_pregnant !== '') {
      conditions.push('a.is_pregnant = @is_pregnant');
      params.is_pregnant = parseInt(is_pregnant);
    }

    const where = conditions.length > 0 ? 'WHERE ' + conditions.join(' AND ') : '';
    const offset = (page - 1) * limit;

    const countRow = db.prepare(`SELECT COUNT(*) as total FROM animals a ${where}`).get(params);
    const total = countRow.total;

    const rows = db.prepare(
      `SELECT a.* FROM animals a ${where} ORDER BY a.created_at DESC LIMIT @limit OFFSET @offset`
    ).all({ ...params, limit, offset });

    return {
      animals: rows,
      total,
      page,
      totalPages: Math.ceil(total / limit),
      limit
    };
  }

  static getById(id) {
    const db = getDatabase();
    return db.prepare('SELECT * FROM animals WHERE id = ?').get(id);
  }

  static getByEarTag(earTag) {
    const db = getDatabase();
    return db.prepare('SELECT * FROM animals WHERE ear_tag = ?').get(earTag);
  }

  static getCount() {
    const db = getDatabase();
    const row = db.prepare('SELECT COUNT(*) as count FROM animals').get();
    return row.count;
  }

  static getBreeds() {
    const db = getDatabase();
    return db.prepare("SELECT DISTINCT breed FROM animals WHERE breed IS NOT NULL AND breed != '' ORDER BY breed").all().map(r => r.breed);
  }

  static getGroups() {
    const db = getDatabase();
    return db.prepare("SELECT DISTINCT group_name FROM animals WHERE group_name IS NOT NULL AND group_name != '' ORDER BY group_name").all().map(r => r.group_name);
  }

  static getBarns() {
    const db = getDatabase();
    return db.prepare("SELECT DISTINCT barn FROM animals WHERE barn IS NOT NULL AND barn != '' ORDER BY barn").all().map(r => r.barn);
  }

  static create(data) {
    const count = this.getCount();
    if (count >= MAX_ANIMALS) {
      throw new Error(`Maksimum hayvan sayısına (${MAX_ANIMALS}) ulaşıldı.`);
    }

    const db = getDatabase();
    const fieldNames = ALL_FIELDS.filter(f => data[f] !== undefined && data[f] !== '');
    const placeholders = fieldNames.map(f => `@${f}`);

    // Ensure required defaults
    if (!fieldNames.includes('status')) {
      fieldNames.push('status');
      placeholders.push('@status');
    }
    if (!fieldNames.includes('acquisition_type') && !data.acquisition_type) {
      fieldNames.push('acquisition_type');
      placeholders.push('@acquisition_type');
    }

    const stmt = db.prepare(`
      INSERT INTO animals (${fieldNames.join(', ')})
      VALUES (${placeholders.join(', ')})
    `);

    const params = {};
    for (const f of fieldNames) {
      params[f] = (data[f] === '' || data[f] === undefined) ? null : data[f];
    }
    if (!params.status) params.status = 'Aktif';
    if (!params.acquisition_type) params.acquisition_type = 'Satın Alma';

    const result = stmt.run(params);
    return this.getById(result.lastInsertRowid);
  }

  static update(id, data) {
    const db = getDatabase();
    const fields = [];
    const params = { id };

    for (const field of ALL_FIELDS) {
      if (data[field] !== undefined) {
        fields.push(`${field} = @${field}`);
        params[field] = data[field] === '' ? null : data[field];
      }
    }

    if (fields.length === 0) return this.getById(id);

    fields.push('updated_at = CURRENT_TIMESTAMP');
    db.prepare(`UPDATE animals SET ${fields.join(', ')} WHERE id = @id`).run(params);

    return this.getById(id);
  }

  static delete(id) {
    const db = getDatabase();
    return db.prepare('DELETE FROM animals WHERE id = ?').run(id);
  }

  static getStats() {
    const db = getDatabase();
    const total = db.prepare('SELECT COUNT(*) as c FROM animals').get().c;
    const active = db.prepare("SELECT COUNT(*) as c FROM animals WHERE status = 'Aktif'").get().c;
    const male = db.prepare("SELECT COUNT(*) as c FROM animals WHERE gender = 'Erkek' AND status = 'Aktif'").get().c;
    const female = db.prepare("SELECT COUNT(*) as c FROM animals WHERE gender = 'Dişi' AND status = 'Aktif'").get().c;
    const pregnant = db.prepare("SELECT COUNT(*) as c FROM animals WHERE is_pregnant = 1 AND status = 'Aktif'").get().c;
    const breeds = db.prepare("SELECT breed, COUNT(*) as count FROM animals WHERE status = 'Aktif' AND breed IS NOT NULL GROUP BY breed ORDER BY count DESC").all();
    const groups = db.prepare("SELECT group_name, COUNT(*) as count FROM animals WHERE status = 'Aktif' AND group_name IS NOT NULL AND group_name != '' GROUP BY group_name ORDER BY count DESC").all();

    return { total, active, male, female, pregnant, breeds, groups, maxAnimals: MAX_ANIMALS };
  }
}

module.exports = Animal;
