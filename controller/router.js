const express = require('express');
const router = express.Router();
const multer = require("multer");
const fs = require('fs');

const Contact = require('../model/contactschema');
const Register = require('../model/registerschema'); 
const Offer = require('../model/offerschema'); 
const Room = require('../model/roomschema');
const Booking = require('../model/bookingschema');

console.log("✅ MAIN ROUTER LOADED");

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
        const todayStart = new Date();
        todayStart.setHours(0,0,0,0);

        const todayEnd = new Date();
        todayEnd.setHours(23,59,59,999);

        const offers = await Offer.find({
            status: 'active',
            startDate: { $lte: todayEnd },
            endDate: { $gte: todayStart }
        }).sort({ createdAt: -1 }).limit(4);

        res.render('index', { title: 'Home', offers });
    } catch (err) {
        console.error("HOME ERROR:", err);
        res.render('index', { title: 'Home', offers: [] });
    }
});

/* ================= PUBLIC ================= */
router.get('/hotel', (req, res) => res.render('hotel'));
router.get('/hotel/:id', (req, res) => res.render('hotel-details'));

router.get('/rooms', async (req, res) => {
    const rooms = await Room.find();
    res.render('rooms', { rooms });
});

router.get('/contact', (req, res) => res.render('contact'));

router.get('/bookings', async (req, res) => {
    const bookings = await Booking.find().sort({ createdAt: -1 });
    res.render('bookings', { bookings });
});

/* ================= AUTH ================= */
router.get('/login', (req, res) => res.render('login'));
router.get('/register', (req, res) => res.render('register'));

router.post('/login', async (req, res) => {
    const user = await Register.findOne({ email: req.body.email });
    if (!user) return res.redirect('/login');

    user.comparePassword(req.body.password, (err, match) => {
        if (!match) return res.redirect('/login');
        req.session.user = user;
        res.redirect('/dashboard');
    });
});

router.post('/register', async (req, res) => {
    await Register.create(req.body);
    res.redirect('/login');
});

router.get('/logout', (req, res) => {
    req.session.destroy(() => res.redirect('/login'));
});

/* ================= DASHBOARD ================= */
router.get('/dashboard', isLoggedIn, (req, res) => {
    res.render('dashboard/index', { user: req.session.user });
});

/* ================= OFFERS ================= */
router.get('/dashboard/pages/offers', isLoggedIn, async (req, res) => {
    const offers = await Offer.find().sort({ createdAt: -1 });
    res.render('dashboard/pages/offers', { offers });
});

router.post('/dashboard/offers/create', isLoggedIn, upload.single('image'), async (req, res) => {
    const data = {
        ...req.body,
        offerCode: req.body.offerCode.toUpperCase(),
        status: 'active'
    };
    if (req.file) data.image = `/uploads/${req.file.filename}`;
    await Offer.create(data);
    res.redirect('/dashboard/pages/offers');
});

/* ================= BOOK WITH OFFER (🔥 MAIN FIX) ================= */
router.get('/book-with-offer/:offerCode', async (req, res) => {
    console.log("🔥 BOOK WITH OFFER HIT:", req.params.offerCode);

    const offer = await Offer.findOne({
        offerCode: req.params.offerCode,
        status: 'active'
    });

    if (!offer) {
        console.log("❌ OFFER NOT FOUND");
        return res.redirect('/');
    }

    const rooms = await Room.find({ status: 'available' });

    res.render('book-with-offer', {
        title: 'Book With Offer',
        offer,
        rooms
    });
});

router.post('/book-with-offer', async (req, res) => {
    let price = Number(req.body.pricePerNight);

    if (req.body.offerType === 'percentage') {
        price -= (price * req.body.discountValue / 100);
    } else if (req.body.offerType === 'fixed') {
        price -= req.body.discountValue;
    }

    if (price < 0) price = 0;

    await Booking.create({
        roomType: req.body.roomType,
        price,
        originalPrice: req.body.pricePerNight,
        offerCode: req.body.offerCode,
        checkIn: req.body.checkIn,
        checkOut: req.body.checkOut,
        guestName: req.body.guestName
    });

    await Offer.updateOne(
        { offerCode: req.body.offerCode },
        { $inc: { bookingsCount: 1 } }
    );

    res.redirect('/bookings');
});

/* ================= TEST ROUTE ================= */
router.get('/check', (req, res) => {
    res.send('✅ ROUTER WORKING');
});


//=================Dashboard pages ================= */
//================= VIEW REGISTRATIONS ================= */
router.get('/dashboard/pages/viewregistration', isLoggedIn, async (req, res) => {
    try {
        const regdata = await Register.find().sort({ createdAt: -1 });

        res.render('dashboard/pages/viewregistration', {
            title: 'View Registration - Luxury Palace Hotel',
            currentPage: 'viewregistration',
            regdata
        });

    } catch (err) {
        console.error(err);
        res.render('dashboard/pages/viewregistration', {
            title: 'View Registration - Luxury Palace Hotel',
            currentPage: 'viewregistration',
            regdata: []
        });
    }
});


//=================  OFFERS ================= */
router.get('/dashboard/pages/offers', isLoggedIn, async (req, res) => {
    try {
        const offers = await Offer.find().sort({ createdAt: -1 });

        res.render('dashboard/pages/offers', {
            title: 'Offers Management',
            currentPage: 'offers',
            offers,
            success: req.query.success || null,
            error: req.query.error || null
        });

    } catch (err) {
        console.error(err);
        res.render('dashboard/pages/offers', {
            title: 'Offers Management',
            currentPage: 'offers',
            offers: [],
            success: null,
            error: 'load_failed'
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
            rooms
        });
    } catch (err) {
        console.error(err);
        res.render('dashboard/pages/roommanagement', {
            rooms: []
        });
    }
});

// ================= CREATE ROOM =================
router.post(
    '/dashboard/rooms/create',
    isLoggedIn,
    upload.single('image'),
    async (req, res) => {
        try {
            const {
                roomNumber,
                roomType,
                pricePerNight,
                capacity,
                status,
                description
            } = req.body;

            // ✅ SAFETY CHECK
            if (!roomNumber || !roomType || !pricePerNight || !capacity) {
                console.error('ROOM CREATE ERROR: Missing fields');
                return res.redirect('/dashboard/pages/roommanagement');
            }

            const roomData = {
                roomNumber: roomNumber.trim(),
                roomType: roomType.trim(),
                pricePerNight: Number(pricePerNight),
                capacity: Number(capacity),
                status: status || 'available',
                description
            };

            // ✅ IMAGE
            if (req.file) {
                roomData.image = `/uploads/${req.file.filename}`;
            }

            // ✅ FINAL CHECK (NO NaN)
            if (
                isNaN(roomData.pricePerNight) ||
                isNaN(roomData.capacity)
            ) {
                console.error('ROOM CREATE ERROR: Invalid number values');
                return res.redirect('/dashboard/pages/roommanagement');
            }

            await Room.create(roomData);

            console.log('✅ ROOM CREATED SUCCESSFULLY');
            res.redirect('/dashboard/pages/roommanagement');

        } catch (err) {
            console.error('ROOM CREATE ERROR:', err);
            res.redirect('/dashboard/pages/roommanagement');
        }
    }
);


module.exports = router;
