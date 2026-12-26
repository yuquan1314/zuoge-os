(() => {
  'use strict';

  const CFG_KEY = 'zuoge_os_cfg_v1';
  const DATA_KEY = 'zuoge_os_data_v1';
  const SHA_KEY = 'zuoge_os_sha_v1';
  const BASE_KEY = 'zuoge_os_sync_base_v1';
  const DIRTY_KEY = 'zuoge_os_dirty_v1';
  const THEME_KEY = 'zuoge_os_theme_v1';

  // 统一 1.5px 描边线性 SVG 图标集（零外部 CDN，零 Emoji）
  const ICO = {
    check: '<svg class="ic ic-sm" viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg>',
    edit: '<svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4z"/></svg>',
    x: '<svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12"/></svg>',
    copy: '<svg class="ic ic-sm" viewBox="0 0 24 24"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
    pin: '<svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/></svg>',
    undo: '<svg class="ic ic-sm" viewBox="0 0 24 24"><polyline points="9 14 4 9 9 4"/><path d="M20 20v-7a4 4 0 0 0-4-4H4"/></svg>'
  };

  const DEFAULT_TRAINING_PLAN = {
    activeStage: 1,
    stages: [
      {
        stage: 1,
        name: '阶段 1 · 稳节奏期（第 1–2 周）',
        summary: '每周 3 次有氧爬坡 40min（坡12 速4.4）',
        fallback: '低门槛兜底：不想去健身房 → 操场快走 20min 也算打卡完成',
        items: ['健身房爬坡 40min（坡 12 / 速 4.4，心率微喘能说话）', '练后小腿/大腿拉伸 5min', '目标：先守住不断档，不硬上大重量']
      },
      {
        stage: 2,
        name: '阶段 2 · 力量+有氧期（第 3–8 周）',
        summary: '每周 3 次上肢/核心力量 + 20–30min 有氧',
        fallback: '先做力量再做有氧；状态差时只保底 20min 有氧',
        items: ['上肢（重点）：卧推 / 推举 / 高位下拉 / 坐姿划船（各 3×12）', '下肢与核心：深蹲或腿举 3×12 + 平板支撑 3 组', '收尾有氧：爬坡或快走 20–30min']
      }
    ]
  };

  // 公开仓绝不含个人隐私数据，仅作未连接 Token 时的占位演示
  const DEMO_STATE = {
    version: 4,
    updatedAt: new Date().toISOString(),
    updatedBy: 'Demo',
    user: { nickname: '演示用户', heightCm: 170, startWeightKg: 80.0, targetWeightKg: 65.0 },
    aiMessage: {
      date: todayStr(),
      author: 'AI 管家',
      text: '点右上角设置填入 GitHub Fine-grained Token，即可直连私有仓 zuoge-os-data 实现双向同步与私密拍照打卡。'
    },
    streak: { currentDays: 2, bestDays: 2, lastCheckDate: '', history: [] },
    schedule: [
      { id: 's1', start: '08:20', end: '09:15', title: '起床 + 食堂早饭', location: '食堂', rule: '高蛋白低油早饭，不点外卖', tag: 'routine' },
      { id: 's2', start: '09:15', end: '12:40', title: '上午专注块', location: '实验室', rule: '专心主线，白天不打游戏', tag: 'focus' },
      { id: 's3', start: '12:40', end: '13:45', title: '午饭 + 趴休 30 分钟', location: '食堂', rule: '一荤两素半份饭', tag: 'meal' },
      { id: 's4', start: '13:45', end: '17:30', title: '下午专注块', location: '实验室', rule: '跑通代码后做 3 分钟原理复盘', tag: 'focus' },
      { id: 's5', start: '17:30', end: '19:45', title: '晚饭 → 消化后运动', location: '健身房', rule: '七分饱晚饭，消化 30 分钟去爬坡 40min', tag: 'fitness' },
      { id: 's6', start: '19:45', end: '21:15', title: '轻收尾复盘', location: '实验室', rule: '核对今日任务与记账', tag: 'focus' },
      { id: 's7', start: '21:15', end: '23:30', title: '正当放松时段', location: '自由', rule: '23:30 准点撤离回寝室', tag: 'play' },
      { id: 's8', start: '23:30', end: '08:20', title: '回寝室睡觉', location: '寝室', rule: '沾床禁刷短视频', tag: 'sleep' }
    ],
    deadlines: [{ id: 'd1', title: '演示死线任务', date: todayStr(), priority: 'P0' }],
    tasks: [{ id: 't1', title: '点击右上角设置连接私有数据仓', tag: '配置', done: false, archived: false, date: todayStr() }],
    redlines: {
      date: todayStr(),
      items: [
        { id: 'r1', label: '吃食堂不点外卖', done: false },
        { id: 'r2', label: '拒绝夜宵炸物', done: false },
        { id: 'r3', label: '白天不打游戏', done: false },
        { id: 'r4', label: '沾床不刷短视频', done: false }
      ]
    },
    finance: {
      weekStart: todayStr(),
      weeklyIncome: 350,
      weeklyBudget: 245,
      dailyLimit: 35,
      savingsPool: 45,
      note: '配置 Token 后将加载你在私有仓中的真实预算、心愿池与账单。',
      wishlist: [{ id: 'wl-demo', name: '演示心愿装备', price: 60, done: false, note: '用每周结余攒钱拿下' }],
      subscriptions: [{ id: 'sub-demo', name: '演示订阅项', monthlyCny: 15, active: true, note: '示例' }],
      debts: [],
      incomes: [],
      expenses: [],
      monthlyArchive: {}
    },
    fitness: {
      weeklyClimbTarget: 3,
      dailyCalorieTarget: 1750,
      weekStart: todayStr(),
      trainingPlan: structuredClone(DEFAULT_TRAINING_PLAN),
      workouts: [],
      climbs: [],
      weights: [
        { date: '2026-12-13', kg: 80.6 },
        { date: '2026-12-14', kg: 80.3 },
        { date: '2026-12-15', kg: 80.1 },
        { date: todayStr(), kg: 79.8 }
      ],
      measurements: [],
      mealPhotos: [],
      rules: [
        '永不连续两天摆烂：破戒 1 次不算失败，下一顿立刻回归正常饮食。',
        '晚饭七分饱，消化半小时直接去运动。'
      ]
    },
    pinnedMemos: [{ id: 'pm-demo', title: '置顶长期备忘示例：重要提醒常驻顶部不被刷下去', done: false, createdAt: todayStr() }],
    personalHabits: {
      rhythm: { weeklyLimit: 2, logs: [] },
      handCare: { startDate: todayStr(), bestDays: 1, lastCheckDate: '', resetCount: 0, photos: [] },
      bodyCheck: { photos: [] }
    },
    inbox: [
      { id: 'ai-demo', role: 'ai', author: 'AI 管家', time: `${todayStr()} 09:00`, tag: 'AI回复', archived: false, text: '有计划就点消息下方的「转任务」，选好日期后会出现在今日页。' }
    ]
  };

  let cfg = loadCfg();
  let state = normalizeState(loadLocalState() || structuredClone(DEMO_STATE));
  let remoteSha = localStorage.getItem(SHA_KEY) || '';
  let remoteBase = loadRemoteBase();
  let isDirty = localStorage.getItem(DIRTY_KEY) === '1';
  let pushTimer = null;
  let syncController = null;
  let pendingSyncConflict = null;
  let lastSyncAttempt = 0;
  let lastSyncTime = '';
  let revision = 0;
  let toastTimer = null;
  let noticeTimer = null;
  let allEntries = false;
  let editingTaskId = null;
  let taskEditBase = null;
  let sourceNoteId = null;
  const el = (id) => document.getElementById(id);
  const newId = () => window.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const localKey = (name) => `zuoge_os_${name}_${cfg.token ? JSON.stringify([cfg.owner, cfg.repo, cfg.path]) : 'demo'}`;
  let focus = null;
  let focusTicker = null;

  let currentTab = 'today';
  let taskView = 'today'; // 'today' | 'tomorrow' | 'week7'
  let walletScope = 'week';
  let inboxFilter = 'active';
  let selectedWorkoutType = '健身房爬坡';
  let selectedBodyAngle = '正面';
  let debtExpanded = false;
  let themeMode = localStorage.getItem(THEME_KEY) || 'dark';
  let pendingUndoFn = null;
  let selectedWeightIdx = null;
  const tabScrollPos = { today: 0, wallet: 0, fitness: 0, inbox: 0 };

  // 私有照片 Blob 内存缓存（path -> objectURL）与待发送照片暂存
  const photoBlobCache = new Map();
  let pendingChatPhoto = null; // { base64, dataUrl, kb }
  let pendingExpPhoto = null; // { base64, dataUrl, kb }
  let editingExpId = null;
  let expenseEditBase = null;
  let editingExpPhotoPath = null;

  const MEASURE_FIELDS = [
    { key: 'chest', inputId: 'mChest', label: '胸围', unit: 'cm', delta: true },
    { key: 'belly', inputId: 'mBelly', label: '腹围', unit: 'cm', delta: true },
    { key: 'shoulder', inputId: 'mShoulder', label: '肩宽', unit: 'cm', delta: true },
    { key: 'topLen', inputId: 'mTopLen', label: '衣长', unit: 'cm', delta: false },
    { key: 'waist', inputId: 'mWaist', label: '裤腰', unit: 'cm', delta: true },
    { key: 'hip', inputId: 'mHip', label: '臀围', unit: 'cm', delta: true },
    { key: 'thigh', inputId: 'mThigh', label: '大腿', unit: 'cm', delta: true },
    { key: 'pantsLen', inputId: 'mPantsLen', label: '裤长', unit: 'cm', delta: false },
    { key: 'foot', inputId: 'mFoot', label: '脚长', unit: 'mm', delta: false }
  ];
  const PRIVATE_MEASURE_FIELDS = [
    { key: 'chest', inputId: 'pmChest', label: '胸围', unit: 'cm', delta: true },
    { key: 'bodyWaistCm', inputId: 'pmBodyWaist', label: '自然腰围', unit: 'cm', delta: true },
    { key: 'belly', inputId: 'pmBelly', label: '腹围', unit: 'cm', delta: true },
    { key: 'hip', inputId: 'pmHip', label: '臀围', unit: 'cm', delta: true },
    { key: 'thigh', inputId: 'pmThigh', label: '大腿', unit: 'cm', delta: true },
    { key: 'calfCm', inputId: 'pmCalf', label: '小腿', unit: 'cm', delta: true }
  ];
  const SUMMARY_MEASURE_FIELDS = [
    ...MEASURE_FIELDS.slice(0, 2),
    { key: 'bodyWaistCm', label: '自然腰围', unit: 'cm', delta: true },
    ...MEASURE_FIELDS.slice(2, 7),
    { key: 'calfCm', label: '小腿', unit: 'cm', delta: true },
    ...MEASURE_FIELDS.slice(7)
  ];
  let measureFormState = { date: '', snapshot: {}, cleared: new Set() };
  let privateMeasureFormState = { date: '', snapshot: {}, cleared: new Set() };

  function toCents(val) {
    const n = Number(val);
    return Number.isFinite(n) ? Math.round(n * 100) : 0;
  }

  function fromCents(cents) {
    return Number((cents / 100).toFixed(2));
  }

  function addMoney(a, b) {
    return fromCents(toCents(a) + toCents(b));
  }

  function subMoney(a, b) {
    return fromCents(toCents(a) - toCents(b));
  }

  function isValidMeasureNum(val) {
    return typeof val === 'number' && Number.isFinite(val) && val > 0;
  }

  function getMealKcal(meal) {
    if (!meal || meal.kcal === null || meal.kcal === undefined || meal.kcal === '') return null;
    const n = Number(meal.kcal);
    return Number.isFinite(n) && n > 0 ? Math.round(n) : null;
  }

  // ========== 日期与编解码工具 ==========
  function todayStr() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function logicalTodayStr() {
    const d = new Date(Date.now() - 4 * 3600 * 1000);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function monthKey(dateStr) { return (dateStr || todayStr()).slice(0, 7); }

  function nowTimeStr() {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }

  function toMinutes(hhmm) {
    const [h, m] = (hhmm || '00:00').split(':').map(Number);
    return h * 60 + m;
  }

  function diffDays(laterStr, earlierStr) {
    if (!laterStr || !earlierStr) return 0;
    const a = new Date(laterStr + 'T00:00:00');
    const b = new Date(earlierStr + 'T00:00:00');
    return Math.round((a - b) / 86400000);
  }

  function weekMondayStr() {
    const d = new Date();
    const day = d.getDay() || 7; // 周一=1 ... 周日=7
    d.setDate(d.getDate() - (day - 1));
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function encodeBase64UTF8(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    bytes.forEach((b) => { bin += String.fromCharCode(b); });
    return btoa(bin);
  }

  function decodeBase64UTF8(b64) {
    const bin = atob((b64 || '').replace(/\n/g, ''));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder('utf-8').decode(bytes);
  }

  function decodeRepoState(content) {
    const parsed = JSON.parse(decodeBase64UTF8(content));
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('远端数据格式有误');
    return normalizeState(parsed);
  }

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // ========== 图片前端压缩（最大边 960px，JPEG 0.72，约 60–110 KB） ==========
  function compressImageFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('读取图片失败'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('解析图片失败'));
        img.onload = () => {
          const maxSide = 960;
          let w = img.width;
          let h = img.height;
          if (w > maxSide || h > maxSide) {
            if (w >= h) { h = Math.round((h * maxSide) / w); w = maxSide; }
            else { w = Math.round((w * maxSide) / h); h = maxSide; }
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.72);
          const base64 = dataUrl.split(',')[1];
          const kb = Math.round((base64.length * 3) / 4 / 1024);
          resolve({ base64, dataUrl, kb });
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  async function uploadPhotoToPrivateRepo(base64, dataUrl, prefix = 'chat') {
    const fileName = `${prefix}-${newId()}.jpg`;
    const relPath = `photos/${monthKey(todayStr())}/${fileName}`;
    // 无论演示或已连网，先在内存缓存本地预览
    photoBlobCache.set(relPath, dataUrl);
    if (!cfg.token) {
      return relPath;
    }
    const url = `https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/contents/${relPath}`;
    const resp = await fetch(url, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        Accept: 'application/vnd.github+json',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        message: `photo(${prefix}): upload ${fileName}`,
        content: base64,
        branch: 'main'
      })
    });
    if (!resp.ok) throw new Error(`图片上传失败 HTTP ${resp.status}`);
    return relPath;
  }

  async function hydratePrivatePhotos(container) {
    const imgs = container.querySelectorAll('img[data-photo-path]');
    for (const img of imgs) {
      const path = img.dataset.photoPath;
      if (!path) continue;
      if (photoBlobCache.has(path)) {
        img.src = photoBlobCache.get(path);
        continue;
      }
      if (!cfg.token) continue;
      try {
        const url = `https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/contents/${path}?ref=main`;
        const resp = await fetch(url, {
          headers: {
            Authorization: `Bearer ${cfg.token}`,
            Accept: 'application/vnd.github.raw+json'
          }
        });
        if (!resp.ok) continue;
        const blob = await resp.blob();
        const objUrl = URL.createObjectURL(blob);
        photoBlobCache.set(path, objUrl);
        img.src = objUrl;
      } catch {
        // 离线时静默保留占位
      }
    }
  }

  // ========== 数据规范化与持久化 ==========
  function normalizeState(raw) {
    const s = raw || structuredClone(DEMO_STATE);
    s.streak = s.streak || { currentDays: 0, bestDays: 0, lastCheckDate: '', history: [] };
    s.streak.history = s.streak.history || [];
    s.wakeup = { targetTime: '08:00', logs: [], ...(s.wakeup || {}) };
    s.wakeup.logs = s.wakeup.logs || [];
    s.focusSessions = s.focusSessions || [];
    s.tasks = (s.tasks || []).map((t) => ({ archived: false, ...t }));
    s.finance = s.finance || { weekStart: todayStr(), weeklyIncome: 368, weeklyBudget: 245, dailyLimit: 33, savingsPool: 0, wishlist: [], subscriptions: [], debts: [], incomes: [], expenses: [], monthlyArchive: {} };
    s.finance.savingsPool = Number(s.finance.savingsPool || 0);
    s.finance.wishlist = s.finance.wishlist || [];
    s.finance.subscriptions = s.finance.subscriptions || [];
    s.finance.incomes = s.finance.incomes || [];
    s.finance.expenses = s.finance.expenses || [];
    s.finance.monthlyArchive = s.finance.monthlyArchive || {};
    s.fitness = s.fitness || { weeklyClimbTarget: 3, dailyCalorieTarget: 1750, weekStart: todayStr(), workouts: [], climbs: [], weights: [], measurements: [], mealPhotos: [], rules: [] };
    s.fitness.dailyCalorieTarget = Number(s.fitness.dailyCalorieTarget || 1750);
    if (!s.fitness.trainingPlan || !Array.isArray(s.fitness.trainingPlan.stages) || !s.fitness.trainingPlan.stages.length) {
      s.fitness.trainingPlan = structuredClone(DEFAULT_TRAINING_PLAN);
    }
    if (!s.fitness.workouts) {
      s.fitness.workouts = (s.fitness.climbs || []).map((c) => ({ id: c.id, date: c.date, time: c.time || '', type: '健身房爬坡', mins: 40, note: c.note || '' }));
    }
    s.fitness.pastWorkouts = s.fitness.pastWorkouts || [];
    s.fitness.measurements = s.fitness.measurements || [];
    s.fitness.mealPhotos = s.fitness.mealPhotos || [];
    s.pinnedMemos = s.pinnedMemos || [];
    s.personalHabits = s.personalHabits || {};
    s.personalHabits.rhythm = {
      weeklyLimit: 2,
      logs: [],
      ...(s.personalHabits.rhythm || {})
    };
    s.personalHabits.rhythm.logs = s.personalHabits.rhythm.logs || [];
    s.personalHabits.handCare = {
      startDate: todayStr(),
      bestDays: 0,
      lastCheckDate: '',
      resetCount: 0,
      photos: [],
      ...(s.personalHabits.handCare || {})
    };
    s.personalHabits.handCare.photos = s.personalHabits.handCare.photos || [];
    s.personalHabits.bodyCheck = {
      photos: [],
      ...(s.personalHabits.bodyCheck || {})
    };
    s.personalHabits.bodyCheck.photos = s.personalHabits.bodyCheck.photos || [];
    s.inbox = (s.inbox || []).map((i) => ({ archived: false, role: 'user', ...i }));
    return s;
  }

  function loadCfg() {
    try {
      const raw = JSON.parse(localStorage.getItem(CFG_KEY) || '{}');
      return {
        owner: raw.owner || 'yuquan1314',
        repo: raw.repo || 'zuoge-os-data',
        path: raw.path || 'state.json',
        token: raw.token || '',
        tokenExpire: raw.tokenExpire || '2027-03-14'
      };
    } catch {
      return { owner: 'yuquan1314', repo: 'zuoge-os-data', path: 'state.json', token: '', tokenExpire: '2027-03-14' };
    }
  }

  function saveCfg(next) {
    const scope = localKey('draft');
    const changesRepo = Boolean(cfg.token) !== Boolean(next.token) ||
      ['owner', 'repo', 'path'].some(key => cfg[key] !== next[key]);
    if (changesRepo && cfg.token && isDirty && !confirm('当前仓库还有未同步改动。继续切换将清除本机的待同步改动，确定切换吗？')) {
      return false;
    }
    const oldToken = cfg.token;
    cfg = next;
    localStorage.setItem(CFG_KEY, JSON.stringify(cfg));
    if (oldToken !== cfg.token || scope !== localKey('draft')) cancelSync();
    if (scope !== localKey('draft')) {
      clearSyncCache();
      restoreDeviceState();
      renderAll();
    }
    return true;
  }

  function loadRemoteBase() {
    try {
      const base = JSON.parse(localStorage.getItem(BASE_KEY) || 'null');
      return base?.sha === remoteSha ? base.state : null;
    } catch { return null; }
  }

  function cancelSync() {
    clearTimeout(pushTimer);
    syncController?.abort();
    syncController = null;
    pendingSyncConflict = null;
    el('syncConflictDialog').close();
    lastSyncAttempt = 0;
  }

  function clearSyncCache() {
    cancelSync();
    [DATA_KEY, SHA_KEY, BASE_KEY, DIRTY_KEY].forEach(key => localStorage.removeItem(key));
    remoteSha = '';
    remoteBase = null;
    lastSyncTime = '';
    isDirty = false;
    pendingChatPhoto = null;
    el('pendingPhotoBar').classList.add('hidden');
    el('pendingPhotoPreview').removeAttribute('src');
    state = normalizeState(structuredClone(DEMO_STATE));
    rolloverDayIfNeeded(false);
  }

  function loadLocalState() {
    try { const raw = localStorage.getItem(DATA_KEY); return raw ? JSON.parse(raw) : null; }
    catch { return null; }
  }

  function saveLocalState(markDirty = true) {
    const prevVersion = state.version;
    const prevUpdatedAt = state.updatedAt;
    const prevUpdatedBy = state.updatedBy;
    state.version = 4;
    state.updatedAt = new Date().toISOString();
    state.updatedBy = 'Zuoge-OS-PWA';
    try {
      localStorage.setItem(DATA_KEY, JSON.stringify(state));
      if (markDirty) {
        localStorage.setItem(DIRTY_KEY, '1');
      }
    } catch {
      state.version = prevVersion;
      state.updatedAt = prevUpdatedAt;
      state.updatedBy = prevUpdatedBy;
      showToast('本地保存失败：浏览器存储空间不足或被限制');
      return false;
    }
    if (markDirty) {
      revision++;
      isDirty = true;
      const dirtyLabel = !cfg.token ? '本地' : (navigator.onLine === false ? '待联网同步' : '待同步');
      updateSyncUI('dirty', dirtyLabel);
      schedulePush();
    }
    return true;
  }

  function haptic(ms = 10) {
    try {
      if (navigator.vibrate) navigator.vibrate(ms);
    } catch {
      // 静默忽略不支持震动的设备
    }
  }

  function resolveTheme(mode) {
    if (mode === 'light' || mode === 'dark') return mode;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  }

  function applyTheme(mode, persist = true) {
    themeMode = ['dark', 'light', 'auto'].includes(mode) ? mode : 'dark';
    if (persist) localStorage.setItem(THEME_KEY, themeMode);
    const resolved = resolveTheme(themeMode);
    document.documentElement.setAttribute('data-theme', resolved);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', resolved === 'light' ? '#f2f2f7' : '#000000');
    document.querySelectorAll('#themeModeTabs .seg-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.themeMode === themeMode);
    });
  }

  function showToast(msg, undoFn = null) {
    if (!undoFn) {
      const notice = document.getElementById('noticeToast');
      notice.textContent = msg;
      notice.classList.remove('hidden');
      clearTimeout(noticeTimer);
      noticeTimer = setTimeout(() => notice.classList.add('hidden'), 2400);
      return;
    }
    document.getElementById('noticeToast').classList.add('hidden');
    el('toastText').textContent = msg;
    pendingUndoFn = undoFn;
    el('toastUndoBtn').classList.remove('hidden');
    el('toast').classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el('toast').classList.add('hidden');
      pendingUndoFn = null;
    }, 5000);
  }

  function openSheet(id) {
    const backdrop = document.getElementById(id);
    if (!backdrop) return;
    const box = backdrop.querySelector('.sheet-box');
    if (box) {
      box.style.transform = '';
      box.classList.remove('dragging');
    }
    backdrop.classList.remove('hidden');
    if (box) box.scrollTop = 0;
  }
  function closeSheet(id) {
    const backdrop = document.getElementById(id);
    if (!backdrop) return;
    backdrop.classList.add('hidden');
    const box = backdrop.querySelector('.sheet-box');
    if (box) {
      box.style.transform = '';
      box.classList.remove('dragging');
    }
  }

  function updateSyncUI(status, text) {
    const pill = document.getElementById('btnSync');
    pill.className = `sync-pill ${status}`;
    if (el('syncText').textContent !== text) el('syncText').textContent = text;
    el('syncTime').textContent = cfg.token && lastSyncTime ? lastSyncTime : '';
    pill.title = lastSyncTime ? `上次同步 ${lastSyncTime} · 点击立即同步` : '点击立即同步';
    const waitingForFirstPull = Boolean(cfg.token && !remoteSha && !isDirty);
    el('mainContainer').inert = waitingForFirstPull;
    el('chatComposer').inert = waitingForFirstPull;
    document.getElementById('demoBanner').classList.toggle('hidden', Boolean(cfg.token));
    const mig = document.getElementById('migrateBanner');
    if (mig) mig.classList.toggle('hidden', !(Boolean(cfg.token) && cfg.repo === 'my-agent-hub'));
    checkTokenExpiry();
  }

  function checkTokenExpiry() {
    const banner = document.getElementById('tokenExpireBanner');
    if (!banner || !cfg.token || !cfg.tokenExpire) { if (banner) banner.classList.add('hidden'); return; }
    const daysLeft = Math.ceil((new Date(cfg.tokenExpire + 'T00:00:00') - new Date(todayStr() + 'T00:00:00')) / 86400000);
    if (daysLeft <= 7) {
      document.getElementById('tokenExpireText').textContent =
        daysLeft <= 0 ? 'GitHub Token 已到期，点右侧更换（数据零丢失）' : `GitHub Token 还有 ${daysLeft} 天到期`;
      banner.classList.remove('hidden');
    } else banner.classList.add('hidden');
  }

  // ========== GitHub 私有仓双向同步 ==========
  function repoApiUrl() {
    return `https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}`;
  }

  function apiUrl() {
    return `${repoApiUrl()}/contents/${cfg.path.split('/').map(encodeURIComponent).join('/')}`;
  }

  function rememberRemote(sha, snapshot) {
    remoteSha = sha;
    remoteBase = snapshot;
    try {
      localStorage.setItem(BASE_KEY, JSON.stringify({ sha, state: snapshot }));
      localStorage.setItem(SHA_KEY, sha);
    } catch {
      // 存储受限时仍保留内存同步基线，避免中断当前会话
    }
  }

  function persistStateCache(nextState) {
    try {
      localStorage.setItem(DATA_KEY, JSON.stringify(nextState));
      return true;
    } catch {
      return false;
    }
  }

  function sameValue(a, b) {
    if (a === b) return true;
    if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
    if (Array.isArray(a) !== Array.isArray(b)) return false;
    const keys = Object.keys(a);
    return keys.length === Object.keys(b).length &&
      keys.every(key => Object.hasOwn(b, key) && sameValue(a[key], b[key]));
  }

  const COLLECTION_LABELS = {
    tasks: '任务',
    deadlines: '截止日期',
    pinnedMemos: '置顶备忘',
    inbox: '速记',
    schedule: '作息时段',
    'finance.expenses': '支出记录',
    'finance.incomes': '入账记录',
    'finance.wishlist': '心愿目标',
    'finance.subscriptions': '月度订阅',
    'finance.debts': '负债记录',
    'fitness.workouts': '本周运动',
    'fitness.pastWorkouts': '历史运动',
    'fitness.weights': '体重记录',
    'fitness.measurements': '身体围度',
    'fitness.mealPhotos': '餐盘照片',
    'wakeup.logs': '早起打卡',
    'streak.history': '每日结算',
    focusSessions: '专注记录',
    'personalHabits.rhythm.logs': '节律记录',
    'personalHabits.handCare.photos': '手部对比照',
    'personalHabits.bodyCheck.photos': '身材状态照'
  };

  function describeCollection(path) {
    if (COLLECTION_LABELS[path]) return COLLECTION_LABELS[path];
    if (path.startsWith('finance.monthlyArchive.')) return '归档支出';
    return path || '记录';
  }

  function clipText(text, max = 36) {
    const s = String(text || '').replace(/\s+/g, ' ').trim();
    return s.length > max ? `${s.slice(0, max)}…` : s;
  }

  function summarizeRecord(path, item, oldItem = null) {
    if (!item || typeof item !== 'object') return String(item ?? '');
    if (path === 'tasks' || path === 'deadlines' || path === 'pinnedMemos' || path === 'schedule') {
      const curTitle = clipText(item.title || item.id);
      if (oldItem && oldItem.title && item.title && oldItem.title !== item.title) {
        return `「${clipText(oldItem.title, 20)}」→「${clipText(item.title, 20)}」`;
      }
      const diffs = [];
      if (oldItem && oldItem.done !== item.done) diffs.push(item.done ? '标为已完成' : '改为未完成');
      if (oldItem && oldItem.date !== item.date) diffs.push(`日期改为 ${item.date || '未设'}`);
      if (oldItem && oldItem.tag !== item.tag) diffs.push(`标签改为 ${item.tag || '无'}`);
      if (oldItem && oldItem.archived !== item.archived) diffs.push(item.archived ? '已归档' : '取消归档');
      return diffs.length ? `「${curTitle}」（${diffs.join('、')}）` : `「${curTitle}」`;
    }
    if (path === 'inbox') {
      return `「${clipText(item.text || '速记')}」${item.tag ? ` [${item.tag}]` : ''}`;
    }
    if (path === 'finance.expenses' || path.startsWith('finance.monthlyArchive.')) {
      return `${clipText(item.label || item.cat || '支出')}（¥${Number(item.amount || 0).toFixed(2)}）`;
    }
    if (path === 'finance.incomes') {
      return `${clipText(item.label || '入账')}（+¥${Number(item.amount || 0).toFixed(2)}）`;
    }
    if (path === 'finance.wishlist') {
      return `${clipText(item.name || '心愿')}（¥${Number(item.price || 0).toFixed(2)}${item.done ? ' · 已解锁' : ''}）`;
    }
    if (path === 'finance.subscriptions') {
      return `${clipText(item.name || '订阅')}（¥${Number(item.monthlyCny || 0).toFixed(2)}/月）`;
    }
    if (path === 'fitness.workouts' || path === 'fitness.pastWorkouts') {
      return `${item.date || ''} ${item.type || '运动'} ${item.mins || 0}min`.trim();
    }
    if (path === 'fitness.weights') {
      return `${item.date || ''} 体重 ${Number(item.kg || 0).toFixed(2)} kg`.trim();
    }
    if (path === 'fitness.measurements') {
      return `${item.date || ''} 身体围度记录`.trim();
    }
    return clipText(item.title || item.label || item.name || item.text || item.date || item.id || '记录');
  }

  function formatFieldValue(val) {
    if (val === undefined || val === null || val === '') return '空';
    if (typeof val === 'boolean') return val ? '是' : '否';
    if (typeof val === 'number') return String(val);
    if (typeof val === 'string') return clipText(val, 40);
    if (Array.isArray(val)) return `${val.length} 项记录`;
    return '复合内容';
  }

  function isCalibrationEntry(item) {
    return Boolean(item && (item.source === 'calibrate' || /余额校准/.test(String(item.label || ''))));
  }

  function incomeTargetOf(inc) {
    return inc?.target === 'pool' ? 'pool' : 'budget';
  }

  function sortIncomesDeterministic(list) {
    return list.slice().sort((a, b) =>
      String(a.date || '').localeCompare(String(b.date || '')) ||
      String(a.time || '').localeCompare(String(b.time || '')) ||
      String(a.id || '').localeCompare(String(b.id || ''))
    );
  }

  function wishlistRedeemChanged(beforeList, afterList) {
    const oldMap = new Map((beforeList || []).map(w => [w.id, w]));
    const newMap = new Map((afterList || []).map(w => [w.id, w]));
    for (const [id, oldItem] of oldMap) {
      const nextItem = newMap.get(id);
      if (!nextItem) {
        if (oldItem?.done) return true;
        continue;
      }
      if (Boolean(oldItem?.done) !== Boolean(nextItem?.done)) return true;
      if (nextItem?.done && toCents(oldItem?.price) !== toCents(nextItem?.price)) return true;
    }
    for (const [id, nextItem] of newMap) {
      if (!oldMap.has(id) && nextItem?.done) return true;
    }
    return false;
  }

  function summarizeFinanceSide(fin, scope) {
    const incs = (fin?.incomes || []);
    const exps = (fin?.expenses || []);
    const budgetIncs = incs.filter(i => incomeTargetOf(i) === 'budget');
    const poolIncs = incs.filter(i => incomeTargetOf(i) === 'pool');
    if (scope === 'pool') {
      const doneCnt = (fin?.wishlist || []).filter(w => w.done).length;
      return `心愿基金池 ¥${Number(fin?.savingsPool || 0).toFixed(2)} · 基金池入账 ${poolIncs.length} 笔 · 已解锁心愿 ${doneCnt} 项`;
    }
    if (scope === 'budget') {
      return `本周预算 ¥${Number(fin?.weeklyBudget || 0).toFixed(2)} · 预算入账 ${budgetIncs.length} 笔`;
    }
    if (scope === 'cashflow') {
      return `本周预算 ¥${Number(fin?.weeklyBudget || 0).toFixed(2)} · 预算入账 ${budgetIncs.length} 笔 · 支出 ${exps.length} 笔`;
    }
    return `周起始 ${fin?.weekStart || '--'} · 周预算 ¥${Number(fin?.weeklyBudget || 0).toFixed(2)} · 基金池 ¥${Number(fin?.savingsPool || 0).toFixed(2)} · 支出 ${exps.length} 笔 · 入账 ${incs.length} 笔`;
  }

  function mergeStates(base, remote, local, resolution = null) {
    let hasConflict = false;
    const conflicts = [];
    const metadata = new Set(['version', 'updatedAt', 'updatedBy']);
    const dateLists = new Set(['weights', 'measurements', 'history']);
    const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);

    const legacyPreferRemote = typeof resolution === 'boolean' ? resolution : null;
    const choiceMap = (resolution && typeof resolution === 'object' && resolution.choices) ? resolution.choices : null;
    const getChoice = (key) => (choiceMap && Object.hasOwn(choiceMap, key) ? choiceMap[key] : null);

    // 预扫描归档搬移集合，用于区分「跨周归档搬移」与「真正删除」
    const remotePastWorkoutIds = new Set((remote?.fitness?.pastWorkouts || []).map(x => x?.id).filter(Boolean));
    const localPastWorkoutIds = new Set((local?.fitness?.pastWorkouts || []).map(x => x?.id).filter(Boolean));
    const remoteArchivedExpenseIds = new Set(Object.values(remote?.finance?.monthlyArchive || {}).flat().map(x => x?.id).filter(Boolean));
    const localArchivedExpenseIds = new Set(Object.values(local?.finance?.monthlyArchive || {}).flat().map(x => x?.id).filter(Boolean));
    const movedWorkoutEdits = new Map();
    const movedExpenseEdits = new Map();
    let weekConflictChoice = null;

    function isArchivedMove(path, id, removedSide) {
      if (path === 'fitness.workouts') {
        return removedSide === 'remote' ? remotePastWorkoutIds.has(id) : localPastWorkoutIds.has(id);
      }
      if (path === 'finance.expenses') {
        return removedSide === 'remote' ? remoteArchivedExpenseIds.has(id) : localArchivedExpenseIds.has(id);
      }
      return false;
    }

    function recordFieldConflict(path, theirs, ours, label = '') {
      const key = `field:${path}`;
      const picked = getChoice(key) || (legacyPreferRemote === null ? null : (legacyPreferRemote ? 'remote' : 'local'));
      if (picked === 'remote') return structuredClone(theirs);
      if (picked === 'local') return structuredClone(ours);
      hasConflict = true;
      conflicts.push({
        key,
        kind: 'field',
        path,
        collectionLabel: label || describeCollection(path.split('.')[0]),
        summary: `字段「${path}」在两端被改为不同值`,
        remoteSummary: formatFieldValue(theirs),
        localSummary: formatFieldValue(ours)
      });
      return structuredClone(ours);
    }

    function mergeFinance(beforeFin, remoteFin, localFin) {
      if (sameValue(localFin, beforeFin)) return structuredClone(remoteFin);
      if (sameValue(remoteFin, beforeFin) || sameValue(remoteFin, localFin)) return structuredClone(localFin);

      const bFin = beforeFin || {};
      const rFin = remoteFin || {};
      const lFin = localFin || {};

      // 1) 跨周结算并发：不能静默把旧周账目或预算混进新周
      if ((bFin.weekStart || '') !== (rFin.weekStart || '') || (bFin.weekStart || '') !== (lFin.weekStart || '')) {
        const key = 'finance:week';
        const picked = getChoice(key) || (legacyPreferRemote === null ? null : (legacyPreferRemote ? 'remote' : 'local'));
        if (picked === 'remote') {
          weekConflictChoice = 'remote';
          return structuredClone(rFin);
        }
        if (picked === 'local') {
          weekConflictChoice = 'local';
          return structuredClone(lFin);
        }
        hasConflict = true;
        conflicts.push({
          key,
          kind: 'finance',
          scope: 'week',
          title: '跨周结算与账目改动冲突',
          reason: '一端开启了新一周，同时另一端改动了账目。为避免预算与流水错位，请整组选择保留哪一端账目（不影响任务与速记合并）。',
          remoteSummary: summarizeFinanceSide(rFin, 'week'),
          localSummary: summarizeFinanceSide(lFin, 'week')
        });
        return structuredClone(lFin);
      }

      // 2) 同周合并：按预算 / 心愿基金池两个目标独立核对
      const baseIncs = bFin.incomes || [];
      const remoteIncs = rFin.incomes || [];
      const localIncs = lFin.incomes || [];
      const baseIncMap = new Map(baseIncs.map(i => [i.id, i]));
      const remoteIncMap = new Map(remoteIncs.map(i => [i.id, i]));
      const localIncMap = new Map(localIncs.map(i => [i.id, i]));

      const baseExps = bFin.expenses || [];
      const remoteExps = rFin.expenses || [];
      const localExps = lFin.expenses || [];
      const baseExpMap = new Map(baseExps.map(e => [e.id, e]));

      const rHasCalib = remoteIncs.some(i => !baseIncMap.has(i.id) && isCalibrationEntry(i)) ||
        remoteExps.some(e => !baseExpMap.has(e.id) && isCalibrationEntry(e));
      const lHasCalib = localIncs.some(i => !baseIncMap.has(i.id) && isCalibrationEntry(i)) ||
        localExps.some(e => !baseExpMap.has(e.id) && isCalibrationEntry(e));

      const rWishRedeem = wishlistRedeemChanged(bFin.wishlist, rFin.wishlist);
      const lWishRedeem = wishlistRedeemChanged(bFin.wishlist, lFin.wishlist);

      let ownedExpensesSide = null;
      let ownedWishlistSide = null;

      function resolveTarget(target) {
        const field = target === 'pool' ? 'savingsPool' : 'weeklyBudget';
        const baseC = toCents(bFin[field]);
        const remoteC = toCents(rFin[field]);
        const localC = toCents(lFin[field]);
        const rDelta = remoteC - baseC;
        const lDelta = localC - baseC;

        const baseT = baseIncs.filter(i => incomeTargetOf(i) === target);
        const remoteT = remoteIncs.filter(i => incomeTargetOf(i) === target);
        const localT = localIncs.filter(i => incomeTargetOf(i) === target);

        const rNewT = remoteT.filter(i => !baseIncMap.has(i.id));
        const lNewT = localT.filter(i => !baseIncMap.has(i.id));
        const rDelT = baseT.filter(i => !remoteIncMap.has(i.id));
        const lDelT = baseT.filter(i => !localIncMap.has(i.id));
        const rEdT = baseT.filter(i => remoteIncMap.has(i.id) && !sameValue(remoteIncMap.get(i.id), i));
        const lEdT = baseT.filter(i => localIncMap.has(i.id) && !sameValue(localIncMap.get(i.id), i));
        // 若某笔基线入账从另一目标改到当前目标，也视为基线入账被编辑
        const rMovedInT = remoteT.filter(i => baseIncMap.has(i.id) && incomeTargetOf(baseIncMap.get(i.id)) !== target);
        const lMovedInT = localT.filter(i => baseIncMap.has(i.id) && incomeTargetOf(baseIncMap.get(i.id)) !== target);

        const rTouched = rDelta !== 0 || rNewT.length > 0 || rDelT.length > 0 || rEdT.length > 0 || rMovedInT.length > 0 ||
          (target === 'pool' && rWishRedeem) || (target === 'budget' && rHasCalib);
        const lTouched = lDelta !== 0 || lNewT.length > 0 || lDelT.length > 0 || lEdT.length > 0 || lMovedInT.length > 0 ||
          (target === 'pool' && lWishRedeem) || (target === 'budget' && lHasCalib);

        const rTouchedCashflow = rTouched || !sameValue(baseExps, remoteExps);
        const lTouchedCashflow = lTouched || !sameValue(baseExps, localExps);
        const calibCollision = target === 'budget' && ((rHasCalib && lTouchedCashflow) || (lHasCalib && rTouchedCashflow));

        if (!calibCollision && !rTouched && !lTouched) {
          return { value: fromCents(baseC), incomes: structuredClone(baseT) };
        }
        if (!calibCollision && rTouched && !lTouched) {
          return { value: fromCents(remoteC), incomes: structuredClone(remoteT) };
        }
        if (!calibCollision && !rTouched && lTouched) {
          return { value: fromCents(localC), incomes: structuredClone(localT) };
        }

        // 两端均改动当前目标：仅当同周、纯普通新增入账且两端增量均被新增流水精确解释时自动合并
        const rNewMap = new Map(rNewT.map(i => [i.id, i]));
        let sameIdDiff = false;
        for (const li of lNewT) {
          if (rNewMap.has(li.id) && !sameValue(rNewMap.get(li.id), li)) {
            sameIdDiff = true;
            break;
          }
        }
        const allOrdinaryPositive = [...rNewT, ...lNewT].every(i =>
          !isCalibrationEntry(i) && Number.isFinite(Number(i.amount)) && toCents(i.amount) > 0
        );
        const rNewSum = rNewT.reduce((sum, i) => sum + toCents(i.amount), 0);
        const lNewSum = lNewT.reduce((sum, i) => sum + toCents(i.amount), 0);

        const canAutoMerge =
          !calibCollision &&
          rDelT.length === 0 && lDelT.length === 0 &&
          rEdT.length === 0 && lEdT.length === 0 &&
          rMovedInT.length === 0 && lMovedInT.length === 0 &&
          !sameIdDiff &&
          allOrdinaryPositive &&
          !(target === 'pool' && (rWishRedeem || lWishRedeem)) &&
          rNewSum === rDelta &&
          lNewSum === lDelta;

        if (canAutoMerge) {
          const uniqueMap = new Map();
          for (const item of [...rNewT, ...lNewT]) {
            if (!uniqueMap.has(item.id)) uniqueMap.set(item.id, structuredClone(item));
          }
          const uniqueNew = sortIncomesDeterministic(Array.from(uniqueMap.values()));
          const addedCents = uniqueNew.reduce((sum, i) => sum + toCents(i.amount), 0);
          return {
            value: fromCents(baseC + addedCents),
            incomes: [...structuredClone(baseT), ...uniqueNew]
          };
        }

        // 无法安全推断：阻止自动写回，按成对账目冲突交由用户确认
        const scope = target === 'pool' ? 'pool' : (calibCollision ? 'cashflow' : 'budget');
        const key = `finance:${scope}`;
        const picked = getChoice(key) || (legacyPreferRemote === null ? null : (legacyPreferRemote ? 'remote' : 'local'));

        let reason = '两端同时改动了相关账目，无法安全自动推算最终金额。选择一端将同时采用该端的余额与对应流水，避免账目失配。';
        if (calibCollision) reason = '一端执行了余额校准，另一端同时改动了支出或预算。为避免重复抵扣，请成组选择保留哪一端账目。';
        else if (sameIdDiff) reason = '两端存在相同 ID 但金额或内容不同的入账记录，请核对后选择保留哪一端。';
        else if (target === 'pool' && (rWishRedeem || lWishRedeem)) reason = '一端兑换了心愿目标，另一端同时改动了心愿基金池。请成组选择保留哪一端的基金池与心愿状态。';
        else if (rDelT.length || lDelT.length) reason = '一端删除/撤销了入账，另一端同时改动了预算或新增入账，请核对后选择保留哪一端。';
        else if (rNewSum !== rDelta || lNewSum !== lDelta) reason = '一端手动调整了预算/基金池，另一端同时新增或修改了入账，请核对后选择保留哪一端。';

        if (picked === 'remote') {
          if (scope === 'cashflow') ownedExpensesSide = 'remote';
          if (target === 'pool' && (rWishRedeem || lWishRedeem)) ownedWishlistSide = 'remote';
          return { value: fromCents(remoteC), incomes: structuredClone(remoteT) };
        }
        if (picked === 'local') {
          if (scope === 'cashflow') ownedExpensesSide = 'local';
          if (target === 'pool' && (rWishRedeem || lWishRedeem)) ownedWishlistSide = 'local';
          return { value: fromCents(localC), incomes: structuredClone(localT) };
        }

        hasConflict = true;
        conflicts.push({
          key,
          kind: 'finance',
          scope,
          title: target === 'pool' ? '心愿基金池与流水冲突' : (calibCollision ? '余额校准与账目并发冲突' : '本周预算与入账冲突'),
          reason,
          remoteSummary: summarizeFinanceSide(rFin, scope),
          localSummary: summarizeFinanceSide(lFin, scope)
        });
        if (scope === 'cashflow') ownedExpensesSide = 'local';
        if (target === 'pool' && (rWishRedeem || lWishRedeem)) ownedWishlistSide = 'local';
        return { value: fromCents(localC), incomes: structuredClone(localT) };
      }

      const budgetRes = resolveTarget('budget');
      const poolRes = resolveTarget('pool');

      // 组合入账列表：保留基线相对顺序 + 相对基线新增的入账按确定顺序排列（确保交换两端次序结果完全一致）
      const combinedIncsMap = new Map();
      for (const inc of [...budgetRes.incomes, ...poolRes.incomes]) {
        if (!combinedIncsMap.has(inc.id)) combinedIncsMap.set(inc.id, inc);
      }
      const orderedBaseIncs = [];
      for (const bInc of baseIncs) {
        if (combinedIncsMap.has(bInc.id)) orderedBaseIncs.push(combinedIncsMap.get(bInc.id));
      }
      const orderedNewIncs = sortIncomesDeterministic(
        Array.from(combinedIncsMap.values()).filter(inc => !baseIncMap.has(inc.id))
      );

      const specialKeys = new Set(['weeklyBudget', 'savingsPool', 'incomes']);
      const allKeys = new Set([...Object.keys(rFin), ...Object.keys(lFin)]);
      const out = {};
      for (const key of allKeys) {
        if (specialKeys.has(key)) continue;
        if (key === 'expenses' && ownedExpensesSide) {
          out.expenses = structuredClone(ownedExpensesSide === 'remote' ? rFin.expenses : lFin.expenses);
          continue;
        }
        if (key === 'wishlist' && ownedWishlistSide) {
          out.wishlist = structuredClone(ownedWishlistSide === 'remote' ? rFin.wishlist : lFin.wishlist);
          continue;
        }
        const val = mergeValue(bFin[key], rFin[key], lFin[key], key, `finance.${key}`);
        if (val !== undefined) out[key] = val;
      }
      out.weeklyBudget = budgetRes.value;
      out.savingsPool = poolRes.value;
      out.incomes = [...orderedBaseIncs, ...orderedNewIncs];
      return out;
    }

    function mergeValue(before, theirs, ours, field = '', path = '') {
      if (sameValue(ours, before)) return structuredClone(theirs);
      if (sameValue(theirs, before) || sameValue(theirs, ours)) return structuredClone(ours);
      if (path === 'finance' && isObject(theirs) && isObject(ours) && (before === undefined || isObject(before))) {
        return mergeFinance(before, theirs, ours);
      }
      if (field === 'redlines' && theirs?.date && ours?.date && theirs.date !== ours.date) {
        return structuredClone(theirs.date > ours.date ? theirs : ours);
      }
      if (Array.isArray(theirs) && Array.isArray(ours) && (before === undefined || Array.isArray(before))) {
        const key = (dateLists.has(field) || path === 'wakeup.logs') ? 'date' : 'id';
        const lists = [before || [], theirs, ours];
        if (lists.every(list => list.every(item => typeof item?.[key] === 'string') &&
            new Set(list.map(item => item[key])).size === list.length)) {
          const [oldById, remoteById, localById] = lists.map(list => new Map(list.map(item => [item[key], item])));
          const ids = new Set([...remoteById.keys(), ...localById.keys()]);
          const entries = [];
          for (const id of ids) {
            const oldItem = oldById.get(id);
            const remoteItem = remoteById.get(id);
            const localItem = localById.get(id);

            // 仅有一端删除了基线已存在的记录
            if (oldById.has(id) && (!remoteById.has(id) || !localById.has(id))) {
              const deletedBy = !remoteById.has(id) ? 'remote' : 'local';
              const editedBy = deletedBy === 'remote' ? 'local' : 'remote';
              const survivingItem = deletedBy === 'remote' ? localItem : remoteItem;

              // 区分归档搬移与真正删除
              if (isArchivedMove(path, id, deletedBy)) {
                if (!sameValue(survivingItem, oldItem)) {
                  if (path === 'fitness.workouts') movedWorkoutEdits.set(id, { oldItem, editedItem: survivingItem });
                  if (path === 'finance.expenses') movedExpenseEdits.set(id, { oldItem, editedItem: survivingItem });
                }
                continue;
              }

              // 删除对未改动：仍然删除，不复活
              if (sameValue(survivingItem, oldItem)) continue;

              // 删除对实际编辑：保留选择权（不静默丢失）
              const conflictKey = `del-edit:${path}:${id}`;
              const picked = getChoice(conflictKey);
              if (picked === 'keep') {
                entries.push(structuredClone(survivingItem));
                continue;
              }
              if (picked === 'delete') continue;
              if (legacyPreferRemote !== null) {
                const keep = (legacyPreferRemote && editedBy === 'remote') || (!legacyPreferRemote && editedBy === 'local');
                if (keep) entries.push(structuredClone(survivingItem));
                continue;
              }

              hasConflict = true;
              conflicts.push({
                key: conflictKey,
                kind: 'delete-edit',
                path,
                recordId: id,
                collectionLabel: describeCollection(path),
                summary: summarizeRecord(path, survivingItem, oldItem),
                deletedBy,
                editedBy
              });
              entries.push(structuredClone(survivingItem));
              continue;
            }

            entries.push(mergeValue(oldItem, remoteItem, localItem, 'record', `${path}[${id}]`));
          }
          return entries;
        }
      }
      if (isObject(theirs) && isObject(ours) && (before === undefined || isObject(before))) {
        const keys = new Set([...Object.keys(theirs), ...Object.keys(ours)]);
        const entries = [];
        for (const key of keys) {
          const nextPath = path ? `${path}.${key}` : key;
          const value = !field && metadata.has(key) ? ours[key]
            : mergeValue(before?.[key], theirs[key], ours[key], key, nextPath);
          if (value !== undefined) entries.push([key, value]);
        }
        return Object.fromEntries(entries);
      }
      return recordFieldConflict(path || field || 'value', theirs, ours);
    }

    const merged = mergeValue(base, remote, local, '', '');

    // 若用户解决跨周冲突时拒绝了另一端的「开启新一周」，保持 fitness.weekStart 与未新增运动的归档状态同步回退，避免账目与运动跨周错位
    if (weekConflictChoice && merged?.fitness) {
      const keptSide = weekConflictChoice === 'remote' ? remote : local;
      const rejectedSide = weekConflictChoice === 'remote' ? local : remote;
      const keptWeek = keptSide?.finance?.weekStart || '';
      const rejectedRolledFitness = (rejectedSide?.fitness?.weekStart || '') !== (base?.fitness?.weekStart || '') &&
        (keptSide?.fitness?.weekStart || '') === (base?.fitness?.weekStart || '') &&
        (keptWeek === (base?.finance?.weekStart || ''));
      if (rejectedRolledFitness) {
        merged.fitness.weekStart = keptSide.fitness.weekStart;
        const baseWIds = new Set((base?.fitness?.workouts || []).map(w => w?.id).filter(Boolean));
        const rejectedNewWorkouts = (rejectedSide?.fitness?.workouts || []).filter(w => w?.id && !baseWIds.has(w.id));
        if (!rejectedNewWorkouts.length) {
          const basePastIds = new Set((base?.fitness?.pastWorkouts || []).map(w => w?.id).filter(Boolean));
          merged.fitness.pastWorkouts = (merged.fitness.pastWorkouts || []).filter(w => !baseWIds.has(w?.id) || basePastIds.has(w?.id));
          const curWIds = new Set((merged.fitness.workouts || []).map(w => w?.id).filter(Boolean));
          for (const bw of (keptSide?.fitness?.workouts || [])) {
            if (bw?.id && !curWIds.has(bw.id)) merged.fitness.workouts.push(structuredClone(bw));
          }
        }
      }
    }

    // 处理归档搬移时的并发编辑，同时去重防止运动与账目重复
    if (merged?.fitness) {
      merged.fitness.pastWorkouts = merged.fitness.pastWorkouts || [];
      merged.fitness.workouts = merged.fitness.workouts || [];
      if (movedWorkoutEdits.size) {
        merged.fitness.pastWorkouts = merged.fitness.pastWorkouts.map(item => {
          const mv = movedWorkoutEdits.get(item.id);
          if (!mv) return item;
          return mergeValue(mv.oldItem, item, mv.editedItem, 'record', `fitness.pastWorkouts[${item.id}]`);
        });
      }
      const seenPastW = new Set();
      merged.fitness.pastWorkouts = merged.fitness.pastWorkouts.filter(item => {
        if (!item?.id) return true;
        if (seenPastW.has(item.id)) return false;
        seenPastW.add(item.id);
        return true;
      });
      const archivedWorkoutIds = new Set(merged.fitness.pastWorkouts.map(item => item.id));
      merged.fitness.workouts = merged.fitness.workouts.filter(item => !archivedWorkoutIds.has(item.id));
    }

    if (merged?.finance) {
      merged.finance.monthlyArchive = merged.finance.monthlyArchive || {};
      merged.finance.expenses = merged.finance.expenses || [];
      for (const mk of Object.keys(merged.finance.monthlyArchive)) {
        const seenArch = new Set();
        merged.finance.monthlyArchive[mk] = (merged.finance.monthlyArchive[mk] || []).map(item => {
          const mv = movedExpenseEdits.get(item.id);
          if (!mv) return item;
          return mergeValue(mv.oldItem, item, mv.editedItem, 'record', `finance.monthlyArchive.${mk}[${item.id}]`);
        }).filter(item => {
          if (!item?.id) return true;
          if (seenArch.has(item.id)) return false;
          seenArch.add(item.id);
          return true;
        });
      }
      const archivedExpenseIds = new Set(Object.values(merged.finance.monthlyArchive).flat().map(item => item.id));
      merged.finance.expenses = merged.finance.expenses.filter(item => !archivedExpenseIds.has(item.id));
    }

    return { merged, hasConflict, conflicts };
  }

  function renderSyncConflictDialog(conflicts, { staleNotice = false } = {}) {
    const listEl = el('syncConflictList');
    const noticeEl = el('syncConflictNotice');
    const applyBtn = el('btnApplySyncConflict');
    if (noticeEl) {
      noticeEl.textContent = '检测到云端或本机刚有新改动，已按最新版本重新核对冲突，请重新确认。';
      noticeEl.classList.toggle('hidden', !staleNotice);
    }
    if (!listEl) return;
    listEl.innerHTML = conflicts.map((item) => {
      if (item.kind === 'delete-edit') {
        const whoText = item.deletedBy === 'remote' ? '云端已删除 · 本机已修改' : '本机已删除 · 云端已修改';
        return `
          <div class="sync-conflict-item" data-ckey="${esc(item.key)}">
            <div class="sync-conflict-item-head">
              <span class="sync-conflict-badge">${esc(item.collectionLabel)}</span>
              <span class="sync-conflict-who">${esc(whoText)}</span>
            </div>
            <div class="sync-conflict-summary">${esc(item.summary)}</div>
            <div class="sync-conflict-choices">
              <button type="button" class="sync-conflict-choice" data-ckey="${esc(item.key)}" data-cval="keep" aria-pressed="false">保留修改</button>
              <button type="button" class="sync-conflict-choice" data-ckey="${esc(item.key)}" data-cval="delete" aria-pressed="false">确认删除</button>
            </div>
          </div>
        `;
      }
      if (item.kind === 'finance') {
        return `
          <div class="sync-conflict-item" data-ckey="${esc(item.key)}">
            <div class="sync-conflict-item-head">
              <span class="sync-conflict-badge">账目核对</span>
              <span class="sync-conflict-who">${esc(item.title)}</span>
            </div>
            <div class="sync-conflict-summary">${esc(item.reason)}</div>
            <div class="sync-conflict-diff mono">
              <div>云端：${esc(item.remoteSummary)}</div>
              <div>本机：${esc(item.localSummary)}</div>
            </div>
            <div class="sync-conflict-choices">
              <button type="button" class="sync-conflict-choice" data-ckey="${esc(item.key)}" data-cval="remote" aria-pressed="false">采用云端账目</button>
              <button type="button" class="sync-conflict-choice" data-ckey="${esc(item.key)}" data-cval="local" aria-pressed="false">采用本机账目</button>
            </div>
          </div>
        `;
      }
      return `
        <div class="sync-conflict-item" data-ckey="${esc(item.key)}">
          <div class="sync-conflict-item-head">
            <span class="sync-conflict-badge">${esc(item.collectionLabel || '字段冲突')}</span>
            <span class="sync-conflict-who">两端修改不一致</span>
          </div>
          <div class="sync-conflict-summary">${esc(item.summary)}</div>
          <div class="sync-conflict-diff mono">
            <div>云端：${esc(item.remoteSummary)}</div>
            <div>本机：${esc(item.localSummary)}</div>
          </div>
          <div class="sync-conflict-choices">
            <button type="button" class="sync-conflict-choice" data-ckey="${esc(item.key)}" data-cval="remote" aria-pressed="false">用云端</button>
            <button type="button" class="sync-conflict-choice" data-ckey="${esc(item.key)}" data-cval="local" aria-pressed="false">用本机</button>
          </div>
        </div>
      `;
    }).join('');
    if (applyBtn) applyBtn.disabled = true;
  }

  function schedulePush() {
    if (!cfg.token) return;
    clearTimeout(pushTimer);
    pushTimer = setTimeout(() => syncWithGitHub({ silent: true }), 1400);
  }

  function refreshRemote(force = false) {
    if (!cfg.token || document.hidden || navigator.onLine === false) return;
    if (force || Date.now() - lastSyncAttempt >= 15000) syncWithGitHub({ silent: true });
  }

  async function syncWithGitHub({ silent = false, resolution } = {}) {
    const conflictDialog = el('syncConflictDialog');
    if (!cfg.token || syncController || conflictDialog.open) return;
    clearTimeout(pushTimer);
    const controller = new AbortController();
    syncController = controller;
    lastSyncAttempt = Date.now();
    const timeout = setTimeout(() => controller.abort(), 30000);
    const contentsUrl = apiUrl();
    const blobsUrl = `${repoApiUrl()}/git/blobs`;
    const headers = { Authorization: `Bearer ${cfg.token}`, Accept: 'application/vnd.github+json' };
    if (!silent || !remoteSha) updateSyncUI('syncing', '同步中…');
    try {
      // 每次保存先拉取，再用该版本的 SHA 写入。若下载和上传之间发生更新，最多自动重试 2 次合并。
      for (let attempt = 0; attempt < 3; attempt++) {
        const download = await fetch(`${contentsUrl}?ref=main`, {
          headers, cache: 'no-store', signal: controller.signal
        });
        if (!download.ok) throw new Error(`HTTP ${download.status}`);
        const { sha, content } = await download.json();
        if (syncController !== controller) return;
        if (typeof sha !== 'string' || typeof content !== 'string') throw new Error('远端数据格式有误');
        const remote = sha === remoteSha && remoteBase ? remoteBase : decodeRepoState(content);

        if (isDirty && sha !== remoteSha) {
          let before = remoteBase;
          if (!before && remoteSha) {
            // 旧版只保留了 SHA。用仓库里的历史文件恢复合并基线。
            const previous = await fetch(`${blobsUrl}/${encodeURIComponent(remoteSha)}`, {
              headers, signal: controller.signal
            });
            if (previous.ok) {
              const blob = await previous.json();
              before = decodeRepoState(blob.content);
            }
          }
          if (syncController !== controller) return;
          if (!before) {
            updateSyncUI('error', '需核对本地改动');
            if (!silent) showToast('缺少原始同步版本，改动仍保存在本机');
            return;
          }
          const reviewed = Boolean(resolution && resolution.sha === sha && resolution.revision === revision);
          const { merged, hasConflict, conflicts } = mergeStates(before, remote, state, reviewed ? resolution : null);
          if (hasConflict) {
            updateSyncUI('error', '同步有冲突');
            if (!silent || resolution) {
              pendingSyncConflict = { sha, revision, conflicts, selected: {} };
              renderSyncConflictDialog(conflicts, { staleNotice: Boolean(resolution && !reviewed) });
              conflictDialog.returnValue = '';
              conflictDialog.showModal();
            }
            return;
          }
          state = merged;
          persistStateCache(state);
          renderAll();
        } else if (!isDirty && (sha !== remoteSha || !remoteBase)) {
          state = structuredClone(remote);
          persistStateCache(state);
          renderAll();
        }
        if (remoteBase !== remote) rememberRemote(sha, remote);
        if (rolloverDayIfNeeded(false)) {
          saveLocalState();
          renderAll();
        }

        if (isDirty) {
          if (!sameValue(state, remote)) {
            const snapshot = structuredClone(state);
            const sentRevision = revision;
            const upload = await fetch(contentsUrl, {
              method: 'PUT',
              headers: { ...headers, 'Content-Type': 'application/json' },
              signal: controller.signal,
              body: JSON.stringify({
                message: 'sync(pwa): update state.json',
                content: encodeBase64UTF8(JSON.stringify(snapshot, null, 2) + '\n'),
                branch: 'main',
                sha
              })
            });
            if (syncController !== controller) return;
            if (attempt < 2 && (upload.status === 409 || upload.status === 422)) continue;
            if (!upload.ok) throw new Error(`HTTP ${upload.status}`);
            const saved = await upload.json();
            if (syncController !== controller) return;
            if (!saved.content?.sha) throw new Error('缺少写入版本号');
            rememberRemote(saved.content.sha, snapshot);
            if (revision !== sentRevision) {
              updateSyncUI('dirty', '待同步');
              schedulePush();
              return;
            }
          }
          isDirty = false;
          localStorage.setItem(DIRTY_KEY, '0');
        }
        lastSyncTime = nowTimeStr();
        updateSyncUI('synced', '已同步');
        if (!silent) showToast('已与私有数据仓同步');
        return;
      }
    } catch (err) {
      if (syncController !== controller) return;
      updateSyncUI('error', isDirty ? '待同步' : '同步失败');
      if (!silent) showToast(`同步失败：${err.name === 'AbortError' ? '请求超时' : err.message}`);
    } finally {
      clearTimeout(timeout);
      if (syncController === controller) syncController = null;
    }
  }

  function rolloverDayIfNeeded(autoSave = false) {
    const lToday = logicalTodayStr();
    let changed = false;
    if (!state.redlines) {
      state.redlines = { date: lToday, items: structuredClone(DEMO_STATE.redlines.items) };
      changed = true;
    } else if (state.redlines.date && state.redlines.date < lToday) {
      state.redlines.date = lToday;
      state.redlines.items.forEach((it) => { it.done = false; });
      changed = true;
    }
    (state.tasks || []).forEach((t) => {
      if (t.done && !t.archived && (t.completedDate || t.date) < lToday) { t.archived = true; changed = true; }
    });
    if (changed && autoSave) saveLocalState(true);
    return changed;
  }

  function getTodayActiveTasks() {
    const lToday = logicalTodayStr();
    return (state.tasks || []).filter((t) => !t.archived && (!t.date || t.date <= lToday));
  }

  function getUpcomingTasks() {
    const lToday = logicalTodayStr();
    return (state.tasks || []).filter((t) => !t.archived && t.date && t.date > lToday);
  }

  function expensesOn(date) {
    const fin = state.finance || {};
    const combined = [...((fin.monthlyArchive || {})[monthKey(date)] || []), ...(fin.expenses || [])];
    const seen = new Set();
    const out = [];
    for (const e of combined) {
      if (!e || e.date !== date) continue;
      if (e.id) {
        if (seen.has(e.id)) continue;
        seen.add(e.id);
      }
      out.push(e);
    }
    return out;
  }

  function calcTodayProgress() {
    const todayKey = logicalTodayStr();
    const activeTasks = state.tasks.filter(t => t.archived
      ? t.done && t.completedDate === todayKey
      : !t.date || t.date <= todayKey);
    const doneTasks = activeTasks.filter((t) => t.done).length;
    const rItems = state.redlines?.items || [];
    const doneRedlines = rItems.filter((r) => r.done).length;
    // 习惯不能代替任务；兼容旧的结算记录，保留 pct 字段。
    const pct = activeTasks.length ? Math.round(doneTasks / activeTasks.length * 100) : 0;

    const today = todayStr();
    const todaySpent = expensesOn(today)
      .filter((e) => e.cat === '餐饮')
      .reduce((s, e) => s + Number(e.amount || 0), 0);
    const budgetOk = todaySpent <= Number(state.finance?.dailyLimit || 33);

    const label = !activeTasks.length ? '暂无任务' : pct === 100 ? '任务已完成' : `任务 ${doneTasks}/${activeTasks.length}`;
    return { pct, label, doneTasks, totalTasks: activeTasks.length, doneRedlines, totalRedlines: rItems.length, budgetOk };
  }

  // ========== 渲染模块 ==========
  function renderHeader() {
    const d = new Date();
    const hour = d.getHours();
    el('greeting').textContent = hour < 6 ? '夜深了' : hour < 12 ? '上午好' : hour < 14 ? '中午好' : hour < 18 ? '下午好' : '晚上好';
    el('greeting').textContent += '，佐哥';
    const weeks = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    document.getElementById('headerDate').textContent = `${d.getMonth() + 1}月${d.getDate()}日 · ${weeks[d.getDay()]}`;
  }

  function findCurrentSlot() {
    const nowMin = toMinutes(nowTimeStr());
    const list = state.schedule || [];
    for (let i = 0; i < list.length; i++) {
      const s = toMinutes(list[i].start);
      const e = toMinutes(list[i].end);
      if (s <= e ? (nowMin >= s && nowMin < e) : (nowMin >= s || nowMin < e)) {
        return { idx: i, slot: list[i], isGap: false };
      }
    }
    let bestIdx = 0, minDiff = Infinity;
    for (let i = 0; i < list.length; i++) {
      let diff = toMinutes(list[i].start) - nowMin;
      if (diff <= 0) diff += 1440;
      if (diff < minDiff) { minDiff = diff; bestIdx = i; }
    }
    return { idx: bestIdx, slot: list[bestIdx] || null, isGap: true };
  }

  function renderNowCard() {
    document.getElementById('liveClock').textContent = nowTimeStr();
    const list = state.schedule || [];
    const { idx, slot, isGap } = findCurrentSlot();
    el('btnToggleSchedule').classList.toggle('hidden', !slot);
    const card = document.getElementById('nowCard');
    card.className = 'card hero-card';
    if (!slot) {
      el('nowTitle').textContent = '自由安排';
      el('nowBadge').textContent = '此刻';
      ['nowLocation','nowRule','nextSlotText','scheduleDrawer'].forEach(id => { el(id).textContent = ''; });
      el('slotProgressWrap').classList.add('hidden');
      return;
    }

    card.classList.add(`tag-${slot.tag || 'focus'}`);
    document.getElementById('nowBadge').innerHTML = `<span class="live-dot"></span>${esc(isGap ? `即将开始 · ${slot.start}–${slot.end}` : `${slot.start} – ${slot.end}`)}`;
    document.getElementById('nowTitle').textContent = slot.title;
    document.getElementById('nowLocation').textContent = slot.location || '';
    document.getElementById('nowRule').textContent = slot.rule || '';

    const progressWrap = document.getElementById('slotProgressWrap');
    if (progressWrap) {
      if (isGap) {
        progressWrap.classList.add('hidden');
      } else {
        const nowMin = toMinutes(nowTimeStr());
        const sMin = toMinutes(slot.start);
        const eMin = toMinutes(slot.end);
        const total = eMin >= sMin ? Math.max(1, eMin - sMin) : Math.max(1, 1440 - sMin + eMin);
        const elapsed = eMin >= sMin
          ? Math.max(0, Math.min(total, nowMin - sMin))
          : (nowMin >= sMin ? nowMin - sMin : 1440 - sMin + nowMin);
        const remain = Math.max(0, total - elapsed);
        const pct = Math.min(100, Math.max(0, Math.round((elapsed / total) * 100)));
        const remainText = remain >= 60
          ? `本时段剩 ${Math.floor(remain / 60)} 小时 ${remain % 60} 分`
          : `本时段剩 ${remain} 分钟`;
        progressWrap.classList.remove('hidden');
        document.getElementById('slotRemainText').textContent = remainText;
        document.getElementById('slotPctText').textContent = `${pct}%`;
        document.getElementById('slotProgressBar').style.width = `${pct}%`;
      }
    }

    const next = list[(idx + 1) % list.length];
    document.getElementById('nextSlotText').textContent = next ? `下一时段：${next.start} ${next.title}` : '';

    document.getElementById('scheduleDrawer').innerHTML = list.map((s, i) => `
      <div class="slot-row ${i === idx ? 'current' : ''}">
        <div class="slot-time mono">${esc(s.start)}-${esc(s.end)}</div>
        <div><div><strong>${esc(s.title)}</strong></div><div class="muted">${esc(s.rule || '')}</div></div>
      </div>
    `).join('');
  }

  function renderScoreCard() {
    const pr = calcTodayProgress();
    document.getElementById('todayScore').textContent = `${pr.pct}%`;
    const arc = document.getElementById('scoreArc');
    if (arc) {
      const circ = 163.36;
      arc.style.strokeDashoffset = (circ * (1 - Math.min(100, Math.max(0, pr.pct)) / 100)).toFixed(2);
      arc.classList.toggle('complete', pr.pct >= 100 && pr.budgetOk);
    }
    document.getElementById('rankBadge').textContent = pr.label;
    document.getElementById('scoreBreakdown').textContent =
      `习惯 ${pr.doneRedlines}/${pr.totalRedlines} · ${pr.budgetOk ? '预算正常' : '超预算'}`;
    const st = state.streak || { currentDays: 0, bestDays: 0, lastCheckDate: '' };
    el('streakDays').textContent = st.lastCheckDate && diffDays(logicalTodayStr(), st.lastCheckDate) <= 1 ? st.currentDays : 0;
    document.getElementById('streakBest').textContent = st.bestDays || 0;
    const btn = document.getElementById('btnCheckinDay');
    const checked = st.lastCheckDate === logicalTodayStr();
    btn.textContent = checked ? '已结算' : '今日结算';
    btn.disabled = checked;
    btn.style.opacity = checked ? '0.45' : '1';
  }

  function renderAiMessage() {
    const msg = state.aiMessage || {};
    document.getElementById('aiMeta').textContent = `${msg.author || 'AI'} · ${msg.date || ''}`;
    document.getElementById('aiText').textContent = msg.text || '暂无新留言。';
  }

  function renderDeadlines() {
    const wrap = document.getElementById('deadlineList');
    const today = new Date(todayStr() + 'T00:00:00');
    const items = (state.deadlines || []).slice().sort((a, b) => a.date.localeCompare(b.date));
    wrap.innerHTML = items.map((dl) => {
      const diff = Math.ceil((new Date(dl.date + 'T00:00:00') - today) / 86400000);
      const label = diff < 0 ? '已过' : diff === 0 ? '今天' : `剩 ${diff} 天`;
      return `
        <div class="dl-chip ${diff <= 3 && diff >= 0 ? 'urgent' : ''}">
          <div class="dl-days mono">${label}</div>
          <div class="dl-title">${esc(dl.title)}</div>
          <div class="dl-date mono">${esc(dl.date)}</div>
        </div>
      `;
    }).join('') || '<div class="muted small">暂无死线</div>';
  }

  function formatTaskDayHeading(dateStr, lToday) {
    const weeks = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    const d = new Date(`${dateStr}T00:00:00`);
    const wd = weeks[d.getDay()] || '';
    const diff = diffDays(dateStr, lToday);
    const prefix = diff === 0 ? '今天 · ' : diff === 1 ? '明天 · ' : diff === 2 ? '后天 · ' : '';
    return `${prefix}${dateStr.slice(5)} ${wd}`.trim();
  }

  function renderTaskRowHtml(t, { lToday, lTomorrow, showFocus = false }) {
    const isOverdue = Boolean(!t.done && t.date && t.date < lToday);
    const isFuture = Boolean(t.date && t.date > lToday);
    const isFocusing = Boolean(focus && focus.taskId === t.id);
    const moveAction = !t.done && t.date !== lTomorrow
      ? `<button type="button" class="btn-mini" data-move-tomorrow="${esc(t.id)}">移到明天</button>`
      : (t.date === lTomorrow ? `<button type="button" class="btn-mini" data-move-today="${esc(t.id)}">移到今天</button>` : '');
    return `
      <div class="task-item ${t.done ? 'done' : ''}" data-id="${esc(t.id)}">
        <div class="task-row-main">
          <span class="task-check-wrap">
            <input type="checkbox" class="task-checkbox" data-check="${esc(t.id)}" ${t.done ? 'checked' : ''} ${isFuture ? 'disabled title="到期当天（凌晨 04:00 切日）或移到今天后可勾选"' : ''} aria-label="${isFuture ? `未到期任务：${esc(t.title)}（移到今天后可勾选）` : `完成任务：${esc(t.title)}`}" />
          </span>
          <div class="task-body">
            <span class="task-text">${esc(t.title)}</span>
            ${isOverdue ? '<span class="task-overdue-pill">之前未完成</span>' : ''}
            ${t.tag ? `<span class="task-tag">${esc(t.tag)}</span>` : ''}
          </div>
          <div class="task-row-actions">
            ${showFocus && !t.done ? `<button type="button" class="btn-mini btn-mini-tinted task-focus-btn" data-tfocus="${esc(t.id)}">${isFocusing ? '计时中' : '专注'}</button>` : ''}
            <button type="button" class="task-more-btn" data-tmore="${esc(t.id)}" aria-expanded="false">更多</button>
          </div>
        </div>
        <div class="task-more-drawer hidden">
          ${moveAction}
          <button type="button" class="btn-mini" data-edit="${esc(t.id)}">编辑</button>
          <button type="button" class="btn-mini btn-danger-soft" data-del="${esc(t.id)}">删除</button>
        </div>
      </div>
    `;
  }

  function renderTasks() {
    const lToday = logicalTodayStr();
    const lTomorrow = offsetDate(lToday, 1);
    const lWeekEnd = offsetDate(lToday, 7);
    const todayList = getTodayActiveTasks();
    const upcoming = getUpcomingTasks();
    const tomorrowList = upcoming.filter(t => t.date === lTomorrow);
    const { doneTasks, totalTasks, pct } = calcTodayProgress();

    // 切换视图不改变实际日期与今日完成度
    el('taskProgress').textContent = `${doneTasks}/${totalTasks}`;
    el('taskBar').style.width = `${pct}%`;
    document.querySelectorAll('#taskViewTabs .seg-btn').forEach((btn) => {
      const active = btn.dataset.tview === taskView;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
    });

    const previewEl = el('tomorrowPreview');
    const listEl = el('taskList');

    if (taskView === 'today') {
      const rowsHtml = todayList.map(t => renderTaskRowHtml(t, { lToday, lTomorrow, showFocus: true })).join('')
        || '<div class="muted small empty-row">今日任务已清空，点右上角添加</div>';
      listEl.innerHTML = rowsHtml;

      if (previewEl) {
        previewEl.classList.remove('hidden');
        const itemsPreview = tomorrowList.slice(0, 3).map(t =>
          `<div class="tomorrow-preview-item"><span class="muted mono">·</span><span>${esc(t.title)}</span>${t.tag ? `<span class="task-tag">${esc(t.tag)}</span>` : ''}</div>`
        ).join('');
        const extraNote = tomorrowList.length > 3 ? `<div class="muted small">还有 ${tomorrowList.length - 3} 项…</div>` : '';
        previewEl.innerHTML = `
          <div class="tomorrow-preview-head">
            <span class="tomorrow-preview-title">明日预览（${esc(lTomorrow.slice(5))} · ${tomorrowList.length} 项）</span>
            <div class="tomorrow-preview-actions">
              <button type="button" class="link-btn muted-link" data-goto-tomorrow="1">查看明天</button>
              <button type="button" class="btn-mini btn-mini-tinted" data-plan-tomorrow="1">安排明天</button>
            </div>
          </div>
          <div class="tomorrow-preview-list">${itemsPreview || '<div class="muted small">明天还没有安排任务，今晚可提前排好</div>'}${extraNote}</div>
        `;
      }
    } else if (taskView === 'tomorrow') {
      previewEl?.classList.add('hidden');
      const rowsHtml = tomorrowList.map(t => renderTaskRowHtml(t, { lToday, lTomorrow, showFocus: false })).join('')
        || `<div class="muted small empty-row">明天（${esc(lTomorrow.slice(5))}）还没有安排任务，<button type="button" class="link-btn" data-plan-tomorrow="1">点此安排明天</button></div>`;
      listEl.innerHTML = rowsHtml;
    } else {
      previewEl?.classList.add('hidden');
      const dayBlocks = [];
      for (let offset = 1; offset <= 7; offset++) {
        const dayStr = offsetDate(lToday, offset);
        const dayItems = upcoming.filter(t => t.date === dayStr);
        const heading = formatTaskDayHeading(dayStr, lToday);
        const rows = dayItems.map(t => renderTaskRowHtml(t, { lToday, lTomorrow, showFocus: false })).join('');
        dayBlocks.push(`
          <div class="day-group-head">
            <span><strong>${esc(heading)}</strong> <span class="mono">(${dayItems.length})</span></span>
            <button type="button" class="link-btn" data-add-date="${esc(dayStr)}">+ 添加</button>
          </div>
          ${rows || '<div class="day-group-empty">暂无安排</div>'}
        `);
      }
      const farther = upcoming.filter(t => t.date > lWeekEnd).sort((a, b) => a.date.localeCompare(b.date));
      const fartherHtml = farther.length
        ? `<details class="future-list"><summary>更远计划（${farther.length} 项 · 7 天之后）</summary>${farther.map(t => `
          <div class="future-row"><span>${esc(t.date.slice(5))} · ${esc(t.title)}</span>
            <button class="row-icon-btn" type="button" aria-label="编辑计划" data-edit="${esc(t.id)}">${ICO.edit}</button>
            <button class="row-icon-btn" type="button" aria-label="删除计划" data-del="${esc(t.id)}">${ICO.x}</button></div>`).join('')}</details>`
        : '';
      listEl.innerHTML = dayBlocks.join('') + fartherHtml;
    }

    renderScoreCard();
  }

  function renderRedlines() {
    const items = state.redlines?.items || [];
    document.getElementById('redlineCount').textContent = `${items.filter((i) => i.done).length} / ${items.length}`;
    document.getElementById('redlineGrid').innerHTML = items.map((it) => `
      <button type="button" class="redline-btn ${it.done ? 'done' : ''}" data-rid="${esc(it.id)}">
        <span class="check-box">${it.done ? ICO.check : ''}</span><span>${esc(it.label)}</span>
      </button>
    `).join('');
    renderScoreCard();
  }

  function renderWallet() {
    const fin = state.finance;
    const today = todayStr();
    const expenses = fin.expenses || [];
    const incomes = fin.incomes || [];
    const weekSpent = expenses.reduce((s, e) => s + Number(e.amount || 0), 0);
    const todaySpent = expensesOn(today).filter((e) => e.cat === '餐饮').reduce((s, e) => s + Number(e.amount || 0), 0);
    const weekRemain = Number(fin.weeklyBudget || 0) - weekSpent;
    const dailyLimit = Number(fin.dailyLimit || 33);
    const todayRemain = dailyLimit - todaySpent;
    el('quickBalance').textContent = `¥${Number(todayRemain.toFixed(2))}`;
    el('quickBalance').classList.toggle('over-budget', todayRemain < 0);
    const pool = Number(fin.savingsPool || 0);

    document.getElementById('weekRemain').textContent = `¥${weekRemain.toFixed(2)}`;
    document.getElementById('dailyLimitVal').textContent = dailyLimit.toFixed(0);
    const todayEl = document.getElementById('todayRemain');
    todayEl.textContent = `¥${todayRemain.toFixed(2)}`;
    todayEl.classList.toggle('danger', todayRemain < 0);

    document.getElementById('todaySpent').textContent = `¥${todaySpent.toFixed(2)}`;
    document.getElementById('weekBudget').textContent = `¥${Number(fin.weeklyBudget || 0).toFixed(2)}`;
    document.getElementById('weekSpent').textContent = `¥${weekSpent.toFixed(2)}`;
    document.getElementById('savingsPoolVal').textContent = `¥${pool.toFixed(2)}`;
    document.getElementById('financeNote').textContent = fin.note || '';

    const bar = document.getElementById('todaySpendBar');
    bar.style.width = `${Math.min(100, Math.round((todaySpent / Math.max(1, dailyLimit)) * 100))}%`;
    bar.className = `progress-fill ${todaySpent > dailyLimit ? 'fill-danger' : ''}`;

    // 心愿储蓄清单
    const wishes = fin.wishlist || [];
    document.getElementById('wishList').innerHTML = wishes.map((w) => {
      const price = Math.max(1, Number(w.price || 1));
      const pct = w.done ? 100 : Math.min(100, Math.round((pool / price) * 100));
      const canBuy = !w.done && pool >= price;
      return `
        <div class="wish-item ${w.done ? 'done' : ''}">
          <div class="wish-top">
            <span class="wish-name">${esc(w.name)}</span>
            <span class="wish-price mono">¥${price.toFixed(2)}</span>
          </div>
          <div class="progress-bar" style="margin-bottom:8px;">
            <div class="progress-fill ${w.done || canBuy ? 'fill-positive' : ''}" style="width:${pct}%"></div>
          </div>
          <div class="wish-foot">
            <span>${esc(w.note || (w.done ? '已实现' : `基金池进度 ${pct}%`))}</span>
            <span class="wish-actions mono">
              ${canBuy ? `<button type="button" class="btn-mini btn-mini-prominent" data-wishbuy="${esc(w.id)}">解锁</button>` : ''}
              ${w.done ? '<span style="color:var(--green);">已拥有</span>' : (!canBuy ? `差 ¥${(price - pool).toFixed(2)}` : '')}
              <button type="button" class="row-icon-btn" data-wishdel="${esc(w.id)}" title="删除" aria-label="删除">${ICO.x}</button>
            </span>
          </div>
        </div>
      `;
    }).join('') || '<div class="muted small">暂无心愿目标</div>';

    // 固定订阅
    const subs = fin.subscriptions || [];
    const activeSum = subs.filter((s) => s.active).reduce((a, b) => a + Number(b.monthlyCny || 0), 0);
    const totalSum = subs.reduce((a, b) => a + Number(b.monthlyCny || 0), 0);
    document.getElementById('subSummary').textContent = `实付 ¥${activeSum.toFixed(0)}/月 · 常态 ¥${totalSum.toFixed(0)}`;
    document.getElementById('subList').innerHTML = subs.map((s) => `
      <div class="sub-row ${s.active ? '' : 'paused'}">
        <div style="flex:1;cursor:pointer;" data-subtoggle="${esc(s.id)}">
          <div class="sub-title-line"><i class="status-dot"></i><strong>${esc(s.name)}</strong></div>
          <div class="muted small">${esc(s.note || '')}</div>
        </div>
        <span class="sub-cost mono">¥${Number(s.monthlyCny).toFixed(0)}/月</span>
        <button type="button" class="row-icon-btn" data-subedit="${esc(s.id)}" title="改金额" aria-label="改金额">${ICO.edit}</button>
        <button type="button" class="row-icon-btn" data-subdel="${esc(s.id)}" title="删除" aria-label="删除">${ICO.x}</button>
      </div>
    `).join('') || '<div class="muted small empty-row">暂无固定订阅</div>';

    // 负债折叠条
    const debts = fin.debts || [];
    const unpaid = debts.filter((d) => !d.paid).reduce((s, d) => s + Number(d.amount || 0), 0);
    const debtCard = document.getElementById('debtCard');
    debtCard.classList.toggle('all-paid', unpaid <= 0);
    document.getElementById('debtHeading').textContent = unpaid <= 0 ? '0 负债（查看历史）' : '待清零负债';
    document.getElementById('debtTotal').textContent = unpaid <= 0 ? '¥0.00' : `¥${unpaid.toFixed(2)}`;
    document.getElementById('btnClearAllDebts').classList.toggle('hidden', unpaid <= 0);
    document.getElementById('debtBody').classList.toggle('hidden', unpaid <= 0 && !debtExpanded);
    document.getElementById('debtList').innerHTML = debts.map((d) => `
      <div class="debt-row ${d.paid ? 'paid' : ''}" data-did="${esc(d.id)}">
        <span>${esc(d.name)}</span><strong class="mono">¥${Number(d.amount).toFixed(2)}</strong>
      </div>
    `).join('') || '<div class="muted small empty-row">无负债记录</div>';

    // 收支流水
    const curMonth = monthKey(today);
    const allMonthExp = [...(fin.monthlyArchive?.[curMonth] || []), ...expenses.filter((e) => monthKey(e.date) === curMonth)];
    const monthSummaryEl = document.getElementById('monthSummary');

    const count = walletScope === 'month' ? allMonthExp.length : expenses.length + incomes.length;
    el('btnAllEntries').classList.toggle('hidden', count <= 3);
    el('btnAllEntries').textContent = allEntries ? '收起流水' : `查看全部 ${count} 笔`;
    if (walletScope === 'month') {
      const mTotal = allMonthExp.reduce((s, e) => s + Number(e.amount || 0), 0);
      const byCat = {};
      allMonthExp.forEach((e) => { byCat[e.cat || '餐饮'] = (byCat[e.cat || '餐饮'] || 0) + Number(e.amount || 0); });
      const catText = Object.entries(byCat).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ¥${v.toFixed(2)}`).join(' · ') || '暂无';
      monthSummaryEl.innerHTML = `<strong class="mono">${curMonth} 累计支出 ¥${mTotal.toFixed(2)}</strong>（${allMonthExp.length} 笔）<br/>分类：${esc(catText)}`;
      monthSummaryEl.classList.remove('hidden');
      document.getElementById('expenseList').innerHTML = allMonthExp.slice().reverse().slice(0, allEntries ? count : 3).map((e) => {
        const isZeroMeal = Number(e.amount) === 0 && (e.cat || '餐饮') === '餐饮';
        const amtLabel = isZeroMeal ? '自备 ¥0' : `¥${Number(e.amount).toFixed(2)}`;
        return `
        <div class="exp-item">
          <div class="exp-left">
            ${e.photoPath ? `<img class="exp-thumb" data-photo-path="${esc(e.photoPath)}" data-viewphoto="${esc(e.photoPath)}" data-viewcap="${esc(`${e.date} ${e.time || ''} · ${e.label} (${amtLabel})`)}" alt="照片" />` : ''}
            <div class="exp-info"><strong>${esc(e.label)}</strong><div class="muted small mono">${esc(e.date)} ${esc(e.time || '')} · ${esc(e.cat || '餐饮')}</div></div>
          </div>
          <span class="exp-amt mono${isZeroMeal ? ' muted' : ''}">${isZeroMeal ? '自备 ¥0' : `-¥${Number(e.amount).toFixed(2)}`}</span>
        </div>
      `;
      }).join('') || '<div class="muted small empty-row">本月暂无支出</div>';
      hydratePrivatePhotos(document.getElementById('expenseList'));
    } else {
      monthSummaryEl.classList.add('hidden');
      const combined = [
        ...expenses.map((e) => ({ ...e, _kind: 'exp', _sort: `${e.date} ${e.time || '00:00'}` })),
        ...incomes.map((i) => ({ ...i, _kind: 'inc', _sort: `${i.date} ${i.time || '00:00'}` }))
      ].reverse().sort((a, b) => b._sort.localeCompare(a._sort));

      document.getElementById('expenseList').innerHTML = combined.slice(0, allEntries ? count : 3).map((row) => {
        if (row._kind === 'inc') {
          return `
            <div class="exp-item">
              <div class="exp-info"><strong>${esc(row.label)}</strong><div class="muted small mono">${esc(row.date)} ${esc(row.time || '')} · ${row.target === 'pool' ? '入账至基金池' : '入账至可用余额'}</div></div>
              <div class="exp-right">
                <span class="inc-amt mono">+¥${Number(row.amount).toFixed(2)}</span>
                <button type="button" class="row-icon-btn" data-incdel="${esc(row.id)}" title="撤销" aria-label="撤销">${ICO.x}</button>
              </div>
            </div>
          `;
        }
        const isZeroMeal = Number(row.amount) === 0 && (row.cat || '餐饮') === '餐饮';
        const amtLabel = isZeroMeal ? '自备 ¥0' : `¥${Number(row.amount).toFixed(2)}`;
        return `
          <div class="exp-item">
            <div class="exp-left">
              ${row.photoPath ? `<img class="exp-thumb" data-photo-path="${esc(row.photoPath)}" data-viewphoto="${esc(row.photoPath)}" data-viewcap="${esc(`${row.date} ${row.time || ''} · ${row.label} (${amtLabel})`)}" alt="照片" />` : ''}
              <div class="exp-info"><strong>${esc(row.label)}</strong><div class="muted small mono">${esc(row.date)} ${esc(row.time || '')} · ${esc(row.cat || '餐饮')}</div></div>
            </div>
            <div class="exp-right">
              <span class="exp-amt mono${isZeroMeal ? ' muted' : ''}">${isZeroMeal ? '自备 ¥0' : `-¥${Number(row.amount).toFixed(2)}`}</span>
              <button type="button" class="row-icon-btn" data-expedit="${esc(row.id)}" title="修改或补传照片" aria-label="修改">${ICO.edit}</button>
              <button type="button" class="row-icon-btn" data-expdel="${esc(row.id)}" title="删除" aria-label="删除">${ICO.x}</button>
            </div>
          </div>
        `;
      }).join('') || '<div class="muted small empty-row">本周暂无收支流水</div>';
      hydratePrivatePhotos(document.getElementById('expenseList'));
    }
    renderScoreCard();
  }

  function renderFitness() {
    const u = state.user || { startWeightKg: 80, targetWeightKg: 65 };
    const fit = state.fitness;
    const weights = (fit.weights || []).slice().sort((a, b) => a.date.localeCompare(b.date));
    const cur = weights.length ? Number(weights[weights.length - 1].kg) : Number(u.startWeightKg || 80);
    const start = Number(u.startWeightKg || 80);
    const target = Number(u.targetWeightKg || 65);
    const remain = Math.max(0, cur - target);
    const pct = Math.max(0, Math.min(100, Math.round(((start - cur) / Math.max(1, start - target)) * 100)));

    document.getElementById('curWeight').textContent = cur.toFixed(2);
    document.getElementById('targetWeight').textContent = `${target.toFixed(1)} kg`;
    document.getElementById('remainWeight').textContent = `${remain.toFixed(2)} kg`;
    document.getElementById('weightBar').style.width = `${pct}%`;
    renderStageGoal(cur, start);
    renderWeightChart(weights);

    // 14 天吃动日历
    renderCalendar14();

    // 今日饮食联动 + 热量估算条（四态精确表达，按笔计数，缺值不当 0）+ 餐盘照
    const today = todayStr();
    const todayMeals = expensesOn(today).filter(e => e.cat === '餐饮');
    const calTarget = Math.max(1000, Number(fit.dailyCalorieTarget || 1750));
    const totalCount = todayMeals.length;
    const estimatedMeals = todayMeals.filter(m => getMealKcal(m) !== null);
    const estimatedCount = estimatedMeals.length;
    const missingCount = totalCount - estimatedCount;
    const totalKcal = estimatedMeals.reduce((sum, m) => sum + getMealKcal(m), 0);

    const calTargetEl = document.getElementById('todayCalorieTarget');
    if (calTargetEl) calTargetEl.textContent = `参考目标 ${calTarget} kcal`;
    const calTextEl = document.getElementById('todayCalorieText');
    const calBar = document.getElementById('todayCalorieBar');
    const calTrack = document.getElementById('todayCalorieTrack');

    if (totalCount === 0) {
      calTextEl.textContent = '今天还没有餐饮记录';
      calBar.style.width = '0%';
      calBar.className = 'progress-fill fill-muted';
      if (calTrack) {
        calTrack.dataset.state = 'empty';
        calTrack.setAttribute('aria-label', '今天还没有餐饮记录');
      }
    } else if (estimatedCount === 0) {
      calTextEl.textContent = `${totalCount} 笔待估算`;
      calBar.style.width = '0%';
      calBar.className = 'progress-fill fill-unestimated';
      if (calTrack) {
        calTrack.dataset.state = 'unestimated';
        calTrack.setAttribute('aria-label', `今日 ${totalCount} 笔餐饮均待估算`);
      }
    } else if (estimatedCount < totalCount) {
      calTextEl.textContent = `已估 ${estimatedCount}/${totalCount} 笔，约 ${totalKcal} kcal · 另 ${missingCount} 笔待估`;
      calBar.style.width = `${Math.min(100, Math.round((totalKcal / calTarget) * 100))}%`;
      calBar.className = `progress-fill fill-partial${totalKcal > calTarget ? ' fill-partial-over' : ''}`;
      if (calTrack) {
        calTrack.dataset.state = 'partial';
        calTrack.setAttribute('aria-label', `部分已估算：${estimatedCount}/${totalCount} 笔，当前小计约 ${totalKcal} kcal，仍有 ${missingCount} 笔待估算`);
      }
    } else {
      calTextEl.textContent = `已记录的 ${totalCount} 笔合计约 ${totalKcal} kcal`;
      calBar.style.width = `${Math.min(100, Math.round((totalKcal / calTarget) * 100))}%`;
      calBar.className = `progress-fill ${totalKcal > calTarget ? 'fill-danger' : 'fill-positive'}`;
      if (calTrack) {
        calTrack.dataset.state = 'complete';
        calTrack.setAttribute('aria-label', `已记录的 ${totalCount} 笔合计约 ${totalKcal} kcal，参考目标 ${calTarget} kcal`);
      }
    }

    const mealsEl = document.getElementById('todayMealsList');
    mealsEl.innerHTML = todayMeals.map((m) => {
      const mkcal = getMealKcal(m);
      const isZeroMeal = Number(m.amount) === 0;
      const amtText = isZeroMeal ? '自备 ¥0' : `¥${Number(m.amount).toFixed(2)}`;
      return `
      <div class="meal-row">
        <div class="meal-row-left">
          ${m.photoPath ? `<img class="exp-thumb" data-photo-path="${esc(m.photoPath)}" data-viewphoto="${esc(m.photoPath)}" data-viewcap="${esc(`${m.date} ${m.time || ''} · ${m.label} (${amtText})`)}" alt="餐盘照" />` : ''}
          <span class="meal-row-text"><span class="muted mono">${esc(m.time || '')}</span> ${esc(m.label)}</span>
        </div>
        <div class="meal-row-right mono">
          <strong${isZeroMeal ? ' class="muted"' : ''}>${amtText}</strong>
          ${mkcal !== null ? `<span class="meal-kcal">~${mkcal} kcal</span>` : '<span class="meal-kcal muted">待估算</span>'}
        </div>
      </div>
    `;
    }).join('') || '<div class="muted small empty-row">今日尚无餐饮记账，点右上角记一餐</div>';
    hydratePrivatePhotos(mealsEl);

    const photos = (fit.mealPhotos || []).slice(-10).reverse();
    const strip = document.getElementById('mealPhotoStrip');
    strip.innerHTML = photos.map((p) => `
      <div class="photo-card" data-viewphoto="${esc(p.photoPath)}" data-viewcap="${esc(`${p.date} ${p.time || ''} · ${p.note || '餐盘记录'}`)}">
        <img data-photo-path="${esc(p.photoPath)}" alt="餐盘照" />
        <div class="photo-cap mono">${esc(p.date.slice(5))} ${esc(p.time || '')}</div>
      </div>
    `).join('');
    hydratePrivatePhotos(strip);

    // 阶段训练计划 + 运动打卡
    renderTrainingPlan();
    const lastSeven = weights.filter(w => w.date && w.date <= today && diffDays(today, w.date) < 7);
    el('weightMean').textContent = lastSeven.length ? `近 7 天均重 ${(lastSeven.reduce((sum,w) => sum + Number(w.kg), 0) / lastSeven.length).toFixed(2)} kg · 已测 ${lastSeven.length} 天` : '近 7 天暂无测量';
    const workouts = fit.workouts || [];
    const targetC = Number(fit.weeklyClimbTarget || 3);
    el('quickCount').textContent = `${workouts.length} / ${targetC}`;
    document.getElementById('climbStatus').textContent = `${workouts.length} / ${targetC}`;
    const shortType = (t) => ({ '健身房爬坡': '爬坡', '乒乓球': '乒乓', '上肢核心力量': '力量', '跳绳': '跳绳', '快走': '快走' }[t] || String(t || '运动').slice(0, 3));
    const orbs = [];
    for (let i = 0; i < targetC; i++) {
      const done = i < workouts.length;
      orbs.push(`
        <div class="climb-orb ${done ? 'done' : ''}">
          <div class="climb-orb-idx mono">${done ? ICO.check : `0${i + 1}`}</div>
          <div>${done ? esc(shortType(workouts[i].type)) : '待打卡'}</div>
        </div>
      `);
    }
    document.getElementById('climbCircles').innerHTML = orbs.join('');
    document.getElementById('climbLog').innerHTML = workouts.slice().reverse().map((w) => `
      <div class="climb-log-row">
        <span><span class="mono muted">${esc(w.date)}</span> · <strong>${esc(w.type || '爬坡')}</strong> ${w.mins ? `<span class="mono">${w.mins}min</span>` : ''} ${w.note ? `(${esc(w.note)})` : ''}</span>
        <button type="button" class="row-icon-btn" data-wdel="${esc(w.id)}" title="删除" aria-label="删除">${ICO.x}</button>
      </div>
    `).join('');

    renderMeasurements();
    document.getElementById('fitnessRules').innerHTML = (fit.rules || DEMO_STATE.fitness.rules).map((r) => `<li>${esc(r)}</li>`).join('');
  }

  function renderCalendar14() {
    const grid = document.getElementById('calendar14Grid');
    const today = todayStr();
    const wMap = new Map((state.fitness?.weights || []).map((w) => [w.date, Number(w.kg)]));
    const workoutSet = new Set([...state.fitness.pastWorkouts, ...state.fitness.workouts].map((w) => w.date));
    const allExp = [
      ...(state.finance?.expenses || []),
      ...Object.values(state.finance?.monthlyArchive || {}).flat()
    ];
    const mealSet = new Set(allExp.filter((e) => e.cat === '餐饮').map((e) => e.date));

    const cells = [];
    const base = new Date(today + 'T00:00:00');
    for (let offset = 13; offset >= 0; offset--) {
      const d = new Date(base.getTime() - offset * 86400000);
      const ds = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const worked = workoutSet.has(ds);
      const hasMeal = mealSet.has(ds);
      const kg = wMap.get(ds);
      const dots = `${worked ? '<i class="cal-dot dot-work"></i>' : ''}${hasMeal ? '<i class="cal-dot dot-meal"></i>' : ''}`;
      cells.push(`
        <div class="cal-cell ${ds === today ? 'today' : ''} ${worked ? 'worked' : ''}">
          <div class="cal-day mono">${d.getDate()}</div>
          <div class="cal-dots">${dots || '<i class="cal-dot-empty"></i>'}</div>
          <div class="cal-w mono">${kg ? kg.toFixed(1) : '--'}</div>
        </div>
      `);
    }
    grid.innerHTML = cells.join('');
  }

  function renderTrainingPlan() {
    const tp = state.fitness?.trainingPlan || DEFAULT_TRAINING_PLAN;
    const stages = tp.stages || DEFAULT_TRAINING_PLAN.stages;
    const activeNum = Number(tp.activeStage || 1);
    const active = stages.find((s) => Number(s.stage) === activeNum) || stages[0];
    document.getElementById('trainingPlanBrief').innerHTML = active
      ? `<strong>${esc(active.name)}</strong><br/>${esc(active.summary)}<div class="muted small" style="margin-top:4px;">${esc(active.fallback || '')}</div>`
      : '';
    document.getElementById('trainingPlanDrawer').innerHTML = stages.map((st) => {
      const isCur = Number(st.stage) === activeNum;
      return `
        <div class="plan-stage ${isCur ? 'active' : ''}">
          <div class="plan-stage-head">
            <strong>${esc(st.name)}</strong>
            ${isCur ? '<span class="badge-count">当前阶段</span>' : `<button type="button" class="link-btn" data-setstage="${st.stage}">切换此阶段</button>`}
          </div>
          <div class="muted small">${esc(st.summary)}</div>
          <ul class="rule-list" style="margin-top:6px;font-size:12px;">${(st.items || []).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
        </div>
      `;
    }).join('');
  }

  function renderMeasurements() {
    const list = (state.fitness?.measurements || [])
      .filter(m => m && typeof m.date === 'string')
      .slice()
      .sort((a, b) => a.date.localeCompare(b.date));
    const summaryEl = document.getElementById('measureSummary');
    const remindPill = document.getElementById('measureRemindPill');
    const validRecords = list.filter(rec => SUMMARY_MEASURE_FIELDS.some(f => isValidMeasureNum(rec[f.key])));
    if (!validRecords.length) {
      remindPill?.classList.add('hidden');
      summaryEl.innerHTML = '<div class="muted small">尚未录入身体围度，软皮尺到货后点右上角录入，之后每 7 天提醒更新一次。</div>';
      return;
    }
    const overallLatestDate = validRecords[validRecords.length - 1].date;
    const daysSince = Math.max(0, diffDays(todayStr(), overallLatestDate));
    const leftDays = Math.max(0, 7 - daysSince);
    remindPill?.classList.toggle('hidden', daysSince < 7);

    const pills = [];
    for (const f of SUMMARY_MEASURE_FIELDS) {
      let latestHit = null;
      let prevHit = null;
      for (let i = list.length - 1; i >= 0; i--) {
        const rec = list[i];
        if (!isValidMeasureNum(rec[f.key])) continue;
        if (!latestHit) latestHit = { value: Number(rec[f.key]), date: rec.date };
        else { prevHit = { value: Number(rec[f.key]), date: rec.date }; break; }
      }
      if (!latestHit) continue;
      let delta = '';
      if (prevHit && f.delta) {
        const diff = latestHit.value - prevHit.value;
        if (Math.abs(diff) >= 0.1) {
          delta = `<span class="${diff < 0 ? 'm-delta-good' : 'm-delta-bad'} mono">${diff > 0 ? '+' : ''}${diff.toFixed(1)}</span>`;
        }
      }
      const dateTag = latestHit.date !== overallLatestDate
        ? `<span class="m-date mono">${esc(latestHit.date.slice(5))}</span>`
        : '';
      pills.push(`<span class="m-pill">${f.label} <strong class="mono">${latestHit.value}</strong>${f.unit}${delta}${dateTag}</span>`);
    }
    const cycleNote = leftDays === 0 ? ' · 已满 7 天，可更新本周围度' : ` · 距下次测量还有 ${leftDays} 天`;
    summaryEl.innerHTML = `<div class="muted small mono">最近测量：${esc(overallLatestDate)}（共 ${validRecords.length} 期${cycleNote}）</div><div class="measure-tags">${pills.join('')}</div>`;
  }

  function renderWeightChart(weights) {
    const wrap = document.getElementById('weightChartWrap');
    if (weights.length < 2) {
      wrap.innerHTML = '<div class="muted small" style="padding:12px;text-align:center;">记录 2 次以上体重后自动生成趋势曲线</div>';
      return;
    }
    const recent = weights.slice(-10);
    const activeIdx = (selectedWeightIdx !== null && selectedWeightIdx >= 0 && selectedWeightIdx < recent.length)
      ? selectedWeightIdx
      : recent.length - 1;
    const isLight = resolveTheme(themeMode) === 'light';
    const cAccent = isLight ? '#bf530e' : '#ffa65d';
    const cDotStroke = isLight ? '#f2f2f7' : '#000000';
    const cGrid = isLight ? 'rgba(60,60,67,0.18)' : 'rgba(84,84,88,0.45)';
    const cAxis = isLight ? 'rgba(60,60,67,0.68)' : 'rgba(235,235,245,0.6)';
    const cLabelHi = isLight ? '#000000' : '#ffffff';
    const cLabelLo = isLight ? 'rgba(60,60,67,0.72)' : 'rgba(235,235,245,0.68)';

    const W = 336, H = 136, padL = 36, padR = 16, padT = 20, padB = 24;
    const vals = recent.map((w) => Number(w.kg));
    const rawMin = Math.min(...vals);
    const rawMax = Math.max(...vals);
    const minV = Math.floor((rawMin - 0.6) * 2) / 2;
    const maxV = Math.ceil((rawMax + 0.6) * 2) / 2;
    const range = Math.max(1, maxV - minV);
    const midV = (minV + maxV) / 2;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const yOf = (v) => padT + plotH - ((v - minV) / range) * plotH;
    const pts = recent.map((w, i) => ({
      x: padL + (i / (recent.length - 1)) * plotW,
      y: yOf(Number(w.kg)),
      kg: Number(w.kg),
      date: w.date.slice(5),
      fullDate: w.date
    }));

    const sel = pts[activeIdx];
    const prevPt = activeIdx > 0 ? pts[activeIdx - 1] : null;
    const stepDelta = prevPt ? Number((sel.kg - prevPt.kg).toFixed(2)) : 0;
    const stepText = prevPt && Math.abs(stepDelta) >= 0.005
      ? `<span class="${stepDelta < 0 ? 'chart-delta-down' : 'chart-delta-up'}">${stepDelta > 0 ? '+' : ''}${stepDelta.toFixed(2)} kg</span>`
      : '';
    const totalDelta = Number((pts[pts.length - 1].kg - pts[0].kg).toFixed(2));
    const totalClass = totalDelta <= 0 ? 'chart-delta-down' : 'chart-delta-up';
    const totalLabel = `近 ${pts.length} 次 <span class="${totalClass}">${totalDelta > 0 ? '+' : ''}${totalDelta.toFixed(2)} kg</span>`;

    const gridLines = [maxV, midV, minV].map((v) => {
      const y = yOf(v).toFixed(1);
      return `
        <line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="${cGrid}" stroke-dasharray="3 3" />
        <text x="${padL - 6}" y="${(Number(y) + 3).toFixed(1)}" fill="${cAxis}" font-size="9.5" font-family="ui-monospace,Menlo,monospace" text-anchor="end">${v.toFixed(1)}</text>
      `;
    }).join('');

    const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
    const areaPath = `${linePath} L${pts[pts.length - 1].x.toFixed(1)},${(padT + plotH).toFixed(1)} L${pts[0].x.toFixed(1)},${(padT + plotH).toFixed(1)} Z`;

    const dots = pts.map((p, idx) => {
      const isSel = idx === activeIdx;
      const showLabel = isSel || idx === 0 || idx === pts.length - 1 || pts.length <= 5;
      return `
        <g class="chart-dot-hit" data-widx="${idx}" tabindex="0" role="button" aria-label="${esc(p.fullDate)} 体重 ${p.kg.toFixed(2)} 公斤">
          ${isSel ? `<line x1="${p.x.toFixed(1)}" y1="${padT}" x2="${p.x.toFixed(1)}" y2="${(padT + plotH).toFixed(1)}" stroke="${cAccent}" stroke-opacity="0.28" stroke-dasharray="2 2" />` : ''}
          ${isSel ? `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="7.5" fill="${cAccent}" fill-opacity="0.22" />` : ''}
          <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${isSel ? 3.8 : 2.5}" fill="${cAccent}" stroke="${cDotStroke}" stroke-width="1.5" />
          <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="14" fill="transparent" />
          ${showLabel ? `<text x="${p.x.toFixed(1)}" y="${(p.y - 8).toFixed(1)}" fill="${isSel ? cLabelHi : cLabelLo}" font-size="9.5" font-family="ui-monospace,Menlo,monospace" font-weight="${isSel ? 600 : 400}" text-anchor="middle">${p.kg.toFixed(2)}</text>` : ''}
          <text x="${p.x.toFixed(1)}" y="${H - 6}" fill="${isSel ? cLabelHi : cAxis}" font-size="9" font-family="ui-monospace,Menlo,monospace" font-weight="${isSel ? 600 : 400}" text-anchor="middle">${p.date}</text>
        </g>
      `;
    }).join('');

    const ariaDesc = `体重趋势图：共 ${pts.length} 次记录，从 ${pts[0].fullDate} 的 ${pts[0].kg.toFixed(2)} kg 变化至 ${pts[pts.length - 1].fullDate} 的 ${pts[pts.length - 1].kg.toFixed(2)} kg`;

    wrap.innerHTML = `
      <div class="chart-head mono">
        <span class="chart-selected">${esc(sel.date)} · <strong>${sel.kg.toFixed(2)} kg</strong> ${stepText}</span>
        <span>${totalLabel}</span>
      </div>
      <svg viewBox="0 0 ${W} ${H}" width="100%" height="136" style="display:block;" role="img" aria-label="${esc(ariaDesc)}">
        <defs>
          <linearGradient id="weightAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${cAccent}" stop-opacity="0.22" />
            <stop offset="100%" stop-color="${cAccent}" stop-opacity="0" />
          </linearGradient>
        </defs>
        ${gridLines}
        <path d="${areaPath}" fill="url(#weightAreaGrad)" pointer-events="none" />
        <path d="${linePath}" fill="none" stroke="${cAccent}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" pointer-events="none" />
        ${dots}
      </svg>
    `;
  }

  function renderPinnedMemos() {
    const list = state.pinnedMemos || [];
    const activeCnt = list.filter((p) => !p.done).length;
    document.getElementById('pinnedCount').textContent = `${activeCnt} 条待办`;
    document.getElementById('pinnedList').innerHTML = list.map((p) => `
      <div class="task-item ${p.done ? 'done' : ''}" data-pid="${esc(p.id)}">
        <div class="check-box">${p.done ? ICO.check : ''}</div>
        <div class="task-text">${esc(p.title)}</div>
        <button type="button" class="row-icon-btn" data-pedit="${esc(p.id)}" title="修改" aria-label="修改">${ICO.edit}</button>
        <button type="button" class="row-icon-btn" data-pdel="${esc(p.id)}" title="删除" aria-label="删除">${ICO.x}</button>
      </div>
    `).join('') || '<div class="muted small empty-row">暂无置顶备忘</div>';
  }

  function renderInbox() {
    renderPinnedMemos();
    const linked = new Set(state.tasks.filter(t => !t.archived && t.sourceNoteId).map(t => t.sourceNoteId));
    const all = state.inbox || [];
    const activeItems = all.filter((i) => !i.archived);
    const archivedItems = all.filter((i) => i.archived);
    document.getElementById('inboxActiveCnt').textContent = activeItems.length;
    document.getElementById('inboxArchivedCnt').textContent = archivedItems.length;

    const list = inboxFilter === 'archived' ? archivedItems.slice().reverse() : activeItems;
    const container = document.getElementById('inboxList');
    container.innerHTML = list.map((it) => {
      const isAi = it.role === 'ai';
      const photoHtml = it.photoPath
        ? `<img class="bubble-photo" data-photo-path="${esc(it.photoPath)}" data-viewphoto="${esc(it.photoPath)}" data-viewcap="${esc(`${it.time || ''} · ${it.tag || '照片'}`)}" alt="记录照片" />`
        : '';
      return `
        <div class="bubble-wrap ${isAi ? 'ai' : 'user'}">
          <div class="bubble-meta mono">
            ${isAi ? `<strong>${esc(it.author || 'AI')}</strong>` : `<span class="task-tag">${esc(it.tag || '给AI')}</span>`}
            <span>${esc(it.time || '')}</span>
          </div>
          <div class="bubble">${esc(it.text || '')}${photoHtml}</div>
          <div class="bubble-actions">
            <button type="button" class="link-btn" data-intask="${esc(it.id)}">${linked.has(it.id) ? '查看任务' : '转任务'}</button>
            <button type="button" class="row-icon-btn" aria-label="更多操作" aria-expanded="false" data-more>•••</button>
          </div>
          <div class="bubble-actions hidden">
            <button type="button" class="row-icon-btn" data-incopy="${esc(it.id)}" title="复制" aria-label="复制">${ICO.copy}</button>
            <button type="button" class="row-icon-btn" data-inpin="${esc(it.id)}" title="置顶到备忘" aria-label="置顶">${ICO.pin}</button>
            <button type="button" class="row-icon-btn" data-inarch="${esc(it.id)}" title="${it.archived ? '移回待整理' : '归档'}" aria-label="归档">${it.archived ? ICO.undo : ICO.check}</button>
            <button type="button" class="row-icon-btn" data-indel="${esc(it.id)}" title="删除" aria-label="删除">${ICO.x}</button>
          </div>
        </div>
      `;
    }).join('') || `<div class="muted small" style="text-align:center;padding:24px 0;">${inboxFilter === 'archived' ? '暂无归档记录' : '底部直接输入想法或拍照记录'}</div>`;
    hydratePrivatePhotos(container);
  }

  function getPrivateWeeklyDue() {
    const today = todayStr();
    const handPhotos = state.personalHabits?.handCare?.photos || [];
    const bodyPhotos = state.personalHabits?.bodyCheck?.photos || [];
    const handDue = !handPhotos.length || diffDays(today, handPhotos[handPhotos.length - 1].date) >= 7;
    const bodyDue = !bodyPhotos.length || diffDays(today, bodyPhotos[bodyPhotos.length - 1].date) >= 7;
    return { handDue, bodyDue };
  }

  function renderPrivateRemindDot() {
    const { handDue, bodyDue } = getPrivateWeeklyDue();
    document.getElementById('privateRemindDot')?.classList.toggle('hidden', !(handDue || bodyDue));
  }

  function renderPrivateHabits() {
    const ph = state.personalHabits;
    const rhythm = ph.rhythm;
    const hand = ph.handCare;
    const body = ph.bodyCheck;
    const today = todayStr();
    const mon = weekMondayStr();
    const { handDue, bodyDue } = getPrivateWeeklyDue();

    // 1. 节律额度
    const limit = Math.max(1, Number(rhythm.weeklyLimit || 2));
    const logs = (rhythm.logs || []).slice().sort((a, b) => `${a.date} ${a.time || ''}`.localeCompare(`${b.date} ${b.time || ''}`));
    const weekCnt = logs.filter((x) => x.date >= mon).length;
    document.getElementById('rhythmWeekBadge').textContent = `${weekCnt} / ${limit}`;

    const statusEl = document.getElementById('rhythmStatusText');
    if (weekCnt <= limit) {
      statusEl.textContent = weekCnt === 0 ? '本周尚未使用 · 节律平稳' : '节律平稳 · 保持好睡眠';
      statusEl.classList.remove('warn');
    } else {
      statusEl.textContent = '已超本周建议上限 · 注意保住明天精力';
      statusEl.classList.add('warn');
    }

    const lastLog = logs.length ? logs[logs.length - 1] : null;
    if (!lastLog) {
      document.getElementById('rhythmSinceText').textContent = '距上次：尚未记录';
    } else {
      const gap = diffDays(today, lastLog.date);
      document.getElementById('rhythmSinceText').textContent = gap <= 0 ? `上次：今天 ${lastLog.time || ''}` : `距上次：${gap} 天前`;
    }

    const recentLogs = logs.slice(-6).reverse();
    document.getElementById('rhythmLogList').innerHTML = recentLogs.map((rec) => {
      const idx = logs.findIndex((x) => x.id === rec.id);
      const prev = idx > 0 ? logs[idx - 1] : null;
      const gapText = prev ? `间隔 ${Math.max(0, diffDays(rec.date, prev.date))} 天` : '首次记录';
      return `
        <div class="habit-log-row">
          <span class="mono">${esc(rec.date.slice(5))} ${esc(rec.time || '')} · ${gapText}</span>
          <button type="button" class="row-icon-btn" data-rdel="${esc(rec.id)}" title="撤销" aria-label="撤销">${ICO.x}</button>
        </div>
      `;
    }).join('') || '<div class="muted small">暂无记录，按健康节奏稳步来就行</div>';

    // 2. 手部养护（每周一次对比照）
    const startDate = hand.startDate || today;
    const streak = Math.max(1, diffDays(today, startDate) + 1);
    const best = Math.max(Number(hand.bestDays || 0), streak);
    document.getElementById('handStreakDays').textContent = streak;
    document.getElementById('handBestDays').textContent = best;
    document.getElementById('handStartMeta').textContent = `起算：${startDate}${hand.resetCount ? ` · 重启 ${hand.resetCount} 次` : ''}`;
    document.getElementById('handRemindPill')?.classList.toggle('hidden', !handDue);

    const checkedToday = hand.lastCheckDate === logicalTodayStr();
    const checkBtn = document.getElementById('btnHandDailyCheck');
    checkBtn.classList.toggle('done', checkedToday);
    document.getElementById('handCheckIcon').innerHTML = checkedToday ? ICO.check : '';

    const photos = (hand.photos || []).slice().reverse();
    const cycleEl = document.getElementById('handPhotoCycleText');
    if (!photos.length) {
      cycleEl.textContent = '建议先拍 1 张初始基准照，之后每 7 天对比一次看甲床恢复';
    } else {
      const lastPhotoDate = photos[0].date;
      const passed = Math.max(0, diffDays(today, lastPhotoDate));
      const left = Math.max(0, 7 - passed);
      cycleEl.textContent = left === 0
        ? `距上次手部对比已满 ${passed} 天，今天可拍一张本周对比`
        : `上次对比：${lastPhotoDate}（距下次每周对比还剩 ${left} 天）`;
    }

    const strip = document.getElementById('handPhotoStrip');
    strip.innerHTML = photos.map((p) => `
      <div class="photo-card" data-viewphoto="${esc(p.photoPath)}" data-viewcap="${esc(`${p.date} ${p.time || ''} · 手部养护第 ${p.dayNum || '?'} 天`)}">
        <button type="button" class="photo-del-btn" data-hphotodel="${esc(p.id)}" title="删除照片" aria-label="删除照片">${ICO.x}</button>
        <img data-photo-path="${esc(p.photoPath)}" alt="手部养护记录" />
        <div class="photo-cap mono">${esc(p.date.slice(5))} · D${p.dayNum || '?'}</div>
      </div>
    `).join('');
    hydratePrivatePhotos(strip);

    // 3. 身材状态周对比（私密）
    const bPhotos = (body.photos || []).slice().reverse();
    document.getElementById('bodyPhotoCount').textContent = `${bPhotos.length} 张`;
    document.getElementById('bodyRemindPill')?.classList.toggle('hidden', !bodyDue);
    const bodyCycleEl = document.getElementById('bodyPhotoCycleText');
    if (!bPhotos.length) {
      bodyCycleEl.textContent = '还没拍基准照，先在同一光线下拍一张记录起点，之后每 7 天提醒对比';
    } else {
      const lastBDate = bPhotos[0].date;
      const passedB = Math.max(0, diffDays(today, lastBDate));
      const leftB = Math.max(0, 7 - passedB);
      bodyCycleEl.textContent = leftB === 0
        ? `距上次状态照已满 ${passedB} 天，今天可拍一张记录本周变化`
        : `上次记录：${lastBDate}（距下次每周对比还剩 ${leftB} 天）`;
    }
    const bStrip = document.getElementById('bodyPhotoStrip');
    bStrip.innerHTML = bPhotos.map((p) => `
      <div class="photo-card" data-viewphoto="${esc(p.photoPath)}" data-viewcap="${esc(`${p.date} ${p.time || ''} · ${p.angle || '正面'}${p.weightKg ? ` · ${p.weightKg}kg` : ''}`)}">
        <button type="button" class="photo-del-btn" data-bphotodel="${esc(p.id)}" title="删除照片" aria-label="删除照片">${ICO.x}</button>
        <img data-photo-path="${esc(p.photoPath)}" alt="身材状态记录" />
        <div class="photo-cap mono">${esc(p.date.slice(5))} ${esc(p.angle || '正面')}</div>
      </div>
    `).join('');
    hydratePrivatePhotos(bStrip);
    renderPrivateMeasurements();
    renderPrivateRemindDot();
  }

  function syncPrivateMeasureFieldUI(fieldKey) {
    const f = PRIVATE_MEASURE_FIELDS.find(x => x.key === fieldKey);
    if (!f) return;
    const input = document.getElementById(f.inputId);
    const wrap = input?.closest('.measure-field');
    const btn = wrap?.querySelector(`[data-pmclear="${fieldKey}"]`);
    const hadInitial = (privateMeasureFormState.snapshot[fieldKey] || '') !== '';
    const isCleared = privateMeasureFormState.cleared.has(fieldKey);
    if (btn) {
      btn.classList.toggle('hidden', !hadInitial);
      btn.classList.toggle('is-cleared', isCleared);
      btn.textContent = isCleared ? '撤销清除' : '清除';
    }
    if (wrap) wrap.classList.toggle('is-cleared', isCleared);
  }

  function loadPrivateMeasureInputs() {
    const today = todayStr();
    const existingToday = (state.fitness?.measurements || []).find(m => m.date === today) || null;
    privateMeasureFormState = { date: today, snapshot: {}, cleared: new Set() };
    for (const f of PRIVATE_MEASURE_FIELDS) {
      const input = document.getElementById(f.inputId);
      const valStr = existingToday && isValidMeasureNum(existingToday[f.key]) ? String(existingToday[f.key]) : '';
      if (input) input.value = valStr;
      privateMeasureFormState.snapshot[f.key] = valStr;
      syncPrivateMeasureFieldUI(f.key);
    }
  }

  function renderPrivateMeasurements(resetInputs = false) {
    const summaryEl = document.getElementById('privateMeasureSummary');
    if (summaryEl) {
      const list = (state.fitness?.measurements || [])
        .filter(m => m && typeof m.date === 'string')
        .slice()
        .sort((a, b) => a.date.localeCompare(b.date));
      const validRecords = list.filter(rec => PRIVATE_MEASURE_FIELDS.some(f => isValidMeasureNum(rec[f.key])));
      if (!validRecords.length) {
        summaryEl.innerHTML = '<div class="muted small">拍每周正/侧面照时顺手录 6 项核心围度，自动计算与上次差值</div>';
      } else {
        const overallLatestDate = validRecords[validRecords.length - 1].date;
        const pills = [];
        for (const f of PRIVATE_MEASURE_FIELDS) {
          let latestHit = null;
          let prevHit = null;
          for (let i = list.length - 1; i >= 0; i--) {
            const rec = list[i];
            if (!isValidMeasureNum(rec[f.key])) continue;
            if (!latestHit) latestHit = { value: Number(rec[f.key]), date: rec.date };
            else { prevHit = { value: Number(rec[f.key]), date: rec.date }; break; }
          }
          if (!latestHit) continue;
          let delta = '';
          if (prevHit && f.delta) {
            const diff = latestHit.value - prevHit.value;
            if (Math.abs(diff) >= 0.1) {
              delta = `<span class="${diff < 0 ? 'm-delta-good' : 'm-delta-bad'} mono">${diff > 0 ? '+' : ''}${diff.toFixed(1)}</span>`;
            }
          }
          const dateTag = latestHit.date !== overallLatestDate
            ? `<span class="m-date mono">${esc(latestHit.date.slice(5))}</span>`
            : '';
          pills.push(`<span class="m-pill">${f.label} <strong class="mono">${latestHit.value}</strong>${f.unit}${delta}${dateTag}</span>`);
        }
        summaryEl.innerHTML = `<div class="muted small mono">上次围度：${esc(overallLatestDate)}（共 ${validRecords.length} 期，与减脂页同步）</div><div class="measure-tags">${pills.join('')}</div>`;
      }
    }
    if (resetInputs) loadPrivateMeasureInputs();
  }

  // 只做日历日期加减；任务与专注沿用 04:00 切日，消费和运动按自然日。
  function offsetDate(date, days) {
    const d = new Date(`${date}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + days);
    return d.toISOString().slice(0, 10);
  }

  function setTaskDone(task, done) {
    task.done = done;
    if (done) task.completedDate = logicalTodayStr();
    else delete task.completedDate;
  }

  function markTaskDate() {
    el('taskDates').querySelectorAll('button').forEach(b => {
      const selected = el('taskDate').value === offsetDate(logicalTodayStr(), Number(b.dataset.offset));
      b.setAttribute('aria-pressed', String(selected));
    });
  }

  function openTaskEditor(task, note, defaultDate = null) {
    editingTaskId = task?.id || null;
    taskEditBase = task ? { ...task } : null;
    sourceNoteId = note?.id || null;
    el('taskSheetTitle').textContent = task ? '编辑任务' : note ? '速记转任务' : '添加任务';
    el('taskSubmit').textContent = task ? '保存修改' : '添加任务';
    el('inputNewTask').value = task?.title || (note?.text || '').slice(0, 100);
    const tags = el('inputNewTaskTag');
    tags.querySelector('[data-extra]')?.remove();
    if (task?.tag && !Array.from(tags.options).some(o => o.value === task.tag)) {
      const option = new Option(task.tag, task.tag);
      option.dataset.extra = '1';
      tags.add(option);
    }
    tags.value = task?.tag || '';
    const lToday = logicalTodayStr();
    const initialDate = task?.date || defaultDate || lToday;
    el('taskDate').value = initialDate;
    el('taskDate').min = initialDate < lToday ? initialDate : lToday;
    markTaskDate();
    openSheet('sheetTask');
    if (!task && !note) el('inputNewTask').focus();
  }

  function openFocusForTask(taskId = null) {
    if (focus) {
      renderFocus();
      openSheet('sheetFocus');
      if (taskId && focus.taskId !== taskId) {
        showToast('已有专注计时进行中，已打开原计时');
      }
      return;
    }
    const tasks = getTodayActiveTasks().filter(t => !t.done);
    el('focusTask').replaceChildren(...tasks.map(t => new Option(t.title, t.id)), new Option('自由专注', ''));
    if (taskId && tasks.some(t => t.id === taskId)) {
      el('focusTask').value = taskId;
    }
    el('focusDone').checked = false;
    renderFocus();
    openSheet('sheetFocus');
  }

  // 只写开始、暂停、继续、结束四个状态，后台挂起时不依赖定时器累加。
  function restoreDeviceState() {
    el('inputInbox').value = localStorage.getItem(localKey('draft')) || '';
    try { focus = JSON.parse(localStorage.getItem(localKey('timer')) || 'null'); }
    catch { focus = null; }
    if (!focus?.id || !Number.isFinite(focus.elapsed) || !Number.isFinite(focus.limit)) focus = null;
    updateTimer();
  }

  function elapsedMs() {
    const ms = focus.elapsed + (focus.since === null ? 0 : Math.max(0, Date.now() - focus.since));
    return focus.limit ? Math.min(ms, focus.limit) : ms;
  }

  function clockText(ms) {
    const n = Math.floor(ms / 1000);
    return `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;
  }

  function durationText(seconds) {
    if (seconds < 60) return seconds ? `${seconds} 秒` : '0 分钟';
    const mins = Math.floor(seconds / 60);
    return mins < 60 ? `${mins} 分钟` : `${Math.floor(mins / 60)}时${mins % 60}分`;
  }

  function updateTimer() {
    clearInterval(focusTicker);
    if (focus) {
      localStorage.setItem(localKey('timer'), JSON.stringify(focus));
      if (focus.since !== null) focusTicker = setInterval(tickFocus, 1000);
    } else localStorage.removeItem(localKey('timer'));
    renderFocus();
    if (el('taskList')) renderTasks();
  }

  function tickFocus() {
    if (!focus) return;
    const ms = elapsedMs();
    const ended = focus.limit > 0 && ms >= focus.limit;
    const paused = focus.since === null;
    const clock = clockText(focus.limit ? Math.ceil((focus.limit - ms) / 1000) * 1000 : ms);
    el('focusClock').textContent = clock;
    el('focusStatus').textContent = ended ? '时间到，请保存本次专注' : paused ? '已暂停' : focus.limit ? '剩余时间' : '正计时中';
    el('btnFocus').textContent = ended ? '待保存' : paused ? '已暂停' : clock;
    el('focusPause').textContent = paused ? '继续' : '暂停';
    el('focusPause').disabled = ended;
    if (ended) clearInterval(focusTicker);
  }

  function renderFocus() {
    const today = logicalTodayStr();
    const total = state.focusSessions.filter(v => v.date === today).reduce((n,v) => n + v.seconds, 0);
    el('focusTotal').textContent = durationText(total);
    el('focusLink').textContent = focus ? '查看计时 ›' : '开始专注 ›';
    el('focusForm').classList.toggle('hidden', Boolean(focus));
    el('focusRunning').classList.toggle('hidden', !focus);
    if (!focus) { el('btnFocus').textContent = '开始专注'; return; }
    const task = getTodayActiveTasks().find(t => t.id === focus.taskId && !t.done);
    el('focusSubject').textContent = task?.title || '自由专注';
    el('focusCheck').classList.toggle('hidden', !task);
    if (!task) el('focusDone').checked = false;
    tickFocus();
  }

  function renderReport(week) {
    const start = offsetDate(weekMondayStr(), week * 7);
    const end = offsetDate(start, 6);
    const inWeek = date => date >= start && date <= end && date <= todayStr();
    const sum = (rows, key) => rows.reduce((n,v) => n + Number(v[key] || 0), 0);
    const unique = rows => [...new Map(rows.map((v,i) => [v.id || i, v])).values()].filter(v => inWeek(v.date));
    const sessions = unique(state.focusSessions);
    const expenses = unique([...Object.values(state.finance.monthlyArchive).flat(), ...state.finance.expenses]);
    const workouts = unique([...state.fitness.pastWorkouts, ...state.fitness.workouts]);
    const complete = state.tasks.filter(t => t.done && inWeek(t.completedDate)).length;
    const history = new Set(state.streak.history.filter(v => inWeek(v.date)).map(v => v.date));
    el('reportPeriod').textContent = `${start.slice(5)} — ${end.slice(5)}`;
    el('reportTabs').querySelectorAll('button').forEach(b => b.classList.toggle('active', Number(b.dataset.week) === week));
    const days = Array.from({length: 7}, (_,i) => offsetDate(start, i));
    const times = days.map(day => sum(sessions.filter(s => s.date === day), 'seconds'));
    const max = Math.max(1, ...times);
    const stats = [
      ['完成任务', `${complete} 项`], ['结算记录', `${history.size} 天`],
      ['运动', `${workouts.length} 次 · ${sum(workouts,'mins')} 分钟`],
      ['全部支出（含代付）', `¥${sum(expenses,'amount').toFixed(2)}`],
      ['其中餐饮', `¥${sum(expenses.filter(e => e.cat === '餐饮'),'amount').toFixed(2)}`]
    ];
    el('reportContent').innerHTML = `
      <div class="report-chart"><span>累计专注</span><strong>${durationText(sum(sessions,'seconds'))}</strong>
        <div class="report-bars">${times.map((n,i) => `<div><small>${n ? (n < 60 ? `${n}秒` : `${Math.floor(n/60)}分`) : '—'}</small>
          <i style="height:${Math.round(72*n/max)}px"></i><span>${'一二三四五六日'[i]}</span></div>`).join('')}</div>
      </div>
      ${stats.map(([label,value]) => `<div class="report-row"><span>${label}</span><strong>${value}</strong></div>`).join('')}
      <p class="muted small">按周一至周日汇总已有记录。专注按开始日计入，任务按完成日计入（凌晨 04:00 切日）。旧版缺少日期或已清空的记录不计入。</p>`;
  }

  function bindFocusAndReport() {
    el('btnReport').onclick = () => { renderReport(0); openSheet('sheetReport'); };
    el('reportTabs').onclick = e => {
      if (e.target.matches('[data-week]')) renderReport(Number(e.target.dataset.week));
    };
    el('btnFocus').onclick = el('quickFocus').onclick = () => openFocusForTask(null);
    const markPreset = () => el('focusPresets').querySelectorAll('button').forEach(b => {
      b.setAttribute('aria-pressed', String(b.textContent === el('focusMinutes').value));
    });
    el('focusMinutes').oninput = markPreset;
    el('focusPresets').onclick = e => {
      if (!e.target.matches('button')) return;
      el('focusMinutes').value = e.target.textContent;
      markPreset();
    };
    markPreset();
    el('focusForm').onsubmit = e => {
      e.preventDefault();
      if (focus) return;
      focus = { id: `f-${newId()}`, taskId: el('focusTask').value, date: logicalTodayStr(),
        limit: Number(el('focusMinutes').value) * 60000, elapsed: 0, since: Date.now() };
      updateTimer();
    };
    el('focusPause').onclick = () => {
      if (!focus) return;
      focus.elapsed = elapsedMs();
      focus.since = focus.since === null ? Date.now() : null;
      updateTimer();
    };
    el('focusDiscard').onclick = () => {
      if (!confirm('放弃本次计时？这段时间不会计入周报。')) return;
      focus = null;
      updateTimer();
      closeSheet('sheetFocus');
    };
    el('focusSave').onclick = () => {
      if (!focus) return;
      const seconds = Math.floor(elapsedMs() / 1000);
      if (!seconds) return showToast('计时不足 1 秒');
      const { id, date, taskId } = focus;
      if (!state.focusSessions.some(v => v.id === id)) state.focusSessions.push({ id, date, taskId, seconds });
      const task = getTodayActiveTasks().find(t => t.id === taskId);
      if (task && !task.done && el('focusDone').checked) setTaskDone(task, true);
      saveLocalState();
      focus = null;
      updateTimer();
      renderTasks();
      closeSheet('sheetFocus');
      showToast(`已记录专注 ${durationText(seconds)}`);
    };
  }

  function renderWakeup() {
    const wk = state.wakeup || { targetTime: '08:00', logs: [] };
    const targetTime = /^\d{2}:\d{2}$/.test(wk.targetTime || '') ? wk.targetTime : '08:00';
    const targetMin = toMinutes(targetTime);
    const today = todayStr();
    const logs = (wk.logs || []).filter(x => x && x.date && /^\d{2}:\d{2}$/.test(x.time || '')).slice().sort((a, b) => a.date.localeCompare(b.date));
    const todayRec = logs.find(x => x.date === today);

    const targetBtn = el('btnEditWakeTarget');
    if (targetBtn) targetBtn.textContent = `目标 ${targetTime}`;
    const btn = el('btnWakeupCheck');
    const metaEl = el('wakeupMeta');

    if (btn) {
      btn.textContent = todayRec ? `已起 ${todayRec.time}` : '早起打卡';
      btn.classList.toggle('checked', Boolean(todayRec));
    }

    const recent7 = logs.filter(x => x.date <= today && diffDays(today, x.date) < 7);
    let avgText = '';
    if (recent7.length) {
      const avgMin = Math.round(recent7.reduce((s, x) => s + toMinutes(x.time), 0) / recent7.length);
      const hh = String(Math.floor(avgMin / 60)).padStart(2, '0');
      const mm = String(avgMin % 60).padStart(2, '0');
      const okCnt = recent7.filter(x => toMinutes(x.time) <= targetMin).length;
      avgText = `近 7 天均起 ${hh}:${mm}（达标 ${okCnt}/${recent7.length}）`;
    }
    if (metaEl) {
      if (todayRec) {
        const diff = toMinutes(todayRec.time) - targetMin;
        const status = diff <= 0 ? (diff === 0 ? '准点达标' : `提前 ${Math.abs(diff)} 分达标`) : `晚了 ${diff} 分`;
        metaEl.textContent = avgText ? `${status} · ${avgText}` : `${status} · 点右侧可微调时间`;
      } else {
        metaEl.textContent = avgText ? `今日未打卡 · ${avgText}` : '起床后点右侧一键记录，稳住一周往前调半小时';
      }
    }
  }

  function renderStageGoal(curKg, fallbackStartKg) {
    const titleEl = el('stageGoalTitle');
    const daysEl = el('stageGoalDays');
    const metaEl = el('stageGoalMeta');
    const barEl = el('stageGoalBar');
    if (!titleEl || !metaEl || !barEl) return;

    const sg = state.fitness?.stageGoal;
    if (!sg || !Number.isFinite(Number(sg.targetKg)) || Number(sg.targetKg) <= 0) {
      titleEl.textContent = '阶段冲刺目标 · 未设置';
      if (daysEl) daysEl.textContent = '';
      metaEl.textContent = '点右侧设定过年前或返校前的短期冲刺体重';
      barEl.style.width = '0%';
      return;
    }

    const targetKg = Number(sg.targetKg);
    const startKg = Number.isFinite(Number(sg.startKg)) && Number(sg.startKg) > targetKg
      ? Number(sg.startKg)
      : Math.max(curKg, fallbackStartKg, targetKg + 1);
    const remainKg = Math.max(0, curKg - targetKg);
    const span = Math.max(0.1, startKg - targetKg);
    const pct = Math.max(0, Math.min(100, Math.round(((startKg - curKg) / span) * 100)));
    const label = sg.label || '阶段冲刺';

    titleEl.textContent = `${label} · ${targetKg.toFixed(1)} kg`;
    let dayNote = '';
    if (sg.deadline) {
      const left = diffDays(sg.deadline, todayStr());
      if (daysEl) daysEl.textContent = left > 0 ? `剩 ${left} 天` : left === 0 ? '今天截止' : '已到目标日';
      if (left > 0 && remainKg > 0) {
        const weeklyNeed = (remainKg / (left / 7)).toFixed(2);
        dayNote = ` · 约需 ${weeklyNeed} kg/周`;
      }
    } else if (daysEl) {
      daysEl.textContent = '';
    }
    metaEl.textContent = remainKg <= 0
      ? `阶段目标已达成（当前 ${curKg.toFixed(2)} kg）· 点右侧切换下一阶段`
      : `距目标还差 ${remainKg.toFixed(2)} kg（已完成 ${pct}%${dayNote}）`;
    barEl.style.width = `${pct}%`;
  }

  function renderAll() {
    renderHeader();
    renderFocus();
    renderNowCard();
    renderWakeup();
    renderScoreCard();
    renderAiMessage();
    renderDeadlines();
    renderTasks();
    renderRedlines();
    renderWallet();
    renderFitness();
    renderInbox();
    renderPrivateRemindDot();
    if (!document.getElementById('sheetPrivateHabits')?.classList.contains('hidden')) {
      renderPrivateHabits();
    }
  }

  function switchTab(tabName, { restoreScroll = true, pushHash = true } = {}) {
    const valid = ['today', 'wallet', 'fitness', 'inbox'];
    const nextTab = valid.includes(tabName) ? tabName : 'today';
    tabScrollPos[currentTab] = window.scrollY;
    currentTab = nextTab;
    document.body.dataset.page = currentTab;
    document.querySelectorAll('.nav-item').forEach((b) => {
      const isCur = b.dataset.tab === currentTab;
      b.classList.toggle('active', isCur);
      if (isCur) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    });
    document.querySelectorAll('.tab-panel').forEach((p) => {
      const isCur = p.id === `tab-${currentTab}`;
      p.classList.toggle('active', isCur);
      p.setAttribute('aria-hidden', isCur ? 'false' : 'true');
    });
    document.getElementById('chatComposer').classList.toggle('hidden', currentTab !== 'inbox');
    document.getElementById('mainContainer').classList.toggle('chat-mode', currentTab === 'inbox');
    if (currentTab !== 'inbox') document.body.classList.remove('chat-typing');
    else {
      renderInbox();
      const input = el('inputInbox');
      input.style.height = '38px';
      input.style.height = `${Math.min(110, input.scrollHeight)}px`;
      document.documentElement.style.setProperty('--composer-h', `${el('chatComposer').offsetHeight}px`);
    }
    if (pushHash && window.location.hash !== `#${currentTab}`) {
      history.replaceState(null, '', `#${currentTab}`);
    }
    if (currentTab === 'inbox') {
      setTimeout(() => {
        if (currentTab === 'inbox') window.scrollTo({ top: inboxFilter === 'active' ? document.body.scrollHeight : 0 });
      }, 60);
    } else if (restoreScroll) {
      window.scrollTo({ top: tabScrollPos[currentTab] || 0 });
    }
  }

  function bindSheetDragDismiss() {
    document.querySelectorAll('.sheet-backdrop').forEach((backdrop) => {
      const box = backdrop.querySelector('.sheet-box');
      if (!box) return;
      let startY = 0;
      let deltaY = 0;
      let dragging = false;

      box.addEventListener('touchstart', (e) => {
        if (e.touches.length !== 1) return;
        if (box.scrollTop > 0) return;
        const tag = e.target.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        startY = e.touches[0].clientY;
        deltaY = 0;
        dragging = true;
      }, { passive: true });

      box.addEventListener('touchmove', (e) => {
        if (!dragging) return;
        const dy = e.touches[0].clientY - startY;
        if (dy > 8 && box.scrollTop <= 0) {
          deltaY = dy;
          box.classList.add('dragging');
          box.style.transform = `translateY(${Math.min(dy, 260)}px)`;
        } else if (dy < -4) {
          dragging = false;
          box.classList.remove('dragging');
          box.style.transform = '';
        }
      }, { passive: true });

      const finish = () => {
        if (!dragging) return;
        dragging = false;
        box.classList.remove('dragging');
        if (deltaY > 72) {
          closeSheet(backdrop.id);
        } else {
          box.style.transform = '';
        }
        deltaY = 0;
      };
      box.addEventListener('touchend', finish, { passive: true });
      box.addEventListener('touchcancel', finish, { passive: true });
    });
  }

  // ========== 事件绑定 ==========
  function bindEvents() {
    // 主导航（保留滚动位置 + Hash 深度链接）
    document.querySelectorAll('.nav-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.dataset.tab === currentTab) {
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return;
        }
        switchTab(btn.dataset.tab);
      });
    });

    window.addEventListener('hashchange', () => {
      const h = window.location.hash.replace('#', '');
      if (h && h !== currentTab) switchTab(h, { restoreScroll: false, pushHash: false });
    });

    // Toast 一键撤销按钮
    document.getElementById('toastUndoBtn')?.addEventListener('click', () => {
      const fn = pendingUndoFn;
      pendingUndoFn = null;
      clearTimeout(toastTimer);
      document.getElementById('toast').classList.add('hidden');
      if (fn) {
        haptic(10);
        fn();
      }
    });

    // 统一关闭所有底部抽屉（按钮 / 遮罩 / 下拉手势 / Esc 键）
    document.querySelectorAll('[data-close]').forEach((btn) => {
      btn.addEventListener('click', () => closeSheet(btn.dataset.close));
    });
    document.querySelectorAll('.sheet-backdrop').forEach((el) => {
      el.addEventListener('click', (e) => { if (e.target === el) closeSheet(el.id); });
    });
    bindSheetDragDismiss();
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      const lb = document.getElementById('lightbox');
      if (lb && !lb.classList.contains('hidden')) { lb.classList.add('hidden'); return; }
      const openBackdrop = document.querySelector('.sheet-backdrop:not(.hidden)');
      if (openBackdrop) closeSheet(openBackdrop.id);
    });

    // 界面外观切换（深色 / 浅色 / 跟随系统）
    document.getElementById('themeModeTabs')?.addEventListener('click', (e) => {
      const btn = e.target.closest('.seg-btn');
      if (!btn) return;
      applyTheme(btn.dataset.themeMode, true);
      renderFitness();
      haptic(8);
    });
    window.matchMedia?.('(prefers-color-scheme: light)').addEventListener?.('change', () => {
      if (themeMode === 'auto') {
        applyTheme('auto', false);
        renderFitness();
      }
    });

    // 交互式体重趋势图：点击或键盘选中任意数据点
    const selectWeightPoint = (target) => {
      const hit = target.closest?.('[data-widx]');
      if (!hit) return;
      selectedWeightIdx = parseInt(hit.dataset.widx, 10);
      const weights = (state.fitness?.weights || []).slice().sort((a, b) => a.date.localeCompare(b.date));
      renderWeightChart(weights);
    };
    document.getElementById('weightChartWrap')?.addEventListener('click', (e) => selectWeightPoint(e.target));
    document.getElementById('weightChartWrap')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        selectWeightPoint(e.target);
      }
    });

    // 灯箱查看大图
    const lightbox = document.getElementById('lightbox');
    document.body.addEventListener('click', (e) => {
      const target = e.target.closest('[data-viewphoto]');
      if (!target) return;
      const path = target.dataset.viewphoto;
      const src = photoBlobCache.get(path) || target.src;
      if (!src) { showToast('照片加载中，请稍候再点'); return; }
      document.getElementById('lightboxImg').src = src;
      document.getElementById('lightboxCap').textContent = target.dataset.viewcap || '';
      lightbox.classList.remove('hidden');
    });
    lightbox.addEventListener('click', () => lightbox.classList.add('hidden'));

    // 今日：早起打卡、作息展开、今日结算、任务、红线
    el('btnWakeupCheck')?.addEventListener('click', () => {
      const today = todayStr();
      state.wakeup = state.wakeup || { targetTime: '08:00', logs: [] };
      state.wakeup.logs = state.wakeup.logs || [];
      const existing = state.wakeup.logs.find(x => x.date === today);
      if (existing) {
        const next = prompt('修改今日起床时间（24 小时制 HH:MM）：', existing.time);
        if (next === null) return;
        const clean = next.trim();
        if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(clean)) { showToast('请输入有效时间，如 07:45'); return; }
        existing.time = clean;
        saveLocalState();
        renderWakeup();
        showToast(`今日起床时间已更新为 ${clean}`);
        return;
      }
      const t = nowTimeStr();
      state.wakeup.logs.push({ date: today, time: t });
      haptic(12);
      saveLocalState();
      renderWakeup();
      const targetMin = toMinutes(state.wakeup.targetTime || '08:00');
      const diff = toMinutes(t) - targetMin;
      showToast(diff <= 0 ? `早起达标 ${t}，上午黄金块开启` : `已记录起床 ${t}，明天再往前挪一点`);
    });

    el('btnEditWakeTarget')?.addEventListener('click', () => {
      state.wakeup = state.wakeup || { targetTime: '08:00', logs: [] };
      const cur = state.wakeup.targetTime || '08:00';
      const next = prompt('设置当前阶段早起目标（建议每稳住一周前移 30 分钟，格式 HH:MM）：', cur);
      if (next === null) return;
      const clean = next.trim();
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(clean)) { showToast('请输入有效时间，如 08:00 或 07:30'); return; }
      state.wakeup.targetTime = clean;
      saveLocalState();
      renderWakeup();
      showToast(`早起目标已设为 ${clean}`);
    });

    document.getElementById('btnToggleSchedule').addEventListener('click', (e) => {
      const hidden = document.getElementById('scheduleDrawer').classList.toggle('hidden');
      e.target.textContent = hidden ? '全天作息' : '收起作息';
    });

    document.getElementById('btnCheckinDay').addEventListener('click', () => {
      const pr = calcTodayProgress();
      const lToday = logicalTodayStr();
      state.streak = state.streak || { currentDays: 0, bestDays: 0, lastCheckDate: '', history: [] };
      if (state.streak.lastCheckDate === lToday) return;
      if (pr.totalTasks && pr.pct < 50 && !confirm(`当前任务完成度 ${pr.pct}%，确定现在结算打卡吗？`)) return;
      state.streak.currentDays = diffDays(lToday, state.streak.lastCheckDate) === 1 ? (state.streak.currentDays || 0) + 1 : 1;
      state.streak.bestDays = Math.max(state.streak.bestDays || 0, state.streak.currentDays);
      state.streak.lastCheckDate = lToday;
      state.streak.history.push({ date: lToday, pct: pr.pct, tasks: pr.totalTasks, done: pr.doneTasks, habits: pr.doneRedlines, budgetOk: pr.budgetOk });
      saveLocalState();
      renderScoreCard();
      haptic(15);
      showToast(`结算完成，连续记录 ${state.streak.currentDays} 天`);
    });

    el('taskViewTabs')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-tview]');
      if (!btn) return;
      const nextView = btn.dataset.tview;
      if (!['today', 'tomorrow', 'week7'].includes(nextView) || nextView === taskView) return;
      taskView = nextView;
      renderTasks();
    });
    el('tomorrowPreview')?.addEventListener('click', (e) => {
      if (e.target.closest('[data-goto-tomorrow]')) {
        taskView = 'tomorrow';
        renderTasks();
        return;
      }
      if (e.target.closest('[data-plan-tomorrow]')) {
        openTaskEditor(null, null, offsetDate(logicalTodayStr(), 1));
      }
    });
    el('btnOpenTaskSheet').onclick = () => {
      const lToday = logicalTodayStr();
      const defaultDate = taskView === 'tomorrow' ? offsetDate(lToday, 1) : lToday;
      openTaskEditor(null, null, defaultDate);
    };
    el('taskDates').onclick = e => {
      if (!e.target.matches('[data-offset]')) return;
      el('taskDate').value = offsetDate(logicalTodayStr(), Number(e.target.dataset.offset));
      markTaskDate();
    };
    el('taskDate').onchange = markTaskDate;
    el('formAddTask').onsubmit = (e) => {
      e.preventDefault();
      const title = el('inputNewTask').value.trim();
      const date = el('taskDate').value;
      if (date < logicalTodayStr() && !editingTaskId) return showToast('请选择今天或以后的日期');
      if (!title) return showToast('请填写任务内容');
      const changes = { title, date, tag: el('inputNewTaskTag').value };
      const task = state.tasks.find(t => t.id === editingTaskId);
      if (editingTaskId && !task) return showToast('任务已不存在，请重新打开');
      if (task) {
        if (['title', 'date', 'tag'].some(key => task[key] !== taskEditBase[key])) {
          return showToast('任务已在另一端更新，请重新打开任务后编辑');
        }
        Object.assign(task, changes);
        if (date > logicalTodayStr()) setTaskDone(task, false);
      } else {
        state.tasks.push({ id: `t-${newId()}`, ...changes, done: false, archived: false,
          ...(sourceNoteId ? { sourceNoteId } : {}) });
      }
      closeSheet('sheetTask');
      saveLocalState();
      renderTasks();
      renderInbox();
      showToast(date > logicalTodayStr() ? `已安排到 ${date.slice(5)}` : task ? '任务已更新' : '已加入今日任务');
    };

    el('taskList').addEventListener('change', (e) => {
      const box = e.target.closest('.task-checkbox[data-check]');
      if (!box) return;
      const t = state.tasks.find((x) => x.id === box.dataset.check);
      if (t) {
        if (t.date && t.date > logicalTodayStr()) {
          box.checked = Boolean(t.done);
          showToast('未到期任务请先「移到今天」再勾选完成');
          return;
        }
        setTaskDone(t, Boolean(box.checked));
        haptic(10);
        saveLocalState();
        renderTasks();
      }
    });

    el('taskList').addEventListener('click', (e) => {
      const addDate = e.target.closest('[data-add-date]')?.dataset.addDate;
      if (addDate) return openTaskEditor(null, null, addDate);
      if (e.target.closest('[data-plan-tomorrow]')) {
        return openTaskEditor(null, null, offsetDate(logicalTodayStr(), 1));
      }
      const focusId = e.target.closest('[data-tfocus]')?.dataset.tfocus;
      if (focusId) return openFocusForTask(focusId);
      const moreBtn = e.target.closest('[data-tmore]');
      if (moreBtn) {
        const row = moreBtn.closest('.task-item');
        const drawer = row?.querySelector('.task-more-drawer');
        if (drawer) {
          const hidden = drawer.classList.toggle('hidden');
          moreBtn.setAttribute('aria-expanded', String(!hidden));
        }
        return;
      }
      const moveTomorrowId = e.target.closest('[data-move-tomorrow]')?.dataset.moveTomorrow;
      if (moveTomorrowId) {
        const t = state.tasks.find((x) => x.id === moveTomorrowId);
        if (t) {
          const prevDate = t.date;
          const prevDone = t.done;
          const prevCompleted = t.completedDate;
          t.date = offsetDate(logicalTodayStr(), 1);
          setTaskDone(t, false);
          saveLocalState();
          renderTasks();
          renderInbox();
          showToast('已移到明天', () => {
            const cur = state.tasks.find((x) => x.id === moveTomorrowId);
            if (!cur) return;
            cur.date = prevDate;
            cur.done = prevDone;
            if (prevCompleted) cur.completedDate = prevCompleted;
            else delete cur.completedDate;
            saveLocalState();
            renderTasks();
            renderInbox();
            showToast('已撤回日期改动');
          });
        }
        return;
      }
      const moveTodayId = e.target.closest('[data-move-today]')?.dataset.moveToday;
      if (moveTodayId) {
        const t = state.tasks.find((x) => x.id === moveTodayId);
        if (t) {
          const prevDate = t.date;
          t.date = logicalTodayStr();
          saveLocalState();
          renderTasks();
          renderInbox();
          showToast('已移回今天', () => {
            const cur = state.tasks.find((x) => x.id === moveTodayId);
            if (!cur) return;
            cur.date = prevDate;
            saveLocalState();
            renderTasks();
            renderInbox();
            showToast('已撤回日期改动');
          });
        }
        return;
      }
      const editId = e.target.closest('[data-edit]')?.dataset.edit;
      if (editId) return openTaskEditor(state.tasks.find(t => t.id === editId));
      const delId = e.target.closest('[data-del]')?.dataset.del;
      if (delId) {
        const idx = state.tasks.findIndex((t) => t.id === delId);
        if (idx >= 0) {
          const removed = state.tasks.splice(idx, 1)[0];
          saveLocalState();
          renderTasks();
          renderInbox();
          showToast('已删除任务', () => {
            if (state.tasks.some(x => x.id === removed.id)) return;
            state.tasks.splice(Math.min(idx, state.tasks.length), 0, removed);
            saveLocalState();
            renderTasks();
            renderInbox();
            showToast('已恢复任务');
          });
        }
      }
    });

    document.getElementById('btnArchiveDoneTasks').addEventListener('click', () => {
      let cnt = 0;
      state.tasks.forEach((t) => { if (t.done && !t.archived) { t.archived = true; cnt++; } });
      if (!cnt) { showToast('没有可归档的已完成任务'); return; }
      saveLocalState();
      renderTasks();
      showToast(`已归档 ${cnt} 条已完成任务`);
    });

    document.getElementById('redlineGrid').addEventListener('click', (e) => {
      const btn = e.target.closest('.redline-btn');
      if (!btn) return;
      const item = (state.redlines?.items || []).find((i) => i.id === btn.dataset.rid);
      if (item) { item.done = !item.done; state.redlines.date = logicalTodayStr(); haptic(10); saveLocalState(); renderRedlines(); }
    });

    // 钱包：记一笔/编辑支出抽屉（支持拍照同步减脂）、入账、校准、调预算、新一周、心愿、订阅、负债
    const clearExpPhotoUI = () => {
      pendingExpPhoto = null;
      editingExpPhotoPath = null;
      const img = document.getElementById('expPhotoPreviewImg');
      img.removeAttribute('src');
      delete img.dataset.photoPath;
      document.getElementById('inputExpPhoto').value = '';
      document.getElementById('expPhotoPreviewBar').classList.add('hidden');
      document.getElementById('expPhotoPicker').classList.remove('hidden');
    };

    const syncZeroMealUI = () => {
      const isDining = el('expCat').value === '餐饮';
      const amtInput = el('expAmount');
      const zeroBtn = el('btnZeroMeal');
      amtInput.min = isDining ? '0' : '0.01';
      amtInput.placeholder = isDining ? '13.50（自备餐点右上角 ¥0）' : '13.50';
      if (zeroBtn) {
        zeroBtn.classList.toggle('hidden', !isDining);
        const val = amtInput.value.trim();
        zeroBtn.setAttribute('aria-pressed', String(isDining && val !== '' && Number(val) === 0));
      }
    };
    const selectMeal = (name) => {
      const meals = el('mealChoices');
      meals.dataset.meal = name;
      el('expLabel').placeholder = el('expCat').value === '餐饮' && !editingExpId ? `备注选填，留空记为「${name}」` : '备注选填，留空使用分类名';
      meals.classList.toggle('hidden', Boolean(editingExpId) || el('expCat').value !== '餐饮');
      meals.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.textContent === name));
      syncZeroMealUI();
    };
    el('mealChoices').onclick = e => { if (e.target.matches('button')) selectMeal(e.target.textContent); };
    el('expCat').onchange = () => selectMeal(el('mealChoices').dataset.meal);
    el('expAmount').addEventListener('input', syncZeroMealUI);
    el('btnZeroMeal')?.addEventListener('click', () => {
      el('expAmount').value = '0';
      syncZeroMealUI();
      el('expLabel').focus({ preventScroll: true });
    });
    el('quickExpense').onclick = () => openExpenseSheet();
    el('quickWorkout').onclick = el('btnWorkoutTop').onclick = () => openSheet('sheetWorkout');
    el('btnAllEntries').onclick = () => { allEntries = !allEntries; renderWallet(); };
    const openExpenseSheet = ({ expense = null, defaultCat = '餐饮' } = {}) => {
      clearExpPhotoUI();
      expenseEditBase = expense ? { ...expense } : null;
      if (expense) {
        editingExpId = expense.id;
        editingExpPhotoPath = expense.photoPath || null;
        document.getElementById('expSheetTitle').textContent = '修改支出 / 补传照片';
        document.getElementById('btnSubmitExpense').textContent = '保存修改';
        document.getElementById('expAmount').value = expense.amount;
        document.getElementById('expLabel').value = expense.label;
        document.getElementById('expCat').value = expense.cat || '餐饮';
        if (editingExpPhotoPath) {
          const img = document.getElementById('expPhotoPreviewImg');
          img.dataset.photoPath = editingExpPhotoPath;
          document.getElementById('expPhotoInfo').textContent = '已附照片，点右侧移除重拍';
          const bar = document.getElementById('expPhotoPreviewBar');
          bar.classList.remove('hidden');
          document.getElementById('expPhotoPicker').classList.add('hidden');
          hydratePrivatePhotos(bar);
        }
      } else {
        editingExpId = null;
        document.getElementById('expSheetTitle').textContent = '记一笔支出';
        document.getElementById('btnSubmitExpense').textContent = '确认记账';
        document.getElementById('expAmount').value = '';
        document.getElementById('expLabel').value = '';
        document.getElementById('expCat').value = defaultCat;
      }
      const hour = new Date().getHours();
      const meal = hour >= 5 && hour < 10 ? '早餐' : hour >= 10 && hour < 15 ? '午饭' : hour >= 17 && hour < 21 ? '晚饭' : '加餐';
      selectMeal(meal);
      openSheet('sheetExpense');
      if (!expense) el('expAmount').focus({ preventScroll: true });
    };

    document.getElementById('btnOpenExpSheet').addEventListener('click', () => openExpenseSheet());
    document.getElementById('btnOpenMealLog').addEventListener('click', () => openExpenseSheet({ defaultCat: '餐饮' }));

    document.getElementById('inputExpPhoto').addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) return;
      try {
        pendingExpPhoto = await compressImageFile(file);
        editingExpPhotoPath = null;
        const img = document.getElementById('expPhotoPreviewImg');
        delete img.dataset.photoPath;
        img.src = pendingExpPhoto.dataUrl;
        document.getElementById('expPhotoInfo').textContent = `照片已压至 ${pendingExpPhoto.kb} KB，点确认即私密上传`;
        document.getElementById('expPhotoPreviewBar').classList.remove('hidden');
        document.getElementById('expPhotoPicker').classList.add('hidden');
      } catch (err) {
        showToast(`图片处理失败：${err.message}`);
      }
    });

    document.getElementById('btnClearExpPhoto').addEventListener('click', clearExpPhotoUI);

    document.getElementById('formAddExpense').addEventListener('submit', async (e) => {
      e.preventDefault();
      const rawAmt = document.getElementById('expAmount').value.trim();
      const amt = rawAmt === '' ? NaN : parseFloat(rawAmt);
      const cat = el('expCat').value;
      const note = el('expLabel').value.trim();
      const meal = el('mealChoices').dataset.meal;
      const autoMeal = cat === '餐饮' && !editingExpId;
      const label = note || (autoMeal ? meal : cat);
      const allowZero = cat === '餐饮';
      if (!Number.isFinite(amt) || amt < 0 || (!allowZero && amt <= 0)) {
        showToast(allowZero ? '请输入有效金额（自备餐可填 0）' : '请输入大于 0 的金额');
        return;
      }

      const submitBtn = document.getElementById('btnSubmitExpense');
      if (submitBtn.disabled) return;
      const scope = localKey('draft');
      const expenseId = editingExpId;
      const initialExpense = expenseEditBase;
      const expenseChanged = rec => !rec ||
        ['amount', 'label', 'cat', 'photoPath'].some(key => rec[key] !== initialExpense[key]);
      if (expenseId && expenseChanged(state.finance.expenses.find(x => x.id === expenseId))) {
        return showToast('支出已更新或移走，请重新打开记录');
      }
      submitBtn.disabled = true;
      try {
        let photoPath = editingExpPhotoPath || null;
        if (pendingExpPhoto) {
          showToast('正在私密上传照片');
          photoPath = await uploadPhotoToPrivateRepo(
            pendingExpPhoto.base64,
            pendingExpPhoto.dataUrl,
            cat === '餐饮' ? 'meal' : 'exp'
          );
        }

        if (scope !== localKey('draft')) return;
        if (expenseId) {
          const rec = state.finance.expenses.find((x) => x.id === expenseId);
          if (expenseChanged(rec)) return showToast('支出已更新或移走，请重新打开记录');
          if (rec) {
            rec.amount = Number(amt.toFixed(2));
            rec.label = label;
            rec.cat = cat;
            if (cat !== '餐饮') delete rec.kcal;
            if (photoPath) rec.photoPath = photoPath;
            else delete rec.photoPath;

            const mpIdx = (state.fitness.mealPhotos || []).findIndex((p) => p.expenseId === rec.id);
            if (cat === '餐饮' && photoPath) {
              const mpNote = amt === 0 ? `${label} (自备 ¥0)` : `${label} (¥${amt.toFixed(2)})`;
              if (mpIdx >= 0) {
                state.fitness.mealPhotos[mpIdx].photoPath = photoPath;
                state.fitness.mealPhotos[mpIdx].note = mpNote;
              } else {
                state.fitness.mealPhotos.push({
                  id: `mp-${newId()}`,
                  expenseId: rec.id,
                  date: rec.date || todayStr(),
                  time: rec.time || nowTimeStr(),
                  photoPath,
                  note: mpNote
                });
              }
            } else if (mpIdx >= 0) {
              state.fitness.mealPhotos.splice(mpIdx, 1);
            }
            saveLocalState();
            renderWallet();
            renderFitness();
            showToast(photoPath ? '已更新记录并同步照片' : '支出记录已修改');
          }
        } else {
          addExpense(amt, label, cat, photoPath);
        }
        editingExpId = null;
        clearExpPhotoUI();
        document.getElementById('expAmount').value = '';
        document.getElementById('expLabel').value = '';
        closeSheet('sheetExpense');
      } catch (err) {
        showToast(`操作失败：${err.message}`);
      } finally {
        submitBtn.disabled = false;
      }
    });

    document.getElementById('btnOpenIncome').addEventListener('click', () => openSheet('incomeModal'));
    document.getElementById('formAddIncome').addEventListener('submit', (e) => {
      e.preventDefault();
      const rawAmt = parseFloat(document.getElementById('incAmount').value);
      const amtCents = toCents(rawAmt);
      const label = document.getElementById('incLabel').value.trim();
      const target = document.getElementById('incTarget').value === 'pool' ? 'pool' : 'budget';
      if (!Number.isFinite(rawAmt) || amtCents <= 0 || !label) return;
      const amt = fromCents(amtCents);
      state.finance.incomes.push({ id: `inc-${newId()}`, date: todayStr(), time: nowTimeStr(), amount: amt, label, target });
      if (target === 'pool') state.finance.savingsPool = addMoney(state.finance.savingsPool, amt);
      else state.finance.weeklyBudget = addMoney(state.finance.weeklyBudget, amt);
      document.getElementById('incAmount').value = '';
      document.getElementById('incLabel').value = '';
      closeSheet('incomeModal');
      saveLocalState();
      renderWallet();
      showToast(`已入账 +¥${amt.toFixed(2)}`);
    });

    document.getElementById('btnOpenBudgetSheet').addEventListener('click', () => {
      document.getElementById('cfgDailyLimit').value = state.finance.dailyLimit || 33;
      document.getElementById('cfgWeekBudget').value = state.finance.weeklyBudget || 200;
      document.getElementById('cfgWeekIncome').value = state.finance.weeklyIncome || 368;
      document.getElementById('cfgClimbTarget').value = state.fitness.weeklyClimbTarget || 3;
      document.getElementById('cfgDailyKcal').value = state.fitness.dailyCalorieTarget || 1750;
      openSheet('sheetBudget');
    });
    document.getElementById('formBudgetCfg').addEventListener('submit', (e) => {
      e.preventDefault();
      state.finance.dailyLimit = parseFloat(document.getElementById('cfgDailyLimit').value) || 33;
      state.finance.weeklyBudget = fromCents(toCents(parseFloat(document.getElementById('cfgWeekBudget').value) || 0));
      state.finance.weeklyIncome = parseFloat(document.getElementById('cfgWeekIncome').value) || 368;
      state.fitness.weeklyClimbTarget = parseInt(document.getElementById('cfgClimbTarget').value, 10) || 3;
      state.fitness.dailyCalorieTarget = parseInt(document.getElementById('cfgDailyKcal').value, 10) || 1750;
      closeSheet('sheetBudget');
      saveLocalState();
      renderAll();
      showToast('预算与目标已更新');
    });

    document.getElementById('btnCalibrateBal').addEventListener('click', () => {
      const fin = state.finance;
      const spentCents = (fin.expenses || []).reduce((s, e) => s + toCents(e.amount), 0);
      const curRemainCents = toCents(fin.weeklyBudget) - spentCents;
      const curRemain = fromCents(curRemainCents);
      const raw = prompt(`当前显示剩余 ¥${curRemain.toFixed(2)}。\n请输入你现在现实兜里（银行卡+微信+支付宝）实际总余额 (¥)：`, curRemain.toFixed(2));
      if (raw === null) return;
      const realBal = parseFloat(raw);
      if (Number.isNaN(realBal) || realBal < 0) { showToast('请输入有效金额'); return; }
      const diffCents = toCents(realBal) - curRemainCents;
      if (Math.abs(diffCents) < 1) { showToast('余额已对齐，无需调整'); return; }
      const diff = fromCents(diffCents);
      if (diffCents > 0) {
        fin.incomes.push({ id: `inc-${newId()}`, date: todayStr(), time: nowTimeStr(), amount: diff, label: '余额校准（转回/余钱）', target: 'budget', source: 'calibrate' });
        fin.weeklyBudget = addMoney(fin.weeklyBudget, diff);
      } else {
        fin.expenses.push({ id: `e-${newId()}`, date: todayStr(), time: nowTimeStr(), amount: Math.abs(diff), label: '余额校准（漏记差额）', cat: '代付/垫付', source: 'calibrate' });
      }
      saveLocalState();
      renderWallet();
      showToast(`余额已校准为 ¥${fromCents(toCents(realBal)).toFixed(2)}`);
    });

    document.getElementById('btnNewWeek').addEventListener('click', () => {
      const fin = state.finance;
      const spentCents = (fin.expenses || []).reduce((s, e) => s + toCents(e.amount), 0);
      const remainCents = toCents(fin.weeklyBudget) - spentCents;
      const remain = fromCents(remainCents);
      const activeSubMonthly = (fin.subscriptions || []).filter((s) => s.active).reduce((a, b) => a + toCents(b.monthlyCny), 0);
      const weeklySubReserve = fromCents(Math.round(activeSubMonthly / 4));
      const nextIncome = fromCents(toCents(fin.weeklyIncome || 368));
      const nextBudget = subMoney(nextIncome, weeklySubReserve);
      if (!confirm(`开启新一周结算确认：\n1. 上周剩余 ¥${remain.toFixed(2)} ${remain > 0 ? '自动存入心愿基金池' : ''}\n2. 流水归档至本月，运动打卡重置\n3. 新一周按 ¥${nextIncome} - 订阅预留 ¥${weeklySubReserve} = ¥${nextBudget} 开启`)) return;

      (fin.expenses || []).forEach((e) => {
        const mk = monthKey(e.date);
        fin.monthlyArchive[mk] = fin.monthlyArchive[mk] || [];
        if (!e.id || !fin.monthlyArchive[mk].some(x => x.id === e.id)) {
          fin.monthlyArchive[mk].push(e);
        }
      });
      if (remainCents > 0) fin.savingsPool = addMoney(fin.savingsPool, remain);
      fin.expenses = [];
      fin.incomes = [];
      fin.weekStart = todayStr();
      fin.weeklyBudget = nextBudget;
      fin.note = `新一周（${todayStr()}起）已扣订阅预留 ¥${weeklySubReserve}，净预算 ¥${nextBudget}；上周结余已入心愿基金池。`;
      const existingPastIds = new Set((state.fitness.pastWorkouts || []).map(w => w.id));
      (state.fitness.workouts || []).forEach(w => {
        if (!w.id || !existingPastIds.has(w.id)) state.fitness.pastWorkouts.push(w);
      });
      state.fitness.workouts = [];
      state.fitness.weekStart = todayStr();
      saveLocalState();
      renderAll();
      showToast('新一周已开启，结余已转入基金池');
    });

    // 心愿清单操作
    document.getElementById('btnOpenWishSheet').addEventListener('click', () => openSheet('sheetWish'));
    document.getElementById('formAddWish').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('wishName').value.trim();
      const price = parseFloat(document.getElementById('wishPrice').value);
      const note = document.getElementById('wishNote').value.trim();
      if (!name || !price || price <= 0) return;
      state.finance.wishlist.push({ id: `wl-${newId()}`, name, price, done: false, note });
      document.getElementById('wishName').value = '';
      document.getElementById('wishPrice').value = '';
      document.getElementById('wishNote').value = '';
      closeSheet('sheetWish');
      saveLocalState();
      renderWallet();
      showToast('已加入心愿清单');
    });

    document.getElementById('wishList').addEventListener('click', (e) => {
      const buyId = e.target.closest('[data-wishbuy]')?.dataset.wishbuy;
      if (buyId) {
        const w = state.finance.wishlist.find((x) => x.id === buyId);
        if (w && !w.done) {
          if (!confirm(`确认从心愿基金池扣除 ¥${w.price}，解锁「${w.name}」吗？`)) return;
          state.finance.savingsPool = Math.max(0, subMoney(state.finance.savingsPool, w.price));
          w.done = true;
          saveLocalState();
          renderWallet();
          showToast(`已解锁心愿：${w.name}`);
        }
        return;
      }
      const delId = e.target.closest('[data-wishdel]')?.dataset.wishdel;
      if (delId) {
        state.finance.wishlist = state.finance.wishlist.filter((x) => x.id !== delId);
        saveLocalState();
        renderWallet();
      }
    });

    // 订阅操作
    document.getElementById('btnOpenSubSheet').addEventListener('click', () => openSheet('sheetSub'));
    document.getElementById('formAddSub').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('subName').value.trim();
      const cost = parseFloat(document.getElementById('subCost').value);
      const note = document.getElementById('subNote').value.trim();
      if (!name || Number.isNaN(cost) || cost < 0) return;
      state.finance.subscriptions.push({ id: `sub-${newId()}`, name, monthlyCny: cost, active: true, note });
      document.getElementById('subName').value = '';
      document.getElementById('subCost').value = '';
      document.getElementById('subNote').value = '';
      closeSheet('sheetSub');
      saveLocalState();
      renderWallet();
      showToast('已添加月度订阅');
    });

    document.getElementById('subList').addEventListener('click', (e) => {
      const eid = e.target.closest('[data-subedit]')?.dataset.subedit;
      if (eid) {
        const s = state.finance.subscriptions.find((x) => x.id === eid);
        if (s) { const v = parseFloat(prompt(`修改「${s.name}」月费 (¥/月)：`, s.monthlyCny)); if (!Number.isNaN(v) && v >= 0) { s.monthlyCny = v; saveLocalState(); renderWallet(); } }
        return;
      }
      const did = e.target.closest('[data-subdel]')?.dataset.subdel;
      if (did) { state.finance.subscriptions = state.finance.subscriptions.filter((x) => x.id !== did); saveLocalState(); renderWallet(); return; }
      const tid = e.target.closest('[data-subtoggle]')?.dataset.subtoggle;
      if (tid) { const s = state.finance.subscriptions.find((x) => x.id === tid); if (s) { s.active = !s.active; saveLocalState(); renderWallet(); } }
    });

    // 负债与流水
    document.getElementById('debtToggleHead').addEventListener('click', () => { debtExpanded = !debtExpanded; renderWallet(); });
    document.getElementById('debtList').addEventListener('click', (e) => {
      const row = e.target.closest('.debt-row');
      if (!row) return;
      const d = (state.finance.debts || []).find((x) => x.id === row.dataset.did);
      if (d) { d.paid = !d.paid; saveLocalState(); renderWallet(); }
    });
    document.getElementById('btnClearAllDebts').addEventListener('click', () => {
      (state.finance.debts || []).forEach((d) => { d.paid = true; });
      saveLocalState(); renderWallet(); showToast('负债已全部清零');
    });

    document.getElementById('walletFilterTabs').addEventListener('click', (e) => {
      const btn = e.target.closest('.seg-btn');
      if (!btn) return;
      allEntries = false;
      walletScope = btn.dataset.scope;
      document.querySelectorAll('#walletFilterTabs .seg-btn').forEach((b) => b.classList.toggle('active', b === btn));
      renderWallet();
    });

    document.getElementById('expenseList').addEventListener('click', (e) => {
      const incId = e.target.closest('[data-incdel]')?.dataset.incdel;
      if (incId) {
        const idx = state.finance.incomes.findIndex((x) => x.id === incId);
        if (idx >= 0) {
          const rec = state.finance.incomes.splice(idx, 1)[0];
          const recWeek = state.finance.weekStart;
          if (rec.target === 'pool') state.finance.savingsPool = subMoney(state.finance.savingsPool, rec.amount);
          else state.finance.weeklyBudget = subMoney(state.finance.weeklyBudget, rec.amount);
          saveLocalState();
          renderWallet();
          showToast('已移除入账记录', () => {
            if (state.finance.weekStart !== recWeek || state.finance.incomes.some(x => x.id === rec.id)) return;
            state.finance.incomes.splice(Math.min(idx, state.finance.incomes.length), 0, rec);
            if (rec.target === 'pool') state.finance.savingsPool = addMoney(state.finance.savingsPool, rec.amount);
            else state.finance.weeklyBudget = addMoney(state.finance.weeklyBudget, rec.amount);
            saveLocalState();
            renderWallet();
            showToast('已恢复入账记录');
          });
        }
        return;
      }
      const editId = e.target.closest('[data-expedit]')?.dataset.expedit;
      if (editId) {
        const rec = state.finance.expenses.find((x) => x.id === editId);
        if (rec) openExpenseSheet({ expense: rec });
        return;
      }
      const id = e.target.closest('[data-expdel]')?.dataset.expdel;
      if (id) {
        const idx = state.finance.expenses.findIndex((x) => x.id === id);
        if (idx >= 0) {
          const removedExp = state.finance.expenses.splice(idx, 1)[0];
          const removedPhotos = (state.fitness.mealPhotos || []).filter((p) => p.expenseId === id);
          state.fitness.mealPhotos = (state.fitness.mealPhotos || []).filter((p) => p.expenseId !== id);
          saveLocalState();
          renderWallet();
          renderFitness();
          showToast(`已删除「${removedExp.label}」`, () => {
            state.finance.expenses.splice(Math.min(idx, state.finance.expenses.length), 0, removedExp);
            if (removedPhotos.length) state.fitness.mealPhotos.push(...removedPhotos);
            saveLocalState();
            renderWallet();
            renderFitness();
            showToast('已恢复支出记录');
          });
        }
      }
    });

    // 减脂：阶段冲刺目标、体重抽屉、餐盘拍照上传、运动打卡抽屉、围度抽屉
    el('btnEditStageGoal')?.addEventListener('click', () => {
      const weights = (state.fitness?.weights || []).slice().sort((a, b) => a.date.localeCompare(b.date));
      const cur = weights.length ? Number(weights[weights.length - 1].kg) : Number(state.user?.startWeightKg || 80);
      const sg = state.fitness?.stageGoal || {};
      el('sgLabel').value = sg.label || '过年前冲刺';
      el('sgStartKg').value = sg.startKg || cur.toFixed(2);
      el('sgTargetKg').value = sg.targetKg || 75.0;
      el('sgDeadline').value = sg.deadline || '2027-02-05';
      openSheet('sheetStageGoal');
    });
    el('formStageGoal')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const label = el('sgLabel').value.trim() || '阶段冲刺';
      const startKg = Number(parseFloat(el('sgStartKg').value).toFixed(2));
      const targetKg = Number(parseFloat(el('sgTargetKg').value).toFixed(1));
      const deadline = el('sgDeadline').value;
      if (!Number.isFinite(startKg) || !Number.isFinite(targetKg) || targetKg >= startKg) {
        showToast('阶段目标体重应小于起始体重');
        return;
      }
      state.fitness.stageGoal = { label, startKg, targetKg, deadline };
      closeSheet('sheetStageGoal');
      saveLocalState();
      renderFitness();
      showToast(`阶段冲刺目标已更新：${label} ${targetKg.toFixed(1)} kg`);
    });

    document.getElementById('btnOpenWeightSheet').addEventListener('click', () => openSheet('sheetWeight'));
    document.getElementById('formAddWeight').addEventListener('submit', (e) => {
      e.preventDefault();
      const kg = Number(parseFloat(document.getElementById('inputWeight').value).toFixed(2));
      if (!kg || kg < 40 || kg > 150) return;
      const today = todayStr();
      const idx = state.fitness.weights.findIndex((w) => w.date === today);
      if (idx >= 0) state.fitness.weights[idx].kg = kg;
      else state.fitness.weights.push({ date: today, kg });
      document.getElementById('inputWeight').value = '';
      closeSheet('sheetWeight');
      selectedWeightIdx = null;
      saveLocalState();
      renderFitness();
      haptic(12);
      showToast(`今日体重 ${kg.toFixed(2)} kg 已记录`);
    });

    document.getElementById('inputMealPhoto').addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) return;
      try {
        showToast('正在压缩并私密上传餐盘照');
        const { base64, dataUrl, kb } = await compressImageFile(file);
        const photoPath = await uploadPhotoToPrivateRepo(base64, dataUrl, 'meal');
        const note = prompt(`照片已压缩至 ${kb} KB，给这顿饭标个简短说明（可点确定跳过）：`, '食堂餐盘') ?? '食堂餐盘';
        state.fitness.mealPhotos.push({ id: `mp-${newId()}`, date: todayStr(), time: nowTimeStr(), photoPath, note });
        saveLocalState();
        renderFitness();
        showToast(`餐盘照已存私有仓（${kb} KB）`);
      } catch (err) {
        showToast(`上传失败：${err.message}`);
      }
    });

    const workoutHints = {
      '健身房爬坡': '坡12 速4.4',
      '乒乓球': '单打 / 练球节奏',
      '跳绳': '1500个 分组',
      '上肢核心力量': '推胸+下拉+平板',
      '快走': '操场5公里',
      '__custom__': '强度 / 备注'
    };
    document.getElementById('btnTogglePlan')?.addEventListener('click', (e) => {
      const hidden = document.getElementById('trainingPlanDrawer').classList.toggle('hidden');
      e.target.textContent = hidden ? '训练计划' : '收起计划';
    });
    document.getElementById('trainingPlanDrawer')?.addEventListener('click', (e) => {
      const stNum = parseInt(e.target.closest('[data-setstage]')?.dataset.setstage, 10);
      if (!stNum) return;
      state.fitness.trainingPlan.activeStage = stNum;
      saveLocalState();
      renderTrainingPlan();
      showToast(`已切换到阶段 ${stNum}`);
    });

    document.getElementById('btnOpenWorkoutSheet').addEventListener('click', () => openSheet('sheetWorkout'));
    document.getElementById('workoutTypes').addEventListener('click', (e) => {
      const btn = e.target.closest('.wtype-chip');
      if (!btn) return;
      selectedWorkoutType = btn.dataset.type;
      document.querySelectorAll('.wtype-chip').forEach((b) => b.classList.toggle('active', b === btn));
      const isCustom = selectedWorkoutType === '__custom__';
      document.getElementById('workoutCustomWrap')?.classList.toggle('hidden', !isCustom);
      if (isCustom) document.getElementById('workoutCustomName')?.focus();
      document.getElementById('workoutNote').placeholder = workoutHints[selectedWorkoutType] || '备注';
    });

    document.getElementById('formAddWorkout').addEventListener('submit', (e) => {
      e.preventDefault();
      let finalType = selectedWorkoutType;
      if (selectedWorkoutType === '__custom__') {
        finalType = (document.getElementById('workoutCustomName')?.value || '').trim();
        if (!finalType) { showToast('请输入自定义运动名称'); document.getElementById('workoutCustomName')?.focus(); return; }
      }
      const mins = parseInt(document.getElementById('workoutMins').value, 10) || 40;
      const note = document.getElementById('workoutNote').value.trim();
      state.fitness.workouts.push({ id: `w-${newId()}`, date: todayStr(), time: nowTimeStr(), type: finalType, mins, note });
      document.getElementById('workoutNote').value = '';
      if (document.getElementById('workoutCustomName')) document.getElementById('workoutCustomName').value = '';
      closeSheet('sheetWorkout');
      saveLocalState();
      renderFitness();
      haptic(15);
      showToast(`${finalType} ${mins}min 已打卡`);
    });

    document.getElementById('climbLog').addEventListener('click', (e) => {
      const id = e.target.closest('[data-wdel]')?.dataset.wdel;
      if (id) {
        const idx = state.fitness.workouts.findIndex((w) => w.id === id);
        if (idx >= 0) {
          const removed = state.fitness.workouts.splice(idx, 1)[0];
          saveLocalState();
          renderFitness();
          showToast('已删除运动记录', () => {
            state.fitness.workouts.splice(Math.min(idx, state.fitness.workouts.length), 0, removed);
            saveLocalState();
            renderFitness();
            showToast('已恢复运动记录');
          });
        }
      }
    });

    const syncMeasureFieldUI = (fieldKey) => {
      const f = MEASURE_FIELDS.find(x => x.key === fieldKey);
      if (!f) return;
      const input = document.getElementById(f.inputId);
      const wrap = input?.closest('.measure-field');
      const btn = wrap?.querySelector(`[data-mclear="${fieldKey}"]`);
      const hadInitial = measureFormState.snapshot[fieldKey] !== '';
      const isCleared = measureFormState.cleared.has(fieldKey);
      if (btn) {
        btn.classList.toggle('hidden', !hadInitial);
        btn.classList.toggle('is-cleared', isCleared);
        btn.textContent = isCleared ? '撤销清除' : '清除';
      }
      if (wrap) wrap.classList.toggle('is-cleared', isCleared);
    };

    const openMeasureSheet = () => {
      const today = todayStr();
      const existingToday = (state.fitness.measurements || []).find(m => m.date === today) || null;
      measureFormState = { date: today, snapshot: {}, cleared: new Set() };
      for (const f of MEASURE_FIELDS) {
        const input = document.getElementById(f.inputId);
        const valStr = existingToday && isValidMeasureNum(existingToday[f.key]) ? String(existingToday[f.key]) : '';
        if (input) input.value = valStr;
        measureFormState.snapshot[f.key] = valStr;
        syncMeasureFieldUI(f.key);
      }
      openSheet('sheetMeasure');
    };

    document.getElementById('btnOpenMeasureSheet').addEventListener('click', openMeasureSheet);
    document.getElementById('measureGrid')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-mclear]');
      if (!btn) return;
      const key = btn.dataset.mclear;
      const f = MEASURE_FIELDS.find(x => x.key === key);
      if (!f) return;
      const input = document.getElementById(f.inputId);
      if (measureFormState.cleared.has(key)) {
        measureFormState.cleared.delete(key);
        if (input && input.value.trim() === '') input.value = measureFormState.snapshot[key] || '';
      } else {
        measureFormState.cleared.add(key);
        if (input) input.value = '';
      }
      syncMeasureFieldUI(key);
    });
    document.getElementById('measureGrid')?.addEventListener('input', (e) => {
      const input = e.target;
      const f = MEASURE_FIELDS.find(x => x.inputId === input?.id);
      if (!f) return;
      if (input.value.trim() !== '' && measureFormState.cleared.has(f.key)) {
        measureFormState.cleared.delete(f.key);
        syncMeasureFieldUI(f.key);
      }
    });

    document.getElementById('formAddMeasure').addEventListener('submit', (e) => {
      e.preventDefault();
      const targetDate = measureFormState.date || todayStr();
      const patch = {};
      let hasChange = false;
      for (const f of MEASURE_FIELDS) {
        const input = document.getElementById(f.inputId);
        const raw = (input?.value || '').trim();
        if (measureFormState.cleared.has(f.key)) {
          patch[f.key] = null;
          hasChange = true;
          continue;
        }
        if (raw === '') continue; // 留空不覆盖已有数据
        if (raw === (measureFormState.snapshot[f.key] || '')) continue; // 未修改项不重复提交，避免覆盖并发远端更新
        const num = parseFloat(raw);
        if (!Number.isFinite(num) || num <= 0) {
          showToast(`${f.label}请输入大于 0 的有效数字`);
          return;
        }
        patch[f.key] = Number(num.toFixed(1));
        hasChange = true;
      }
      if (!hasChange) {
        showToast('未修改任何围度项（留空不会清空已录数据）');
        return;
      }

      const prevMeasurements = structuredClone(state.fitness.measurements || []);
      const idx = state.fitness.measurements.findIndex((m) => m.date === targetDate);
      if (idx >= 0) {
        state.fitness.measurements[idx] = { ...state.fitness.measurements[idx], ...patch };
      } else {
        const newRec = { date: targetDate };
        for (const [k, v] of Object.entries(patch)) {
          if (v !== null) newRec[k] = v;
        }
        if (Object.keys(newRec).length <= 1) {
          showToast('请至少填写一项有效数字');
          return;
        }
        state.fitness.measurements.push(newRec);
      }

      if (!saveLocalState()) {
        state.fitness.measurements = prevMeasurements;
        return;
      }
      closeSheet('sheetMeasure');
      renderMeasurements();
      const saveMsg = !cfg.token
        ? '身体围度已保存在本地'
        : (navigator.onLine === false ? '身体围度已保存在本地，待联网同步' : '身体围度已保存在本地，待同步');
      showToast(saveMsg);
    });

    // 速记 Tab
    document.getElementById('btnTogglePinnedBar').addEventListener('click', (e) => {
      if (e.target.closest('#btnOpenPinnedSheet')) return;
      const hidden = document.getElementById('pinnedDrawer').classList.toggle('hidden');
      document.getElementById('pinnedChevron').textContent = hidden ? '展开' : '收起';
    });
    document.getElementById('btnOpenPinnedSheet').addEventListener('click', (e) => { e.stopPropagation(); openSheet('sheetPinned'); });
    document.getElementById('formAddPinned').addEventListener('submit', (e) => {
      e.preventDefault();
      const title = document.getElementById('inputPinned').value.trim();
      if (!title) return;
      state.pinnedMemos.unshift({ id: `pm-${newId()}`, title, done: false, createdAt: todayStr() });
      document.getElementById('inputPinned').value = '';
      closeSheet('sheetPinned');
      saveLocalState();
      renderPinnedMemos();
      showToast('已置顶长期备忘');
    });

    document.getElementById('pinnedList').addEventListener('click', (e) => {
      const editId = e.target.closest('[data-pedit]')?.dataset.pedit;
      if (editId) {
        const p = state.pinnedMemos.find((x) => x.id === editId);
        if (p) {
          const next = prompt('修改置顶备忘内容：', p.title);
          if (next && next.trim()) { p.title = next.trim(); saveLocalState(); renderPinnedMemos(); }
        }
        return;
      }
      const delId = e.target.closest('[data-pdel]')?.dataset.pdel;
      if (delId) { state.pinnedMemos = state.pinnedMemos.filter((p) => p.id !== delId); saveLocalState(); renderPinnedMemos(); return; }
      const row = e.target.closest('.task-item');
      if (!row) return;
      const p = state.pinnedMemos.find((x) => x.id === row.dataset.pid);
      if (p) { p.done = !p.done; saveLocalState(); renderPinnedMemos(); }
    });

    // 底部输入框自适应高度 + 微信级防遮挡滚动（键盘弹出时隐藏底栏并把最后一条消息顶到输入框上方）
    const inboxInput = document.getElementById('inputInbox');
    const chatComposer = document.getElementById('chatComposer');
    const inboxForm = el('formAddInbox');
    const sendNote = inboxForm.querySelector('.btn-send');
    const visibleHeight = () => window.visualViewport?.height || window.innerHeight;
    let restingHeight = visibleHeight();
    let restingWidth = window.innerWidth;
    const syncComposerSpace = (scrollToBottom = false) => {
      if (chatComposer && !chatComposer.classList.contains('hidden')) {
        const h = chatComposer.offsetHeight || 58;
        document.documentElement.style.setProperty('--composer-h', `${h}px`);
      }
      if (scrollToBottom && currentTab === 'inbox') {
        requestAnimationFrame(() => {
          if (currentTab === 'inbox') window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'auto' });
        });
      }
    };
    // Android 返回键收起输入法时，textarea 可能仍有焦点，不触发 blur。
    // 同时兼容 adjustResize 和仅缩小 visualViewport 的浏览器；不确定时保留导航。
    const syncChatKeyboard = () => {
      const height = visibleHeight();
      const editing = currentTab === 'inbox' && document.activeElement === inboxInput;
      const wasOpen = document.body.classList.contains('chat-typing');
      if (!editing || restingWidth !== window.innerWidth) {
        restingHeight = height;
        restingWidth = window.innerWidth;
      } else {
        restingHeight = Math.max(restingHeight, height);
      }
      const open = editing && restingHeight - height > 120;
      document.body.classList.toggle('chat-typing', open);
      if (editing || wasOpen) syncComposerSpace(editing);
    };
    // 按下发送时保留输入焦点，避免 blur 先恢复导航、把按钮移出落点。
    // 仍由原生 click 提交表单，滑出取消和键盘操作不受影响。
    sendNote.addEventListener('pointerdown', (e) => {
      if (e.isPrimary && e.button === 0 && document.activeElement === inboxInput) e.preventDefault();
    });
    inboxInput.addEventListener('focus', syncChatKeyboard);
    inboxInput.addEventListener('blur', syncChatKeyboard);
    window.addEventListener('resize', syncChatKeyboard);
    window.visualViewport?.addEventListener('resize', syncChatKeyboard);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) syncChatKeyboard();
    });
    inboxInput.addEventListener('input', () => {
      localStorage.setItem(localKey('draft'), inboxInput.value);
      inboxInput.style.height = '38px';
      const h = Math.min(110, inboxInput.scrollHeight);
      inboxInput.style.height = `${h}px`;
      inboxInput.style.overflowY = inboxInput.scrollHeight > 110 ? 'auto' : 'hidden';
      syncComposerSpace(true);
    });
    // 电脑端（鼠标/触控板）：Enter 发送，Shift+Enter 换行（微信电脑版习惯）；
    // 手机/平板触屏保持 Enter 换行，靠发送按钮发送。Ctrl/Cmd+Enter 在所有设备仍可发送。
    const isDesktopInput = window.matchMedia('(hover: hover) and (pointer: fine)');
    const syncInboxPlaceholder = () => {
      inboxInput.placeholder = isDesktopInput.matches
        ? '记录想法（Enter 发送，Shift+Enter 换行）'
        : '记录想法或语音输入';
    };
    syncInboxPlaceholder();
    isDesktopInput.addEventListener?.('change', syncInboxPlaceholder);
    inboxInput.addEventListener('keydown', e => {
      if (e.key !== 'Enter' || e.isComposing || e.keyCode === 229 || e.repeat) return;
      const forceSend = e.ctrlKey || e.metaKey;
      const desktopSend = isDesktopInput.matches && !e.shiftKey && !e.altKey;
      if (!forceSend && !desktopSend) return; // Shift+Enter / 手机 Enter：保留浏览器默认换行
      e.preventDefault();
      if (!sendNote.disabled) inboxForm.requestSubmit(sendNote);
    });

    // 聊天选图/拍照预览
    const prepareChatPhoto = async file => {
      if (!file || sendNote.disabled) return;
      sendNote.disabled = true;
      const scope = localKey('draft');
      try {
        const photo = await compressImageFile(file);
        if (scope !== localKey('draft')) return;
        pendingChatPhoto = photo;
        document.getElementById('pendingPhotoPreview').src = pendingChatPhoto.dataUrl;
        document.getElementById('pendingPhotoInfo').textContent = `照片已压至 ${pendingChatPhoto.kb} KB，点发送即私密上传`;
        document.getElementById('pendingPhotoBar').classList.remove('hidden');
        syncComposerSpace(true);
      } catch (err) {
        showToast(`图片处理失败：${err.message}`);
      } finally {
        sendNote.disabled = false;
      }
    };
    el('inputChatPhoto').addEventListener('change', e => {
      const file = e.target.files?.[0];
      e.target.value = '';
      prepareChatPhoto(file);
    });
    inboxInput.addEventListener('paste', e => {
      const file = Array.from(e.clipboardData?.files || []).find(item => item.type.startsWith('image/'));
      if (!file || sendNote.disabled) return;
      e.preventDefault();
      prepareChatPhoto(file);
    });

    document.getElementById('btnClearPendingPhoto').addEventListener('click', () => {
      if (sendNote.disabled) return;
      pendingChatPhoto = null;
      document.getElementById('pendingPhotoBar').classList.add('hidden');
      syncComposerSpace(false);
    });

    inboxForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (sendNote.disabled) return;
      const draft = inboxInput.value;
      const text = draft.trim();
      if (!text && !pendingChatPhoto) return;
      const scope = localKey('draft');
      const tag = el('inboxTag').value;
      let photoPath = null;
      if (pendingChatPhoto) {
        sendNote.disabled = true;
        try {
          showToast('正在私密上传照片');
          photoPath = await uploadPhotoToPrivateRepo(pendingChatPhoto.base64, pendingChatPhoto.dataUrl, 'chat');
        } catch (err) {
          showToast(`上传失败：${err.message}`);
          return;
        } finally {
          sendNote.disabled = false;
        }
      }
      if (scope !== localKey('draft')) return;
      state.inbox.push({
        id: `in-${newId()}`,
        role: 'user',
        time: `${todayStr()} ${nowTimeStr()}`,
        tag,
        archived: false,
        text: text || '拍照记录',
        ...(photoPath ? { photoPath } : {})
      });
      if (inboxInput.value === draft) {
        inboxInput.value = '';
        inboxInput.style.height = '38px';
        localStorage.removeItem(localKey('draft'));
      }
      if (inboxFilter !== 'active') el('inboxFilterTabs').querySelector('[data-filter=active]').click();
      pendingChatPhoto = null;
      document.getElementById('pendingPhotoBar').classList.add('hidden');
      saveLocalState();
      renderInbox();
      syncComposerSpace(true);
      setTimeout(() => syncComposerSpace(true), 80);
    });

    document.getElementById('inboxFilterTabs').addEventListener('click', (e) => {
      const btn = e.target.closest('.seg-btn');
      if (!btn) return;
      inboxFilter = btn.dataset.filter;
      document.querySelectorAll('#inboxFilterTabs .seg-btn').forEach((b) => b.classList.toggle('active', b === btn));
      renderInbox();
      if (inboxFilter === 'archived') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        setTimeout(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'smooth' }), 40);
      }
    });

    document.getElementById('inboxList').addEventListener('click', (e) => {
      const more = e.target.closest('[data-more]');
      if (more) {
        const hidden = more.parentElement.nextElementSibling.classList.toggle('hidden');
        more.setAttribute('aria-expanded', String(!hidden));
        return;
      }
      const noteId = e.target.closest('[data-intask]')?.dataset.intask;
      if (noteId) {
        const task = state.tasks.find(t => t.sourceNoteId === noteId && !t.archived);
        return openTaskEditor(task, state.inbox.find(i => i.id === noteId));
      }
      const copyId = e.target.closest('[data-incopy]')?.dataset.incopy;
      if (copyId) {
        const it = state.inbox.find((x) => x.id === copyId);
        if (it && navigator.clipboard) navigator.clipboard.writeText(it.text).then(() => showToast('已复制')).catch(() => {});
        return;
      }
      const pinId = e.target.closest('[data-inpin]')?.dataset.inpin;
      if (pinId) {
        const it = state.inbox.find((x) => x.id === pinId);
        if (it) {
          state.pinnedMemos.unshift({ id: `pm-${newId()}`, title: it.text.slice(0, 200), done: false, createdAt: todayStr() });
          saveLocalState(); renderPinnedMemos(); showToast('已复制为置顶备忘');
        }
        return;
      }
      const archId = e.target.closest('[data-inarch]')?.dataset.inarch;
      if (archId) {
        const it = state.inbox.find((x) => x.id === archId);
        if (it) { it.archived = !it.archived; saveLocalState(); renderInbox(); showToast(it.archived ? '已归档' : '已移回待整理'); }
        return;
      }
      const delId = e.target.closest('[data-indel]')?.dataset.indel;
      if (delId) {
        const idx = state.inbox.findIndex((x) => x.id === delId);
        if (idx >= 0) {
          const removed = state.inbox.splice(idx, 1)[0];
          saveLocalState();
          renderInbox();
          showToast('已删除速记', () => {
            state.inbox.splice(Math.min(idx, state.inbox.length), 0, removed);
            saveLocalState();
            renderInbox();
            showToast('已恢复速记');
          });
        }
      }
    });

    // 切仓、同步、设置
    document.getElementById('btnMigrateRepo').addEventListener('click', async () => {
      if (!saveCfg({ ...cfg, repo: 'zuoge-os-data', path: 'state.json' })) return;
      showToast('已切换至 zuoge-os-data');
      await syncWithGitHub();
    });

    const openSettings = () => {
      document.getElementById('cfgOwner').value = cfg.owner;
      document.getElementById('cfgRepo').value = cfg.repo;
      document.getElementById('cfgPath').value = cfg.path;
      document.getElementById('cfgToken').value = cfg.token;
      document.getElementById('cfgTokenExpire').value = cfg.tokenExpire || '2027-03-14';
      openSheet('settingsModal');
    };
    document.getElementById('btnSync').addEventListener('click', () => {
      if (!cfg.token) { openSettings(); return; }
      syncWithGitHub();
    });
    el('syncConflictList')?.addEventListener('click', (e) => {
      const btn = e.target.closest('.sync-conflict-choice');
      if (!btn || !pendingSyncConflict) return;
      const ckey = btn.dataset.ckey;
      const cval = btn.dataset.cval;
      pendingSyncConflict.selected[ckey] = cval;
      const card = btn.closest('.sync-conflict-item');
      card?.querySelectorAll('.sync-conflict-choice').forEach((b) => {
        b.setAttribute('aria-pressed', String(b === btn));
      });
      const allChosen = (pendingSyncConflict.conflicts || []).every(item => Object.hasOwn(pendingSyncConflict.selected, item.key));
      const applyBtn = el('btnApplySyncConflict');
      if (applyBtn) applyBtn.disabled = !allChosen;
    });
    el('syncConflictDialog').addEventListener('close', e => {
      const action = e.currentTarget.returnValue;
      const conflict = pendingSyncConflict;
      pendingSyncConflict = null;
      if (action === 'apply' && conflict && conflict.conflicts?.length) {
        const allChosen = conflict.conflicts.every(item => Object.hasOwn(conflict.selected, item.key));
        if (allChosen) {
          syncWithGitHub({
            resolution: {
              sha: conflict.sha,
              revision: conflict.revision,
              choices: { ...conflict.selected }
            }
          });
          return;
        }
      }
      if (conflict) {
        updateSyncUI('error', '同步有冲突');
        showToast('已暂缓同步，本地改动已保留；点右上角可随时重开处理');
      }
    });
    document.getElementById('btnSettings').addEventListener('click', openSettings);
    document.getElementById('btnBannerConfig').addEventListener('click', openSettings);
    document.getElementById('btnRenewConfig').addEventListener('click', openSettings);

    document.getElementById('formSettings').addEventListener('submit', async (e) => {
      e.preventDefault();
      const saved = saveCfg({
        owner: document.getElementById('cfgOwner').value.trim(),
        repo: document.getElementById('cfgRepo').value.trim(),
        path: document.getElementById('cfgPath').value.trim(),
        token: document.getElementById('cfgToken').value.trim(),
        tokenExpire: document.getElementById('cfgTokenExpire').value
      });
      if (!saved) return;
      closeSheet('settingsModal');
      if (cfg.token) await syncWithGitHub();
      else updateSyncUI('', '演示模式');
    });

    document.getElementById('appVersion')?.addEventListener('click', async () => {
      showToast('正在强制拉取最新前端');
      try {
        if ('caches' in window) {
          const keys = await caches.keys();
          await Promise.all(keys.filter(k => k.startsWith('zuoge-os-v')).map(k => caches.delete(k)));
        }
        if ('serviceWorker' in navigator) {
          const regs = await navigator.serviceWorker.getRegistrations();
          const scope = new URL('./', location.href).href;
          await Promise.all(regs.filter(r => r.scope === scope).map(r => r.update().catch(() => {})));
        }
      } catch {
        // 忽略清理错误，直接带时间戳强刷
      }
      const nextUrl = new URL(window.location.href);
      nextUrl.searchParams.set('_v', String(Date.now()));
      window.location.replace(nextUrl.toString());
    });

    // 私密个人习惯抽屉：双击左上角 Z 徽章呼出 + 备用入口 + 切后台自动收起
    const openPrivateHabits = () => {
      closeSheet('settingsModal');
      renderPrivateHabits();
      loadPrivateMeasureInputs();
      openSheet('sheetPrivateHabits');
    };
    let lastBadgeTap = 0;
    document.getElementById('brandBadge')?.addEventListener('click', () => {
      const now = Date.now();
      if (now - lastBadgeTap <= 380) {
        lastBadgeTap = 0;
        openPrivateHabits();
      } else {
        lastBadgeTap = now;
      }
    });
    document.getElementById('btnOpenPrivateHabits')?.addEventListener('click', openPrivateHabits);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) closeSheet('sheetPrivateHabits');
    });

    document.getElementById('btnEditRhythmLimit')?.addEventListener('click', () => {
      const cur = Number(state.personalHabits.rhythm.weeklyLimit || 2);
      const raw = prompt('设置每周建议节律额度（次）：', String(cur));
      if (raw === null) return;
      const val = parseInt(raw, 10);
      if (Number.isNaN(val) || val < 1 || val > 14) { showToast('请输入 1～14 的整数'); return; }
      state.personalHabits.rhythm.weeklyLimit = val;
      saveLocalState();
      renderPrivateHabits();
      showToast(`每周建议额度已设为 ${val} 次`);
    });

    document.getElementById('btnLogRhythm')?.addEventListener('click', () => {
      state.personalHabits.rhythm.logs.push({
        id: `rh-${newId()}`,
        date: todayStr(),
        time: nowTimeStr()
      });
      saveLocalState();
      renderPrivateHabits();
      showToast('已记录，早点休息保住明天状态');
    });

    document.getElementById('rhythmLogList')?.addEventListener('click', (e) => {
      const id = e.target.closest('[data-rdel]')?.dataset.rdel;
      if (!id) return;
      state.personalHabits.rhythm.logs = state.personalHabits.rhythm.logs.filter((x) => x.id !== id);
      saveLocalState();
      renderPrivateHabits();
      showToast('已撤销该条记录');
    });

    document.getElementById('btnHandDailyCheck')?.addEventListener('click', () => {
      const lToday = logicalTodayStr();
      const hand = state.personalHabits.handCare;
      hand.lastCheckDate = hand.lastCheckDate === lToday ? '' : lToday;
      saveLocalState();
      renderPrivateHabits();
      if (hand.lastCheckDate === lToday) showToast('今日手部养护已打卡');
    });

    document.getElementById('inputHandPhoto')?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) return;
      try {
        showToast('正在私密上传对比照');
        const { base64, dataUrl, kb } = await compressImageFile(file);
        const photoPath = await uploadPhotoToPrivateRepo(base64, dataUrl, 'hand');
        const hand = state.personalHabits.handCare;
        const dayNum = Math.max(1, diffDays(todayStr(), hand.startDate || todayStr()) + 1);
        hand.photos.push({
          id: `hp-${newId()}`,
          date: todayStr(),
          time: nowTimeStr(),
          dayNum,
          photoPath
        });
        saveLocalState();
        renderPrivateHabits();
        showToast(`对比照已存私有仓（${kb} KB）`);
      } catch (err) {
        showToast(`上传失败：${err.message}`);
      }
    });

    document.getElementById('handPhotoStrip')?.addEventListener('click', (e) => {
      const delId = e.target.closest('[data-hphotodel]')?.dataset.hphotodel;
      if (!delId) return;
      e.stopPropagation();
      state.personalHabits.handCare.photos = state.personalHabits.handCare.photos.filter((p) => p.id !== delId);
      saveLocalState();
      renderPrivateHabits();
      showToast('已移除该张对比照');
    });

    document.getElementById('btnResetHandCare')?.addEventListener('click', () => {
      const hand = state.personalHabits.handCare;
      const curStreak = Math.max(1, diffDays(todayStr(), hand.startDate || todayStr()) + 1);
      if (!confirm('失手一次很正常，把起算日重置到今天重新出发？（不影响今日完成度与总连胜）')) return;
      hand.bestDays = Math.max(Number(hand.bestDays || 0), curStreak);
      hand.startDate = todayStr();
      hand.resetCount = Number(hand.resetCount || 0) + 1;
      saveLocalState();
      renderPrivateHabits();
      showToast('已重新起算，补涂护甲继续稳住');
    });

    document.getElementById('bodyAngleTabs')?.addEventListener('click', (e) => {
      const btn = e.target.closest('.seg-btn');
      if (!btn) return;
      selectedBodyAngle = btn.dataset.angle || '正面';
      document.querySelectorAll('#bodyAngleTabs .seg-btn').forEach((b) => b.classList.toggle('active', b === btn));
    });

    document.getElementById('inputBodyPhoto')?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) return;
      try {
        showToast('正在私密上传身材状态照');
        const { base64, dataUrl, kb } = await compressImageFile(file);
        const photoPath = await uploadPhotoToPrivateRepo(base64, dataUrl, 'body');
        const weights = (state.fitness?.weights || []).slice().sort((a, b) => a.date.localeCompare(b.date));
        const latestKg = weights.length ? Number(weights[weights.length - 1].kg) : null;
        state.personalHabits.bodyCheck.photos.push({
          id: `bp-${newId()}`,
          date: todayStr(),
          time: nowTimeStr(),
          angle: selectedBodyAngle,
          ...(latestKg ? { weightKg: latestKg } : {}),
          photoPath
        });
        saveLocalState();
        renderPrivateHabits();
        showToast(`状态照已存私有仓（${kb} KB）`);
      } catch (err) {
        showToast(`上传失败：${err.message}`);
      }
    });

    document.getElementById('bodyPhotoStrip')?.addEventListener('click', (e) => {
      const delId = e.target.closest('[data-bphotodel]')?.dataset.bphotodel;
      if (!delId) return;
      e.stopPropagation();
      state.personalHabits.bodyCheck.photos = state.personalHabits.bodyCheck.photos.filter((p) => p.id !== delId);
      saveLocalState();
      renderPrivateHabits();
      showToast('已移除该张状态照');
    });

    document.getElementById('btnPrivateOpenFullMeasure')?.addEventListener('click', () => {
      closeSheet('sheetPrivateHabits');
      openMeasureSheet();
    });

    document.getElementById('privateMeasureGrid')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-pmclear]');
      if (!btn) return;
      const key = btn.dataset.pmclear;
      const f = PRIVATE_MEASURE_FIELDS.find(x => x.key === key);
      if (!f) return;
      const input = document.getElementById(f.inputId);
      if (privateMeasureFormState.cleared.has(key)) {
        privateMeasureFormState.cleared.delete(key);
        if (input && input.value.trim() === '') input.value = privateMeasureFormState.snapshot[key] || '';
      } else {
        privateMeasureFormState.cleared.add(key);
        if (input) input.value = '';
      }
      syncPrivateMeasureFieldUI(key);
    });

    document.getElementById('privateMeasureGrid')?.addEventListener('input', (e) => {
      const input = e.target;
      const f = PRIVATE_MEASURE_FIELDS.find(x => x.inputId === input?.id);
      if (!f) return;
      if (input.value.trim() !== '' && privateMeasureFormState.cleared.has(f.key)) {
        privateMeasureFormState.cleared.delete(f.key);
        syncPrivateMeasureFieldUI(f.key);
      }
    });

    document.getElementById('formPrivateMeasure')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const targetDate = privateMeasureFormState.date || todayStr();
      const patch = {};
      let hasChange = false;
      for (const f of PRIVATE_MEASURE_FIELDS) {
        const input = document.getElementById(f.inputId);
        const raw = (input?.value || '').trim();
        if (privateMeasureFormState.cleared.has(f.key)) {
          patch[f.key] = null;
          hasChange = true;
          continue;
        }
        if (raw === '') continue;
        if (raw === (privateMeasureFormState.snapshot[f.key] || '')) continue;
        const num = parseFloat(raw);
        if (!Number.isFinite(num) || num <= 0) {
          showToast(`${f.label}请输入大于 0 的有效数字`);
          return;
        }
        patch[f.key] = Number(num.toFixed(1));
        hasChange = true;
      }
      if (!hasChange) {
        showToast('未修改任何围度项（留空不会清空已录数据）');
        return;
      }
      const prevMeasurements = structuredClone(state.fitness.measurements || []);
      const idx = state.fitness.measurements.findIndex(m => m.date === targetDate);
      if (idx >= 0) {
        state.fitness.measurements[idx] = { ...state.fitness.measurements[idx], ...patch };
      } else {
        const newRec = { date: targetDate };
        for (const [k, v] of Object.entries(patch)) {
          if (v !== null) newRec[k] = v;
        }
        if (Object.keys(newRec).length <= 1) {
          showToast('请至少填写一项有效数字');
          return;
        }
        state.fitness.measurements.push(newRec);
      }
      if (!saveLocalState()) {
        state.fitness.measurements = prevMeasurements;
        return;
      }
      renderMeasurements();
      renderPrivateMeasurements(true);
      const saveMsg = !cfg.token
        ? '本周围度已保存在本地'
        : (navigator.onLine === false ? '本周围度已保存在本地，待联网同步' : '本周围度已保存在本地，待同步');
      showToast(saveMsg);
    });

    document.getElementById('btnResetLocal').addEventListener('click', () => {
      if (cfg.token && isDirty && !confirm('清除缓存会丢弃本机尚未同步的修改，确定继续吗？')) return;
      localStorage.removeItem(localKey('timer'));
      localStorage.removeItem(localKey('draft'));
      restoreDeviceState();
      clearSyncCache();
      renderAll(); closeSheet('settingsModal'); showToast('已重置本地缓存');
      if (cfg.token) syncWithGitHub();
    });
  }

  function addExpense(amount, label, cat, photoPath = null, kcal = null) {
    const expId = `e-${newId()}`;
    const dStr = todayStr();
    const tStr = nowTimeStr();
    state.finance.expenses.push({
      id: expId, date: dStr, time: tStr,
      amount: Number(amount.toFixed(2)), label, cat,
      ...(photoPath ? { photoPath } : {}),
      ...(kcal ? { kcal } : {})
    });
    const isZeroMeal = amount === 0 && cat === '餐饮';
    if (cat === '餐饮' && photoPath) {
      state.fitness.mealPhotos = state.fitness.mealPhotos || [];
      state.fitness.mealPhotos.push({
        id: `mp-${newId()}`,
        expenseId: expId,
        date: dStr,
        time: tStr,
        photoPath,
        note: isZeroMeal ? `${label} (自备 ¥0)` : `${label} (¥${amount.toFixed(2)})`
      });
    }
    saveLocalState();
    renderWallet();
    renderFitness();
    haptic(12);
    if (isZeroMeal) {
      showToast(photoPath ? `已打卡自备餐并上传照片：${label}` : `已打卡自备餐：${label}（¥0）`);
    } else {
      showToast(photoPath ? `已记账并打卡：${label} -¥${amount.toFixed(2)}` : `已记账：${label} -¥${amount.toFixed(2)}`);
    }
  }

  function syncTopbarHeight() {
    const topbar = document.querySelector('.topbar');
    if (topbar) {
      document.documentElement.style.setProperty('--topbar-h', `${topbar.offsetHeight}px`);
    }
  }

  // ========== 启动 ==========
  function init() {
    applyTheme(themeMode, false);
    syncTopbarHeight();
    window.addEventListener('resize', syncTopbarHeight);
    if (!cfg.token || remoteSha) rolloverDayIfNeeded(Boolean(cfg.token));
    bindEvents();
    bindFocusAndReport();
    restoreDeviceState();
    renderAll();
    const initHash = window.location.hash.replace('#', '');
    if (['today', 'wallet', 'fitness', 'inbox'].includes(initHash)) {
      switchTab(initHash, { restoreScroll: false, pushHash: false });
    } else {
      document.querySelectorAll('.tab-panel').forEach((p) => {
        p.setAttribute('aria-hidden', p.id === 'tab-today' ? 'false' : 'true');
      });
    }
    let lastDate = todayStr();
    let lastLogicalDate = logicalTodayStr();
    const refreshClock = () => {
      const rolled = rolloverDayIfNeeded(true);
      const curDate = todayStr();
      const curLogical = logicalTodayStr();
      if (rolled || lastDate !== curDate || lastLogicalDate !== curLogical) {
        lastDate = curDate;
        lastLogicalDate = curLogical;
        renderAll();
      } else {
        renderHeader();
        renderNowCard();
      }
    };
    setInterval(refreshClock, 30000);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) {
        refreshClock();
        renderFocus();
        refreshRemote();
      }
    });
    if ('serviceWorker' in navigator) {
      let swReloading = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (swReloading) return;
        swReloading = true;
        window.location.reload();
      });
      navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
        .then((reg) => reg.update().catch(() => {}))
        .catch(() => {});
    }
    window.addEventListener('focus', () => refreshRemote());
    window.addEventListener('online', () => refreshRemote(true));
    setInterval(refreshRemote, 60000);
    if (cfg.token) {
      updateSyncUI(isDirty ? 'dirty' : '', isDirty ? '待同步' : '等待同步');
      refreshRemote(true);
    } else updateSyncUI('', '演示模式');
  }

  init();
})();
