const express = require('express');
const router = express.Router();
const Match = require('../models/Match');
const User = require('../models/User');
const Message = require('../models/Message');

// Get all matches for a user (Populated with User details and Last Message)
router.get('/:userId', async (req, res) => {
    try {
        const userId = req.params.userId;
        const matches = await Match.find({
            $or: [{ user1Id: userId }, { user2Id: userId }]
        });
        if (!matches.length) return res.json([]);

        const otherId = match => match.user1Id === userId ? match.user2Id : match.user1Id;
        const userIds = [...new Set(matches.map(otherId))].filter(id => /^[a-f\d]{24}$/i.test(id));
        const [users, latestMessages] = await Promise.all([
            User.find({ _id: { $in: userIds } }).select('-password -googleSubject'),
            Message.aggregate([
                { $match: { matchId: { $in: matches.map(match => match.id) } } },
                { $sort: { matchId: 1, createdAt: -1, _id: -1 } },
                { $group: { _id: '$matchId', message: { $first: '$$ROOT' } } },
            ]),
        ]);
        const usersById = new Map(users.map(user => [user.id, user]));
        const messagesByMatch = new Map(latestMessages.map(({ _id, message }) =>
            [_id, Message.hydrate(message)]
        ));
        res.json(matches.flatMap(match => {
            const user = usersById.get(otherId(match).toLowerCase());
            return user ? [{ match, user, lastMessage: messagesByMatch.get(match.id) ?? null }] : [];
        }));
    } catch (error) {
        console.error("Error fetching matches:", error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Get single match by ID
router.get('/single/:matchId', async (req, res) => {
    try {
        const match = await Match.findOne({ id: req.params.matchId }) || await Match.findById(req.params.matchId);
        if (!match) return res.status(404).json({ error: 'Match not found' });
        res.json(match);
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});

// Create a match
router.post('/', async (req, res) => {
    try {
        const { user1Id, user2Id } = req.body;
        const newMatch = new Match({
            id: `match_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            user1Id,
            user2Id,
            createdAt: new Date(),
            unreadCount1: 0,
            unreadCount2: 0
        });
        await newMatch.save();
        res.json(newMatch);
    } catch (error) {
        res.status(500).json({ error: 'Error creating match' });
    }
});

// Update a match (e.g. enable voice call)
router.put('/:id', async (req, res) => {
    try {
        const matchId = req.params.id;
        const updates = req.body;

        // Find by custom ID first, then _id
        const updatedMatch = await Match.findOneAndUpdate(
            { id: matchId },
            { $set: updates },
            { new: true }
        );

        if (!updatedMatch) {
            const fallback = await Match.findByIdAndUpdate(matchId, updates, { new: true });
            if (!fallback) return res.status(404).json({ error: 'Match not found' });
            return res.json(fallback);
        }

        res.json(updatedMatch);
    } catch (error) {
        console.error("Error updating match:", error);
        res.status(500).json({ error: 'Error updating match' });
    }
});

// Delete a match (for blocking/unmatching)
router.delete('/:id', async (req, res) => {
    try {
        const matchId = req.params.id;

        // 1. Delete the match (Try custom ID first, then _id)
        const deletedMatch = await Match.findOneAndDelete({ id: matchId }) || await Match.findByIdAndDelete(matchId);

        if (!deletedMatch) {
            return res.status(404).json({ error: 'Match not found' });
        }

        // 2. Delete associated messages
        await Message.deleteMany({ matchId: deletedMatch.id }); // Use the ID from the deleted match document

        res.json({ message: 'Match and conversation deleted', matchId: deletedMatch.id });
    } catch (error) {
        console.error("Error deleting match:", error);
        res.status(500).json({ error: 'Error deleting match' });
    }
});

module.exports = router;
