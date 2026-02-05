const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert');
const path = require('path');
const fs = require('fs');

// Use a test-specific database
const TEST_DB_PATH = path.join(__dirname, '..', 'database', 'test.db');

// Remove test db if exists before starting
if (fs.existsSync(TEST_DB_PATH)) fs.unlinkSync(TEST_DB_PATH);

// Override the db path by patching the module
const Database = require('better-sqlite3');
const dbModule = require('../config/database');

// Patch getDatabase to use test db
let testDb;
function getTestDb() {
  if (!testDb) {
    const dir = path.dirname(TEST_DB_PATH);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

    testDb = new Database(TEST_DB_PATH);
    testDb.pragma('journal_mode = WAL');
    testDb.pragma('foreign_keys = ON');

    const schema = fs.readFileSync(
      path.join(__dirname, '..', 'database', 'schema.sql'),
      'utf-8'
    );
    testDb.exec(schema);
  }
  return testDb;
}

// Monkey-patch
dbModule.getDatabase = getTestDb;

const Animal = require('../src/models/Animal');
const VetOperation = require('../src/models/VetOperation');

function clearTables() {
  const db = getTestDb();
  db.exec('DELETE FROM vet_operations');
  db.exec('DELETE FROM animals');
}

// Cleanup after all tests
process.on('exit', () => {
  if (testDb) {
    try { testDb.close(); } catch (_e) { /* ignore */ }
  }
  if (fs.existsSync(TEST_DB_PATH)) {
    try { fs.unlinkSync(TEST_DB_PATH); } catch (_e) { /* ignore */ }
  }
});

describe('Animal Model', () => {
  beforeEach(() => {
    clearTables();
  });

  it('should create an animal', () => {
    const animal = Animal.create({
      ear_tag: 'TR-001',
      name: 'Sarıkız',
      breed: 'Simental',
      gender: 'Dişi',
      birth_date: '2022-03-15',
      weight: 450,
      acquisition_date: '2022-06-01'
    });

    assert.ok(animal.id);
    assert.strictEqual(animal.ear_tag, 'TR-001');
    assert.strictEqual(animal.name, 'Sarıkız');
    assert.strictEqual(animal.breed, 'Simental');
    assert.strictEqual(animal.gender, 'Dişi');
    assert.strictEqual(animal.status, 'Aktif');
  });

  it('should not allow duplicate ear tags', () => {
    Animal.create({
      ear_tag: 'TR-002',
      gender: 'Erkek',
      acquisition_date: '2023-01-01'
    });

    assert.throws(() => {
      Animal.create({
        ear_tag: 'TR-002',
        gender: 'Dişi',
        acquisition_date: '2023-02-01'
      });
    });
  });

  it('should enforce max 2500 animals limit', () => {
    // Mock getCount to return 2500
    const originalGetCount = Animal.getCount.bind(Animal);
    Animal.getCount = () => 2500;

    assert.throws(() => {
      Animal.create({
        ear_tag: 'TR-OVER',
        gender: 'Erkek',
        acquisition_date: '2023-01-01'
      });
    }, /Maksimum hayvan sayısına/);

    Animal.getCount = originalGetCount;
  });

  it('should get all animals with pagination', () => {
    for (let i = 1; i <= 30; i++) {
      Animal.create({
        ear_tag: `TR-${String(i).padStart(3, '0')}`,
        gender: i % 2 === 0 ? 'Dişi' : 'Erkek',
        breed: i % 3 === 0 ? 'Holstein' : 'Simental',
        acquisition_date: '2023-01-01'
      });
    }

    const page1 = Animal.getAll({ page: 1, limit: 10 });
    assert.strictEqual(page1.animals.length, 10);
    assert.strictEqual(page1.total, 30);
    assert.strictEqual(page1.totalPages, 3);

    const page3 = Animal.getAll({ page: 3, limit: 10 });
    assert.strictEqual(page3.animals.length, 10);
  });

  it('should filter by gender', () => {
    Animal.create({ ear_tag: 'F-001', gender: 'Dişi', acquisition_date: '2023-01-01' });
    Animal.create({ ear_tag: 'M-001', gender: 'Erkek', acquisition_date: '2023-01-01' });
    Animal.create({ ear_tag: 'F-002', gender: 'Dişi', acquisition_date: '2023-01-01' });

    const result = Animal.getAll({ gender: 'Dişi' });
    assert.strictEqual(result.total, 2);
  });

  it('should search by ear tag', () => {
    Animal.create({ ear_tag: 'TR-ABC-123', gender: 'Dişi', acquisition_date: '2023-01-01' });
    Animal.create({ ear_tag: 'TR-DEF-456', gender: 'Erkek', acquisition_date: '2023-01-01' });

    const result = Animal.getAll({ search: 'ABC' });
    assert.strictEqual(result.total, 1);
    assert.strictEqual(result.animals[0].ear_tag, 'TR-ABC-123');
  });

  it('should update an animal', () => {
    const animal = Animal.create({
      ear_tag: 'TR-UPD',
      gender: 'Dişi',
      acquisition_date: '2023-01-01',
      weight: 400
    });

    const updated = Animal.update(animal.id, { weight: 500, name: 'Yıldız' });
    assert.strictEqual(updated.weight, 500);
    assert.strictEqual(updated.name, 'Yıldız');
  });

  it('should delete an animal', () => {
    const animal = Animal.create({
      ear_tag: 'TR-DEL',
      gender: 'Erkek',
      acquisition_date: '2023-01-01'
    });

    Animal.delete(animal.id);
    const found = Animal.getById(animal.id);
    assert.strictEqual(found, undefined);
  });

  it('should get stats', () => {
    Animal.create({ ear_tag: 'S-001', gender: 'Dişi', breed: 'Holstein', acquisition_date: '2023-01-01' });
    Animal.create({ ear_tag: 'S-002', gender: 'Erkek', breed: 'Holstein', acquisition_date: '2023-01-01' });
    Animal.create({ ear_tag: 'S-003', gender: 'Dişi', breed: 'Simental', acquisition_date: '2023-01-01', status: 'Satıldı' });

    const stats = Animal.getStats();
    assert.strictEqual(stats.total, 3);
    assert.strictEqual(stats.active, 2);
    assert.strictEqual(stats.female, 1);
    assert.strictEqual(stats.male, 1);
    assert.strictEqual(stats.maxAnimals, 2500);
  });

  it('should get breeds list', () => {
    Animal.create({ ear_tag: 'B-001', gender: 'Dişi', breed: 'Holstein', acquisition_date: '2023-01-01' });
    Animal.create({ ear_tag: 'B-002', gender: 'Erkek', breed: 'Simental', acquisition_date: '2023-01-01' });

    const breeds = Animal.getBreeds();
    assert.ok(breeds.includes('Holstein'));
    assert.ok(breeds.includes('Simental'));
  });
});

describe('VetOperation Model', () => {
  let testAnimal;

  beforeEach(() => {
    clearTables();
    testAnimal = Animal.create({
      ear_tag: 'VET-001',
      gender: 'Dişi',
      acquisition_date: '2023-01-01'
    });
  });

  it('should create a vet operation', () => {
    const op = VetOperation.create({
      animal_id: testAnimal.id,
      operation_type: 'Aşı',
      operation_date: '2024-01-15',
      veterinarian: 'Dr. Mehmet',
      medication: 'Brucellaöz Aşısı',
      cost: 250
    });

    assert.ok(op.id);
    assert.strictEqual(op.animal_id, testAnimal.id);
    assert.strictEqual(op.operation_type, 'Aşı');
    assert.strictEqual(op.veterinarian, 'Dr. Mehmet');
  });

  it('should get operations by animal id', () => {
    VetOperation.create({
      animal_id: testAnimal.id,
      operation_type: 'Aşı',
      operation_date: '2024-01-15'
    });
    VetOperation.create({
      animal_id: testAnimal.id,
      operation_type: 'Muayene',
      operation_date: '2024-02-20'
    });

    const ops = VetOperation.getByAnimalId(testAnimal.id);
    assert.strictEqual(ops.length, 2);
  });

  it('should update a vet operation', () => {
    const op = VetOperation.create({
      animal_id: testAnimal.id,
      operation_type: 'Tedavi',
      operation_date: '2024-01-15',
      cost: 100
    });

    const updated = VetOperation.update(op.id, { cost: 300, diagnosis: 'Mastit' });
    assert.strictEqual(updated.cost, 300);
    assert.strictEqual(updated.diagnosis, 'Mastit');
  });

  it('should delete a vet operation', () => {
    const op = VetOperation.create({
      animal_id: testAnimal.id,
      operation_type: 'Muayene',
      operation_date: '2024-01-15'
    });

    VetOperation.delete(op.id);
    const found = VetOperation.getById(op.id);
    assert.strictEqual(found, undefined);
  });

  it('should cascade delete operations when animal is deleted', () => {
    VetOperation.create({
      animal_id: testAnimal.id,
      operation_type: 'Aşı',
      operation_date: '2024-01-15'
    });
    VetOperation.create({
      animal_id: testAnimal.id,
      operation_type: 'Tedavi',
      operation_date: '2024-02-15'
    });

    Animal.delete(testAnimal.id);
    const ops = VetOperation.getByAnimalId(testAnimal.id);
    assert.strictEqual(ops.length, 0);
  });
});
