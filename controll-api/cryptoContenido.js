const crypto = require('node:crypto');

function obtenerClave(variable = 'CLAVE_CIFRADO') {
    const valor = process.env[variable];
    if (typeof valor !== 'string' || !/^[a-f0-9]{64}$/i.test(valor)) {
        throw new Error('CLAVE_CIFRADO debe contener 32 bytes en hexadecimal.');
    }
    return Buffer.from(valor, 'hex');
}

function cifrar(texto, variable = 'CLAVE_CIFRADO') {
    if (typeof texto !== 'string') throw new TypeError('El contenido debe ser texto.');
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv('aes-256-gcm', obtenerClave(variable), iv);
    const cifrado = Buffer.concat([cipher.update(texto, 'utf8'), cipher.final()]);
    const tag = cipher.getAuthTag();
    return [iv, tag, cifrado].map((parte) => parte.toString('base64')).join(':');
}

function descifrar(valor, variable = 'CLAVE_CIFRADO') {
    if (typeof valor !== 'string') throw new TypeError('El contenido cifrado no es válido.');
    const partes = valor.split(':');
    if (partes.length !== 3) throw new Error('El contenido cifrado no es válido.');
    const [iv, tag, cifrado] = partes.map((parte) => Buffer.from(parte, 'base64'));
    if (iv.length !== 12 || tag.length !== 16) throw new Error('El contenido cifrado no es válido.');
    const decipher = crypto.createDecipheriv('aes-256-gcm', obtenerClave(variable), iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(cifrado), decipher.final()]).toString('utf8');
}

module.exports = { cifrar, descifrar };
