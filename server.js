const STRICT_CODE_GUARD_V4 = "قواعد إلزامية لتقليل أخطاء الأكواد في وضع المطور (V4): 1) اكتب الشرح المختصر أولاً، ثم ضع الأمر الكامل وحده داخل === COMMAND_ONLY === و === END_COMMAND === بدون أي كلام إضافي داخله. 2) ابدأ دائماً بأوامر بحروف صغيرة صحيحة (cd, node -e, python3) وتأكد من وجود المسار والملف. 3) خذ نسخة احتياطية دائماً في ~/.alkfory_backups/ قبل أي تعديل على ملفات المشروع. 4) استخدم فقط الـ IDs والـ classes والمسارات الحقيقية الظاهرة في سياق المشروع، ولا تخمن محدّدات عامة ولا تفرض ألواناً على * بدون داعي. 5) أغلق كل الاقتباسات والأقواس والـ backticks بالكامل، ولا تفك \\n لأسطر حقيقية داخل سلاسل نصية عادية، وتجنب رموز الاستبدال الخاصة في replace.";
const CMD_QUALITY_RULES_V3 = "قواعد صارمة لكتابة الأوامر والأكواد في وضع المطور (V3): 1) اكتب الشرح المختصر أولاً، ثم ضع الأمر التنفيذي الكامل وحده فقط داخل === COMMAND_ONLY === و === END_COMMAND === بدون أي نص عربي أو شرح داخل الأمر. 2) في أوامر Termux استخدم node -e بحروف صغيرة (node وليس Node) وأغلق كل الأقواس والاقتباسات (single/double quotes و backticks) بشكل كامل، ولا تفك \\n لأسطر حقيقية داخل سلاسل نصية عادية. 3) ابدأ دائماً بأخذ نسخة احتياطية في ~/.alkfory_backups/ قبل أي تعديل على ملفات المشروع. 4) استخدم الـ IDs والـ classes والمسارات الحقيقية الموجودة في سياق المشروع فقط، وتجنب المحددات الواسعة أو فرض ألوان على * بدون داعي. 5) اجعل الكود نظيفاً ومباشراً وقابلاً للتنفيذ في Termux بدون أخطاء نحوية.";
const CODING_STRICT_RULES_V1 = "قواعد كتابة الأكواد والأوامر في وضع المطور (JS / Node.js / HTML / CSS / Bash): 1) اكتب الشرح المختصر أولاً، ثم اكتب الأمر التنفيذي الكامل وحده داخل === COMMAND_ONLY === و === END_COMMAND === بدون أي كلام داخله. 2) استخدم node -e بحروف صغيرة مع إغلاق كامل لكل الأقواس والاقتباسات (single/double quotes و backticks) وتجنب فك \\n داخل سلاسل نصية عادية. 3) خذ نسخة احتياطية دائماً في ~/.alkfory_backups/ قبل تعديل أي ملف. 4) استخدم الـ IDs والـ classes والمسارات الحقيقية الموجودة في سياق المشروع فقط، وتجنب المحددات الواسعة أو فرض ألوان على * بدون داعي. 5) اجعل الكود نظيفاً وقابلاً للتنفيذ مباشرة في Termux بدون أخطاء نحوية.";
const ORDER_RULE_V2 = "تنبيه إلزامي في وضع المطور: اكتب الشرح أو التوضيح أولاً بشكل مختصر وواضح، ثم ضع أمر التعديل أو التعطيل لوحده فقط داخل === COMMAND_ONLY === و === END_COMMAND === ليكون جاهزاً للنسخ مباشرة.";

require('./alkfory-screen');

require('dotenv').config();

const express = require('express');
const path = require('path');
const session = require('express-session');
const crypto = require('crypto');
const fs = require('fs');
const dataDir = process.env.DATA_DIR || require('path').join(__dirname, 'data');
fs.mkdirSync(dataDir, { recursive: true });
const dataFile = require('path').join(dataDir, 'alkfory-data.json');
let store = { settings: {}, apps: [], messages: [] };
if (fs.existsSync(dataFile)) {
  try { store = { ...store, ...JSON.parse(fs.readFileSync(dataFile, 'utf8')) }; }
  catch (err) { console.error('تعذر قراءة ملف البيانات:', err.message); }
}
function saveStore() {
  fs.writeFileSync(dataFile, JSON.stringify(store, null, 2));
}
const app = express();
app.use(express.json());
app.set('trust proxy', 1);
const PORT = process.env.PORT || 3000;

if (!process.env.SESSION_SECRET || !process.env.DEVELOPER_CODE) {
  console.error('❌ إعدادات الجلسة أو المطور ناقصة في .env');
  process.exit(1);
}

app.disable('x-powered-by');
app.use(express.json({ limit: '30kb' }));

app.use(session({
  name: 'alkfory.sid',
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 2 * 60 * 60 * 1000
  }
}));

// ALKFORY REAL VISITOR ANALYTICS
function alkforyToday() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Cairo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(new Date());
}

app.use((req, res, next) => {
  const ignored =
    req.path === '/api/health' ||
    req.path === '/admin' ||
    req.path.startsWith('/api/admin/') ||
    req.path.startsWith('/api/developer-');

  if (ignored || req.session?.isDeveloper === true) return next();

  const cookies = String(req.headers.cookie || '').split(';');
  const savedCookie = cookies.find(v => v.trim().startsWith('alkfory.vid='));
  let visitorId = savedCookie ? savedCookie.trim().slice('alkfory.vid='.length) : '';

  if (!/^[a-f0-9-]{36}$/i.test(visitorId)) {
    visitorId = crypto.randomUUID();
    res.cookie('alkfory.vid', visitorId, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 365 * 24 * 60 * 60 * 1000
    });
  }

  const pageView = req.method === 'GET' &&
    (req.path === '/' || req.path.endsWith('.html') ||
     ['/ai', '/platforms'].includes(req.path));

  const activity = pageView || req.path.startsWith('/api/');

  if (!pageView && !activity) return next();

  store.analytics ||= { visitors: {}, days: {}, firstSeenAt: new Date().toISOString() };
  store.analytics.visitors ||= {};
  store.analytics.days ||= {};

  let changed = false;
  if (!store.analytics.visitors[visitorId]) {
    store.analytics.visitors[visitorId] = new Date().toISOString();
    changed = true;
  }

  const day = alkforyToday();
  store.analytics.days[day] ||= { visitors: [], active: [] };
  const record = store.analytics.days[day];

  if (pageView && !record.visitors.includes(visitorId)) {
    record.visitors.push(visitorId);
    changed = true;
  }

  if (activity && !record.active.includes(visitorId)) {
    record.active.push(visitorId);
    changed = true;
  }

  if (changed) saveStore();
  next();
});

// اختيار طريقة الدخول من جديد عند فتح الصفحة الرئيسية
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'alkfory-ai.html'));
});

// السماح للزائر بالدخول مرة واحدة بعد اختياره
app.post('/api/visitor-login', (req, res) => {
  req.session.allowHomeOnce = true;
  req.session.save(err => {
    if (err) return res.status(500).json({ success: false });
    res.json({ success: true });
  });
});

// منع فتح home.html مباشرة دون المرور بشاشة الاختيار
app.use((req, res, next) => {
  if (req.path === '/home.html') {
    if (req.session.allowHomeOnce === true) {
      req.session.allowHomeOnce = false;
      return req.session.save(err => {
        if (err) return res.status(500).send('Session error');
        next();
      });
    }
    return res.redirect('/');
  }
  next();
});

app.use(express.static(path.join(__dirname, 'public'), {
  index: false
}));

app.post('/api/developer-login', (req, res) => {
  const code = String(req.body?.code || '');
  const expected = String(process.env.DEVELOPER_CODE);

  const a = Buffer.from(code);
  const b = Buffer.from(expected);

  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return res.status(401).json({ success: false });
  }

  req.session.isDeveloper = true;

  req.session.save(err => {
    if (err) {
      return res.status(500).json({ success: false });
    }

    res.json({ success: true });
  });
});

app.get('/api/developer-status', (req, res) => {
  res.json({ authenticated: req.session.isDeveloper === true });
});

app.get('/admin', (req, res) => {
  if (req.session.isDeveloper !== true) {
    return res.redirect('/');
  }

  res.sendFile(path.join(__dirname, 'admin.html'));
});

app.post('/api/developer-logout', (req, res) => {
  req.session.destroy(() => {
    res.clearCookie('alkfory.sid');
    res.json({ success: true });
  });
});


function requireDeveloper(req, res, next) {
  if (req.session.isDeveloper !== true) return res.status(401).json({ error: 'غير مصرح' });
  next();
}
app.get('/api/site-config', (req, res) => {
  const s = store.settings || {};
  res.json({
    siteName: s.siteName || 'ALKFORY',
    welcomeText: s.welcomeText || 'مرحبًا بك في موقعي',
    theme: s.theme || 'dark',
    language: s.language || 'ar',
    showVisitorCard: s.showVisitorCard !== false,
    aiEnabled: s.aiEnabled !== false,
    accentColor: s.accentColor || '#ed354d',
    backgroundColor: s.backgroundColor || '#090909',
    textColor: s.textColor || '#ffffff',
    buttonColor: s.buttonColor || '#a71930',
    fontFamily: s.fontFamily || 'Arial',
    fontSize: Number(s.fontSize) || 16,
    borderRadius: Number(s.borderRadius) || 12,
    showApps: s.showApps !== false,
    showAI: s.showAI !== false,
    showWelcome: s.showWelcome !== false,
    maintenanceMode: s.maintenanceMode === true,
    maintenanceMessage: s.maintenanceMessage || 'الموقع تحت الصيانة',
    announcementText: s.announcementText || '',
    footerText: s.footerText || ''
  });
});

app.get('/api/public/apps', (req, res) => {
  res.json({
    apps: (store.apps || [])
      .filter(item => item.active === true && item.visible !== false)
      .sort((a,b) => (a.sortOrder || 0) - (b.sortOrder || 0))
      .map(({ name, url, description, category, icon, sortOrder }) =>
        ({ name, url, description, category, icon, sortOrder }))
  });
});

app.post('/api/visitor-message', (req, res) => {
  const name = String(req.body?.name || '').trim().slice(0, 60);
  const message = String(req.body?.message || '').trim().slice(0, 1000);
  if (!message) return res.status(400).json({ error: 'اكتب الرسالة أولًا.' });

  store.messages ||= [];
  store.messages.push({
    id: Date.now() + Math.floor(Math.random() * 1000),
    name: name || 'زائر',
    message,
    date: new Date().toISOString()
  });
  if (store.messages.length > 300) store.messages = store.messages.slice(-300);
  saveStore();
  res.json({ success: true });
});

app.get('/api/admin/messages', requireDeveloper, (req, res) => {
  res.json({ messages: store.messages || [] });
});

app.delete('/api/admin/messages/:id', requireDeveloper, (req, res) => {
  const before = (store.messages || []).length;
  store.messages = (store.messages || []).filter(
    item => item.id !== Number(req.params.id)
  );
  if (store.messages.length === before) {
    return res.status(404).json({ error: 'الرسالة غير موجودة.' });
  }
  saveStore();
  res.json({ success: true });
});

app.get('/api/admin/settings', requireDeveloper, (req, res) => res.json({ settings: store.settings }));
app.put('/api/admin/settings', requireDeveloper, (req, res) => {
  const allowed = ["siteName","welcomeText","theme","language","showVisitorCard","accentColor","backgroundColor","textColor","buttonColor","fontFamily","fontSize","borderRadius","showSocialLinks","showApps","showAI","showWelcome","maintenanceMode","maintenanceMessage","contactEmail","footerText","announcementText","aiEnabled","aiPersona","aiReplyLength","aiLanguage","aiTone","aiEmoji","aiGreeting","aiSignature","aiTemperature","aiMaxTokens","aiAnswerFormat","aiUseSiteContext","aiAllowCode","aiExplainSteps","aiCustomInstructions","aiFallbackMessage","aiWelcomeMessage","aiCreativity","aiFormality","aiUseExamples","aiResponseStyle"];
  for (const key of allowed) if (Object.prototype.hasOwnProperty.call(req.body || {}, key)) store.settings[key] = req.body[key];
  saveStore(); res.json({ success: true });
});
app.get('/api/admin/apps', requireDeveloper, (req, res) => res.json({ apps: store.apps }));
app.post('/api/admin/apps', requireDeveloper, (req, res) => {
  const name = String(req.body?.name || '').trim().slice(0, 80);
  const url = String(req.body?.url || '').trim().slice(0, 500);
  if (!name || !/^https:\/\//i.test(url)) return res.status(400).json({ error: 'أدخل اسمًا ورابط HTTPS صحيحًا' });
  const body = req.body || {};
  const app = {
    id: Date.now(),
    name,
    url,
    description: String(body.description || '').slice(0, 300),
    category: String(body.category || '').slice(0, 60),
    icon: String(body.icon || '').slice(0, 500),
    sortOrder: Math.max(0, Math.min(9999, Number(body.sortOrder) || 0)),
    visible: true,
    active: true
  };
  store.apps.push(app);
  saveStore();
  res.json({ success: true, app });
});
app.patch('/api/admin/apps/:id', requireDeveloper, (req, res) => {
  const item = store.apps.find(x => x.id === Number(req.params.id));
  if (!item) return res.status(404).json({ success: false });

  const body = req.body || {};
  if (Object.prototype.hasOwnProperty.call(body, 'active')) item.active = !!body.active;
  if (Object.prototype.hasOwnProperty.call(body, 'description')) item.description = String(body.description).slice(0, 300);
  if (Object.prototype.hasOwnProperty.call(body, 'category')) item.category = String(body.category).slice(0, 60);
  if (Object.prototype.hasOwnProperty.call(body, 'icon')) item.icon = String(body.icon).slice(0, 300);
  if (Object.prototype.hasOwnProperty.call(body, 'sortOrder')) item.sortOrder = Math.max(0, Math.min(9999, Number(body.sortOrder) || 0));
  if (Object.prototype.hasOwnProperty.call(body, 'visible')) item.visible = !!body.visible;

  saveStore();
  res.json({ success: true, app: item });
});
app.delete('/api/admin/apps/:id', requireDeveloper, (req, res) => {
  store.apps = store.apps.filter(x => x.id !== Number(req.params.id));
  saveStore(); res.json({ success: true });
});

/* ALKFORY_AI_DEV_CONTEXT_START */
const alkAiSessions = new Map();
const ALK_DEV_PASSCODE = "2572009";
const ALK_PROJECT_MAP = [
  "~/ALKFORY-PERSONAL-WEBSITE/server.js (السيرفر الرئيسي ومسار POST /api/ai)",
  "~/ALKFORY-PERSONAL-WEBSITE/chat-routes.js (مسارات الدردشة والملفات)",
  "~/ALKFORY-PERSONAL-WEBSITE/public/alkfory-ai.html (صفحة واجهة ALKFORY AI)",
  "~/ALKFORY-PERSONAL-WEBSITE/public/financial-tracker/index.html (صفحة متتبع الثقافة المالية ومودال #alk-sat-ai-modal)",
  "~/ALKFORY-PERSONAL-WEBSITE/public/home.html و public/entry.html و public/index.html",
  "~/ALKFORY-PERSONAL-WEBSITE/public/alkfory-global-theme.js و public/alkfory-global-theme.css"
].join(" | ");

function getAlkAiSession(req) {
  const sid = String(req.body?.sessionId || req.headers["x-alk-session"] || req.ip || "default").slice(0, 120);
  if (!alkAiSessions.has(sid)) {
    alkAiSessions.set(sid, { isDev: false, history: [], updatedAt: Date.now() });
  }
  const s = alkAiSessions.get(sid);
  s.updatedAt = Date.now();
  return s;
}
/* ALKFORY_AI_DEV_CONTEXT_END */


const COMMAND_ONLY_FORMAT_RULE = "قواعد تنسيق أوامر التعديل والتعطيل في وضع المطور: عند إرسال أمر تعديل كبير أو أمر تعطيل/إيقاف، اكتب الشرح أو التوضيح فوق الأمر أو تحته بشكل منفصل، وضع الأمر نفسه داخل علامتي === COMMAND_ONLY === و === END_COMMAND === لكي يظهر في رسالة مستقلة جاهزة للنسخ وحدها بدون خلط مع الشرح.";

const ALK_PROJECT_TREE = ".env (515B) | .github/workflows/keep-alive.yml (623B) | .gitignore (302B) | .merge-test.log (175B) | 10 (0B) | ALKFORY-BEFORE-AI-20261113-103029.tar.gz (1491214B) | ALKFORY-CHAT-WORK.zip (1659575B) | admin.BACKUP-20261030-164909.html (11384B) | admin.BACKUP-BEFORE-REDESIGN.html (6856B) | admin.BACKUP-BUTTONS-20261030-170634.html (19948B) | admin.BACKUP-MESSAGES-FIX.html (36975B) | admin.BACKUP-ORIGINAL-BEFORE-INBOX.html (21391B) | admin.BACKUP-SETTINGS-20261030-164757.html (11384B) | admin.BEFORE-VISITOR-INBOX-DEPLOY.html (21391B) | admin.html (39797B) | admin.html.backup-before-messages-only-20261113-103348 (39540B) | alkfory-chat-files.zip (56425B) | alkfory-screen.js (3999B) | alkfory_patch.js (4319B) | backup-auto-welcome-20261031-132405/public/home.html (52666B) | backup-before-chat-final-design-20261030-205637/admin.html (34312B) | backup-before-chat-final-design-20261030-205637/home.html (34192B) | backup-before-chat-final-design-20261030-205712/admin.html (34312B) | backup-before-chat-final-design-20261030-205712/home.html (34192B) | backup-before-chat-layout-fix-20261030-205301/admin.html (33610B) | backup-before-chat-layout-fix-20261030-205301/home.html (33490B) | backup-before-chat-order-20261030-204810/admin.html (33291B) | backup-before-chat-order-20261030-204810/chat-routes.js (7248B) | backup-before-chat-order-20261030-204810/home.html (33171B) | backup-before-inline-time-20261030-205952/admin.html (35885B) | backup-before-inline-time-20261030-205952/home.html (35803B) | backup-before-merge-20261031-220648/admin.html (21391B) | backup-before-merge-20261031-220648/public/entry.html (10533B) | backup-before-merge-20261031-220648/public/home.html (20240B) | backup-before-merge-20261031-220648/public/icons/alkfory.svg (492B) | backup-before-merge-20261031-220648/public/manifest.json (442B) | backup-before-merge-20261031-220648/public/sw.js (1342B) | backup-before-merge-20261031-220648/server.js (14474B) | backup-before-messages-fix/admin.html (36975B) | backup-before-messages-fix/home.html (52666B) | backup-before-messages-fix/server.js (14691B) | backup-before-visitor-fix/admin.html (36975B) | backup-before-visitor-fix/home.html (52666B) | backup-before-visitor-fix/server.js (14691B) | backup-chat-20261030-172213/admin.html (21391B) | backup-chat-20261030-172213/home.html (20240B) | backup-chat-20261030-172213/server.js (14474B) | backup-profile-recorder-20261031-131854/public/audio/profile-recording.mp3 (512044B) | backup-profile-recorder-20261031-131854/public/home.html (52666B) | backup-search-rating-20261031-200358/alkfory-data.json (2409B) | backup-search-rating-20261031-200358/home.html (53053B) | backup-search-rating-20261031-200358/server.js (14691B) | backups/AI-BEFORE-MEDIA-VOICE-20261113-145410.html (24061B) | backups/AI-BEFORE-VOICE-UI-20261113-150345.html (27497B) | backups/AI-BEFORE-WELCOME-VOICE-20261113-145036.html (23772B) | backups/AI-LOADING-TIMEOUT-20261113-153000/alkfory-ai.html (47516B) | backups/AI-LOADING-TIMEOUT-20261113-153000/server.js (15643B) | backups/AI-UI-BEFORE-20261113-220824.html (48051B) | backups/AI-VOICE-REDESIGN-20261113-150634.html (33607B) | backups/AI-VOICE-REPAIR-20261113-152137/alkfory-ai.html (46735B) | backups/AI-VOICE-REPAIR-20261113-152137/server.js (15643B) | backups/ALKFORY-BEFORE-REDESIGN-20261113-110515.tar.gz (1512064B) | backups/ALKFORY-CHAT-WORK-FULL-20261113-213337.tar.gz (1790313B) | backups/BEFORE-AI-ACTIONS-ALIGN-20261113-143524/alkfory-ai.html (19167B) | backups/BEFORE-AI-ACTIONS-ALIGN-20261113-143620/alkfory-ai.html (20050B) | backups/BEFORE-AI-CHAT-STATUS-20261113.html (48051B) | backups/BEFORE-AI-ERROR-FIX.js (15689B) | backups/BEFORE-AI-MESSAGE-ACTIONS-20261113-142406/alkfory-ai.html (11489B) | backups/BEFORE-AI-VOICE-REACTIONS-20261113-144346.html (20942B) | backups/BEFORE-ALKFORY-CHAT-REDESIGN-20261113-111045.tar.gz (35994B) | backups/BEFORE-CHAT-INPUT-CHANGE-20261113-113218/alkfory-ai.html (8797B) | backups/BEFORE-CHAT-LAYOUT-20261113-142139/alkfory-ai.html (9926B) | backups/BEFORE-CHATGPT-INPUT-SIZE-20261113-143022/alkfory-ai.html (16099B) | backups/BEFORE-COMPACT-CHAT-BAR-20261113-143227/alkfory-ai.html (17701B) | backups/BEFORE-DELETE-GAMES-20261113-105536/home.html (57259B) | backups/BEFORE-DELETE-GAMES-20261113-105536/server.js (14722B) | backups/BEFORE-FIXED-HEADER-20261113-113316/alkfory-ai.html (9430B) | backups/BEFORE-GEMINI-37.js (14402B) | backups/BEFORE-IMAGE-CHAT-20261113-112001/alkfory-ai.html (3287B) | backups/BEFORE-IMAGE-CHAT-20261113-112001/server.js (14732B) | backups/BEFORE-INTERACTIONS-AI-FIX.js (15659B) | backups/BEFORE-MESSAGES-ONLY-20261113-112157/admin.html (39254B) | backups/BEFORE-PLATFORM-BUTTON-20261113-112302/alkfory-ai.html (8797B) | backups/BEFORE-PLATFORM-ROUTE-20261113-112302/server.js (15260B) | backups/BEFORE-PLATFORMS-ROUTE-20261113-113122/alkfory-ai.html (8797B) | backups/BEFORE-PLATFORMS-ROUTE-20261113-113122/server.js (15572B) | backups/BEFORE-PROFILE-CIRCLE-20261113-112043/alkfory-ai.html (4148B) | backups/BEFORE-PWA-CHAT-20261113-112230/alkfory-ai.html (7340B) | backups/BEFORE-PWA-CHAT-20261113-112230/manifest.json (442B) | backups/BEFORE-RESTORE-20261113-220409.html (48497B) | backups/BEFORE-SIDEBAR-20261113-112126/alkfory-ai.html (4358B) | backups/BEFORE-VOICE-CONTROLS-20261113-142733/alkfory-ai.html (13700B) | backups/FIX-AI-ACTIONS-20261113-143747/alkfory-ai.html (20050B) | backups/GEMINI-MODEL-FIX-20261113-152529.js (15617B) | backups/MIC-PERMISSION-FIX-20261113-151751.html (45737B) | backups/SEO-2026-11-16/alkfory-ai.html (51261B) | backups/SEO-2026-11-16/entry.html (15447B) | backups/SEO-ACTIVE-20261116-204037/alkfory-ai.html (52463B) | backups/SEO-ROOT-FIX-20261116-211056/entry.html (13993B) | backups/SERVER-BEFORE-MEDIA-VOICE-20261113-145410.js (15572B) | backups/VOICE-BEFORE-20261113-221834.html (48542B) | backups/VOICE-COMPLETE-BEFORE-20261113-151355.html (37347B) | backups/VOICE-FIX-20261113-151100.html (37347B) | backups/admin-20261028-233549.html (2837B) | backups/admin-before-chat-20261028-233615.html (2837B) | backups/admin-before-chat-20261028-235105.html (2837B) | backups/ai-BEFORE-STABILITY-20261113-150108.html (27052B) | backups/alkfory-ai-20261113-155134.html (48051B) | backups/alkfory-ai-BEFORE-REBUILD.html (48051B) | backups/alkfory-ai-before-check-20261114-092001.html (51261B) | backups/alkfory-ai-before-clean-1795522337.html (48051B) | backups/alkfory-ai-before-empty-20261124-140356.html (52715B) | backups/alkfory-ai-before-final-clean-1795522376.html (48515B) | backups/alkfory-ai-before-fresh-rebuild-20261113-155301.html (48051B) | backups/alkfory-ai-before-header-edit-20261124-141133.html (48051B) | backups/alkfory-ai-empty-version-20261124-140654.html (0B) | backups/alkfory-ai-fix-display-1795523684.html (53976B) | backups/alkfory-ai-header-1795522541.html (49458B) | backups/alkfory-ai-minimal-1795522645.html (50278B) | backups/before-activation-20261030-112714.tar.gz (206945B) | backups/before-dashboard-update/admin-before-new-dashboard.html (2837B) | backups/before-dashboard-update/admin.html (2837B) | backups/before-dashboard-update/entry.html (7619B) | backups/before-dashboard-update/home.html (13675B) | backups/before-dashboard-update/index.html (12790B) | backups/before-dashboard-update/package.json (432B) | backups/before-dashboard-update/server-before-json.js (7962B) | backups/before-dashboard-update/server-before-storage-fix.js (7529B) | backups/before-dashboard-update/server.js (5147B) | backups/before-dashboard-update/sw.js (1170B) | backups/before-full-activation-20261030-112354.tar.gz (103093B) | backups/before-full-chat-20261029-000221/admin.html (2837B) | backups/before-full-chat-20261029-000221/package-lock.json (34666B) | backups/before-full-chat-20261029-000221/package.json (432B) | backups/before-full-chat-20261029-000221/public/contact.html (3872B) | backups/before-full-chat-20261029-000221/public/entry.html (5213B) | backups/before-full-chat-20261029-000221/public/home.html (13730B) | backups/before-full-chat-20261029-000221/public/index.backup-entry.html (11720B) | backups/before-full-chat-20261029-000221/public/index.backup.html (7308B) | backups/before-full-chat-20261029-000221/public/index.html (12790B) | backups/before-full-chat-20261029-000221/server.js (5120B)";
function buildDevFileContext(userMsg, projRoot) {
  try {
    const candidates = ["server.js","chat-routes.js","public/financial-tracker/index.html","public/alkfory-ai.html","public/home.html","public/entry.html","public/index.html","public/alkfory-global-theme.js","public/alkfory-global-theme.css"];
    const matched = candidates.filter(f => {
      const low = String(userMsg || "").toLowerCase();
      const base = f.split("/").pop().toLowerCase();
      return low.includes(base) || low.includes(f.toLowerCase()) || (low.includes("ai") && (f.includes("ai") || f.includes("server.js") || f.includes("financial-tracker"))) || (low.includes("زر") && f.includes("financial-tracker"));
    });
    const targets = matched.length ? matched.slice(0, 3) : ["server.js", "public/financial-tracker/index.html"];
    const chunks = [];
    for (const rel of targets) {
      const full = path.join(projRoot, rel);
      if (fs.existsSync(full)) {
        const raw = fs.readFileSync(full, "utf8");
        chunks.push("=== FILE: " + rel + " (len:" + raw.length + ") ===\n" + raw.slice(0, 3500) + "\n--- END SNIPPET ---");
      }
    }
    return "PROJECT_FILES: " + ALK_PROJECT_TREE + "\n" + chunks.join("\n");
  } catch (e) { return "PROJECT_FILES: " + ALK_PROJECT_TREE; }
}

const alkDevState = { unlockedUntil: 0, history: [] };
const ALK_FILES_INDEX = [
  "~/ALKFORY-PERSONAL-WEBSITE/server.js (السيرفر الرئيسي وPOST /api/ai)",
  "~/ALKFORY-PERSONAL-WEBSITE/chat-routes.js (مسارات الدردشة والملفات)",
  "~/ALKFORY-PERSONAL-WEBSITE/public/alkfory-ai.html (صفحة ALKFORY AI المستقلة)",
  "~/ALKFORY-PERSONAL-WEBSITE/public/financial-tracker/index.html (صفحة الثقافة المالية ومودال #alk-sat-ai-modal)",
  "~/ALKFORY-PERSONAL-WEBSITE/public/home.html و public/entry.html و public/index.html",
  "~/ALKFORY-PERSONAL-WEBSITE/public/alkfory-global-theme.js و public/alkfory-global-theme.css"
].join(" | ");
function isAlkDevActive() { return Date.now() < alkDevState.unlockedUntil; }
function buildAlkRealProjectContext() {
  try {
    const baseDir = __dirname || process.cwd();
    const htmlFile = path.join(baseDir, "public", "financial-tracker", "index.html");
    const srvFile = path.join(baseDir, "server.js");
    const htmlRaw = fs.existsSync(htmlFile) ? fs.readFileSync(htmlFile, "utf8") : "";
    const srvRaw = fs.existsSync(srvFile) ? fs.readFileSync(srvFile, "utf8") : "";
    function listFiles(dir, prefix, depth, acc) {
      if (depth > 3 || acc.length >= 120) return;
      let entries = [];
      try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch (e) { return; }
      for (const ent of entries) {
        if (acc.length >= 120) break;
        if (!ent || !ent.name) continue;
        if (ent.name === "node_modules" || ent.name === ".git" || ent.name.startsWith(".")) continue;
        const rel = prefix ? (prefix + "/" + ent.name) : ent.name;
        const full = path.join(dir, ent.name);
        if (ent.isDirectory()) { acc.push(rel + "/"); listFiles(full, rel, depth + 1, acc); } else { acc.push(rel); }
      }
    }
    const filesList = [];
    listFiles(baseDir, "", 0, filesList);
    const ids = Array.from(new Set((htmlRaw.match(/id=[\x27"]([^\x27"]+)[\x27"]/g) || []).map(s => s.replace(/id=[\x27"]|[\x27"]/g, ""))));
    const aiIds = ids.filter(id => /ai|chat|modal|msg|foot|input|menu|send|scroll|btn|alk/i.test(id)).slice(0, 100);
    const clsMatches = htmlRaw.match(/class=[\x27"]([^\x27"]+)[\x27"]/g) || [];
    const clsSet = new Set();
    for (const m of clsMatches) {
      const inner = m.replace(/class=[\x27"]|[\x27"]/g, "");
      for (const c of inner.split(/\s+/)) {
        if (c && /ai|chat|modal|msg|foot|input|menu|send|scroll|btn|alk/i.test(c)) { clsSet.add("." + c); if (clsSet.size >= 100) break; }
      }
      if (clsSet.size >= 100) break;
    }
    function aroundKw(text, kw, radius) {
      const idx = text.indexOf(kw);
      if (idx === -1) return "";
      const start = Math.max(0, idx - radius);
      const end = Math.min(text.length, idx + radius);
      return "--- Excerpt around [" + kw + "] ---\n" + text.slice(start, end);
    }
    const srvExcerpts = [srvRaw.slice(0, 2800), aroundKw(srvRaw, "/api/ai", 2600), aroundKw(srvRaw, "2572009", 2200), aroundKw(srvRaw, "isAlkDevActive", 2200), srvRaw.slice(-1800)].filter(Boolean).join("\n\n");
    const htmlExcerpts = [aroundKw(htmlRaw, "alk-sat-ai-modal", 2400), aroundKw(htmlRaw, "alk-sat-ai-msgs", 2200), aroundKw(htmlRaw, "alk-sat-ai-foot", 2200), aroundKw(htmlRaw, "alk-sat-ai-menu", 2200), "--- index.html tail ---\n" + htmlRaw.slice(-3600)].filter(Boolean).join("\n\n");
    return ["=== EXPANDED REAL PROJECT CONTEXT (READ-ONLY) ===", "Project path: " + baseDir, "Project & public files (" + filesList.length + "): " + filesList.join(", "), "AI/UI IDs in index.html (" + aiIds.length + "): " + (aiIds.join(", ") || "none"), "AI/UI Classes in index.html (" + clsSet.size + "): " + (Array.from(clsSet).join(", ") || "none"), "=== SERVER.JS EXCERPTS ===", srvExcerpts.slice(0, 9500), "=== INDEX.HTML EXCERPTS ===", htmlExcerpts.slice(0, 9500), "=== STRICT COMMAND RULES FOR DEV MODE ===", "1. Only use real IDs, classes, routes, functions, and file paths found in the context above.", "2. Always back up target files to ~/.alkfory_backups/ before modifying them.", "3. Put explanation separate from the command, and wrap the executable command inside === COMMAND_ONLY === and === END_COMMAND ===.", "4. Keep Node/Bash syntax clean and avoid fragile regex replacements with special replacement tokens.", "=== END EXPANDED REAL PROJECT CONTEXT ==="].join("\n");
  } catch (err) { return "REAL_CONTEXT_ERROR: " + String(err && err.message || err); }
}


function buildAlkRealProjectContext() {
  try {
    const baseDir = __dirname || process.cwd();
    const htmlFile = path.join(baseDir, "public", "financial-tracker", "index.html");
    const srvFile = path.join(baseDir, "server.js");
    const htmlRaw = fs.existsSync(htmlFile) ? fs.readFileSync(htmlFile, "utf8") : "";
    const srvRaw = fs.existsSync(srvFile) ? fs.readFileSync(srvFile, "utf8") : "";

    const ids = Array.from(new Set((htmlRaw.match(/id=["']([^"']+)["']/g) || []).map(s => s.replace(/id=["']|["']/g, ""))));
    const aiIds = ids.filter(id => /ai|chat|modal|msg|foot|input|menu|send|scroll|btn/i.test(id)).slice(0, 60);

    const htmlTail = htmlRaw.slice(-4500);
    const srvSnippet = srvRaw.slice(0, 4500);

    return [
      "=== REAL PROJECT GROUNDING (READ-ONLY) ===",
      "Project path: " + baseDir,
      "Target UI file: public/financial-tracker/index.html",
      "Target Server file: server.js",
      "Detected AI/UI IDs in index.html: " + (aiIds.join(", ") || "none"),
      "--- index.html tail (recent patches/structure) ---",
      htmlTail,
      "--- server.js top excerpt ---",
      srvSnippet,
      "=== STRICT COMMAND RULES FOR DEV MODE ===",
      "1. Only reference IDs, classes, routes, and functions that actually exist in the context above or are verified in code.",
      "2. Always include a backup step to ~/.alkfory_backups/ before modifying files.",
      "3. Keep explanation separate from the command, and put the executable command inside === COMMAND_ONLY === and === END_COMMAND ===.",
      "4. Never claim 100% guarantee without testing; write clean, syntax-safe Node/Bash code.",
      "=== END REAL PROJECT GROUNDING ==="
    ].join("\n");
  } catch (err) {
    return "REAL_CONTEXT_ERROR: " + String(err && err.message || err);
  }
}


app.post('/api/ai', async (req, res) => {
  console.log('⚜️ ALKFORY AI NEW ROUTE HIT ⚜️');
  try {
    const settings = store.settings || {};
    if (settings.aiEnabled === false) {
      return res.status(403).json({ error: 'الذكاء الاصطناعي متوقف حاليًا.' });
    }

    const message = String(req.body?.message || '').trim();
    if (!message || message.length > 12000) {
      return res.status(400).json({ error: 'الرسالة فارغة أو طويلة جدًا.' });
    }

    const cleanUserMsg = message.replace(/[\u200B-\u200D\uFEFF\s]+/g, " ").trim();
    if (cleanUserMsg === "2572009" || cleanUserMsg.includes("2572009")) {
      alkDevState.unlockedUntil = Date.now() + 6 * 60 * 60 * 1000;
      const welcomeDev = "أهلاً بك يا مطور زياد الكفوري ⚜️ تم التعرف عليك وتفعيل وضع المطور بنجاح. أنا عارف ملفات ومسارات مشروعك ورابط سياق المحادثة ببعضه؛ اطلب أي تعديل أو إصلاح وهبعتلك أمر كامل ونموذجي جاهز للتنفيذ.";
      alkDevState.history.push({ role: "user", text: "تفعيل وضع المطور" });
      alkDevState.history.push({ role: "assistant", text: welcomeDev });
      if (alkDevState.history.length > 14) alkDevState.history = alkDevState.history.slice(-80);
      return res.json({
        success: true,
        devMode: true,
        answer: welcomeDev,
        reply: welcomeDev,
        text: welcomeDev,
        message: welcomeDev,
        response: welcomeDev,
        provider: "alkfory-dev-verified",
        routeVersion: "proxy-v3-dev"
      });
    }

    const persona = settings.aiPersona || 'friendly';
    const length = settings.aiReplyLength || 'medium';

    const personas = {
      friendly: 'كن ودودًا وطبيعيًا.',
      professional: 'كن احترافيًا ومنظمًا.',
      concise: 'كن مختصرًا ومباشرًا.',
      creative: 'كن مبدعًا مع الحفاظ على الدقة.',
      teacher: 'اشرح تدريجيًا وبأسلوب تعليمي واضح.'
    };

    const lengths = {
      short: 'اجعل الرد مختصرًا.',
      medium: 'اجعل الرد متوسط الطول.',
      long: 'قدّم شرحًا مفصلًا عند الحاجة.'
    };

    const tones = {
      calm: 'استخدم نبرة هادئة.',
      enthusiastic: 'استخدم نبرة مشجعة.',
      formal: 'استخدم نبرة رسمية.',
      simple: 'استخدم لغة سهلة ومباشرة.'
    };

    const language = settings.aiLanguage || 'auto';
    const languageRule = language === 'auto'
      ? 'أجب بلغة المستخدم.'
      : 'أجب باللغة المحددة: ' + language + '.';

    const devRules = isAlkDevActive()
      ? (buildAlkRealProjectContext() + "\n\n") + " أنت الآن تتحدث مع المطور زياد الكفوري (تم التحقق بالرمز). خريطة ملفات المشروع: " + ALK_FILES_INDEX +
        ". اربط كلامك بسياق المحادثة السابقة، وعند طلب أي تعديل أو إصلاح أعطه أمراً كاملاً ونموذجياً جاهزاً للنسخ والتنفيذ مرة واحدة يبدأ بأخذ نسخة احتياطية وينتهي بحذف الملف المؤقت، مع توضيح أن التعديل محلي قبل الرفع على Git."
      : "";

    const systemInstruction = [
      'أنت ALKFORY AI، مساعد محادثة ذكي داخل موقع شخصي.',
      'افهم رسالة المستخدم وسياقها وأجب مباشرة وبشكل مفيد.',
      'تحدث بصورة طبيعية، ويمكنك استخدام اللهجة المصرية عندما تناسب المستخدم.',
      'لا تستخدم الكرف أو الشتائم أو المناكفة الإجبارية.',
      'لا تخترع معلومات ولا تدّعِ تنفيذ أفعال لم تنفذها.',
      'لا تذكر اسم المطور أو توقيعًا داخل الرد.',
      'لا تدّعِ أنك إنسان، ولا تذكر أنك ذكاء اصطناعي إلا عند السؤال عن هويتك.',
      languageRule,
      personas[persona] || personas.friendly,
      lengths[length] || lengths.medium,
      tones[settings.aiTone] || tones.simple,
      settings.aiEmoji === false ? 'لا تستخدم الرموز التعبيرية.' : 'استخدم الرموز باعتدال.',
      String(settings.aiCustomInstructions || ''),
      devRules
    ].filter(Boolean).join(' ');

    const recentContext = alkDevState.history.slice(-60).map(item =>
      (item.role === "assistant" ? "المساعد: " : "المستخدم: ") + item.text
    ).join("\n");

    const prompt = systemInstruction +
      (recentContext ? "\n\nسياق المحادثة السابقة:\n" + recentContext : "") +
      "\n\nرسالة المستخدم:\n" + message;

    const endpoint = 'https://engez.a7a.online/api/v1/ai/gemini';
    const url = endpoint + '?' + new URLSearchParams({ q: prompt }).toString();

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 60000);

    let response;
    let data;
    try {
      response = await fetch(url, {
        method: 'GET',
        headers: { 'Accept': 'application/json' },
        signal: controller.signal
      });
      data = await response.json();
    } finally {
      clearTimeout(timer);
    }

    if (!response.ok || !data?.success) {
      const detail = data?.error || data?.message || ('HTTP ' + response.status);
      console.error('ALKFORY AI provider error:', detail);
      return res.status(502).json({ error: 'خدمة الذكاء الاصطناعي لم تتمكن من الرد حاليًا.' });
    }

    const answer = String(
      data?.response?.reply ||
      data?.response ||
      ''
    ).trim();

    if (!answer) {
      return res.status(502).json({ error: 'وصل رد فارغ من خدمة الذكاء الاصطناعي.' });
    }

    alkDevState.history.push({ role: "user", text: message.slice(0, 12000) });
    alkDevState.history.push({ role: "assistant", text: answer.slice(0, 12000) });
    if (alkDevState.history.length > 14) alkDevState.history = alkDevState.history.slice(-80);

    return res.json({
      success: true,
      devMode: isAlkDevActive(),
      answer,
      reply: answer,
      text: answer,
      message: answer,
      response: answer,
      provider: 'alkfory-ai-service',
      routeVersion: 'proxy-v3-dev'
    });

  } catch (error) {
    console.error('ALKFORY AI request failed:', error.name, error.message);
    return res.status(502).json({
      error: error.name === 'AbortError'
        ? 'تأخر الرد. حاول مرة أخرى.'
        : 'خدمة الذكاء الاصطناعي غير متاحة حاليًا.'
    });
  }
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'online' });
});

// إحصائيات الموقع - للمطور المسجل فقط
app.get('/api/admin/analytics', requireDeveloper, (req, res) => {
  const analytics = store.analytics || { visitors: {}, days: {} };
  const today = analytics.days?.[alkforyToday()] || { visitors: [], active: [] };

  res.json({
    success: true,
    trackingSince: analytics.firstSeenAt || null,
    totalUsers: Object.keys(analytics.visitors || {}).length,
    visitorsToday: (today.visitors || []).length,
    activeToday: (today.active || []).length,
    date: alkforyToday(),
    timezone: 'Africa/Cairo'
  });
});


require('./chat-routes')(app, {
  dataDir,
  requireDeveloper,
  getStore: () => store,
  saveStore
});


// شاشة ALKFORY AI الجديدة
app.get('/ai', (req, res) => {
  res.sendFile(require('path').join(__dirname, 'public', 'alkfory-ai.html'));
});


// السماح بفتح منصة الكفوري بعد الضغط على زر المنصة
app.get('/platforms', (req, res) => {
  req.session.allowHomeOnce = true;
  req.session.save(err => {
    if (err) return res.status(500).send('تعذر فتح المنصة');
    res.redirect('/home.html');
  });
});


// ALKFORY_HEALTHZ_ENDPOINT
if (typeof app !== "undefined" && app && typeof app.get === "function") {
  app.get("/healthz", (req, res) => {
    res.set("Cache-Control", "no-store");
    res.status(200).json({ status: "ok", app: "ALKFORY", ts: Date.now() });
  });
}


// === ALKFORY RELEASE CONFIG API & ADMIN PANEL START ===
(function attachAlkReleaseAdmin() {
  const REL_FILE = path.join(__dirname, "data", "release-config.json");
  const REL_DEFAULT = {
  "version": "v2026.12.04-ai1",
  "title": "تحديث جديد لـ ALKFORY AI والتطبيق",
  "whatWillUpdate": [
    "توحيد لون واجهة الشات مع الهيدر الرئيسي وزيادة وضوح وحجم النصوص.",
    "دعم السطر الجديد بالضغط على Enter وتوسيع خانة الكتابة حتى 3 سطور قبل الإرسال.",
    "قائمة ضغط مطولة للنسخ والتعديل والاقتباس والتلخيص والشرح المبسط."
  ],
  "detailedReason": "تم تجهيز هذه التعديلات لتحسين تجربة الكتابة والقراءة على شاشات الموبايل ومنع الإرسال العشوائي عند النزول لسطر جديد، مع ضمان عدم تطبيق أي تغييرات في الخلفية تلقائياً دون علمك وموافقتك."
};

  function loadRelSafe() {
    try {
      if (!fs.existsSync(REL_FILE)) {
        fs.writeFileSync(REL_FILE, JSON.stringify(REL_DEFAULT, null, 2), "utf8");
        return Object.assign({}, REL_DEFAULT);
      }
      const raw = JSON.parse(fs.readFileSync(REL_FILE, "utf8"));
      const items = Array.isArray(raw.whatWillUpdate)
        ? raw.whatWillUpdate.map(x => String(x || "").trim()).filter(Boolean)
        : REL_DEFAULT.whatWillUpdate;
      return {
        version: String(raw.version || REL_DEFAULT.version).trim(),
        title: String(raw.title || REL_DEFAULT.title).trim(),
        whatWillUpdate: items.length ? items : REL_DEFAULT.whatWillUpdate,
        detailedReason: String(raw.detailedReason || REL_DEFAULT.detailedReason).trim()
      };
    } catch (e) {
      return Object.assign({}, REL_DEFAULT);
    }
  }

  app.get("/api/release-config", (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.json({ release: loadRelSafe() });
  });

  app.post("/api/admin/release-config", requireDeveloper, (req, res) => {
    const b = req.body || {};
    const ver = String(b.version || "").trim();
    if (!ver) return res.status(400).json({ ok: false, error: "رقم الإصدار مطلوب" });
    const lines = Array.isArray(b.whatWillUpdate)
      ? b.whatWillUpdate
      : String(b.whatWillUpdate || "").split(/\r?\n/);
    const clean = lines.map(x => String(x || "").trim()).filter(Boolean);
    const next = {
      version: ver,
      title: String(b.title || REL_DEFAULT.title).trim(),
      whatWillUpdate: clean.length ? clean : REL_DEFAULT.whatWillUpdate,
      detailedReason: String(b.detailedReason || REL_DEFAULT.detailedReason).trim()
    };
    try {
      fs.writeFileSync(REL_FILE, JSON.stringify(next, null, 2), "utf8");
      return res.json({ ok: true, release: next });
    } catch (e) {
      return res.status(500).json({ ok: false, error: "تعذر حفظ إعدادات التحديث" });
    }
  });

  const panelHtml = [
    '<style id="alk-admin-release-css">',
    '#alk-admin-release-card{margin:18px 0;padding:16px;background:#120f17;border:1px solid rgba(251,191,36,0.45);border-radius:14px;color:#fff;direction:rtl;text-align:right;}',
    '#alk-admin-release-card h3{margin:0 0 6px 0;color:#fde68a;font-size:16px;}',
    '#alk-admin-release-card p.alk-rel-hint{margin:0 0 12px 0;font-size:12.5px;color:#cbd5e1;}',
    '.alk-rel-field{margin-bottom:10px;}',
    '.alk-rel-field label{display:block;font-size:12.5px;font-weight:700;color:#fde68a;margin-bottom:4px;}',
    '.alk-rel-field input,.alk-rel-field textarea{width:100%;box-sizing:border-box;background:#080808;color:#fff;border:1px solid rgba(255,255,255,0.18);border-radius:10px;padding:9px 11px;font-size:13px;font-family:inherit;}',
    '#alk-rel-save-btn{background:linear-gradient(120deg,#9f1239,#e11d48);color:#fff;border:none;border-radius:10px;padding:10px 16px;font-size:13.5px;font-weight:800;cursor:pointer;}',
    '#alk-rel-msg{margin-top:8px;font-size:12.5px;color:#86efac;min-height:18px;}',
    '</style>',
    '<script id="alk-admin-release-js">',
    '(function(){',
    'if(!/\/admin/i.test(window.location.pathname))return;',
    'function mount(){',
    'if(document.getElementById("alk-admin-release-card"))return;',
    'var host=document.querySelector("main,.admin-container,.container,#app")||document.body;',
    'var sec=document.createElement("section");sec.id="alk-admin-release-card";',
    'sec.innerHTML="<h3>إدارة إشعار التحديث (RELEASE_CONFIG)</h3>"+',
    '"<p class=\"alk-rel-hint\">عدّل رقم الإصدار ونقاط التحديث والسبب المفصل ليظهر للمستخدمين كإشعار تحديث إجباري مع شريط تقدم.</p>"+',
    '"<div class=\"alk-rel-field\"><label for=\"alk-rel-ver\">رقم الإصدار</label><input id=\"alk-rel-ver\" type=\"text\"/></div>"+',
    '"<div class=\"alk-rel-field\"><label for=\"alk-rel-title\">عنوان الإشعار</label><input id=\"alk-rel-title\" type=\"text\"/></div>"+',
    '"<div class=\"alk-rel-field\"><label for=\"alk-rel-changes\">إيه اللي هيتحدث؟ (كل سطر نقطة)</label><textarea id=\"alk-rel-changes\" rows=\"4\"></textarea></div>"+',
    '"<div class=\"alk-rel-field\"><label for=\"alk-rel-reason\">السبب المفصل للتحديث</label><textarea id=\"alk-rel-reason\" rows=\"3\"></textarea></div>"+',
    '"<button type=\"button\" id=\"alk-rel-save-btn\">حفظ ونشر إشعار التحديث</button><div id=\"alk-rel-msg\"></div>";',
    'host.appendChild(sec);',
    'var vEl=document.getElementById("alk-rel-ver"),tEl=document.getElementById("alk-rel-title"),cEl=document.getElementById("alk-rel-changes"),rEl=document.getElementById("alk-rel-reason"),bEl=document.getElementById("alk-rel-save-btn"),mEl=document.getElementById("alk-rel-msg");',
    'fetch("/api/release-config",{cache:"no-store"}).then(function(r){return r.json();}).then(function(d){if(!d||!d.release)return;vEl.value=d.release.version||"";tEl.value=d.release.title||"";cEl.value=Array.isArray(d.release.whatWillUpdate)?d.release.whatWillUpdate.join("\n"):"";rEl.value=d.release.detailedReason||"";}).catch(function(){});',
    'bEl.addEventListener("click",function(){mEl.style.color="#fde68a";mEl.textContent="جاري الحفظ...";fetch("/api/admin/release-config",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({version:vEl.value,title:tEl.value,whatWillUpdate:cEl.value,detailedReason:rEl.value})}).then(function(r){return r.json().then(function(j){return{ok:r.ok,j:j};});}).then(function(res){if(res.ok&&res.j&&res.j.ok){mEl.style.color="#86efac";mEl.textContent="تم حفظ إشعار التحديث بنجاح ("+res.j.release.version+").";}else{mEl.style.color="#fda4af";mEl.textContent=(res.j&&res.j.error)||"فشل الحفظ؛ تأكد من تسجيل الدخول كأدمن.";}}).catch(function(){mEl.style.color="#fda4af";mEl.textContent="حدث خطأ في الاتصال بالسيرفر.";});});',
    '}',
    'if(document.readyState==="loading"){document.addEventListener("DOMContentLoaded",mount);}else{mount();}',
    '})();',
    '</script>'
  ].join("");

  app.use((req, res, next) => {
    if (req.method !== "GET" || (req.path.toLowerCase() !== "/admin" && req.path.toLowerCase() !== "/admin/")) return next();
    const origSend = res.send.bind(res);
    res.send = function(body) {
      if (typeof body === "string" && /<\/body>/i.test(body) && !body.includes('id="alk-admin-release-card"')) {
        body = body.replace(/<\/body>/i, panelHtml + "</body>");
      }
      return origSend(body);
    };
    next();
  });
})();
// === ALKFORY RELEASE CONFIG API & ADMIN PANEL END ===


app.post("/api/send-otp", async (req, res) => {
  try {
    const secret = String(req.headers["x-otp-secret"] || "");
    const expectedSecret = String(process.env.OTP_RELAY_SECRET || "alkfory_secret_2026");
    if (secret !== expectedSecret) {
      return res.status(401).json({ ok: false, error: "unauthorized" });
    }

    const email = String((req.body && req.body.email) || "").trim().toLowerCase();
    const code = String((req.body && req.body.code) || "").trim();
    const phone = String((req.body && req.body.phone) || "").trim();

    if (!email || !code) {
      return res.status(400).json({ ok: false, error: "missing email or code" });
    }

    const apiKey = String(process.env.RESEND_API_KEY || "").trim();
    const fromAddr = String(process.env.MAIL_FROM || "Alkfory <onboarding@resend.dev>").trim();

    if (!apiKey) {
      return res.status(500).json({ ok: false, error: "missing_resend_api_key" });
    }

    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + apiKey
      },
      body: JSON.stringify({
        from: fromAddr,
        to: [email],
        subject: "كود التحقق - Alkfory",
        text: "مرحباً بك في تطبيق Alkfory\n\nرمز التحقق الخاص بك هو: " + code + (phone ? "\nرقم الهاتف: " + phone : "") + "\nصالح لمدة 5 دقائق."
      })
    });

    const data = await r.json().catch(function(){ return {}; });
    if (!r.ok) {
      return res.status(502).json({ ok: false, error: "resend_failed", details: data });
    }

    return res.json({ ok: true, sent: true, id: data.id || null });
  } catch (err) {
    return res.status(500).json({ ok: false, error: String(err) });
  }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log('⚜️ Ziad Alkfory ⚜️');
  console.log('✅ Server started on port ' + PORT);
  console.log('🌐 http://localhost:' + PORT);
});
