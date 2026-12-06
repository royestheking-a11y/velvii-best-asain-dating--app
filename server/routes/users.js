const { getAdultAge } = require('../utils/age');
const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Like = require('../models/Like');
const Match = require('../models/Match');
const SwipeAction = require('../models/SwipeAction');
const { upload } = require('../config/cloudinary');

const ProfileVisit = require('../models/ProfileVisit');
const Subscription = require('../models/Subscription');
const { requireAccountSession } = require('../utils/accountSession');
const { passwordMatches, hashPassword } = require('../utils/passwords');

router.post('/profile-visits/:id', requireAccountSession, async (req, res, next) => {
    try {
        const viewer = req.accountId;
        const profile = req.params.id;
        if (!/^[a-f\d]{24}$/i.test(profile)) return res.sendStatus(400);
        if (viewer === profile) return res.sendStatus(204);
        if (!await User.exists({ _id: profile, isProfileComplete: true })) return res.sendStatus(404);
        await ProfileVisit.updateOne({ viewer, profile }, { $max: { viewedAt: new Date() } }, { upsert: true });
        res.sendStatus(204);
    } catch (error) {
        if (error.code === 11000) return res.sendStatus(204);
        next(error);
    }
});

router.get('/me/profile-visits', requireAccountSession, async (req, res, next) => {
    try {
        const account = await User.findById(req.accountId).select('isPremium premiumUntil');
        if (!account) return res.sendStatus(404);
        const query = { profile: req.accountId, viewedAt: { $gte: new Date(Date.now() - 7 * 86400000) } };
        const count = await ProfileVisit.countDocuments(query);
        const vip = account.isPremium && (!account.premiumUntil || account.premiumUntil > new Date());
        const recentVisits = ProfileVisit.find(query).sort({ viewedAt: -1 }).limit(50);
        if (vip) recentVisits.populate('viewer');
        const visits = await recentVisits.lean();
        res.json({ count, visits: visits.map(visit => ({
            timestamp: visit.viewedAt,
            user: vip && visit.viewer ? {
                id: String(visit.viewer._id), fullName: visit.viewer.fullName,
                photos: visit.viewer.photos?.slice(0, 1), location: { city: visit.viewer.location?.city },
                age: visit.viewer.settings?.privacy?.hideAge ? undefined : visit.viewer.age
            } : undefined
        })) });
    } catch (error) { next(error); }
});

router.get('/me/subscription', requireAccountSession, async (req, res, next) => {
    try {
        const account = await User.findById(req.accountId).select('isPremium premiumUntil');
        if (!account) return res.sendStatus(404);
        const subscription = await Subscription.findOne({ userId: req.accountId, status: 'active', endDate: { $gt: new Date() } }).sort({ endDate: -1 });
        res.json({ active: Boolean(account.isPremium && (!account.premiumUntil || account.premiumUntil > new Date())), subscription });
    } catch (error) { next(error); }
});

router.put('/me/password', requireAccountSession, async (req, res, next) => {
    try {
        const { currentPassword, newPassword } = req.body;
        if (typeof newPassword !== 'string' || newPassword.length < 8 || newPassword.length > 128) {
            return res.status(400).json({ error: 'Choose a password between 8 and 128 characters.' });
        }
        const account = await User.findById(req.accountId);
        if (!account || !await passwordMatches(currentPassword, account.password)) {
            return res.status(403).json({ error: 'Current password is incorrect.' });
        }
        const passwordLastChanged = new Date();
        const result = await User.updateOne({ _id: account.id, password: account.password },
            { $set: { password: await hashPassword(newPassword), passwordLastChanged } });
        if (!result.matchedCount) return res.status(409).json({ error: 'Password changed. Sign in and try again.' });
        res.json({ passwordLastChanged });
    } catch (error) { next(error); }
});

router.get('/me/discovery', requireAccountSession, async (req, res, next) => {
    try {
        const accountId = req.accountId;
        const onlyUnseen = req.query.unseen === 'true';
        const [senders, swipedIds, existingMatches] = await Promise.all([
            Like.distinct('fromUserId', { toUserId: accountId }),
            onlyUnseen ? SwipeAction.distinct('targetUserId', { userId: accountId }) : [],
            onlyUnseen ? Match.find({ $or: [{ user1Id: accountId }, { user2Id: accountId }] })
                .select('user1Id user2Id -_id').lean() : [],
        ]);
        const excluded = [accountId, ...swipedIds, ...existingMatches.map(match =>
            match.user1Id === accountId ? match.user2Id : match.user1Id
        )];
        const isObjectId = id => typeof id === 'string' && /^[a-f\d]{24}$/i.test(id);
        const users = await User.find({
            _id: { $nin: excluded.filter(isObjectId) }, isProfileComplete: true,
            $or: [{ 'settings.privacy.onlyShowToLiked': { $ne: true } }, { _id: { $in: senders.filter(isObjectId) } }]
        }).select('-password -googleSubject').limit(200);
        const profiles = users.map(user => {
            const profile = user.toJSON();
            if (profile.settings?.privacy?.privatePhotos) profile.photos = profile.photos.slice(0, 1);
            if (profile.settings?.privacy?.showLastActive === false) delete profile.lastActive;
            if (profile.settings?.privacy?.showOnlineStatus === false) profile.isOnline = false;
            return profile;
        });
        res.json(onlyUnseen ? { profiles } : profiles);
    } catch (error) { next(error); }
});

// Get all users (with filtering)
router.get('/', async (req, res) => {
    try {
        const { gender, minAge, maxAge, excludeId } = req.query;
        let query = { isProfileComplete: true };

        if (excludeId) {
            query._id = { $ne: excludeId }; // Don't show self
        }

        if (gender && gender !== 'everyone') {
            query.gender = gender;
        }

        // Age filtering would require converting string DoB to date objects or using the 'age' field if reliable
        // For now, simple return

        // Default limit to avoid loading everything
        const users = await User.find(query).limit(50);
        res.json(users);
    } catch (error) {
        res.status(500).json({ error: 'Error fetching users' });
    }
});

// Get user by ID
router.get('/:id', async (req, res) => {
    try {
        const user = await User.findById(req.params.id);
        if (!user) return res.status(404).json({ error: 'User not found' });
        res.json(user);
    } catch (error) {
        res.status(500).json({ error: 'Error fetching user' });
    }
});

const { deleteFromCloudinary } = require('../utils/cloudinaryHelper');

// ... 

// Update user
router.put('/:id', (req, res, next) => {
    if (!Object.hasOwn(req.body, 'dateOfBirth') && !Object.hasOwn(req.body, 'isProfileComplete')) return next();
    requireAccountSession(req, res, () => req.accountId === req.params.id ? next() : res.sendStatus(403));
}, async (req, res) => {
    try {
        if (['password', 'passwordLastChanged', 'googleSubject'].some(key => Object.hasOwn(req.body, key))) {
            return res.status(400).json({ error: 'Use Account & Security to change your password.' });
        }
        if (Object.hasOwn(req.body, 'isProfileComplete') && typeof req.body.isProfileComplete !== 'boolean') {
            return res.status(400).json({ error: 'Profile completion must be a boolean.' });
        }
        if (Object.hasOwn(req.body, 'dateOfBirth') || req.body.isProfileComplete === true) {
            const age = getAdultAge(req.body.dateOfBirth);
            if (age === null) return res.status(400).json({ error: 'Enter a valid birthday. You must be 18 or older.' });
            req.body.age = age;
        }
        // CLEANUP: Check for removed photos
        if (req.body.photos) {
            const oldUser = await User.findById(req.params.id);
            if (oldUser && oldUser.photos) {
                const newPhotos = req.body.photos;
                // Find photos that were in oldUser but NOT in newPhotos
                const removedPhotos = oldUser.photos.filter(p => !newPhotos.includes(p));

                if (removedPhotos.length > 0) {
                    console.log(`[USER_UPDATE] Detecting ${removedPhotos.length} removed photos. Cleaning up...`);
                    removedPhotos.forEach(url => {
                        deleteFromCloudinary(url).catch(e => console.error("Cloudinary cleanup error:", e));
                    });
                }
            }
        }

        const updatedUser = await User.findByIdAndUpdate(
            req.params.id,
            { $set: req.body },
            { new: true }
        );
        res.json(updatedUser);
    } catch (error) {
        res.status(500).json({ error: 'Error updating user' });
    }
});

// Upload Photo (Cloudinary)
router.post('/:id/upload-photo', upload.single('photo'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No file uploaded' });
        }

        const startPhotoUrl = req.file.path; // Cloudinary URL

        // Update user photos
        const user = await User.findById(req.params.id);
        if (!user) return res.status(404).json({ error: 'User not found' });

        user.photos.push(startPhotoUrl);
        await user.save();

        res.json({ url: startPhotoUrl, user });
    } catch (error) {
        console.error("Upload Error:", error);
        res.status(500).json({ error: 'Error uploading photo' });
    }
});

const VerificationRequest = require('../models/VerificationRequest');

// ... existing code ...

// Submit Verification Request
router.post('/verify', requireAccountSession, async (req, res) => {
    try {
        const { userId, selfieUrl, photos } = req.body;
        if (req.accountId !== userId) return res.sendStatus(403);
        const photoArray = photos || (selfieUrl ? [selfieUrl] : []);
        if (!Array.isArray(photoArray) || !photoArray.length || !photoArray.every(photo => {
            const url = typeof photo === 'string' ? URL.parse(photo) : null;
            return url?.protocol === 'https:' && url.hostname === 'res.cloudinary.com' &&
                url.pathname.startsWith(`/${process.env.CLOUDINARY_CLOUD_NAME}/image/upload/`);
        })) return res.status(400).json({ error: 'Upload a selfie before submitting verification.' });

        // Check if pending request already exists
        const existingRequest = await VerificationRequest.findOne({ userId, status: 'pending' });
        if (existingRequest) {
            return res.status(400).json({ error: 'Verification request already pending' });
        }

        // Handle selfieUrl vs photos array (schema expects photos array usually, based on recent admin usage)
        // Checking model: photos: [{ type: String, required: true }]
        // Frontend sends selfieUrl.

        const request = await VerificationRequest.create({
            userId,
            photos: photoArray,
            status: 'pending'
        });

        res.json({ status: request.status });
    } catch (error) {
        console.error("Verification Submission Error:", error);
        res.status(500).json({ error: 'Failed to submit verification request' });
    }
});

// Check Verification Status
router.get('/:id/verification', requireAccountSession, async (req, res) => {
    try {
        if (req.accountId !== req.params.id) return res.sendStatus(403);
        const request = await VerificationRequest.findOne({ userId: req.params.id }).sort({ createdAt: -1 });
        res.json(request ? { status: request.status, rejectionReason: request.rejectionReason } : null);
    } catch (error) {
        res.status(500).json({ error: 'Error checking verification status' });
    }
});

// Create Subscription
router.post('/subscribe', async (req, res) => {
    try {
        const { userId, plan, price, duration } = req.body; // duration: 'weekly', 'monthly', 'yearly'

        let daysToAdd = 30;
        if (duration === 'weekly') daysToAdd = 7;
        if (duration === 'yearly') daysToAdd = 365;

        const endDate = new Date();
        endDate.setDate(endDate.getDate() + daysToAdd);

        // 1. Create Subscription Record
        const Subscription = require('../models/Subscription');
        const subscription = await Subscription.create({
            userId,
            plan: duration, // mapping duration to plan field
            price,
            startDate: new Date(),
            endDate: endDate,
            status: 'active'
        });

        // 2. Update User
        const user = await User.findByIdAndUpdate(userId, {
            isPremium: true,
            premiumUntil: endDate,
            $inc: {
                diamonds: 10,
                superLikesRemaining: 10,
                boostsRemaining: 5
            }
        }, { new: true });

        res.json({ subscription, user });
    } catch (error) {
        console.error("Subscription Error:", error);
        res.status(500).json({ error: 'Error processing subscription' });
    }
});
// Accept Call Permission Bidirectionally
router.post('/call-permission/accept', async (req, res) => {
    try {
        const { userId, targetUserId } = req.body;

        // Add each other to callPermissions array
        await Promise.all([
            User.findByIdAndUpdate(userId, { $addToSet: { callPermissions: targetUserId } }),
            User.findByIdAndUpdate(targetUserId, { $addToSet: { callPermissions: userId } })
        ]);

        res.json({ success: true, message: 'Bidirectional call permission established' });
    } catch (error) {
        console.error("Call Permission Error:", error);
        res.status(500).json({ error: 'Failed to update call permissions' });
    }
});

module.exports = router;
