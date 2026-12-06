function getAdultAge(value, today = new Date()) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
    const birthday = new Date(value + 'T00:00:00Z');
    if (!Number.isFinite(birthday.getTime()) || birthday.toISOString().slice(0, 10) !== value) return null;
    let age = today.getUTCFullYear() - birthday.getUTCFullYear();
    if (today.toISOString().slice(5, 10) < value.slice(5, 10)) age--;
    return age >= 18 ? age : null;
}
module.exports = { getAdultAge };
