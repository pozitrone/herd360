const { getDatabase } = require('../../config/database');

class VetOperation {
  static getByAnimalId(animalId) {
    const db = getDatabase();
    return db.prepare(
      'SELECT * FROM vet_operations WHERE animal_id = ? ORDER BY operation_date DESC'
    ).all(animalId);
  }

  static getById(id) {
    const db = getDatabase();
    return db.prepare('SELECT * FROM vet_operations WHERE id = ?').get(id);
  }

  static create(data) {
    const db = getDatabase();
    const stmt = db.prepare(`
      INSERT INTO vet_operations (animal_id, operation_type, operation_date, veterinarian, diagnosis, treatment, medication, dosage, cost, next_visit_date, notes)
      VALUES (@animal_id, @operation_type, @operation_date, @veterinarian, @diagnosis, @treatment, @medication, @dosage, @cost, @next_visit_date, @notes)
    `);

    const result = stmt.run({
      animal_id: data.animal_id,
      operation_type: data.operation_type,
      operation_date: data.operation_date,
      veterinarian: data.veterinarian || null,
      diagnosis: data.diagnosis || null,
      treatment: data.treatment || null,
      medication: data.medication || null,
      dosage: data.dosage || null,
      cost: data.cost || null,
      next_visit_date: data.next_visit_date || null,
      notes: data.notes || null
    });

    return this.getById(result.lastInsertRowid);
  }

  static update(id, data) {
    const db = getDatabase();
    const fields = [];
    const params = { id };

    const allowedFields = [
      'operation_type', 'operation_date', 'veterinarian', 'diagnosis',
      'treatment', 'medication', 'dosage', 'cost', 'next_visit_date', 'notes'
    ];

    for (const field of allowedFields) {
      if (data[field] !== undefined) {
        fields.push(`${field} = @${field}`);
        params[field] = data[field] || null;
      }
    }

    if (fields.length === 0) return this.getById(id);

    db.prepare(`UPDATE vet_operations SET ${fields.join(', ')} WHERE id = @id`).run(params);
    return this.getById(id);
  }

  static delete(id) {
    const db = getDatabase();
    return db.prepare('DELETE FROM vet_operations WHERE id = ?').run(id);
  }

  static getUpcoming(days = 30) {
    const db = getDatabase();
    return db.prepare(`
      SELECT v.*, a.ear_tag, a.name as animal_name
      FROM vet_operations v
      JOIN animals a ON a.id = v.animal_id
      WHERE v.next_visit_date IS NOT NULL
        AND v.next_visit_date >= date('now')
        AND v.next_visit_date <= date('now', '+' || ? || ' days')
      ORDER BY v.next_visit_date ASC
    `).all(days);
  }
}

module.exports = VetOperation;
