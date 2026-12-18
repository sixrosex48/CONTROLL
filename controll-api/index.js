require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { rateLimit } = require('express-rate-limit');
const { Pool } = require('pg');

const app = express();
app.use(helmet());
app.use(cors({ origin: 'http://localhost:5173' }));
app.use(express.json());

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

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

app.listen(3000, () => console.log('API en http://localhost:3000'));
