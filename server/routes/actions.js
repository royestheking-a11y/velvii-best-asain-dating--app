const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const Like = require('../models/Like');
const SwipeAction = require('../models/SwipeAction');
const Match = require('../models/Match');
const Notification = require('../models/Notification');
const User = require('../models/User');
const { requireAccountSession } = require('../utils/accountSession');

const Report = require('../models/Report');
const Feedback = require('../models/Feedback');

// Create Feedback
router.post('/feedback', async (req, res) => {
    try {
        const { userId, type, message, rating } = req.body;

        // Map frontend 'type' to backend 'category' if needed, or just store as is.
        // Schema says 'category' enum: ['bug', 'feature', 'billing', 'other']. 
        // Frontend sends: 'suggestion', 'bug', 'content', 'other'.
        // Mapping: 'suggestion' -> 'feature', 'content' -> 'other' (or update schema).
        // Let's stick to schema enum for safety or update schema. 
        // Implementation Plan said "mapped to category".

        let category = 'other';
        if (type === 'bug') category = 'bug';
        if (type === 'suggestion') category = 'feature';

        const newFeedback = new Feedback({
            userId,
            category,
            message,
            rating,
            status: 'new'
        });

        await newFeedback.save();
        res.status(201).json(newFeedback);
    } catch (error) {
        console.error("Feedback Error", error);
        res.status(500).json({ error: 'Error submitting feedback' });
    }
});

// Create a Report (User reporting another user)
router.post('/report', async (req, res) => {
    try {
        const { reporterId, reportedUserId, reason, details } = req.body;

        const newReport = new Report({
            reporterId,
            reportedUserId,
            reason,
            details,
            status: 'pending'
        });

        await newReport.save();
        res.status(201).json(newReport);
    } catch (error) {
        console.error("Report Error", error);
        res.status(500).json({ error: 'Error submitting report' });
    }
});

// Record a Swipe Action (Analytics/History)
router.post('/swipe', async (req, res) => {
    try {
        const { userId, targetUserId, action } = req.body;
        const newSwipe = new SwipeAction({ userId, targetUserId, action: action === 'nope' ? 'dislike' : action });
        await newSwipe.save();

        // Increment swipe count for user
        await User.updateOne({ _id: userId }, { $inc: { swipeCount: 1 } });

        res.json(newSwipe);
    } catch (error) {
        res.status(500).json({ error: 'Error recording swipe' });
    }
});

// Undo Last Swipe
router.post('/undo', requireAccountSession, async (req, res) => {
    try {
        const userId = req.accountId;

        // 1. Find the last swipe action for this user
        const lastSwipe = await SwipeAction.findOne({ userId }).sort({ createdAt: -1 });

        if (!lastSwipe) {
            return res.status(404).json({ error: 'No swipe history to undo' });
        }

        // 2. Delete the swipe action
        await SwipeAction.findByIdAndDelete(lastSwipe._id);

        // 3. Decrement swipe count
        await User.updateOne({ _id: userId }, { $inc: { swipeCount: -1 } });

        // 4. If it was a LIKE or SUPERLIKE, we must also remove the Like entry
        if (lastSwipe.action === 'like' || lastSwipe.action === 'superlike') {
            await Like.deleteMany({
                fromUserId: userId,
                toUserId: lastSwipe.targetUserId
            });
            // Note: If a match was created, we are NOT deleting it here for safety/complexity.
            // In a full implementation, we should check for Match and remove it too.
            // For now, we just un-like.
        }

        res.json({ success: true, undoType: lastSwipe.action });
    } catch (error) {
        console.error("Undo Error", error);
        res.status(500).json({ error: 'Error undoing action' });
    }
});

// Store outgoing likes and reuse the same match when a request is retried.
async function recordLike(fromUserId, toUserId, type, targetUser) {
    const like = await Like.findOneAndUpdate({ fromUserId, toUserId }, { $set: { type } }, { upsert: true, new: true });
    const mutualLike = await Like.exists({ fromUserId: toUserId, toUserId: fromUserId });
    if (!mutualLike && !targetUser?.isAI) return { like, match: null, newMatch: false };
    if (targetUser?.isAI && !mutualLike) {
        await Like.updateOne({ fromUserId: toUserId, toUserId: fromUserId },
            { $setOnInsert: { type: 'like' } }, { upsert: true });
    }

    const pair = [fromUserId, toUserId].sort();
    const existingMatch = await Match.findOne({ $or: [
        { user1Id: fromUserId, user2Id: toUserId }, { user1Id: toUserId, user2Id: fromUserId },
    ] });
    if (existingMatch) return { like, match: existingMatch, newMatch: false };

    const matchId = `match_${pair.join('_')}`;
    const result = await Match.findOneAndUpdate({ id: matchId }, {
        $setOnInsert: { user1Id: pair[0], user2Id: pair[1] },
    }, { upsert: true, new: true, includeResultMetadata: true }).catch(async error => {
        if (error.code !== 11000) throw error;
        return { value: await Match.findOne({ id: matchId }), lastErrorObject: { updatedExisting: true } };
    });
    const newMatch = !result.lastErrorObject.updatedExisting;
    if (newMatch) {
        const notifications = [{
            userId: fromUserId, type: 'match', title: "It's a Match!",
            message: `You matched with ${targetUser?.fullName || 'someone'}!`,
        }];
        if (targetUser && !targetUser.isAI) notifications.push({
            userId: toUserId, type: 'match', title: 'New Match!', message: 'You have a new match!',
        });
        void Notification.insertMany(notifications).catch(error => console.error('Match notification failed', error.name));
    }
    return { like, match: result.value, newMatch };
}

router.post('/like', async (req, res, next) => {
    try {
        const { fromUserId, toUserId, type } = req.body;
        const targetUser = mongoose.isValidObjectId(toUserId)
            ? await User.findById(toUserId).select('isAI fullName') : null;
        res.json(await recordLike(fromUserId, toUserId, type, targetUser));
    } catch (error) { next(error); }
});

router.post('/me/swipe', requireAccountSession, async (req, res, next) => {
    try {
        const userId = req.accountId;
        const { targetUserId, action, operationId } = req.body;
        if (typeof targetUserId !== 'string' || !/^[a-f\d]{24}$/i.test(targetUserId)
            || targetUserId.toLowerCase() === userId || !['like', 'dislike', 'superlike'].includes(action)
            || typeof operationId !== 'string' || !/^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(operationId)) {
            return res.status(400).json({ error: 'Invalid swipe.' });
        }
        const [target, membership] = await Promise.all([
            User.findById(targetUserId).select('isAI fullName'),
            action === 'superlike' ? User.findById(userId).select('isPremium premiumUntil') : null,
        ]);
        if (!target) return res.status(404).json({ error: 'This profile is no longer available.' });
        if (action === 'superlike' && (!membership?.isPremium || (membership.premiumUntil && membership.premiumUntil <= new Date()))) {
            return res.status(403).json({ error: 'Super Likes require active VIP membership.' });
        }

        const result = action === 'dislike' ? { match: null, newMatch: false }
            : await recordLike(userId, target.id, action, target);
        const history = await SwipeAction.updateOne({ _id: operationId.replace(/-/g, '').slice(0, 24), userId }, {
            $setOnInsert: { userId, targetUserId: target.id, action, createdAt: new Date(), updatedAt: new Date() },
        }, { upsert: true, timestamps: false, setDefaultsOnInsert: false });
        if (history.upsertedCount) {
            await User.updateOne({ _id: userId }, { $inc: { swipeCount: 1 } });
        }
        res.json({ match: result.match, newMatch: result.newMatch });
    } catch (error) { next(error); }
});

// Get Likes for a user (People who liked them)
router.delete('/me/likes/:profileId', requireAccountSession, async (req, res, next) => {
    try {
        const fromUserId = req.accountId;
        const toUserId = req.params.profileId;
        if (!mongoose.Types.ObjectId.isValid(toUserId)) return res.sendStatus(400);
        const match = await Match.exists({ $or: [
            { user1Id: fromUserId, user2Id: toUserId }, { user1Id: toUserId, user2Id: fromUserId }
        ] });
        if (match) return res.status(409).json({ error: 'Unmatch from the conversation to remove an existing match.' });
        await Like.deleteMany({ fromUserId, toUserId });
        await SwipeAction.updateMany({ userId: fromUserId, targetUserId: toUserId, action: { $in: ['like', 'superlike'] } }, { $set: { action: 'dislike' } });
        res.sendStatus(204);
    } catch (error) { next(error); }
});

router.get('/likes/:userId', requireAccountSession, async (req, res) => {
    try {
        if (req.accountId !== req.params.userId) return res.sendStatus(403);
        const account = await User.findById(req.accountId).select('isPremium premiumUntil');
        if (!account) return res.sendStatus(404);
        const vip = account.isPremium && (!account.premiumUntil || account.premiumUntil > new Date());
        // Find likes where toUserId is the current user
        const likes = await Like.find({ toUserId: req.params.userId }).sort({ createdAt: -1 });

        // Populate From User Details - SAFE ID Lookup
        const populatedLikes = await Promise.all(likes.map(async (like) => {
            let user = null;
            if (mongoose.Types.ObjectId.isValid(like.fromUserId)) {
                user = await User.findOne({ _id: like.fromUserId });
            }
            if (!user) {
                try { user = await User.findOne({ id: like.fromUserId }); } catch (e) { /* ignore */ }
            }
            // Add isSuperLike flag based on type
            return user ? { user: vip ? user : undefined, createdAt: like.createdAt, action: like.type } : null;
        }));

        res.json(populatedLikes.filter(l => l !== null));
    } catch (error) {
        console.error("Error fetching likes:", error);
        res.status(500).json({ error: 'Error fetching likes' });
    }
});

// Get Swipe History for a user
router.get('/swipes/:userId', async (req, res) => {
    try {
        const swipes = await SwipeAction.find({ userId: req.params.userId }).sort({ createdAt: -1 });

        // Populate Target User Details - SAFE ID Lookup
        const populatedSwipes = await Promise.all(swipes.map(async (swipe) => {
            let user = null;
            if (mongoose.Types.ObjectId.isValid(swipe.targetUserId)) {
                user = await User.findOne({ _id: swipe.targetUserId });
            }
            if (!user) {
                try { user = await User.findOne({ id: swipe.targetUserId }); } catch (e) { /* ignore */ }
            }
            return user ? { ...swipe.toJSON(), user } : null;
        }));

        res.json(populatedSwipes.filter(s => s !== null));
    } catch (error) {
        console.error("Error fetching swipes:", error);
        res.status(500).json({ error: 'Error fetching swipe history' });
    }
});

module.exports = router;
