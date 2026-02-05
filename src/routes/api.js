const express = require('express');
const router = express.Router();
const Animal = require('../models/Animal');
const VetOperation = require('../models/VetOperation');

// === ANIMALS ===

// List animals with filters
router.get('/animals', (req, res) => {
  try {
    const { search, breed, gender, status, page, limit } = req.query;
    const result = Animal.getAll({
      search,
      breed,
      gender,
      status,
      page: parseInt(page) || 1,
      limit: parseInt(limit) || 25
    });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get animal stats
router.get('/animals/stats', (_req, res) => {
  try {
    const stats = Animal.getStats();
    res.json(stats);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get breeds list
router.get('/animals/breeds', (_req, res) => {
  try {
    const breeds = Animal.getBreeds();
    res.json(breeds);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get single animal
router.get('/animals/:id', (req, res) => {
  try {
    const animal = Animal.getById(req.params.id);
    if (!animal) return res.status(404).json({ error: 'Hayvan bulunamadı' });
    res.json(animal);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create animal
router.post('/animals', (req, res) => {
  try {
    const { ear_tag, gender, acquisition_date } = req.body;
    if (!ear_tag || !gender || !acquisition_date) {
      return res.status(400).json({ error: 'Kulak küpesi, cinsiyet ve edinim tarihi zorunludur.' });
    }

    const existing = Animal.getByEarTag(ear_tag);
    if (existing) {
      return res.status(409).json({ error: 'Bu kulak küpesi numarası zaten kayıtlı.' });
    }

    const animal = Animal.create(req.body);
    res.status(201).json(animal);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Update animal
router.put('/animals/:id', (req, res) => {
  try {
    const animal = Animal.getById(req.params.id);
    if (!animal) return res.status(404).json({ error: 'Hayvan bulunamadı' });

    if (req.body.ear_tag && req.body.ear_tag !== animal.ear_tag) {
      const existing = Animal.getByEarTag(req.body.ear_tag);
      if (existing) {
        return res.status(409).json({ error: 'Bu kulak küpesi numarası zaten kayıtlı.' });
      }
    }

    const updated = Animal.update(req.params.id, req.body);
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Delete animal
router.delete('/animals/:id', (req, res) => {
  try {
    const animal = Animal.getById(req.params.id);
    if (!animal) return res.status(404).json({ error: 'Hayvan bulunamadı' });

    Animal.delete(req.params.id);
    res.json({ message: 'Hayvan silindi' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// === VET OPERATIONS ===

// Get vet operations for an animal
router.get('/animals/:id/vet-operations', (req, res) => {
  try {
    const animal = Animal.getById(req.params.id);
    if (!animal) return res.status(404).json({ error: 'Hayvan bulunamadı' });

    const operations = VetOperation.getByAnimalId(req.params.id);
    res.json(operations);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create vet operation
router.post('/animals/:id/vet-operations', (req, res) => {
  try {
    const animal = Animal.getById(req.params.id);
    if (!animal) return res.status(404).json({ error: 'Hayvan bulunamadı' });

    const { operation_type, operation_date } = req.body;
    if (!operation_type || !operation_date) {
      return res.status(400).json({ error: 'İşlem türü ve tarihi zorunludur.' });
    }

    const operation = VetOperation.create({
      ...req.body,
      animal_id: parseInt(req.params.id)
    });
    res.status(201).json(operation);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Update vet operation
router.put('/vet-operations/:id', (req, res) => {
  try {
    const op = VetOperation.getById(req.params.id);
    if (!op) return res.status(404).json({ error: 'İşlem bulunamadı' });

    const updated = VetOperation.update(req.params.id, req.body);
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Delete vet operation
router.delete('/vet-operations/:id', (req, res) => {
  try {
    const op = VetOperation.getById(req.params.id);
    if (!op) return res.status(404).json({ error: 'İşlem bulunamadı' });

    VetOperation.delete(req.params.id);
    res.json({ message: 'İşlem silindi' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Upcoming vet visits
router.get('/vet-operations/upcoming', (req, res) => {
  try {
    const days = parseInt(req.query.days) || 30;
    const upcoming = VetOperation.getUpcoming(days);
    res.json(upcoming);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
