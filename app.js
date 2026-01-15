// app.js
const session = require('express-session');
const express = require('express');
const path = require('path');
const con = require('./database/config');


const app = express();

// In app.js
app.use(express.static('public'));

// Set view engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Middleware
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));


// Session configuration------
app.use(session({
    secret: 'hotel_management_secret',
    resave: false,
    saveUninitialized: false
}));


// Import and use routes
const mainRoutes = require('./controller/router');
app.use('/', mainRoutes);

const PORT = process.env.PORT || 7000;
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
    console.log(`Visit: http://localhost:${PORT}`);
});