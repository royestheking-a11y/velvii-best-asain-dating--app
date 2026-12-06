const { getAdultAge } = require('../utils/age');
const { randomBytes } = require('node:crypto');
const { withAccountSession, requireAccountSession } = require('../utils/accountSession');
const { passwordMatches } = require('../utils/passwords');
const express = require('express');
const router = express.Router();
const User = require('../models/User');

const { cloudinary } = require('../config/cloudinary');
const { OAuth2Client } = require('google-auth-library');
const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

router.get('/session', requireAccountSession, async (req, res) => {
    try {
        const user = await User.findById(req.accountId).select('-password -googleSubject');
        if (!user) return res.status(401).json({ code: 'ACCOUNT_SESSION_INVALID', error: 'Sign in again to continue.' });
        res.set('Cache-Control', 'no-store').json(await withAccountSession(user, req.accountSession));
    } catch (error) {
        console.error('Account session refresh unavailable', error.name);
        res.status(503).json({ error: 'Velvii is reconnecting. Please try again shortly.' });
    }
});

// Google Identity Services returns a signed ID token.
router.post('/google', async (req, res) => {
    const audience = process.env.GOOGLE_CLIENT_ID?.trim();
    if (!audience) return res.status(503).json({ error: 'Google sign-in is not configured on the server.' });
    const { credential } = req.body;
    if (typeof credential !== 'string' || !credential) {
        return res.status(400).json({ error: 'A Google sign-in credential is required.' });
    }

    let identity;
    try {
        const ticket = await client.verifyIdToken({ idToken: credential, audience });
        identity = ticket.getPayload();
    } catch (error) {
        const providerStatus = error.response?.status;
        if (error.code || providerStatus >= 500) {
            return res.status(503).json({ error: 'Google sign-in is temporarily unavailable.' });
        }
        return res.status(401).json({ error: 'Google could not verify this sign-in. Please try again.' });
    }

    if (!identity?.email || !identity.sub || identity.email_verified !== true) {
        return res.status(401).json({ error: 'Sign in with a Google account that has a verified email.' });
    }

    const email = identity.email.toLowerCase();
    try {
        let user = await User.findOne({ googleSubject: identity.sub });
        if (!user) {
            user = await User.findOne({ email });
            if (user) {
                const authoritativeEmail = email.endsWith('@gmail.com') || Boolean(identity.hd);
                const legacyGoogleAccount = user.password === identity.sub;
                if (user.googleSubject || (!authoritativeEmail && !legacyGoogleAccount)) {
                    return res.status(409).json({ error: 'This email already has a Velvii account. Sign in with your password.' });
                }
                user.googleSubject = identity.sub;
                if (legacyGoogleAccount) user.password = randomBytes(32).toString('hex');
            } else {
                const profile = req.body.profile;
                if (!profile) return res.json({ needsProfile: true });
                const { dateOfBirth, gender, interestedIn, location } = profile;
                const age = getAdultAge(dateOfBirth);
                if (age === null) return res.status(400).json({ error: 'Enter a valid birthday. You must be 18 or older.' });
                const coords = location?.coordinates;
                if (!['male', 'female', 'other'].includes(gender) || !['men', 'women', 'everyone'].includes(interestedIn) ||
                    typeof location?.city !== 'string' || !location.city.trim() || typeof location?.country !== 'string' ||
                    !location.country.trim() || !Number.isFinite(coords?.lat) || !Number.isFinite(coords?.lng) ||
                    Math.abs(coords.lat) > 90 || Math.abs(coords.lng) > 180) {
                    return res.status(400).json({ error: 'Complete your discovery preferences and location.' });
                }
                user = new User({
                    email,
                    googleSubject: identity.sub,
                    username: email.split('@')[0].substring(0, 10) + randomBytes(5).toString('hex'),
                    fullName: identity.name || email.split('@')[0],
                    password: randomBytes(32).toString('hex'),
                    photos: identity.picture ? [identity.picture] : [],
                    isProfileComplete: true,
                    dateOfBirth, age, gender, interestedIn, location,
                });
            }
        }

        user.lastActive = new Date();
        user.isOnline = true;
        await user.save();
        res.json(await withAccountSession(user));
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ error: 'The account changed during sign-in. Please try again.' });
        }
        console.error('Google account sign-in failed', { name: error.name, code: error.code });
        res.status(503).json({ error: 'Google was verified, but Velvii could not access your account. Please try again.' });
    }
});

// Signup
router.post('/signup', async (req, res) => {
    try {
        const { email, username, photos } = req.body;
        const age = getAdultAge(req.body.dateOfBirth);
        if (age === null) return res.status(400).json({ error: 'Enter a valid birthday. You must be 18 or older.' });

        // Check existing
        const existingUser = await User.findOne({
            $or: [{ email: email.toLowerCase() }, { username: username.toLowerCase() }]
        });

        if (existingUser) {
            if (existingUser.email === email.toLowerCase()) {
                return res.status(400).json({ error: 'Email already exists' });
            }
            return res.status(400).json({ error: 'Username already taken' });
        }

        // Process Photos: Upload Base64 to Cloudinary
        let processedPhotos = [];
        if (photos && Array.isArray(photos)) {
            try {
                const uploadPromises = photos.map(async (photo) => {
                    if (photo.startsWith('data:image')) {
                        // It's a base64 string, upload to Cloudinary
                        const result = await cloudinary.uploader.upload(photo, {
                            folder: 'velvii/users',
                            resource_type: 'image'
                        });
                        return result.secure_url;
                    }
                    return photo; // Already a URL (e.g. default)
                });
                processedPhotos = await Promise.all(uploadPromises);
            } catch (uploadError) {
                console.error("Cloudinary Upload Error:", uploadError);
                // Fallback: Proceed with original photos but warn? 
                // Or fail? Failing is safer to prevent broken profiles.
                return res.status(500).json({ error: 'Failed to upload profile photos' });
            }
        }

        const { googleSubject, isAdmin, isPremium, premiumUntil, isVerified, ...profile } = req.body;
        const userData = {
            ...profile,
            age,
            photos: processedPhotos.length > 0 ? processedPhotos : req.body.photos
        };

        const newUser = new User(userData);
        await newUser.save();

        res.status(201).json(await withAccountSession(newUser));
    } catch (error) {
        console.error("Signup Error:", error);
        res.status(500).json({ error: 'Server error during signup' });
    }
});

// Login
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        if (typeof email !== 'string' || typeof password !== 'string') {
            return res.status(400).json({ error: 'Enter an email and password.' });
        }

        const user = await User.findOne({ email: email.toLowerCase() });

        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        // Simple password check (In production, use bcrypt!)
        // For migration, we assume plaintext passwords as per original seed data
        if (!await passwordMatches(password, user.password)) {
            return res.status(401).json({ error: 'Invalid password' });
        }

        // Update last active
        user.lastActive = new Date();
        user.isOnline = true;
        await user.save();

        res.json(await withAccountSession(user));
    } catch (error) {
        console.error("Login Error:", error);
        res.status(500).json({ error: 'Server error during login' });
    }
});

module.exports = router;
