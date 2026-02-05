const express = require('express');
const router = express.Router();
const Animal = require('../models/Animal');
const VetOperation = require('../models/VetOperation');

// Home page - dashboard
router.get('/', (_req, res) => {
  const stats = Animal.getStats();
  const upcoming = VetOperation.getUpcoming(30);
  res.render('index', { stats, upcoming });
});

// Animals list page
router.get('/animals', (req, res) => {
  const { search, breed, gender, status, page } = req.query;
  const result = Animal.getAll({
    search,
    breed,
    gender,
    status,
    page: parseInt(page) || 1,
    limit: 25
  });
  const breeds = Animal.getBreeds();
  res.render('animals/index', { ...result, filters: { search, breed, gender, status }, breeds });
});

// New animal form
router.get('/animals/new', (_req, res) => {
  res.render('animals/form', { animal: null, error: null });
});

// Create animal
router.post('/animals', (req, res) => {
  try {
    const { ear_tag, gender, acquisition_date } = req.body;
    if (!ear_tag || !gender || !acquisition_date) {
      return res.render('animals/form', {
        animal: req.body,
        error: 'Kulak küpesi, cinsiyet ve edinim tarihi zorunludur.'
      });
    }

    const existing = Animal.getByEarTag(ear_tag);
    if (existing) {
      return res.render('animals/form', {
        animal: req.body,
        error: 'Bu kulak küpesi numarası zaten kayıtlı.'
      });
    }

    const animal = Animal.create(req.body);
    res.redirect(`/animals/${animal.id}`);
  } catch (err) {
    res.render('animals/form', { animal: req.body, error: err.message });
  }
});

// Animal detail page
router.get('/animals/:id', (req, res) => {
  const animal = Animal.getById(req.params.id);
  if (!animal) return res.status(404).render('error', { message: 'Hayvan bulunamadı' });

  const operations = VetOperation.getByAnimalId(req.params.id);
  res.render('animals/detail', { animal, operations, error: null });
});

// Edit animal form
router.get('/animals/:id/edit', (req, res) => {
  const animal = Animal.getById(req.params.id);
  if (!animal) return res.status(404).render('error', { message: 'Hayvan bulunamadı' });
  res.render('animals/form', { animal, error: null });
});

// Update animal
router.post('/animals/:id/edit', (req, res) => {
  try {
    const animal = Animal.getById(req.params.id);
    if (!animal) return res.status(404).render('error', { message: 'Hayvan bulunamadı' });

    if (req.body.ear_tag && req.body.ear_tag !== animal.ear_tag) {
      const existing = Animal.getByEarTag(req.body.ear_tag);
      if (existing) {
        return res.render('animals/form', {
          animal: { ...animal, ...req.body },
          error: 'Bu kulak küpesi numarası zaten kayıtlı.'
        });
      }
    }

    Animal.update(req.params.id, req.body);
    res.redirect(`/animals/${req.params.id}`);
  } catch (err) {
    res.render('animals/form', { animal: { id: req.params.id, ...req.body }, error: err.message });
  }
});

// Delete animal
router.post('/animals/:id/delete', (req, res) => {
  Animal.delete(req.params.id);
  res.redirect('/animals');
});

// Add vet operation
router.post('/animals/:id/vet-operations', (req, res) => {
  try {
    const animal = Animal.getById(req.params.id);
    if (!animal) return res.status(404).render('error', { message: 'Hayvan bulunamadı' });

    const { operation_type, operation_date } = req.body;
    if (!operation_type || !operation_date) {
      const operations = VetOperation.getByAnimalId(req.params.id);
      return res.render('animals/detail', {
        animal,
        operations,
        error: 'İşlem türü ve tarihi zorunludur.'
      });
    }

    VetOperation.create({
      ...req.body,
      animal_id: parseInt(req.params.id)
    });
    res.redirect(`/animals/${req.params.id}`);
  } catch (err) {
    const animal = Animal.getById(req.params.id);
    const operations = VetOperation.getByAnimalId(req.params.id);
    res.render('animals/detail', { animal, operations, error: err.message });
  }
});

// Delete vet operation
router.post('/vet-operations/:id/delete', (req, res) => {
  const op = VetOperation.getById(req.params.id);
  if (!op) return res.status(404).render('error', { message: 'İşlem bulunamadı' });

  const animalId = op.animal_id;
  VetOperation.delete(req.params.id);
  res.redirect(`/animals/${animalId}`);
});

module.exports = router;
