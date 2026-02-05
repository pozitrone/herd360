const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// View engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Routes
const pageRoutes = require('./src/routes/pages');
const apiRoutes = require('./src/routes/api');

app.use('/', pageRoutes);
app.use('/api', apiRoutes);

// Error page
app.use((_req, res) => {
  res.status(404).render('error', { message: 'Sayfa bulunamadı' });
});

// Error handler
app.use((err, _req, res, _next) => {
  console.error(err.stack);
  res.status(500).render('error', { message: 'Sunucu hatası oluştu' });
});

app.listen(PORT, () => {
  console.log(`Herd360 çalışıyor: http://localhost:${PORT}`);
});

module.exports = app;
