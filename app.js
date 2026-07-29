require('dotenv').config();
const express = require('express');
const path = require('path');
const morgan = require('morgan');
const session = require('express-session');
require('./jobs/notificationJob');
require('./bot'); // Telegram Bot'unu başlat

const app = express();

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

app.use(session({
    secret: process.env.SESSION_SECRET || 'gizli-anahtar',
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 24 * 60 * 60 * 1000 }
}));

app.use((req, res, next) => {
    res.locals.user = req.session.user || null;
    next();
});

app.use(express.static(path.join(__dirname, 'public')));
app.use('/resimler', express.static(path.join(__dirname, 'resimler')));

const routes = require('./routes');
app.use('/', routes);

app.use((req, res) => {
    res.status(404).send('Sayfa bulunamadı');
});

app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).send('Sunucu hatası');
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Sunucu http://localhost:${PORT} üzerinde çalışıyor`);
});
