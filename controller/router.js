const express = require('express');
const router = express.Router();
const multer = require("multer");
const fs = require('fs');

const Contact = require('../model/contactschema');
const Register = require('../model/registerschema'); 
const Offer = require('../model/offerschema'); 
const Room = require('../model/roomschema');
const Booking = require('../model/bookingschema');



/* ================= PUBLIC PAGES ================= */

// Home Page
router.get('/hotel', (req, res) => {
    res.render('hotel', { title: 'Hotel' });
});

// Hotel Details Page
router.get('/hotel/:id', (req, res) => {
    res.render('hotel-details', {
        title: 'Hotel Details',
        hotelId: req.params.id
    });
});

// Rooms Page
router.get('/rooms', async (req, res) => {
    const rooms = await Room.find();
    res.render('rooms', {
        title: 'Rooms',
        rooms
    });
});

// Book Room Page
router.post('/book-room', async (req, res) => {
    try {
        await Booking.create({
            roomType: req.body.roomType,
            price: req.body.price,
            checkIn: req.body.checkIn,
            checkOut: req.body.checkOut,
            guestName: req.body.guestName
        });

        res.redirect('/bookings');
    } catch (err) {
        console.log(err);
        res.redirect('/rooms');
    }
});



// booking Page
router.get('/bookings', async (req, res) => {
    try {
        const bookings = await Booking.find().sort({ createdAt: -1 });

        res.render('bookings', {
            title: 'Bookings',
            bookings
        });
    } catch {
        res.render('bookings', {
            title: 'Bookings',
            bookings: []
        });
    }
});

// Contact Page
router.get('/contact', (req, res) => {
    res.render('contact', { title: 'Contact' });
});


/* ================= AUTH MIDDLEWARE ================= */
function isLoggedIn(req, res, next) {
    if (req.session && req.session.user) {
        next();
    } else {
        res.redirect('/login');
    }
}

/* ================= MULTER SETUP ================= */
const uploadsDir = 'public/uploads';
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadsDir),
    filename: (req, file, cb) => {
        const safeName = Date.now() + '-' + file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_');
        cb(null, safeName);
    }
});

const upload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        file.mimetype.startsWith('image/')
            ? cb(null, true)
            : cb(new Error('Only image files allowed'));
    }
});

/* ================= HOME ================= */
router.get('/', async (req, res) => {
    try {
        const offers = await Offer.find({
            status: 'active',
            startDate: { $lte: new Date() },
            endDate: { $gte: new Date() }
        }).limit(4).sort({ createdAt: -1 });

        res.render('index', { title: 'Home', offers });
    } catch {
        res.render('index', { title: 'Home', offers: [] });
    }
});

/* ================= LOGIN ================= */
router.get('/login', (req, res) => {
    res.render('login', { title: 'Login' });
});

router.post('/login', async (req, res) => {
    const { email, password } = req.body;

    try {
        const user = await Register.findOne({ email });
        if (!user) return res.redirect('/login');

        user.comparePassword(password, (err, match) => {
            if (!match) return res.redirect('/login');

            req.session.user = {
                id: user._id,
                name: user.firstName,
                email: user.email
            };

            res.redirect('/dashboard');
        });
    } catch (err) {
        res.redirect('/login');
    }
});

/* ================= LOGOUT ================= */
router.get('/logout', (req, res) => {
    req.session.destroy(() => res.redirect('/login'));
});

/* ================= REGISTER ================= */
router.get('/register', (req, res) => {
    res.render('register', { title: 'Register' });
});

router.post('/register', async (req, res) => {
    try {
        const newUser = new Register(req.body);
        await newUser.save();
        res.redirect('/login');
    } catch {
        res.redirect('/register');
    }
});

/* ================= DASHBOARD ================= */
router.get('/dashboard', isLoggedIn, (req, res) => {
    res.render('dashboard/index', {
        title: 'Dashboard',
        currentPage: 'dashboard',
        user: req.session.user
    });
});

/* ================= VIEW REGISTERED USERS ================= */
router.get('/dashboard/pages/viewregistration', isLoggedIn, async (req, res) => {
    try {
        const regdata = await Register.find().sort({ createdAt: -1 });

        res.render('dashboard/pages/viewregistration', {
            title: 'View Registration',
            currentPage: 'viewregistration',
            regdata      // ✅ THIS IS THE KEY FIX
        });

    } catch {
        res.render('dashboard/pages/viewregistration', {
            regdata: []
        });
    }
});

/* ================= EDIT USER ================= */
router.get('/edit/:id', isLoggedIn, async (req, res) => {
    try {
        const editUser = await Register.findById(req.params.id);
        res.render('dashboard/pages/edit-register', {
            title: 'Edit Registration',
            currentPage: 'viewregistration',
            editUser
        });
    } catch {
        res.redirect('/dashboard/pages/viewregistration');
    }
});

/* ================= UPDATE USER ================= */
router.post('/update/:id', isLoggedIn, async (req, res) => {
    try {
        await Register.findByIdAndUpdate(req.params.id, {
            firstName: req.body.firstName,
            lastName: req.body.lastName,
            phone: req.body.phone,
            email: req.body.email,
            address: req.body.address
        });
        res.redirect('/dashboard/pages/viewregistration');
    } catch {
        res.redirect('/dashboard/pages/viewregistration');
    }
});

/* ================= DELETE USER ================= */
router.get('/delete/:id', isLoggedIn, async (req, res) => {
    try {
        await Register.findByIdAndDelete(req.params.id);
        res.redirect('/dashboard/pages/viewregistration');
    } catch {
        res.redirect('/dashboard/pages/viewregistration');
    }
});

/* ================= OFFERS (UNCHANGED) ================= */
router.get('/dashboard/pages/offers', async (req, res) => {
    try {
        const offers = await Offer.find({}).sort({ createdAt: -1 });
        res.render('dashboard/pages/offers', {
            title: 'Offers Management - Luxury Palace Hotel',
            currentPage: 'offers',
            offers,
            success: req.query.success,
            error: req.query.error
        });
    } catch {
        res.render('dashboard/pages/offers', {
            title: 'Offers Management - Luxury Palace Hotel',
            currentPage: 'offers',
            offers: []
        });
    }
});

/* ================= ROOM MANAGEMENT ================= */
router.get('/dashboard/pages/roommanagement', isLoggedIn, async (req, res) => {
    try {
        const rooms = await Room.find().sort({ createdAt: -1 });

        res.render('dashboard/pages/roommanagement', {
            title: 'Room Management',
            currentPage: 'roommanagement',
            user: req.session.user,
            rooms
        });
    } catch (error) {
        console.log(error);
        res.render('dashboard/pages/roommanagement', {
            rooms: []
        });
    }
});



/* ================= CREATE ROOM ================= */
router.post('/dashboard/rooms/create', isLoggedIn, async (req, res) => {
    try {
        await Room.create({
            roomNumber: req.body.roomNumber,
            roomType: req.body.roomType,
            pricePerNight: req.body.pricePerNight,
            status: req.body.status,
            description: req.body.description
        });

        res.redirect('/dashboard/pages/roommanagement');
    } catch (err) {
        console.log(err);
        res.redirect('/dashboard/pages/roommanagement');
    }
});




module.exports = router;
