const { randomBytes, createHmac, timingSafeEqual } = require('node:crypto');
const mongoose = require('mongoose');

const sessionLifetime = 30 * 24 * 60 * 60 * 1000;
const renewWithin = 7 * 24 * 60 * 60 * 1000;
const configuredSecret = process.env.ACCOUNT_SESSION_SECRET?.trim();
let secretPromise;

async function getSecret() {
    if (configuredSecret) return configuredSecret;
    // Persist the generated key so deploys and multiple instances share it.
    secretPromise ??= (async () => {
        const config = mongoose.connection.collection('velvii_internal_config');
        await config.updateOne({ _id: 'account-session-signing-key' }, {
            $setOnInsert: { secret: randomBytes(32).toString('hex') },
        }, { upsert: true }).catch(error => {
            if (error.code !== 11000) throw error;
        });
        const record = await config.findOne({ _id: 'account-session-signing-key' });
        if (!record?.secret) throw new Error('Account session signing key unavailable');
        return record.secret;
    })().catch(error => {
        secretPromise = undefined;
        throw error;
    });
    return secretPromise;
}

const sign = (value, secret) => createHmac('sha256', secret).update(value).digest('hex');

exports.withAccountSession = async (user, session) => {
    if (session && session.expiresAt - Date.now() > renewWithin) {
        return { ...user.toJSON(), accountSession: session.token };
    }
    const value = `${user.id}.${Date.now() + sessionLifetime}`;
    return { ...user.toJSON(), accountSession: `${value}.${sign(value, await getSecret())}` };
};

function invalidSession(res) {
    return res.status(401).json({ code: 'ACCOUNT_SESSION_INVALID', error: 'Sign in again to continue.' });
}

exports.requireAccountSession = async (req, res, next) => {
    const token = req.get('Authorization')?.match(/^Bearer ([a-f\d]{24})\.(\d+)\.([a-f\d]{64})$/i);
    const expiresAt = Number(token?.[2]);
    if (!token || !Number.isSafeInteger(expiresAt) || expiresAt <= Date.now()) return invalidSession(res);
    try {
        const signature = sign(`${token[1]}.${token[2]}`, await getSecret());
        if (!timingSafeEqual(Buffer.from(token[3], 'hex'), Buffer.from(signature, 'hex'))) return invalidSession(res);
    } catch (error) {
        console.error('Account session validation unavailable', error.name);
        return res.status(503).json({ error: 'Velvii is reconnecting. Please try again shortly.' });
    }
    req.accountId = token[1];
    req.accountSession = { token: token[0].slice('Bearer '.length), expiresAt };
    next();
};
