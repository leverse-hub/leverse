const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const app = express();

const ALLOWED_ORIGINS = [
    'https://leverse.vercel.app',
    'http://localhost:3000',
    'http://127.0.0.1:5500'
];

app.use(cors({
    origin(origin, callback) {
        if (!origin || ALLOWED_ORIGINS.includes(origin)) {
            return callback(null, true);
        }
        const err = new Error('허용되지 않은 출처입니다.');
        err.status = 403;
        return callback(err);
    }
}));

app.use(express.json({ limit: '500kb' }));
app.use(express.static(path.join(__dirname)));

const BIN_ID = process.env.JSONBIN_BIN_ID;
const MASTER_KEY = process.env.JSONBIN_MASTER_KEY;
const ADMIN_API_KEY = process.env.ADMIN_API_KEY;

function requireAdminKey(req, res, next) {
    const token = req.get('x-admin-token');
    if (!ADMIN_API_KEY || token !== ADMIN_API_KEY) {
        return res.status(401).json({ success: false, message: '인증이 필요합니다.' });
    }
    return next();
}

app.get('/api/banners', async (req, res) => {
    try {
        if (!BIN_ID || !MASTER_KEY) {
            return res.status(500).json({ success: false, message: '서버 설정이 누락되었습니다.' });
        }
        const response = await fetch(`https://api.jsonbin.io/v3/b/${BIN_ID}/latest`, {
            headers: { 'X-Master-Key': MASTER_KEY }
        });
        const data = await response.json();
        if (!response.ok) {
            return res.status(response.status).json({ success: false, message: '배너 조회에 실패했습니다.' });
        }
        const raw = data?.record;
        const banners = Array.isArray(raw) ? raw : (Array.isArray(raw?.banners) ? raw.banners : []);
        return res.json({ success: true, banners, record: data.record });
    } catch (e) {
        return res.status(500).json({ success: false, message: '서버 오류가 발생했습니다.' });
    }
});

app.put('/api/banners', requireAdminKey, async (req, res) => {
    try {
        if (!BIN_ID || !MASTER_KEY) {
            return res.status(500).json({ success: false, message: '서버 설정이 누락되었습니다.' });
        }
        const payload = Array.isArray(req.body)
            ? { banners: req.body }
            : (Array.isArray(req.body?.banners) ? { banners: req.body.banners } : null);

        if (!payload) {
            return res.status(400).json({ success: false, message: '배너 데이터 형식이 올바르지 않습니다.' });
        }

        const response = await fetch(`https://api.jsonbin.io/v3/b/${BIN_ID}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'X-Master-Key': MASTER_KEY
            },
            body: JSON.stringify(payload)
        });
        const data = await response.json();
        if (!response.ok) {
            return res.status(response.status).json({ success: false, message: '배너 저장에 실패했습니다.' });
        }
        return res.json({ success: true, banners: payload.banners, data });
    } catch (e) {
        return res.status(500).json({ success: false, message: '서버 오류가 발생했습니다.' });
    }
});

app.use((err, req, res, next) => {
    const status = err.status || 500;
    return res.status(status).json({
        success: false,
        message: err.message || '서버 오류가 발생했습니다.'
    });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`LEVERSE Server running on port ${PORT}`));
