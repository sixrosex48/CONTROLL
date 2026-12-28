require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { rateLimit } = require('express-rate-limit');
const multer = require('multer');
const { Pool } = require('pg');
const { cifrar, descifrar } = require('./cryptoContenido');

const app = express();
// En internet la API queda detrás de un proxy: así el límite de intentos usa la IP real de cada persona.
if (process.env.NODE_ENV === 'production') app.set('trust proxy', 1);
app.use(helmet());
// Direcciones del front que pueden usar la API, separadas por comas.
const ORIGENES = (process.env.FRONT_URL || 'http://localhost:5173')
    .split(',')
    .map((origen) => origen.trim().replace(/\/+$/, ''))
    .filter(Boolean);
app.use(cors({ origin: ORIGENES }));
app.use(express.json());

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
// Neon cierra las conexiones quietas; sin esto, ese cierre apagaría la API.
pool.on('error', (error) => console.error('Conexión con la base de datos cerrada:', error.message));

const crearLimite = (windowMs, limit) => rateLimit({
    windowMs,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_req, res) => res.status(429).json({
        error: 'Demasiados intentos, intenta más tarde',
    }),
});

const limitarLogin = crearLimite(15 * 60 * 1000, 5);
const limitarRegistro = crearLimite(60 * 60 * 1000, 10);
const limitarPublicaciones = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 20,
    keyGenerator: (req) => String(req.usuario.id),
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_req, res) => res.status(429).json({ error: 'Límite de 20 publicaciones por hora alcanzado.' }),
});
const limitarRespuestas = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 60,
    keyGenerator: (req) => String(req.usuario.id),
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_req, res) => res.status(429).json({ error: 'Límite de 60 respuestas por hora alcanzado.' }),
});
const limitarMensajes = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 60,
    keyGenerator: (req) => String(req.usuario.id),
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_req, res) => res.status(429).json({ error: 'Límite de 60 mensajes por hora alcanzado.' }),
});
function recibirImagen(maxKB) {
    const recibir = multer({
        storage: multer.memoryStorage(),
        limits: { fileSize: maxKB * 1024, files: 1 },
    }).single('foto');

    return (req, res, next) => recibir(req, res, (error) => {
        if (!error) return next();
        if (error.code === 'LIMIT_FILE_SIZE') return res.status(400).json({ error: `La foto no puede superar ${maxKB} KB.` });
        return res.status(400).json({ error: 'No se pudo recibir la foto.' });
    });
}

const procesarFoto = recibirImagen(200);
const procesarFotoMoto = recibirImagen(400);

function detectarTipoImagen(datos) {
    if (datos.length >= 3 && datos[0] === 0xff && datos[1] === 0xd8 && datos[2] === 0xff) return 'image/jpeg';
    if (datos.length >= 8 && datos.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
    if (datos.length >= 12 && datos.toString('ascii', 0, 4) === 'RIFF' && datos.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
    return null;
}

function autenticar(req, res, next) {
    const match = req.get('authorization')?.match(/^Bearer\s+(.+)$/i);
    if (!match) {
        return res.status(401).json({ error: 'No autorizado' });
    }

    try {
        const payload = jwt.verify(match[1], process.env.JWT_SECRET, {
            algorithms: ['HS256'],
        });
        if (payload.id == null || typeof payload.rol !== 'string') {
            return res.status(401).json({ error: 'No autorizado' });
        }

        req.usuario = { id: payload.id, rol: payload.rol };
        return next();
    } catch {
        return res.status(401).json({ error: 'No autorizado' });
    }
}

function soloRol(rol) {
    return (req, res, next) => {
        if (req.usuario?.rol !== rol) {
            return res.status(403).json({ error: 'Sin permiso' });
        }
        return next();
    };
}

function validarMoto(body) {
    const marca = typeof body?.marca === 'string' ? body.marca.trim() : '';
    const modelo = typeof body?.modelo === 'string' ? body.modelo.trim() : '';
    if (!marca || !modelo) {
        return { error: 'La marca y el modelo son obligatorios.' };
    }
    if (marca.length > 50 || modelo.length > 50) {
        return { error: 'La marca y el modelo no pueden superar 50 caracteres.' };
    }

    let anio = null;
    if (body.anio !== undefined && body.anio !== null && body.anio !== '') {
        anio = Number(body.anio);
        if (!Number.isInteger(anio) || anio < 1950 || anio > new Date().getFullYear() + 1) {
            return { error: `El año debe estar entre 1950 y ${new Date().getFullYear() + 1}.` };
        }
    }

    const numbers = {};
    const labels = { km_por_dia: 'Kilómetros recorridos al día', precio_galon: 'El precio del galón', km_por_galon: 'Los kilómetros por galón' };
    for (const field of ['km_por_dia', 'precio_galon', 'km_por_galon']) {
        const value = body[field];
        if (value === undefined || value === null || value === '' || !Number.isFinite(Number(value)) || Number(value) <= 0) {
            return { error: `${labels[field]} debe ser un número mayor que 0.` };
        }
        numbers[field] = Number(value);
    }

    if (numbers.km_por_dia > 1000) return { error: 'Kilómetros recorridos al día debe ser máximo 1000.' };
    if (numbers.km_por_galon > 400) return { error: 'Kilómetros por galón debe ser máximo 400.' };
    const diasPorSemana = Number(body.dias_por_semana);
    if (!Number.isInteger(diasPorSemana) || diasPorSemana < 1 || diasPorSemana > 7) {
        return { error: 'Días que usas la moto por semana debe ser un entero entre 1 y 7.' };
    }

    return { moto: { marca, modelo, anio, ...numbers, dias_por_semana: diasPorSemana } };
}

function validarNombre(body) {
    const nombre = typeof body?.nombre === 'string' ? body.nombre.trim() : '';
    if (!nombre) return { error: 'El nombre es obligatorio.' };
    if (nombre.length > 80) return { error: 'El nombre no puede superar 80 caracteres.' };
    return { nombre };
}

function validarNumero(body, field, label, integer = false) {
    const value = body?.[field];
    const number = Number(value);
    if (value === undefined || value === null || value === '' || !Number.isFinite(number) || number <= 0 || (integer && !Number.isInteger(number))) {
        return { error: `${label} debe ser ${integer ? 'un entero' : 'un número'} mayor que 0.` };
    }
    return { value: number };
}

function validarFecha(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

const redondear = (value) => Math.round((value + Number.EPSILON) * 100) / 100;
const numeroPg = (value) => value == null ? null : Number(value);

app.get('/motos', autenticar, async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT id, usuario_id, marca, modelo, anio, km_por_dia, precio_galon, km_por_galon, dias_por_semana, creado_en FROM motos WHERE usuario_id = $1 ORDER BY creado_en DESC',
            [req.usuario.id]
        );
        return res.json(result.rows);
    } catch {
        return res.status(500).json({ error: 'No se pudieron cargar las motos.' });
    }
});

app.post('/motos', autenticar, async (req, res) => {
    const { moto, error } = validarMoto(req.body || {});
    if (error) return res.status(400).json({ error });

    let client;
    try {
        client = await pool.connect();
        await client.query('BEGIN');
        await client.query('SELECT id FROM usuarios WHERE id = $1 FOR UPDATE', [req.usuario.id]);
        const count = await client.query('SELECT COUNT(*)::int AS total FROM motos WHERE usuario_id = $1', [req.usuario.id]);
        if (count.rows[0].total >= 5) {
            await client.query('ROLLBACK');
            return res.status(400).json({ error: 'Límite de motos alcanzado' });
        }
        const result = await client.query(
            'INSERT INTO motos (usuario_id, marca, modelo, anio, km_por_dia, precio_galon, km_por_galon, dias_por_semana) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id, usuario_id, marca, modelo, anio, km_por_dia, precio_galon, km_por_galon, dias_por_semana, creado_en',
            [req.usuario.id, moto.marca, moto.modelo, moto.anio, moto.km_por_dia, moto.precio_galon, moto.km_por_galon, moto.dias_por_semana]
        );
        await client.query('COMMIT');
        return res.status(201).json(result.rows[0]);
    } catch {
        if (client) await client.query('ROLLBACK').catch(() => {});
        return res.status(500).json({ error: 'No se pudo guardar la moto.' });
    } finally {
        client?.release();
    }
});

app.put('/motos/:id', autenticar, async (req, res) => {
    const { moto, error } = validarMoto(req.body || {});
    if (error) return res.status(400).json({ error });
    try {
        const result = await pool.query(
            'UPDATE motos SET marca = $3, modelo = $4, anio = $5, km_por_dia = $6, precio_galon = $7, km_por_galon = $8, dias_por_semana = $9 WHERE id = $1 AND usuario_id = $2 RETURNING id, usuario_id, marca, modelo, anio, km_por_dia, precio_galon, km_por_galon, dias_por_semana, creado_en',
            [req.params.id, req.usuario.id, moto.marca, moto.modelo, moto.anio, moto.km_por_dia, moto.precio_galon, moto.km_por_galon, moto.dias_por_semana]
        );
        if (!result.rowCount) return res.status(404).json({ error: 'Moto no encontrada' });
        return res.json(result.rows[0]);
    } catch {
        return res.status(500).json({ error: 'No se pudo actualizar la moto.' });
    }
});

app.delete('/motos/:id', autenticar, async (req, res) => {
    try {
        const result = await pool.query(
            'DELETE FROM motos WHERE id = $1 AND usuario_id = $2',
            [req.params.id, req.usuario.id]
        );
        if (!result.rowCount) return res.status(404).json({ error: 'Moto no encontrada' });
        return res.status(204).end();
    } catch {
        return res.status(500).json({ error: 'No se pudo eliminar la moto.' });
    }
});

// Fotos de las motos: solo las ve y las cambia su dueño.
const FALTA_TABLA = '42P01';

app.get('/motos/:id/foto', autenticar, async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT f.tipo, f.datos FROM fotos_moto f INNER JOIN motos m ON m.id = f.moto_id WHERE m.id = $1 AND m.usuario_id = $2',
            [req.params.id, req.usuario.id]
        );
        if (!result.rows[0]) return res.status(404).json({ error: 'Foto no encontrada.' });
        res.set('X-Content-Type-Options', 'nosniff');
        res.set('Cache-Control', 'private, no-cache');
        res.set('Content-Type', result.rows[0].tipo);
        return res.send(result.rows[0].datos);
    } catch (error) {
        if (error.code === FALTA_TABLA) return res.status(404).json({ error: 'Foto no encontrada.' });
        return res.status(500).json({ error: 'No se pudo cargar la foto de la moto.' });
    }
});

app.put('/motos/:id/foto', autenticar, procesarFotoMoto, async (req, res) => {
    if (!req.file) return res.status(400).json({ error: 'Selecciona una imagen JPEG, PNG o WebP.' });
    const tipo = detectarTipoImagen(req.file.buffer);
    if (!tipo || tipo !== req.file.mimetype) {
        return res.status(400).json({ error: 'La foto debe ser una imagen JPEG, PNG o WebP válida.' });
    }
    try {
        const result = await pool.query(
            'INSERT INTO fotos_moto (moto_id, tipo, datos, actualizado_en) SELECT m.id, $3::varchar, $4::bytea, NOW() FROM motos m WHERE m.id = $1 AND m.usuario_id = $2 ON CONFLICT (moto_id) DO UPDATE SET tipo = EXCLUDED.tipo, datos = EXCLUDED.datos, actualizado_en = NOW()',
            [req.params.id, req.usuario.id, tipo, req.file.buffer]
        );
        if (!result.rowCount) return res.status(404).json({ error: 'Moto no encontrada' });
        return res.json({ ok: true });
    } catch (error) {
        if (error.code === FALTA_TABLA) return res.status(500).json({ error: 'Falta crear la tabla fotos_moto en la base de datos.' });
        return res.status(500).json({ error: 'No se pudo guardar la foto de la moto.' });
    }
});

async function motoDelUsuario(motoId, usuarioId, lock = false) {
    const result = await pool.query(
        `SELECT m.id, m.marca, m.modelo, m.km_por_dia, m.precio_galon, m.km_por_galon, m.dias_por_semana FROM motos m WHERE m.id = $1 AND m.usuario_id = $2${lock ? ' FOR UPDATE' : ''}`,
        [motoId, usuarioId]
    );
    return result.rows[0];
}

app.get('/motos/:id/repuestos', autenticar, async (req, res) => {
    try {
        const moto = await motoDelUsuario(req.params.id, req.usuario.id);
        if (!moto) return res.status(404).json({ error: 'Moto no encontrada' });
        const result = await pool.query(
            'SELECT r.id, r.moto_id, r.nombre, r.precio, r.vida_util_km, r.creado_en FROM repuestos r INNER JOIN motos m ON m.id = r.moto_id WHERE m.id = $1 AND m.usuario_id = $2 ORDER BY r.creado_en DESC',
            [req.params.id, req.usuario.id]
        );
        return res.json(result.rows);
    } catch {
        return res.status(500).json({ error: 'No se pudieron cargar los repuestos.' });
    }
});

app.post('/motos/:id/repuestos', autenticar, async (req, res) => {
    try {
        if (!await motoDelUsuario(req.params.id, req.usuario.id)) return res.status(404).json({ error: 'Moto no encontrada' });
    } catch {
        return res.status(500).json({ error: 'No se pudo verificar la moto.' });
    }
    const name = validarNombre(req.body || {});
    const price = validarNumero(req.body || {}, 'precio', 'El precio');
    const life = validarNumero(req.body || {}, 'vida_util_km', 'La vida útil en km', true);
    if (name.error || price.error || life.error) return res.status(400).json({ error: name.error || price.error || life.error });
    let client;
    try {
        client = await pool.connect();
        await client.query('BEGIN');
        const owner = await client.query('SELECT m.id FROM motos m WHERE m.id = $1 AND m.usuario_id = $2 FOR UPDATE', [req.params.id, req.usuario.id]);
        if (!owner.rowCount) {
            await client.query('ROLLBACK');
            return res.status(404).json({ error: 'Moto no encontrada' });
        }
        const count = await client.query('SELECT COUNT(*)::int AS total FROM repuestos WHERE moto_id = $1', [req.params.id]);
        if (count.rows[0].total >= 30) {
            await client.query('ROLLBACK');
            return res.status(400).json({ error: 'Límite de 30 repuestos alcanzado para esta moto.' });
        }
        const result = await client.query(
            'INSERT INTO repuestos (moto_id, nombre, precio, vida_util_km) VALUES ($1, $2, $3, $4) RETURNING id, moto_id, nombre, precio, vida_util_km, creado_en',
            [req.params.id, name.nombre, price.value, life.value]
        );
        await client.query('COMMIT');
        return res.status(201).json(result.rows[0]);
    } catch {
        if (client) await client.query('ROLLBACK').catch(() => {});
        return res.status(500).json({ error: 'No se pudo guardar el repuesto.' });
    } finally {
        client?.release();
    }
});

app.put('/repuestos/:id', autenticar, async (req, res) => {
    try {
        const owner = await pool.query('SELECT r.id FROM repuestos r INNER JOIN motos m ON m.id = r.moto_id WHERE r.id = $1 AND m.usuario_id = $2', [req.params.id, req.usuario.id]);
        if (!owner.rowCount) return res.status(404).json({ error: 'Repuesto no encontrado' });
    } catch {
        return res.status(500).json({ error: 'No se pudo verificar el repuesto.' });
    }
    const name = validarNombre(req.body || {});
    const price = validarNumero(req.body || {}, 'precio', 'El precio');
    const life = validarNumero(req.body || {}, 'vida_util_km', 'La vida útil en km', true);
    if (name.error || price.error || life.error) return res.status(400).json({ error: name.error || price.error || life.error });
    try {
        const result = await pool.query(
            'UPDATE repuestos r SET nombre = $3, precio = $4, vida_util_km = $5 FROM motos m WHERE r.id = $1 AND r.moto_id = m.id AND m.usuario_id = $2 RETURNING r.id, r.moto_id, r.nombre, r.precio, r.vida_util_km, r.creado_en',
            [req.params.id, req.usuario.id, name.nombre, price.value, life.value]
        );
        if (!result.rowCount) return res.status(404).json({ error: 'Repuesto no encontrado' });
        return res.json(result.rows[0]);
    } catch {
        return res.status(500).json({ error: 'No se pudo actualizar el repuesto.' });
    }
});

app.delete('/repuestos/:id', autenticar, async (req, res) => {
    try {
        const result = await pool.query(
            'DELETE FROM repuestos r USING motos m WHERE r.id = $1 AND r.moto_id = m.id AND m.usuario_id = $2',
            [req.params.id, req.usuario.id]
        );
        if (!result.rowCount) return res.status(404).json({ error: 'Repuesto no encontrado' });
        return res.status(204).end();
    } catch {
        return res.status(500).json({ error: 'No se pudo eliminar el repuesto.' });
    }
});

app.get('/motos/:id/gastos-fijos', autenticar, async (req, res) => {
    try {
        const moto = await motoDelUsuario(req.params.id, req.usuario.id);
        if (!moto) return res.status(404).json({ error: 'Moto no encontrada' });
        const result = await pool.query(
            'SELECT g.id, g.moto_id, g.nombre, g.valor_anual, g.fecha_vencimiento, g.creado_en FROM gastos_fijos g INNER JOIN motos m ON m.id = g.moto_id WHERE m.id = $1 AND m.usuario_id = $2 ORDER BY g.fecha_vencimiento ASC',
            [req.params.id, req.usuario.id]
        );
        return res.json(result.rows);
    } catch {
        return res.status(500).json({ error: 'No se pudieron cargar los gastos fijos.' });
    }
});

app.post('/motos/:id/gastos-fijos', autenticar, async (req, res) => {
    try {
        if (!await motoDelUsuario(req.params.id, req.usuario.id)) return res.status(404).json({ error: 'Moto no encontrada' });
    } catch {
        return res.status(500).json({ error: 'No se pudo verificar la moto.' });
    }
    const name = validarNombre(req.body || {});
    const value = validarNumero(req.body || {}, 'valor_anual', 'El valor anual');
    const fecha = req.body?.fecha_vencimiento;
    if (name.error || value.error) return res.status(400).json({ error: name.error || value.error });
    if (!validarFecha(fecha)) return res.status(400).json({ error: 'La fecha de vencimiento debe ser una fecha válida.' });
    let client;
    try {
        client = await pool.connect();
        await client.query('BEGIN');
        const owner = await client.query('SELECT m.id FROM motos m WHERE m.id = $1 AND m.usuario_id = $2 FOR UPDATE', [req.params.id, req.usuario.id]);
        if (!owner.rowCount) {
            await client.query('ROLLBACK');
            return res.status(404).json({ error: 'Moto no encontrada' });
        }
        const count = await client.query('SELECT COUNT(*)::int AS total FROM gastos_fijos WHERE moto_id = $1', [req.params.id]);
        if (count.rows[0].total >= 10) {
            await client.query('ROLLBACK');
            return res.status(400).json({ error: 'Límite de 10 gastos fijos alcanzado para esta moto.' });
        }
        const result = await client.query(
            'INSERT INTO gastos_fijos (moto_id, nombre, valor_anual, fecha_vencimiento) VALUES ($1, $2, $3, $4) RETURNING id, moto_id, nombre, valor_anual, fecha_vencimiento, creado_en',
            [req.params.id, name.nombre, value.value, fecha]
        );
        await client.query('COMMIT');
        return res.status(201).json(result.rows[0]);
    } catch {
        if (client) await client.query('ROLLBACK').catch(() => {});
        return res.status(500).json({ error: 'No se pudo guardar el gasto fijo.' });
    } finally {
        client?.release();
    }
});

app.put('/gastos-fijos/:id', autenticar, async (req, res) => {
    try {
        const owner = await pool.query('SELECT g.id FROM gastos_fijos g INNER JOIN motos m ON m.id = g.moto_id WHERE g.id = $1 AND m.usuario_id = $2', [req.params.id, req.usuario.id]);
        if (!owner.rowCount) return res.status(404).json({ error: 'Gasto fijo no encontrado' });
    } catch {
        return res.status(500).json({ error: 'No se pudo verificar el gasto fijo.' });
    }
    const name = validarNombre(req.body || {});
    const value = validarNumero(req.body || {}, 'valor_anual', 'El valor anual');
    const fecha = req.body?.fecha_vencimiento;
    if (name.error || value.error) return res.status(400).json({ error: name.error || value.error });
    if (!validarFecha(fecha)) return res.status(400).json({ error: 'La fecha de vencimiento debe ser una fecha válida.' });
    try {
        const result = await pool.query(
            'UPDATE gastos_fijos g SET nombre = $3, valor_anual = $4, fecha_vencimiento = $5 FROM motos m WHERE g.id = $1 AND g.moto_id = m.id AND m.usuario_id = $2 RETURNING g.id, g.moto_id, g.nombre, g.valor_anual, g.fecha_vencimiento, g.creado_en',
            [req.params.id, req.usuario.id, name.nombre, value.value, fecha]
        );
        if (!result.rowCount) return res.status(404).json({ error: 'Gasto fijo no encontrado' });
        return res.json(result.rows[0]);
    } catch {
        return res.status(500).json({ error: 'No se pudo actualizar el gasto fijo.' });
    }
});

app.delete('/gastos-fijos/:id', autenticar, async (req, res) => {
    try {
        const result = await pool.query(
            'DELETE FROM gastos_fijos g USING motos m WHERE g.id = $1 AND g.moto_id = m.id AND m.usuario_id = $2',
            [req.params.id, req.usuario.id]
        );
        if (!result.rowCount) return res.status(404).json({ error: 'Gasto fijo no encontrado' });
        return res.status(204).end();
    } catch {
        return res.status(500).json({ error: 'No se pudo eliminar el gasto fijo.' });
    }
});

app.get('/motos/:id/informe', autenticar, async (req, res) => {
    try {
        const moto = await motoDelUsuario(req.params.id, req.usuario.id);
        if (!moto) return res.status(404).json({ error: 'Moto no encontrada' });
        const [partsResult, fixedResult] = await Promise.all([
            pool.query('SELECT r.id, r.nombre, r.precio, r.vida_util_km FROM repuestos r INNER JOIN motos m ON m.id = r.moto_id WHERE m.id = $1 AND m.usuario_id = $2 ORDER BY r.creado_en', [req.params.id, req.usuario.id]),
            pool.query('SELECT g.id, g.nombre, g.valor_anual, g.fecha_vencimiento FROM gastos_fijos g INNER JOIN motos m ON m.id = g.moto_id WHERE m.id = $1 AND m.usuario_id = $2 ORDER BY g.fecha_vencimiento', [req.params.id, req.usuario.id]),
        ]);

        const kmPorDia = numeroPg(moto.km_por_dia);
        const dias = numeroPg(moto.dias_por_semana);
        const precioGalon = numeroPg(moto.precio_galon);
        const kmPorGalon = numeroPg(moto.km_por_galon);
        const faltantes = [];
        if (!(precioGalon > 0)) faltantes.push('precio del galón');
        if (!(kmPorGalon > 0)) faltantes.push('kilómetros por galón');
        if (!(kmPorDia > 0)) faltantes.push('kilómetros recorridos al día');
        if (!(dias >= 1 && dias <= 7)) faltantes.push('días que usas la moto por semana');

        const gasolinaPorKm = precioGalon > 0 && kmPorGalon > 0 ? precioGalon / kmPorGalon : null;
        const repuestos = partsResult.rows.map((item) => {
            const precio = numeroPg(item.precio);
            const vidaUtilKm = numeroPg(item.vida_util_km);
            return { ...item, precio: precio == null ? null : redondear(precio), vida_util_km: vidaUtilKm, por_km: precio > 0 && vidaUtilKm > 0 ? redondear(precio / vidaUtilKm) : null };
        });
        const kmAnuales = kmPorDia > 0 && dias > 0 ? kmPorDia * dias * 52 : null;
        const gastosFijos = fixedResult.rows.map((item) => {
            const valorAnual = numeroPg(item.valor_anual);
            return { ...item, valor_anual: valorAnual == null ? null : redondear(valorAnual), por_km: kmAnuales ? redondear(valorAnual / kmAnuales) : null };
        });
        const sumaFijosAnuales = gastosFijos.reduce((sum, item) => sum + item.valor_anual, 0);
        const fijosPorKmSinRedondear = kmAnuales ? sumaFijosAnuales / kmAnuales : null;
        const fijosPorKm = fijosPorKmSinRedondear == null ? null : redondear(fijosPorKmSinRedondear);
        if (repuestos.some((item) => item.por_km == null)) faltantes.push('datos válidos de repuestos');
        const costoPorKm = gasolinaPorKm != null && fijosPorKm != null && !repuestos.some((item) => item.por_km == null)
            ? redondear(gasolinaPorKm + partsResult.rows.reduce((sum, item) => sum + Number(item.precio) / Number(item.vida_util_km), 0) + fijosPorKmSinRedondear)
            : null;
        const gastoDiario = costoPorKm != null && kmPorDia > 0 ? redondear(costoPorKm * kmPorDia) : null;
        const gastoMensual = gastoDiario != null && dias > 0 ? redondear(gastoDiario * dias * 52 / 12) : null;
        const gastoAnual = costoPorKm != null && kmAnuales != null ? redondear(costoPorKm * kmAnuales) : null;

        return res.json({
            gasolina_por_km: gasolinaPorKm == null ? null : redondear(gasolinaPorKm),
            repuestos,
            gastos_fijos: gastosFijos,
            fijos_por_km: fijosPorKm,
            costo_por_km: costoPorKm,
            gasto_diario: gastoDiario,
            gasto_mensual: gastoMensual,
            gasto_anual: gastoAnual,
            faltantes,
        });
    } catch {
        return res.status(500).json({ error: 'No se pudo calcular el informe.' });
    }
});

const TIPOS_PUBLICACION = new Set(['moto', 'rodada', 'venta', 'general']);

function validarPublicacion(body) {
    const titulo = typeof body?.titulo === 'string' ? body.titulo.trim() : '';
    const contenido = typeof body?.contenido === 'string' ? body.contenido.trim() : '';
    const tipo = typeof body?.tipo === 'string' ? body.tipo : '';
    if (!titulo) return { error: 'El título es obligatorio.' };
    if (titulo.length > 150) return { error: 'El título no puede superar 150 caracteres.' };
    if (!contenido) return { error: 'El contenido es obligatorio.' };
    if (contenido.length > 5000) return { error: 'El contenido no puede superar 5000 caracteres.' };
    if (!TIPOS_PUBLICACION.has(tipo)) return { error: 'El tipo debe ser moto, rodada, venta o general.' };
    return { titulo, contenido, tipo };
}

app.get('/publicaciones', autenticar, async (req, res) => {
    const pagina = req.query.pagina === undefined ? 1 : Number(req.query.pagina);
    if (!Number.isInteger(pagina) || pagina < 1) return res.status(400).json({ error: 'La página debe ser un entero mayor que 0.' });
    if (req.query.tipo && !TIPOS_PUBLICACION.has(req.query.tipo)) return res.status(400).json({ error: 'El filtro de tipo no es válido.' });
    const condiciones = [];
    const valores = [];
    if (req.query.tipo) {
        valores.push(req.query.tipo);
        condiciones.push(`p.tipo = $${valores.length}`);
    }
    if (req.query.usuario_id !== undefined) {
        const usuarioId = Number(req.query.usuario_id);
        if (!Number.isInteger(usuarioId) || usuarioId < 1) return res.status(400).json({ error: 'El id de usuario no es válido.' });
        valores.push(usuarioId);
        condiciones.push(`p.usuario_id = $${valores.length}`);
    }
    const where = condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : '';
    try {
        const total = await pool.query(`SELECT COUNT(*)::int AS total FROM publicaciones p ${where}`, valores);
        const offset = (pagina - 1) * 10;
        const result = await pool.query(
            `SELECT p.id, p.tipo, p.titulo, p.contenido_cifrado, p.creado_en, u.id AS autor_id, u.nombre AS autor_nombre FROM publicaciones p INNER JOIN usuarios u ON u.id = p.usuario_id ${where} ORDER BY p.creado_en DESC, p.id DESC LIMIT 10 OFFSET $${valores.length + 1}`,
            [...valores, offset]
        );
        const publicaciones = result.rows.map((row) => ({
            id: row.id,
            titulo: row.titulo,
            tipo: row.tipo,
            fecha: row.creado_en,
            autor: { id: row.autor_id, nombre: row.autor_nombre },
            extracto: descifrar(row.contenido_cifrado).slice(0, 220),
        }));
        const cantidad = total.rows[0].total;
        return res.json({ publicaciones, pagina, por_pagina: 10, total: cantidad, total_paginas: Math.ceil(cantidad / 10) });
    } catch {
        return res.status(500).json({ error: 'No se pudieron cargar las publicaciones.' });
    }
});

app.get('/publicaciones/:id', autenticar, async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT p.id, p.titulo, p.tipo, p.contenido_cifrado, p.creado_en, u.id AS autor_id, u.nombre AS autor_nombre FROM publicaciones p INNER JOIN usuarios u ON u.id = p.usuario_id WHERE p.id = $1',
            [req.params.id]
        );
        const row = result.rows[0];
        if (!row) return res.status(404).json({ error: 'Publicación no encontrada.' });
        const replies = await pool.query(
            'SELECT r.id, r.contenido_cifrado, r.creado_en, u.id AS autor_id, u.nombre AS autor_nombre FROM respuestas r INNER JOIN usuarios u ON u.id = r.usuario_id WHERE r.publicacion_id = $1 ORDER BY r.creado_en ASC, r.id ASC',
            [req.params.id]
        );
        return res.json({
            id: row.id,
            titulo: row.titulo,
            tipo: row.tipo,
            fecha: row.creado_en,
            autor: { id: row.autor_id, nombre: row.autor_nombre },
            contenido: descifrar(row.contenido_cifrado),
            respuestas: replies.rows.map((reply) => ({
                id: reply.id,
                contenido: descifrar(reply.contenido_cifrado),
                fecha: reply.creado_en,
                autor: { id: reply.autor_id, nombre: reply.autor_nombre },
            })),
        });
    } catch {
        return res.status(500).json({ error: 'No se pudo cargar la publicación.' });
    }
});

app.post('/publicaciones', autenticar, limitarPublicaciones, async (req, res) => {
    const data = validarPublicacion(req.body || {});
    if (data.error) return res.status(400).json({ error: data.error });
    try {
        const result = await pool.query(
            'INSERT INTO publicaciones (usuario_id, tipo, titulo, contenido_cifrado) VALUES ($1, $2, $3, $4) RETURNING id, tipo, titulo, creado_en',
            [req.usuario.id, data.tipo, data.titulo, cifrar(data.contenido)]
        );
        return res.status(201).json({ ...result.rows[0], contenido: data.contenido, autor: { id: req.usuario.id } });
    } catch {
        return res.status(500).json({ error: 'No se pudo crear la publicación.' });
    }
});

app.put('/publicaciones/:id', autenticar, async (req, res) => {
    let owner;
    try {
        owner = await pool.query('SELECT p.usuario_id FROM publicaciones p WHERE p.id = $1', [req.params.id]);
    } catch {
        return res.status(500).json({ error: 'No se pudo verificar la publicación.' });
    }
    if (!owner.rows[0]) return res.status(404).json({ error: 'Publicación no encontrada.' });
    if (String(owner.rows[0].usuario_id) !== String(req.usuario.id)) return res.status(403).json({ error: 'Solo el autor puede editar esta publicación.' });
    const data = validarPublicacion(req.body || {});
    if (data.error) return res.status(400).json({ error: data.error });
    try {
        const result = await pool.query(
            'UPDATE publicaciones SET titulo = $3, tipo = $4, contenido_cifrado = $5 WHERE id = $1 AND usuario_id = $2 RETURNING id, titulo, tipo, creado_en',
            [req.params.id, req.usuario.id, data.titulo, data.tipo, cifrar(data.contenido)]
        );
        if (!result.rowCount) return res.status(404).json({ error: 'Publicación no encontrada.' });
        return res.json({ ...result.rows[0], contenido: data.contenido });
    } catch {
        return res.status(500).json({ error: 'No se pudo actualizar la publicación.' });
    }
});

app.delete('/publicaciones/:id', autenticar, async (req, res) => {
    const client = await pool.connect().catch(() => null);
    if (!client) return res.status(500).json({ error: 'No se pudo borrar la publicación.' });
    try {
        await client.query('BEGIN');
        const result = await client.query('SELECT usuario_id FROM publicaciones WHERE id = $1 FOR UPDATE', [req.params.id]);
        const publication = result.rows[0];
        if (!publication) {
            await client.query('ROLLBACK');
            return res.status(404).json({ error: 'Publicación no encontrada.' });
        }
        if (String(publication.usuario_id) !== String(req.usuario.id) && req.usuario.rol !== 'admin') {
            await client.query('ROLLBACK');
            return res.status(403).json({ error: 'No tienes permiso para borrar esta publicación.' });
        }
        await client.query('DELETE FROM respuestas WHERE publicacion_id = $1', [req.params.id]);
        await client.query('DELETE FROM publicaciones WHERE id = $1', [req.params.id]);
        await client.query('COMMIT');
        return res.status(204).end();
    } catch {
        await client.query('ROLLBACK').catch(() => {});
        return res.status(500).json({ error: 'No se pudo borrar la publicación.' });
    } finally {
        client.release();
    }
});

app.post('/publicaciones/:id/respuestas', autenticar, limitarRespuestas, async (req, res) => {
    const contenido = typeof req.body?.contenido === 'string' ? req.body.contenido.trim() : '';
    if (!contenido) return res.status(400).json({ error: 'La respuesta es obligatoria.' });
    if (contenido.length > 1000) return res.status(400).json({ error: 'La respuesta no puede superar 1000 caracteres.' });
    try {
        const publication = await pool.query('SELECT id FROM publicaciones WHERE id = $1', [req.params.id]);
        if (!publication.rowCount) return res.status(404).json({ error: 'Publicación no encontrada.' });
        const result = await pool.query(
            'INSERT INTO respuestas (publicacion_id, usuario_id, contenido_cifrado) VALUES ($1, $2, $3) RETURNING id, creado_en',
            [req.params.id, req.usuario.id, cifrar(contenido)]
        );
        return res.status(201).json({ ...result.rows[0], contenido, autor: { id: req.usuario.id } });
    } catch {
        return res.status(500).json({ error: 'No se pudo guardar la respuesta.' });
    }
});

app.delete('/respuestas/:id', autenticar, async (req, res) => {
    try {
        const result = await pool.query('SELECT r.usuario_id AS respuesta_autor_id FROM respuestas r WHERE r.id = $1', [req.params.id]);
        const row = result.rows[0];
        if (!row) return res.status(404).json({ error: 'Respuesta no encontrada.' });
        const allowed = String(row.respuesta_autor_id) === String(req.usuario.id)
            || req.usuario.rol === 'admin';
        if (!allowed) return res.status(403).json({ error: 'No tienes permiso para borrar esta respuesta.' });
        const deleted = await pool.query('DELETE FROM respuestas WHERE id = $1', [req.params.id]);
        if (!deleted.rowCount) return res.status(404).json({ error: 'Respuesta no encontrada.' });
        return res.status(204).end();
    } catch {
        return res.status(500).json({ error: 'No se pudo borrar la respuesta.' });
    }
});

app.get('/perfil/:id', async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT u.id, u.nombre, u.descripcion, u.creado_en, COUNT(p.id)::int AS publicaciones FROM usuarios u LEFT JOIN publicaciones p ON p.usuario_id = u.id WHERE u.id = $1 GROUP BY u.id, u.nombre, u.descripcion, u.creado_en',
            [req.params.id]
        );
        if (!result.rows[0]) return res.status(404).json({ error: 'Perfil no encontrado.' });
        return res.json(result.rows[0]);
    } catch {
        return res.status(500).json({ error: 'No se pudo cargar el perfil.' });
    }
});

app.put('/perfil', autenticar, async (req, res) => {
    const descripcion = req.body?.descripcion;
    if (typeof descripcion !== 'string') return res.status(400).json({ error: 'La descripción debe ser texto.' });
    if (descripcion.length > 300) return res.status(400).json({ error: 'La descripción no puede superar 300 caracteres.' });
    try {
        const result = await pool.query(
            'UPDATE usuarios SET descripcion = $2 WHERE id = $1 RETURNING id, nombre, descripcion, creado_en',
            [req.usuario.id, descripcion.trim()]
        );
        if (!result.rowCount) return res.status(404).json({ error: 'Perfil no encontrado.' });
        return res.json(result.rows[0]);
    } catch {
        return res.status(500).json({ error: 'No se pudo actualizar la descripción.' });
    }
});

app.put('/perfil/foto', autenticar, procesarFoto, async (req, res) => {
    if (!req.file) return res.status(400).json({ error: 'Selecciona una imagen JPEG, PNG o WebP.' });
    const tipo = detectarTipoImagen(req.file.buffer);
    const permitidos = new Set(['image/jpeg', 'image/png', 'image/webp']);
    if (!tipo || !permitidos.has(req.file.mimetype) || tipo !== req.file.mimetype) {
        return res.status(400).json({ error: 'La foto debe ser una imagen JPEG, PNG o WebP válida.' });
    }
    try {
        await pool.query(
            'INSERT INTO fotos_perfil (usuario_id, tipo, datos, actualizado_en) VALUES ($1, $2, $3, NOW()) ON CONFLICT (usuario_id) DO UPDATE SET tipo = EXCLUDED.tipo, datos = EXCLUDED.datos, actualizado_en = NOW()',
            [req.usuario.id, tipo, req.file.buffer]
        );
        return res.json({ ok: true });
    } catch {
        return res.status(500).json({ error: 'No se pudo guardar la foto de perfil.' });
    }
});

app.get('/usuarios/:id/foto', async (req, res) => {
    try {
        const result = await pool.query('SELECT tipo, datos FROM fotos_perfil WHERE usuario_id = $1', [req.params.id]);
        if (!result.rows[0]) return res.status(404).json({ error: 'Foto no encontrada.' });
        res.set('X-Content-Type-Options', 'nosniff');
        res.set('Content-Type', result.rows[0].tipo);
        return res.send(result.rows[0].datos);
    } catch {
        return res.status(500).json({ error: 'No se pudo cargar la foto de perfil.' });
    }
});

app.get('/yo', autenticar, async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT id, nombre, correo, rol FROM usuarios WHERE id = $1 LIMIT 1',
            [req.usuario.id]
        );
        if (!result.rows[0]) {
            return res.status(401).json({ error: 'No autorizado' });
        }
        return res.json(result.rows[0]);
    } catch {
        return res.status(500).json({ error: 'Error del servidor' });
    }
});

app.get('/admin/usuarios', autenticar, soloRol('admin'), async (_req, res) => {
    try {
        const result = await pool.query(
            'SELECT id, nombre, correo, rol, creado_en FROM usuarios ORDER BY creado_en DESC'
        );
        return res.json(result.rows);
    } catch {
        return res.status(500).json({ error: 'Error del servidor' });
    }
});

app.get('/salud', async (req, res) => {
    try {
        const r = await pool.query('SELECT NOW()');
        res.json({ ok: true, hora: r.rows[0].now });
    } catch (e) {
        console.error(e);
        res.status(500).json({ ok: false });
    }
});

const DUMMY_PASSWORD_HASH = bcrypt.hashSync('controll-login-timing-placeholder', 12);

app.post('/login', limitarLogin, async (req, res) => {
    const correo = typeof req.body?.correo === 'string'
        ? req.body.correo.trim().toLowerCase()
        : '';
    const contrasena = typeof req.body?.contrasena === 'string'
        ? req.body.contrasena
        : '';

    try {
        const result = await pool.query(
            'SELECT id, nombre, correo, rol, contrasena_hash FROM usuarios WHERE correo = $1 LIMIT 1',
            [correo]
        );
        const usuario = result.rows[0];
        const passwordIsValid = await bcrypt.compare(
            contrasena,
            usuario?.contrasena_hash || DUMMY_PASSWORD_HASH
        );

        if (!usuario || !passwordIsValid) {
            return res.status(401).json({ error: 'Correo o contraseña incorrectos' });
        }

        const token = jwt.sign(
            { id: usuario.id, rol: usuario.rol },
            process.env.JWT_SECRET,
            { expiresIn: '1h' }
        );

        return res.json({
            token,
            usuario: {
                id: usuario.id,
                nombre: usuario.nombre,
                correo: usuario.correo,
                rol: usuario.rol,
            },
        });
    } catch {
        return res.status(401).json({ error: 'Correo o contraseña incorrectos' });
    }
});

app.post('/registro', limitarRegistro, async (req, res) => {
    const { nombre, correo, contrasena } = req.body;

    if (!nombre || !correo || !contrasena || contrasena.length < 8) {
        return res.status(400).json({ error: 'Datos inválidos' });
    }

    try {
        const hash = await bcrypt.hash(contrasena, 12);
        const r = await pool.query(
            'INSERT INTO usuarios (nombre, correo, contrasena_hash) VALUES ($1, $2, $3) RETURNING id, nombre, correo, rol',
            [nombre, correo.toLowerCase(), hash]
        );
        res.status(201).json(r.rows[0]);
    } catch (e) {
        if (e.code === '23505') {
            return res.status(409).json({ error: 'Ese correo ya está registrado' });
        }
        console.error(e);
        res.status(500).json({ error: 'Error del servidor' });
    }
});

app.post('/mensajes', autenticar, limitarMensajes, async (req, res) => {
    const destinatarioId = Number(req.body?.destinatario_id);
    const contenido = typeof req.body?.contenido === 'string' ? req.body.contenido : '';
    if (!Number.isInteger(destinatarioId) || destinatarioId < 1) return res.status(400).json({ error: 'El destinatario no es válido.' });
    if (String(destinatarioId) === String(req.usuario.id)) return res.status(400).json({ error: 'No puedes enviarte mensajes a ti mismo.' });
    if (!contenido.trim()) return res.status(400).json({ error: 'El contenido es obligatorio.' });
    if (contenido.length > 2000) return res.status(400).json({ error: 'El contenido no puede superar 2000 caracteres.' });
    try {
        const user = await pool.query('SELECT id FROM usuarios WHERE id = $1', [destinatarioId]);
        if (!user.rowCount) return res.status(404).json({ error: 'Usuario destinatario no encontrado.' });
        const result = await pool.query('INSERT INTO mensajes (remitente_id, destinatario_id, contenido_cifrado, leido) VALUES ($1, $2, $3, FALSE) RETURNING id, remitente_id, destinatario_id, leido, creado_en', [req.usuario.id, destinatarioId, cifrar(contenido, 'CLAVE_MENSAJES')]);
        return res.status(201).json({ ...result.rows[0], contenido });
    } catch { return res.status(500).json({ error: 'No se pudo enviar el mensaje.' }); }
});

app.get('/conversaciones', autenticar, async (req, res) => {
    try {
        const result = await pool.query(
            `WITH participantes AS (
                SELECT CASE WHEN m.remitente_id = $1 THEN m.destinatario_id ELSE m.remitente_id END AS usuario_id,
                       m.id, m.remitente_id, m.destinatario_id, m.contenido_cifrado, m.creado_en, m.leido,
                       ROW_NUMBER() OVER (PARTITION BY CASE WHEN m.remitente_id = $1 THEN m.destinatario_id ELSE m.remitente_id END ORDER BY m.creado_en DESC, m.id DESC) AS posicion
                FROM mensajes m WHERE m.remitente_id = $1 OR m.destinatario_id = $1
             ), resumen AS (
                SELECT usuario_id, MAX(creado_en) AS fecha,
                       COUNT(*) FILTER (WHERE destinatario_id = $1 AND leido = FALSE)::int AS no_leidos
                FROM participantes GROUP BY usuario_id
             )
             SELECT r.usuario_id AS id, u.nombre, r.fecha, r.no_leidos, p.contenido_cifrado AS ultimo_cifrado
             FROM resumen r JOIN usuarios u ON u.id = r.usuario_id
             JOIN participantes p ON p.usuario_id = r.usuario_id AND p.posicion = 1
             ORDER BY r.fecha DESC`, [req.usuario.id]
        );
        return res.json(result.rows.map((row) => ({ id: row.id, nombre: row.nombre, ultimo_mensaje: descifrar(row.ultimo_cifrado, 'CLAVE_MENSAJES'), fecha: row.fecha, no_leidos: row.no_leidos })));
    } catch { return res.status(500).json({ error: 'No se pudieron cargar las conversaciones.' }); }
});

app.get('/mensajes-no-leidos', autenticar, async (req, res) => {
    try {
        const result = await pool.query('SELECT COUNT(*)::int AS total FROM mensajes WHERE destinatario_id = $1 AND leido = FALSE', [req.usuario.id]);
        return res.json({ total: result.rows[0].total });
    } catch { return res.status(500).json({ error: 'No se pudo consultar los mensajes no leídos.' }); }
});

app.get('/mensajes/:usuarioId', autenticar, async (req, res) => {
    const usuarioId = Number(req.params.usuarioId);
    const pagina = req.query.pagina === undefined ? 1 : Number(req.query.pagina);
    if (!Number.isInteger(usuarioId) || usuarioId < 1 || String(usuarioId) === String(req.usuario.id)) return res.status(400).json({ error: 'El usuario de la conversación no es válido.' });
    if (!Number.isInteger(pagina) || pagina < 1) return res.status(400).json({ error: 'La página debe ser un entero mayor que 0.' });
    try {
        const user = await pool.query('SELECT id FROM usuarios WHERE id = $1', [usuarioId]);
        if (!user.rowCount) return res.status(404).json({ error: 'Usuario no encontrado.' });
        const total = await pool.query('SELECT COUNT(*)::int AS total FROM mensajes WHERE (remitente_id = $1 AND destinatario_id = $2) OR (remitente_id = $2 AND destinatario_id = $1)', [req.usuario.id, usuarioId]);
        const offset = (pagina - 1) * 30;
        const result = await pool.query('SELECT id, remitente_id, destinatario_id, contenido_cifrado, leido, creado_en FROM mensajes WHERE (remitente_id = $1 AND destinatario_id = $2) OR (remitente_id = $2 AND destinatario_id = $1) ORDER BY creado_en DESC, id DESC LIMIT 30 OFFSET $3', [req.usuario.id, usuarioId, offset]);
        await pool.query('UPDATE mensajes SET leido = TRUE WHERE remitente_id = $1 AND destinatario_id = $2 AND leido = FALSE', [usuarioId, req.usuario.id]);
        const cantidad = total.rows[0].total;
        return res.json({ mensajes: result.rows.map((row) => ({ id: row.id, remitente_id: row.remitente_id, destinatario_id: row.destinatario_id, contenido: descifrar(row.contenido_cifrado, 'CLAVE_MENSAJES'), leido: row.leido || String(row.destinatario_id) === String(req.usuario.id), creado_en: row.creado_en })), pagina, por_pagina: 30, total: cantidad, total_paginas: Math.ceil(cantidad / 30) });
    } catch { return res.status(500).json({ error: 'No se pudo cargar la conversación.' }); }
});

app.delete('/mensajes/:id', autenticar, async (req, res) => {
    try {
        const result = await pool.query('DELETE FROM mensajes WHERE id = $1 AND remitente_id = $2 RETURNING id', [req.params.id, req.usuario.id]);
        if (!result.rowCount) return res.status(404).json({ error: 'Mensaje no encontrado.' });
        return res.status(204).end();
    } catch { return res.status(500).json({ error: 'No se pudo borrar el mensaje.' }); }
});

const PUERTO = process.env.PORT || 3000;
app.listen(PUERTO, () => console.log(`API en http://localhost:${PUERTO}`));
