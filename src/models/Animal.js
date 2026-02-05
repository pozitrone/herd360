const { getDatabase } = require('../../config/database');

const MAX_ANIMALS = 2500;

class Animal {
  static getAll({ search, breed, gender, status, page = 1, limit = 25 } = {}) {
    const db = getDatabase();
    const conditions = [];
    const params = {};

    if (search) {
      conditions.push('(a.ear_tag LIKE @search OR a.name LIKE @search)');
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
    return db.prepare('SELECT DISTINCT breed FROM animals WHERE breed IS NOT NULL AND breed != \'\' ORDER BY breed').all().map(r => r.breed);
  }

  static create(data) {
    const count = this.getCount();
    if (count >= MAX_ANIMALS) {
      throw new Error(`Maksimum hayvan sayısına (${MAX_ANIMALS}) ulaşıldı.`);
    }

    const db = getDatabase();
    const stmt = db.prepare(`
      INSERT INTO animals (ear_tag, name, breed, gender, birth_date, weight, color, acquisition_date, acquisition_type, status, mother_ear_tag, father_ear_tag, notes)
      VALUES (@ear_tag, @name, @breed, @gender, @birth_date, @weight, @color, @acquisition_date, @acquisition_type, @status, @mother_ear_tag, @father_ear_tag, @notes)
    `);

    const result = stmt.run({
      ear_tag: data.ear_tag,
      name: data.name || null,
      breed: data.breed || null,
      gender: data.gender,
      birth_date: data.birth_date || null,
      weight: data.weight || null,
      color: data.color || null,
      acquisition_date: data.acquisition_date,
      acquisition_type: data.acquisition_type || 'Satın Alma',
      status: data.status || 'Aktif',
      mother_ear_tag: data.mother_ear_tag || null,
      father_ear_tag: data.father_ear_tag || null,
      notes: data.notes || null
    });

    return this.getById(result.lastInsertRowid);
  }

  static update(id, data) {
    const db = getDatabase();
    const fields = [];
    const params = { id };

    const allowedFields = [
      'ear_tag', 'name', 'breed', 'gender', 'birth_date', 'weight',
      'color', 'acquisition_date', 'acquisition_type', 'status',
      'mother_ear_tag', 'father_ear_tag', 'notes'
    ];

    for (const field of allowedFields) {
      if (data[field] !== undefined) {
        fields.push(`${field} = @${field}`);
        params[field] = data[field] || null;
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
    const breeds = db.prepare("SELECT breed, COUNT(*) as count FROM animals WHERE status = 'Aktif' AND breed IS NOT NULL GROUP BY breed ORDER BY count DESC").all();

    return { total, active, male, female, breeds, maxAnimals: MAX_ANIMALS };
  }
}

module.exports = Animal;
