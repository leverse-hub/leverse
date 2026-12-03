const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();

const ALLOWED_ORIGINS = [
    'https://leverse.vercel.app',
    'http://localhost:3000',
    'http://127.0.0.1:5500'
];

app.use(cors({
    origin: function (origin, callback) {
        if (!origin || ALLOWED_ORIGINS.includes(origin)) {
            return callback(null, true);
        }
        return callback(new Error('허용되지 않은 출처입니다.'));
    }
}));

app.use(express.json({ limit: '500kb' }));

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
        return res.json(data);
    } catch (e) {
        return res.status(500).json({ success: false, message: '서버 오류가 발생했습니다.' });
    }
});

app.put('/api/banners', requireAdminKey, async (req, res) => {
    try {
        if (!BIN_ID || !MASTER_KEY) {
            return res.status(500).json({ success: false, message: '서버 설정이 누락되었습니다.' });
        }
        const response = await fetch(`https://api.jsonbin.io/v3/b/${BIN_ID}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'X-Master-Key': MASTER_KEY
            },
            body: JSON.stringify(req.body)
        });
        const data = await response.json();
        if (!response.ok) {
            return res.status(response.status).json({ success: false, message: '배너 저장에 실패했습니다.' });
        }
        return res.json({ success: true, data });
    } catch (e) {
        return res.status(500).json({ success: false, message: '서버 오류가 발생했습니다.' });
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`LEVERSE Server running on port ${PORT}`));
