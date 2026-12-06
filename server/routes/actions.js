const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const Like = require('../models/Like');
const SwipeAction = require('../models/SwipeAction');
const Match = require('../models/Match');
const Notification = require('../models/Notification');
const User = require('../models/User');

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
        const newSwipe = new SwipeAction({ userId, targetUserId, action });
        await newSwipe.save();

        // Increment swipe count for user
        await User.updateOne({ _id: userId }, { $inc: { swipeCount: 1 } });

        res.json(newSwipe);
    } catch (error) {
        res.status(500).json({ error: 'Error recording swipe' });
    }
});

// Undo Last Swipe
router.post('/undo', async (req, res) => {
    try {
        const { userId } = req.body;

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
            await Like.findOneAndDelete({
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

// Record a Like (and check for Match)
router.post('/like', async (req, res) => {
    try {
        const { fromUserId, toUserId, type } = req.body;

        const newLike = new Like({ fromUserId, toUserId, type });
        await newLike.save();

        // Check for Mutual Like
        let mutualLike = await Like.findOne({
            fromUserId: toUserId,
            toUserId: fromUserId
        });

        // AI AUTO-MATCH RULE: If target is AI, force a mutual like
        // Check by _id (standard) or id (custom) - SAFELY
        let targetUser = null;
        if (mongoose.Types.ObjectId.isValid(toUserId)) {
            targetUser = await User.findOne({ _id: toUserId });
        }
        if (!targetUser) {
            // Only try custom 'id' lookup if not found by _id
            // Note: Schema doesn't define 'id' so this might rely on loose schema or legacy data
            try {
                targetUser = await User.findOne({ id: toUserId });
            } catch (e) { /* ignore */ }
        }
        if (targetUser && targetUser.isAI) {
            const aiLike = new Like({
                fromUserId: toUserId,
                toUserId: fromUserId,
                type: 'like'
            });
            await aiLike.save();
            mutualLike = aiLike;
        }

        let match = null;

        if (mutualLike) {
            // Check if match already exists to prevent duplicates
            const existingMatch = await Match.findOne({
                $or: [
                    { user1Id: fromUserId, user2Id: toUserId },
                    { user1Id: toUserId, user2Id: fromUserId }
                ]
            });

            if (existingMatch) {
                // Return existing match
                return res.json({ like: newLike, match: existingMatch });
            }

            // Create Match
            const matchId = `match_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
            match = new Match({
                id: matchId, // Explicitly set ID for consistency
                user1Id: fromUserId, // Real User
                user2Id: toUserId,   // Target (AI or Real)
                unreadCount1: 0,
                unreadCount2: 0,
                createdAt: new Date()
            });

            // NOTE: AI users no longer send auto-greeting on match.
            // They will only respond when the user messages them first.
            // This makes the experience more realistic.

            await match.save();

            // Create Notifications
            const notif1 = new Notification({
                userId: fromUserId,
                type: 'match',
                title: 'It\'s a Match! 💖',
                message: `You matched with ${targetUser ? targetUser.fullName : 'someone'}!`,
                isRead: false
            });

            // Only send notification to real user (not AI)
            const notifPromises = [notif1.save()];

            if (targetUser && !targetUser.isAI) {
                const notif2 = new Notification({
                    userId: toUserId,
                    type: 'match',
                    title: 'New Match!',
                    message: 'You have a new match!',
                    isRead: false
                });
                notifPromises.push(notif2.save());
            }

            await Promise.all(notifPromises);
        }

        res.json({ like: newLike, match });
    } catch (error) {
        console.error("Like Error", error);
        res.status(500).json({ error: 'Error recording like' });
    }
});

// Get Likes for a user (People who liked them)
const { requireAccountSession } = require('../utils/accountSession');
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
