const mongoose = require('mongoose');
const schema = new mongoose.Schema({
    viewer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    profile: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    viewedAt: { type: Date, required: true }
});
schema.index({ profile: 1, viewer: 1 }, { unique: true });
schema.index({ profile: 1, viewedAt: -1 });
module.exports = mongoose.model('ProfileVisit', schema);
