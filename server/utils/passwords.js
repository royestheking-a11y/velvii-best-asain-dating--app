const { randomBytes, scrypt, timingSafeEqual } = require('node:crypto');
const derive = require('node:util').promisify(scrypt);

exports.hashPassword = async password => {
    const salt = randomBytes(16).toString('hex');
    const key = await derive(password, salt, 64);
    return `scrypt:${salt}:${key.toString('hex')}`;
};

exports.passwordMatches = async (password, stored) => {
    if (typeof password !== 'string' || typeof stored !== 'string') return false;
    const encoded = stored.match(/^scrypt:([a-f\d]{32}):([a-f\d]{128})$/);
    if (!encoded) return password === stored;
    const key = await derive(password, encoded[1], 64);
    return timingSafeEqual(key, Buffer.from(encoded[2], 'hex'));
};
