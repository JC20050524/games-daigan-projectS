const express = require('express');
const mysql = require('mysql2');
const bodyParser = require('body-parser');
const session = require('express-session');
const cors = require('cors');
const app = express();

app.use(cors({
    credentials: true,
    origin: true
}));

app.use(bodyParser.json());
app.use(session({
    secret: 'game-daigan-2025-123456',
    resave: false,
    saveUninitialized: true,
    cookie: {
        secure: false,
        httpOnly: true,
        maxAge: 1000 * 60 * 60 * 24
    }
}));

const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '000000', // 你的MySQL密码
    database: 'game_daigan'
});

db.connect((err) => {
    if (err) { console.log('数据库连接失败'); return; }
    console.log('✅ 数据库连接成功');
});

// 注册
app.post('/api/register', (req, res) => {
    const { username, password } = req.body;
    db.query('INSERT INTO users (username,password) VALUES (?,?)',
        [username, password], (err) => {
            if (err) return res.json({ code: 0, msg: '注册失败' });
            res.json({ code: 1, msg: '注册成功' });
        });
});

// 登录
app.post('/api/login', (req, res) => {
    const { username, password } = req.body;
    db.query('SELECT * FROM users WHERE username=? AND password=?',
        [username, password], (err, result) => {
            if (result.length === 0) return res.json({ code: 0 });
            req.session.user = result[0];
            res.json({ code: 1, user: result[0] });
        });
});

// 管理员登录
app.post('/api/admin/login', (req, res) => {
    const { username, password } = req.body;
    if (username === 'admin' && password === '123456') {
        req.session.admin = true;
        res.json({ code: 1 });
    } else {
        res.json({ code: 0 });
    }
});

// 提交订单
app.post('/api/order/add', (req, res) => {
    // if (!req.session.user) return res.json({ code: 0, msg: '请先登录' });
    const { game, content, contact } = req.body;
    const userId = 1; // 临时固定用户ID，默认是1号用户
    db.query('INSERT INTO orders (user_id,game,content,contact,status) VALUES (?,?,?,?,?)',
        [userId, game, content, contact, '待支付'], (err) => {
            res.json({ code: 1, msg: '下单成功' });
        });
});

// 我的订单
app.get('/api/order/my', (req, res) => {
    // if (!req.session.user) return res.json([]);
    const userId = 1; // 固定查1号用户的订单
    db.query('SELECT * FROM orders WHERE user_id=?', [userId], (err, rows) => {
        res.json(rows);
    });
});

// 全部订单（后台）
app.get('/api/admin/orders', (req, res) => {
    db.query('SELECT o.*,u.username FROM orders o LEFT JOIN users u ON o.user_id=u.id',
        (err, rows) => res.json(rows));
});

// 全部用户（后台）
app.get('/api/admin/users', (req, res) => {
    db.query('SELECT * FROM users', (err, rows) => res.json(rows));
});

// 模拟支付
app.post('/api/pay', (req, res) => {
    const { orderId } = req.body;
    db.query('UPDATE orders SET status="已支付" WHERE id=?', [orderId], () => {
        res.json({ code: 1, msg: '支付成功' });
    });
});

// 退出
app.get('/api/logout', (req, res) => {
    req.session.destroy();
    res.json({ code: 1 });
});

app.listen(3000, () => {
    console.log('✅ 服务已启动：http://localhost:3000');
});