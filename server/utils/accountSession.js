const { randomBytes, createHmac, timingSafeEqual } = require('node:crypto');
const secret = process.env.ACCOUNT_SESSION_SECRET || randomBytes(32);
const sign = value => createHmac('sha256', secret).update(value).digest('hex');

exports.withAccountSession = user => {
    const value = `${user.id}.${Date.now() + 7 * 24 * 60 * 60 * 1000}`;
    return { ...user.toJSON(), accountSession: `${value}.${sign(value)}` };
};

exports.requireAccountSession = (req, res, next) => {
    const token = req.get('Authorization')?.match(/^Bearer ([a-f\d]{24})\.(\d+)\.([a-f\d]{64})$/i);
    if (!token || Number(token[2]) <= Date.now() ||
        !timingSafeEqual(Buffer.from(token[3], 'hex'), Buffer.from(sign(`${token[1]}.${token[2]}`), 'hex'))) {
        return res.status(401).json({ error: 'Sign in again to continue.' });
    }
    req.accountId = token[1];
    next();
};
