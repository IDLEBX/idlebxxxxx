import express from 'express';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';
import Database from 'better-sqlite3';
import TelegramBot from 'node-telegram-bot-api';
import multer from 'multer';
import dotenv from 'dotenv';
import cors from 'cors';

dotenv.config();

const __dirname = path.resolve();
const PORT = 3000;
const TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const ADMIN_CHAT_ID = process.env.ADMIN_CHAT_ID;
const ADMIN_SECRET_KEY = process.env.ADMIN_SECRET_KEY || 'secret_admin_key';
const SHAM_CASH_NUMBER = process.env.SHAM_CASH_NUMBER || 'e6b15e5dcb1934930754fc5a27b983a9';

// 1. Database Setup
const db = new Database('database.sqlite');
db.exec(`
  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT,
    price REAL NOT NULL,
    image TEXT,
    category TEXT DEFAULT 'عام',
    tags TEXT DEFAULT '',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_name TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    customer_telegram_id TEXT, -- To notify customer
    contact_method TEXT,
    order_details TEXT,
    attachment TEXT,
    tracking_info TEXT, -- Tracking details for shipping
    status TEXT DEFAULT 'new', 
    payment_proof TEXT,
    total_price REAL DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS users (
    phone TEXT PRIMARY KEY,
    name TEXT,
    password TEXT,
    balance REAL DEFAULT 0,
    telegram_id TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT
  );

  CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  -- Default Categories
  INSERT OR IGNORE INTO categories (name) VALUES ('إلكترونيات');
  INSERT OR IGNORE INTO categories (name) VALUES ('ملابس');
  INSERT OR IGNORE INTO categories (name) VALUES ('أكسسوارات');
  INSERT OR IGNORE INTO categories (name) VALUES ('عام');

  -- Default Settings
  INSERT OR IGNORE INTO settings (key, value) VALUES ('sham_cash_number', 'e6b15e5dcb1934930754fc5a27b983a9');
  INSERT OR IGNORE INTO settings (key, value) VALUES ('msg_approved', 'عزيزي العميل، تم قبول طلبك. يرجى تحويل المبلغ إلى حساب شام كاش: {sham_cash} ثم رفع الإثبات.');
  INSERT OR IGNORE INTO settings (key, value) VALUES ('msg_paid', 'تم استلام الدفعة بنجاح! طلبك الآن قيد التجهيز.');
  INSERT OR IGNORE INTO settings (key, value) VALUES ('msg_shipped', 'تم شحن طلبك بنجاح! معلومات التتبع: {tracking}');
  INSERT OR IGNORE INTO settings (key, value) VALUES ('msg_processing', 'جاري تجهيز طلبك رقم {order_id} الآن.');
  INSERT OR IGNORE INTO settings (key, value) VALUES ('msg_rejected', 'نعتذر، لقد تم رفض إثبات الدفع. يرجى التأكد من البيانات والمحاولة مرة أخرى.');
`);

// Migration: Add password column if it doesn't exist
const tableInfo = db.prepare("PRAGMA table_info(users)").all();
const hasPasswordColumn = tableInfo.some((col: any) => col.name === 'password');
if (!hasPasswordColumn) {
  try {
    db.prepare("ALTER TABLE users ADD COLUMN password TEXT").run();
    console.log("Added 'password' column to 'users' table.");
  } catch (err) {
    console.error("Migration failed (adding password column):", err);
  }
}

function getSetting(key: string, defaultValue: string = ''): string {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key) as any;
  return row ? row.value : defaultValue;
}

// Helper to notify customer
async function notifyCustomer(orderId: number, status: string, trackingInfo?: string) {
  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId) as any;
  if (order && order.customer_telegram_id && bot) {
    const template = getSetting(`msg_${status}`);
    if (!template) return;

    const shamCash = getSetting('sham_cash_number', SHAM_CASH_NUMBER);

    const msg = template
      .split('{sham_cash}').join(shamCash)
      .split('{tracking}').join(trackingInfo || 'لا يوجد معلومات حالياً')
      .split('{order_id}').join(orderId.toString())
      .split('{customer_name}').join(order.customer_name)
      .split('{total_price}').join(order.total_price.toLocaleString());

    try {
      await bot.sendMessage(order.customer_telegram_id, msg);
    } catch (err) {
      console.error('Failed to notify customer:', err);
    }
  }
}

// 2. Telegram Bot Setup
let bot: TelegramBot | null = null;
if (TOKEN) {
  bot = new TelegramBot(TOKEN, { polling: false }); // Start without polling first
  
  const startBot = async () => {
    try {
      // Clear any existing webhook/polling conflict
      await bot?.deleteWebHook();
      console.log('Cleared Telegram webhook/polling conflicts.');
      
      // Wait a bit to ensure old instances are closed
      setTimeout(() => {
        bot?.startPolling();
        console.log('Telegram Bot polling started.');
      }, 2000);
    } catch (err) {
      console.error('Failed to initialize Telegram Bot:', err);
    }
  };

  startBot();

  // Handle polling errors to prevent crashes and provide better info
  bot.on('polling_error', (error) => {
    if (error.message.includes('EFATAL') || error.message.includes('409 Conflict')) {
      // Log conflict but don't treat as fatal if it's likely a restart issue
      console.log('Telegram Polling Note:', error.message);
    } else {
      console.error('Telegram Polling Error:', error.message);
    }
  });

  // Handle commands
  bot.onText(/\/users/, (msg) => {
    if (msg.chat.id.toString() !== ADMIN_CHAT_ID) return;
    const stats = db.prepare('SELECT COUNT(*) as count FROM (SELECT DISTINCT customer_phone FROM orders)').get() as any;
    bot?.sendMessage(msg.chat.id, `👥 إجمالي العملاء المميزين: ${stats.count}`);
  });

  bot.onText(/\/start/, (msg) => {
    if (msg.chat.id.toString() === ADMIN_CHAT_ID) {
      bot?.sendMessage(msg.chat.id, 'مرحباً بك أيها الأدمن. يمكنك استخدام الأوامر التالية:\n/orders - عرض آخر الطلبات\n/users - عرض إحصائيات سريعة\n/approve [ID] - الموافقة على طلب\n/pay [ID] - تأكيد الدفع\n/processing [ID] - جاري التجهيز\n/ship [ID] [Tracking] - تأكيد الشحن');
    } else {
      bot?.sendMessage(msg.chat.id, 'مرحباً بك في Syper idleb x. إذا كنت تريد ربط حسابك بطلب معين لتلقي الإشعارات، أرسل: \n/link [رقم الطلب]');
    }
  });

  bot.onText(/\/link (\d+)/, (msg, match) => {
    const orderId = match?.[1];
    const chatId = msg.chat.id.toString();
    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId) as any;
    if (order) {
      db.prepare('UPDATE orders SET customer_telegram_id = ? WHERE id = ?').run(chatId, orderId);
      bot?.sendMessage(chatId, `✅ تم ربط حسابك بالطلب رقم #${orderId}. ستصلك إشعارات وتحديثات الطلب هنا.`);
    } else {
      bot?.sendMessage(chatId, '❌ رقم الطلب غير صحيح.');
    }
  });

  bot.onText(/\/orders/, (msg) => {
    if (msg.chat.id.toString() !== ADMIN_CHAT_ID) return;
    const lastOrders = db.prepare('SELECT * FROM orders ORDER BY created_at DESC LIMIT 10').all() as any[];
    if (lastOrders.length === 0) {
      bot?.sendMessage(msg.chat.id, 'لا يوجد طلبات حالياً.');
      return;
    }
    let message = '📦 آخر 10 طلبات:\n\n';
    lastOrders.forEach(o => {
      message += `ID: ${o.id} | ${o.customer_name} | الحالة: ${o.status}\n`;
    });
    bot?.sendMessage(msg.chat.id, message);
  });

  bot.onText(/\/approve (\d+)/, async (msg, match) => {
    if (msg.chat.id.toString() !== ADMIN_CHAT_ID) return;
    const orderId = Number(match?.[1]);
    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId) as any;
    if (!order) {
      bot?.sendMessage(msg.chat.id, 'الطلب غير موجود.');
      return;
    }
    db.prepare("UPDATE orders SET status = 'approved', updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(orderId);
    bot?.sendMessage(msg.chat.id, `✅ تم الموافقة على الطلب #${orderId}.`);
    await notifyCustomer(orderId, 'approved');
  });

  bot.onText(/\/pay (\d+)/, async (msg, match) => {
    if (msg.chat.id.toString() !== ADMIN_CHAT_ID) return;
    const orderId = Number(match?.[1]);
    db.prepare("UPDATE orders SET status = 'paid', updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(orderId);
    bot?.sendMessage(msg.chat.id, `💰 تم تأكيد الدفع للطلب #${orderId}.`);
    await notifyCustomer(orderId, 'paid');
  });

  bot.onText(/\/processing (\d+)/, async (msg, match) => {
    if (msg.chat.id.toString() !== ADMIN_CHAT_ID) return;
    const orderId = Number(match?.[1]);
    db.prepare("UPDATE orders SET status = 'processing', updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(orderId);
    bot?.sendMessage(msg.chat.id, `⏳ تم تحديث حالة الطلب #${orderId} إلى جاري التجهيز.`);
    await notifyCustomer(orderId, 'processing');
  });

  bot.onText(/\/ship (\d+)(?:\s+(.+))?/, async (msg, match) => {
    if (msg.chat.id.toString() !== ADMIN_CHAT_ID) return;
    const orderId = Number(match?.[1]);
    const trackingInfo = match?.[2] || '';
    db.prepare("UPDATE orders SET status = 'shipped', tracking_info = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(trackingInfo, orderId);
    bot?.sendMessage(msg.chat.id, `🚚 تم تأكيد شحن الطلب #${orderId}${trackingInfo ? ` برقم تتبع: ${trackingInfo}` : ''}.`);
    await notifyCustomer(orderId, 'shipped', trackingInfo);
  });

  bot.onText(/\/status (\d+)/, (msg, match) => {
    if (msg.chat.id.toString() !== ADMIN_CHAT_ID) return;
    const orderId = match?.[1];
    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId) as any;
    if (order) {
      bot?.sendMessage(msg.chat.id, `📊 حالة الطلب #${orderId}: ${order.status}\nالعميل: ${order.customer_name}\nالتفاصيل: ${order.order_details}`);
    } else {
      bot?.sendMessage(msg.chat.id, 'الطلب غير موجود.');
    }
  });
}

// 3. Express Setup
async function startServer() {
  const app = express();
  app.use(cors());
  app.use(express.json());

  // Ensure upload directories exist
  const uploadDirs = [
    path.join(__dirname, 'public/uploads/products'),
    path.join(__dirname, 'public/uploads/payments'),
    path.join(__dirname, 'public/uploads/orders')
  ];
  uploadDirs.forEach(dir => {
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  });

  // Multer Configuration
  const storage = multer.diskStorage({
    destination: (req, file, cb) => {
      if (file.fieldname === 'payment_proof') cb(null, 'public/uploads/payments');
      else if (file.fieldname === 'product_image') cb(null, 'public/uploads/products');
      else cb(null, 'public/uploads/orders');
    },
    filename: (req, file, cb) => {
      cb(null, Date.now() + '-' + file.originalname);
    }
  });
  const upload = multer({ storage });

  // API Routes
  app.get('/api/products', (req, res) => {
    const products = db.prepare('SELECT * FROM products ORDER BY id DESC').all();
    res.json(products);
  });

  app.get('/api/categories', (req, res) => {
    const categories = db.prepare('SELECT * FROM categories ORDER BY id DESC').all();
    res.json(categories);
  });

  app.get('/api/user/balance', (req, res) => {
    const { phone } = req.query;
    if (!phone) return res.json({ balance: 0 });
    const user = db.prepare('SELECT balance FROM users WHERE phone = ?').get(phone) as any;
    res.json({ balance: user ? user.balance : 0 });
  });

  app.post('/api/orders', upload.single('attachment'), (req, res) => {
    const { name, phone, contactMethod, details, totalPrice } = req.body;
    const attachment = req.file ? req.file.filename : null;

    // Ensure user exists
    let user = db.prepare('SELECT * FROM users WHERE phone = ?').get(phone) as any;
    if (!user) {
      db.prepare('INSERT INTO users (phone, name) VALUES (?, ?)').run(phone, name);
    } else {
      db.prepare('UPDATE users SET name = ? WHERE phone = ?').run(name, phone);
    }

    const info = db.prepare(`
      INSERT INTO orders (customer_name, customer_phone, contact_method, order_details, attachment, total_price)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(name, phone, contactMethod, details, attachment, totalPrice || 0);

    const orderId = info.lastInsertRowid;

    // Notify Admin via Bot
    if (bot && ADMIN_CHAT_ID) {
      let msg = `🆕 طلب جديد #${orderId}\n`;
      msg += `👤 العميل: ${name}\n`;
      msg += `📞 الهاتف: ${phone}\n`;
      msg += `🔗 التواصل: ${contactMethod}\n`;
      msg += `📝 التفاصيل: ${details}\n`;
      
      if (attachment) {
        msg += `📎 ملف مرفق موجود.`;
        bot.sendMessage(ADMIN_CHAT_ID, msg, {
          reply_markup: {
            inline_keyboard: [[
              { text: '✅ الموافقة على الطلب', callback_data: `approve_${orderId}` }
            ]]
          }
        });
        const filePath = path.join(__dirname, 'public/uploads/orders', attachment);
        bot.sendDocument(ADMIN_CHAT_ID, filePath).catch(err => console.error('Error sending document to Telegram:', err));
      } else {
        bot.sendMessage(ADMIN_CHAT_ID, msg, {
          reply_markup: {
            inline_keyboard: [[
              { text: '✅ الموافقة على الطلب', callback_data: `approve_${orderId}` }
            ]]
          }
        });
      }
    }

    res.json({ success: true, orderId });
  });

  app.post('/api/confirm-payment', upload.single('payment_proof'), (req, res) => {
    const { orderId } = req.body;
    const paymentProof = req.file ? req.file.filename : null;

    if (!orderId || !paymentProof) {
      return res.status(400).json({ error: 'Order ID and proof are required' });
    }

    db.prepare("UPDATE orders SET payment_proof = ?, status = 'pending_confirmation' WHERE id = ?").run(paymentProof, orderId);

    // Notify Admin
    if (bot && ADMIN_CHAT_ID) {
      bot.sendMessage(ADMIN_CHAT_ID, `💳 إثبات دفع جديد للطلب #${orderId}`, {
        reply_markup: {
          inline_keyboard: [[
            { text: '💰 تأكيد الدفع', callback_data: `pay_${orderId}` }
          ]]
        }
      });
      const filePath = path.join(__dirname, 'public/uploads/payments', paymentProof);
      bot.sendDocument(ADMIN_CHAT_ID, filePath).catch(err => console.error('Error sending payment proof to Telegram:', err));
    }

    res.json({ success: true });
  });

  bot.on('callback_query', async (query) => {
    const isAdmin = query.from.id.toString() === ADMIN_CHAT_ID;
    if (!isAdmin) return;

    const data = query.data || '';
    const [action, orderIdStr] = data.split('_');
    const orderId = Number(orderIdStr);

    if (action === 'approve') {
      db.prepare("UPDATE orders SET status = 'approved', updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(orderId);
      bot.answerCallbackQuery(query.id, { text: 'تمت الموافقة' });
      bot.sendMessage(ADMIN_CHAT_ID, `✅ تم الموافقة على الطلب #${orderId}.`);
      await notifyCustomer(orderId, 'approved');
    } else if (action === 'pay') {
      db.prepare("UPDATE orders SET status = 'paid', updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(orderId);
      bot.answerCallbackQuery(query.id, { text: 'تم تأكيد الدفع' });
      bot.sendMessage(ADMIN_CHAT_ID, `💰 تم تأكيد الدفع للطلب #${orderId}.`, {
        reply_markup: {
          inline_keyboard: [[
            { text: '⏳ جاري التجهيز', callback_data: `process_${orderId}` },
            { text: '🚚 تأكيد الشحن', callback_data: `ship_${orderId}` }
          ]]
        }
      });
      await notifyCustomer(orderId, 'paid');
    } else if (action === 'process') {
      db.prepare("UPDATE orders SET status = 'processing', updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(orderId);
      bot.answerCallbackQuery(query.id, { text: 'جاري التجهيز' });
      bot.sendMessage(ADMIN_CHAT_ID, `⏳ طلب #${orderId} الآن قيد التجهيز.`, {
        reply_markup: {
          inline_keyboard: [[
            { text: '🚚 تأكيد الشحن', callback_data: `ship_${orderId}` }
          ]]
        }
      });
      await notifyCustomer(orderId, 'processing');
    } else if (action === 'ship') {
      db.prepare("UPDATE orders SET status = 'shipped', updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(orderId);
      bot.answerCallbackQuery(query.id, { text: 'تم الشحن' });
      bot.sendMessage(ADMIN_CHAT_ID, `🚚 تم تأكيد شحن الطلب #${orderId}.`);
      await notifyCustomer(orderId, 'shipped');
    }
  });

  // Auth Routes
  app.post('/api/auth/register', (req, res) => {
    const { phone, name, password } = req.body;
    if (!phone || !name || !password) return res.status(400).json({ error: 'All fields are required' });

    try {
      const existing = db.prepare('SELECT * FROM users WHERE phone = ?').get(phone) as any;
      
      if (existing) {
        if (existing.password) {
          return res.status(400).json({ error: 'رقم الهاتف هذا مسجل بالفعل' });
        } else {
          // Update existing guest user to have a password and the new name
          db.prepare('UPDATE users SET name = ?, password = ? WHERE phone = ?').run(name, password, phone);
          const user = db.prepare('SELECT * FROM users WHERE phone = ?').get(phone) as any;
          return res.json({ success: true, user: { phone: user.phone, name: user.name, balance: user.balance } });
        }
      }

      db.prepare('INSERT INTO users (phone, name, password) VALUES (?, ?, ?)').run(phone, name, password);
      res.json({ success: true, user: { phone, name, balance: 0 } });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Registration failed' });
    }
  });

  app.post('/api/auth/login', (req, res) => {
    const { phone, password } = req.body;
    const user = db.prepare('SELECT * FROM users WHERE phone = ? AND password = ?').get(phone, password) as any;
    
    if (user) {
      res.json({ success: true, user: { phone: user.phone, name: user.name, balance: user.balance } });
    } else {
      res.status(401).json({ error: 'Invalid credentials' });
    }
  });

  app.get('/api/user/profile', (req, res) => {
    const phone = req.query.phone;
    const user = db.prepare('SELECT * FROM users WHERE phone = ?').get(phone) as any;
    if (user) {
      res.json({ success: true, user: { phone: user.phone, name: user.name, balance: user.balance } });
    } else {
      res.status(404).json({ error: 'User not found' });
    }
  });

  app.get('/api/user/orders', (req, res) => {
    const phone = req.query.phone;
    if (!phone) return res.status(400).json({ error: 'Phone number is required' });
    const orders = db.prepare('SELECT * FROM orders WHERE customer_phone = ? ORDER BY created_at DESC').all(phone);
    res.json(orders);
  });

  // Admin Routes (Secret Key)
  app.get('/api/admin/orders', (req, res) => {
    const key = req.query.key;
    if (key !== ADMIN_SECRET_KEY) return res.status(403).json({ error: 'Unauthorized' });
    const orders = db.prepare('SELECT * FROM orders ORDER BY id DESC').all();
    res.json(orders);
  });

  app.get('/api/admin/settings', (req, res) => {
    const key = req.query.key;
    if (key !== ADMIN_SECRET_KEY) return res.status(403).json({ error: 'Unauthorized' });
    const settings = db.prepare('SELECT * FROM settings').all();
    res.json(settings);
  });

  app.get('/api/admin/users', (req, res) => {
    const key = req.query.key;
    if (key !== ADMIN_SECRET_KEY) return res.status(403).json({ error: 'Unauthorized' });
    const users = db.prepare('SELECT * FROM users ORDER BY balance DESC').all();
    res.json(users);
  });

  app.post('/api/admin/users/update-balance', (req, res) => {
    const { key, phone, balance } = req.body;
    if (key !== ADMIN_SECRET_KEY) return res.status(403).json({ error: 'Unauthorized' });
    db.prepare('UPDATE users SET balance = ? WHERE phone = ?').run(balance, phone);
    res.json({ success: true });
  });

  app.post('/api/admin/settings', (req, res) => {
    const { key, settings } = req.body;
    if (key !== ADMIN_SECRET_KEY) return res.status(403).json({ error: 'Unauthorized' });
    const insert = db.prepare('REPLACE INTO settings (key, value) VALUES (?, ?)');
    for (const [k, v] of Object.entries(settings)) {
      insert.run(k, v);
    }
    res.json({ success: true });
  });

  app.post('/api/admin/products', upload.single('product_image'), (req, res) => {
    const { key, name, description, price, category, tags } = req.body;
    if (key !== ADMIN_SECRET_KEY) return res.status(403).json({ error: 'Unauthorized' });
    const image = req.file ? req.file.filename : null;
    db.prepare('INSERT INTO products (name, description, price, image, category, tags) VALUES (?, ?, ?, ?, ?, ?)').run(name, description, price, image, category || 'عام', tags || '');
    res.json({ success: true });
  });

  app.post('/api/admin/categories', (req, res) => {
    const { key, name } = req.body;
    if (key !== ADMIN_SECRET_KEY) return res.status(403).json({ error: 'Unauthorized' });
    try {
      db.prepare('INSERT INTO categories (name) VALUES (?)').run(name);
      res.json({ success: true });
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  });

  app.delete('/api/admin/categories/:id', (req, res) => {
    const { key } = req.query;
    if (key !== ADMIN_SECRET_KEY) return res.status(403).json({ error: 'Unauthorized' });
    db.prepare('DELETE FROM categories WHERE id = ?').run(req.params.id);
    res.json({ success: true });
  });

  app.post('/api/admin/update-order', async (req, res) => {
    const { key, orderId, status, trackingInfo } = req.body;
    if (key !== ADMIN_SECRET_KEY) return res.status(403).json({ error: 'Unauthorized' });
    
    const oldOrder = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId) as any;
    if (!oldOrder) return res.status(404).json({ error: 'Order not found' });

    // Deduct balance logic: if status becomes 'paid' and it wasn't before
    const isNewPayment = status === 'paid' && oldOrder.status !== 'paid';

    if (isNewPayment && oldOrder.total_price > 0) {
      db.prepare('UPDATE users SET balance = balance - ? WHERE phone = ?').run(oldOrder.total_price, oldOrder.customer_phone);
    }

    db.prepare('UPDATE orders SET status = ?, tracking_info = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(status, trackingInfo || null, orderId);
    
    await notifyCustomer(orderId, status, trackingInfo);

    res.json({ success: true });
  });

  app.patch('/api/admin/products/:id', upload.single('product_image'), (req, res) => {
    const { key, name, description, price, category, tags } = req.body;
    if (key !== ADMIN_SECRET_KEY) return res.status(403).json({ error: 'Unauthorized' });
    const id = req.params.id;
    const image = req.file ? req.file.filename : null;

    if (image) {
      db.prepare('UPDATE products SET name = ?, description = ?, price = ?, category = ?, tags = ?, image = ? WHERE id = ?')
        .run(name, description, price, category, tags || '', image, id);
    } else {
      db.prepare('UPDATE products SET name = ?, description = ?, price = ?, category = ?, tags = ? WHERE id = ?')
        .run(name, description, price, category, tags || '', id);
    }
    res.json({ success: true });
  });

  app.post('/api/admin/tags/rename', (req, res) => {
    const { key, oldTag, newTag } = req.body;
    if (key !== ADMIN_SECRET_KEY) return res.status(403).json({ error: 'Unauthorized' });
    
    // This is a bit complex as tags are comma-separated
    const products = db.prepare('SELECT id, tags FROM products WHERE tags LIKE ?').all(`%${oldTag}%`) as any[];
    const update = db.prepare('UPDATE products SET tags = ? WHERE id = ?');
    
    products.forEach(p => {
      const tags = p.tags.split(',').map((t: string) => t.trim());
      const updatedTags = tags.map((t: string) => t === oldTag ? newTag : t).join(',');
      update.run(updatedTags, p.id);
    });
    
    res.json({ success: true });
  });

  app.post('/api/admin/tags/delete', (req, res) => {
    const { key, tag } = req.body;
    if (key !== ADMIN_SECRET_KEY) return res.status(403).json({ error: 'Unauthorized' });
    
    const products = db.prepare('SELECT id, tags FROM products WHERE tags LIKE ?').all(`%${tag}%`) as any[];
    const update = db.prepare('UPDATE products SET tags = ? WHERE id = ?');
    
    products.forEach(p => {
      const tags = p.tags.split(',').map((t: string) => t.trim());
      const updatedTags = tags.filter((t: string) => t !== tag).join(',');
      update.run(updatedTags, p.id);
    });
    
    res.json({ success: true });
  });

  app.delete('/api/admin/products/:id', (req, res) => {
    const { key } = req.query;
    if (key !== ADMIN_SECRET_KEY) return res.status(403).json({ error: 'Unauthorized' });
    db.prepare('DELETE FROM products WHERE id = ?').run(req.params.id);
    res.json({ success: true });
  });

  // Vite middle-ware
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, 'dist')));
    // Serve uploads as static files
    app.use('/uploads', express.static(path.join(__dirname, 'public/uploads')));
    app.get('*', (req, res) => {
      res.sendFile(path.join(__dirname, 'dist/index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });

  // Graceful shutdown
  process.on('SIGINT', async () => {
    if (bot) {
      console.log('Stopping Telegram bot polling...');
      await bot.stopPolling();
    }
    process.exit(0);
  });

  process.on('SIGTERM', async () => {
    if (bot) {
      console.log('Stopping Telegram bot polling...');
      await bot.stopPolling();
    }
    process.exit(0);
  });
}

startServer();
