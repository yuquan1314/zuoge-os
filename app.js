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
    state.version = 4;
    state.updatedAt = new Date().toISOString();
    state.updatedBy = 'Zuoge-OS-PWA';
    localStorage.setItem(DATA_KEY, JSON.stringify(state));
    if (markDirty) {
      revision++;
      isDirty = true;
      localStorage.setItem(DIRTY_KEY, '1');
      updateSyncUI('dirty', cfg.token ? '待同步' : '本地');
      schedulePush();
    }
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
    localStorage.setItem(BASE_KEY, JSON.stringify({ sha, state: snapshot }));
    localStorage.setItem(SHA_KEY, sha);
    remoteSha = sha;
    remoteBase = snapshot;
  }

  function sameValue(a, b) {
    if (a === b) return true;
    if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
    if (Array.isArray(a) !== Array.isArray(b)) return false;
    const keys = Object.keys(a);
    return keys.length === Object.keys(b).length &&
      keys.every(key => Object.hasOwn(b, key) && sameValue(a[key], b[key]));
  }

  function mergeStates(base, remote, local, preferRemote) {
    let hasConflict = false;
    const metadata = new Set(['version', 'updatedAt', 'updatedBy']);
    const dateLists = new Set(['weights', 'measurements', 'history']);
    const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);

    function mergeValue(before, theirs, ours, field = '') {
      if (sameValue(ours, before)) return theirs;
      if (sameValue(theirs, before) || sameValue(theirs, ours)) return ours;
      if (field === 'redlines' && theirs?.date && ours?.date && theirs.date !== ours.date) {
        return theirs.date > ours.date ? theirs : ours;
      }
      if (Array.isArray(theirs) && Array.isArray(ours) && (before === undefined || Array.isArray(before))) {
        const key = dateLists.has(field) ? 'date' : 'id';
        const lists = [before || [], theirs, ours];
        if (lists.every(list => list.every(item => typeof item?.[key] === 'string') &&
            new Set(list.map(item => item[key])).size === list.length)) {
          const [oldById, remoteById, localById] = lists.map(list => new Map(list.map(item => [item[key], item])));
          const ids = new Set([...remoteById.keys(), ...localById.keys()]);
          const entries = [];
          for (const id of ids) {
            // 删除和编辑撞在同一条记录上时保留删除，避免从旧快照恢复已删记录。
            if (oldById.has(id) && (!remoteById.has(id) || !localById.has(id))) continue;
            entries.push(mergeValue(oldById.get(id), remoteById.get(id), localById.get(id), 'record'));
          }
          return entries;
        }
      }
      if (isObject(theirs) && isObject(ours) && (before === undefined || isObject(before))) {
        const keys = new Set([...Object.keys(theirs), ...Object.keys(ours)]);
        const entries = [];
        for (const key of keys) {
          const value = !field && metadata.has(key) ? ours[key]
            : mergeValue(before?.[key], theirs[key], ours[key], key);
          if (value !== undefined) entries.push([key, value]);
        }
        return Object.fromEntries(entries);
      }
      hasConflict = true;
      return preferRemote ? theirs : ours;
    }

    const merged = mergeValue(base, remote, local);
    const archivedWorkoutIds = new Set(merged.fitness.pastWorkouts.map(item => item.id));
    merged.fitness.workouts = merged.fitness.workouts.filter(item => !archivedWorkoutIds.has(item.id));
    const archivedExpenseIds = new Set(Object.values(merged.finance.monthlyArchive).flat().map(item => item.id));
    merged.finance.expenses = merged.finance.expenses.filter(item => !archivedExpenseIds.has(item.id));
    return { merged, hasConflict };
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
      // 每次保存先拉取，再用该版本的 SHA 写入。若下载和上传之间发生更新，重新合并一次。
      for (let attempt = 0; attempt < 2; attempt++) {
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
          const reviewed = resolution?.sha === sha && resolution.revision === revision;
          const { merged, hasConflict } = mergeStates(before, remote, state, reviewed && resolution.choice === 'remote');
          if (hasConflict && !reviewed) {
            updateSyncUI('error', '同步有冲突');
            if (!silent) {
              pendingSyncConflict = { sha, revision };
              conflictDialog.returnValue = '';
              conflictDialog.showModal();
            }
            return;
          }
          state = merged;
          localStorage.setItem(DATA_KEY, JSON.stringify(state));
          renderAll();
        } else if (!isDirty && (sha !== remoteSha || !remoteBase)) {
          state = structuredClone(remote);
          localStorage.setItem(DATA_KEY, JSON.stringify(state));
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
            if (attempt === 0 && (upload.status === 409 || upload.status === 422)) continue;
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
    const fin = state.finance;
    return [...(fin.monthlyArchive[monthKey(date)] || []), ...fin.expenses].filter(e => e.date === date);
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

  function renderTasks() {
    const list = getTodayActiveTasks();
    const upcoming = getUpcomingTasks();
    const {doneTasks, totalTasks, pct} = calcTodayProgress();
    el('taskProgress').textContent = `${doneTasks}/${totalTasks}`;
    el('taskBar').style.width = `${pct}%`;

    const rowsHtml = list.map((t) => `
      <div class="task-item ${t.done ? 'done' : ''}" data-id="${esc(t.id)}">
        <div class="check-box">${t.done ? ICO.check : ''}</div>
        <div class="task-text">${esc(t.title)}</div>
        ${t.tag ? `<span class="task-tag">${esc(t.tag)}</span>` : ''}
        <button type="button" class="row-icon-btn" data-edit="${esc(t.id)}" title="编辑" aria-label="编辑">${ICO.edit}</button>
        <button type="button" class="row-icon-btn" data-del="${esc(t.id)}" title="删除" aria-label="删除">${ICO.x}</button>
      </div>
    `).join('') || '<div class="muted small empty-row">今日任务已清空，点右上角添加</div>';
    const upcomingHint = upcoming.length
      ? `<details class="future-list"><summary>已安排 ${upcoming.length} 项 · 凌晨 04:00 切日</summary>${upcoming.sort((a,b) => a.date.localeCompare(b.date)).map(t => `
        <div class="future-row"><span>${esc(t.date.slice(5))} · ${esc(t.title)}</span>
          <button class="row-icon-btn" type="button" aria-label="编辑计划" data-edit="${esc(t.id)}">${ICO.edit}</button>
          <button class="row-icon-btn" type="button" aria-label="删除计划" data-del="${esc(t.id)}">${ICO.x}</button></div>`).join('')}</details>`
      : '';
    document.getElementById('taskList').innerHTML = rowsHtml + upcomingHint;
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
      document.getElementById('expenseList').innerHTML = allMonthExp.slice().reverse().slice(0, allEntries ? count : 3).map((e) => `
        <div class="exp-item">
          <div class="exp-left">
            ${e.photoPath ? `<img class="exp-thumb" data-photo-path="${esc(e.photoPath)}" data-viewphoto="${esc(e.photoPath)}" data-viewcap="${esc(`${e.date} ${e.time || ''} · ${e.label} (¥${Number(e.amount).toFixed(2)})`)}" alt="照片" />` : ''}
            <div class="exp-info"><strong>${esc(e.label)}</strong><div class="muted small mono">${esc(e.date)} ${esc(e.time || '')} · ${esc(e.cat || '餐饮')}</div></div>
          </div>
          <span class="exp-amt mono">-¥${Number(e.amount).toFixed(2)}</span>
        </div>
      `).join('') || '<div class="muted small empty-row">本月暂无支出</div>';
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
        return `
          <div class="exp-item">
            <div class="exp-left">
              ${row.photoPath ? `<img class="exp-thumb" data-photo-path="${esc(row.photoPath)}" data-viewphoto="${esc(row.photoPath)}" data-viewcap="${esc(`${row.date} ${row.time || ''} · ${row.label} (¥${Number(row.amount).toFixed(2)})`)}" alt="照片" />` : ''}
              <div class="exp-info"><strong>${esc(row.label)}</strong><div class="muted small mono">${esc(row.date)} ${esc(row.time || '')} · ${esc(row.cat || '餐饮')}</div></div>
            </div>
            <div class="exp-right">
              <span class="exp-amt mono">-¥${Number(row.amount).toFixed(2)}</span>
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
    renderWeightChart(weights);

    // 14 天吃动日历
    renderCalendar14();

    // 今日饮食联动 + 热量估算条 + 餐盘照
    const today = todayStr();
    const todayMeals = expensesOn(today).filter(e => e.cat === '餐饮');
    const calTarget = Math.max(1000, Number(fit.dailyCalorieTarget || 1750));
    const totalKcal = todayMeals.reduce((sum, m) => sum + Number(m.kcal || 0), 0);
    const hasKcal = todayMeals.some((m) => Number(m.kcal || 0) > 0);
    document.getElementById('todayCalorieText').textContent = hasKcal
      ? `约 ${totalKcal} / ${calTarget} kcal`
      : `待 AI 估算 / ${calTarget} kcal`;
    const calBar = document.getElementById('todayCalorieBar');
    calBar.style.width = `${Math.min(100, Math.round((totalKcal / calTarget) * 100))}%`;
    calBar.className = `progress-fill ${totalKcal > calTarget ? 'fill-danger' : 'fill-positive'}`;

    const mealsEl = document.getElementById('todayMealsList');
    mealsEl.innerHTML = todayMeals.map((m) => `
      <div class="meal-row">
        <div class="meal-row-left">
          ${m.photoPath ? `<img class="exp-thumb" data-photo-path="${esc(m.photoPath)}" data-viewphoto="${esc(m.photoPath)}" data-viewcap="${esc(`${m.date} ${m.time || ''} · ${m.label} (¥${Number(m.amount).toFixed(2)})`)}" alt="餐盘照" />` : ''}
          <span class="meal-row-text"><span class="muted mono">${esc(m.time || '')}</span> ${esc(m.label)}</span>
        </div>
        <div class="meal-row-right mono">
          <strong>¥${Number(m.amount).toFixed(2)}</strong>
          ${m.kcal ? `<span class="meal-kcal">~${Number(m.kcal)} kcal</span>` : ''}
        </div>
      </div>
    `).join('') || '<div class="muted small empty-row">今日尚无餐饮记账，点右上角记一餐</div>';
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
    const list = (state.fitness?.measurements || []).slice().sort((a, b) => a.date.localeCompare(b.date));
    const el = document.getElementById('measureSummary');
    const remindPill = document.getElementById('measureRemindPill');
    if (!list.length) {
      remindPill?.classList.add('hidden');
      el.innerHTML = '<div class="muted small">尚未录入身体围度，软皮尺到货后点右上角录入，之后每 7 天提醒更新一次。</div>';
      return;
    }
    const latest = list[list.length - 1];
    const prev = list.length >= 2 ? list[list.length - 2] : null;
    const daysSince = Math.max(0, diffDays(todayStr(), latest.date));
    const leftDays = Math.max(0, 7 - daysSince);
    remindPill?.classList.toggle('hidden', daysSince < 7);
    const fields = [
      ['chest', '胸围', 'cm'], ['belly', '腹围', 'cm'], ['shoulder', '肩宽', 'cm'],
      ['topLen', '衣长', 'cm'], ['waist', '裤腰', 'cm'], ['hip', '臀围', 'cm'],
      ['thigh', '大腿', 'cm'], ['pantsLen', '裤长', 'cm'], ['foot', '脚长', 'mm']
    ];
    const pills = fields.filter(([k]) => latest[k]).map(([k, name, unit]) => {
      let delta = '';
      if (prev && prev[k] && !['foot', 'topLen', 'pantsLen'].includes(k)) {
        const diff = Number(latest[k]) - Number(prev[k]);
        if (Math.abs(diff) >= 0.1) delta = `<span class="${diff < 0 ? 'm-delta-good' : 'm-delta-bad'} mono">${diff > 0 ? '+' : ''}${diff.toFixed(1)}</span>`;
      }
      return `<span class="m-pill">${name} <strong class="mono">${latest[k]}</strong>${unit}${delta}</span>`;
    }).join('');
    const cycleNote = leftDays === 0 ? ' · 已满 7 天，可更新本周围度' : ` · 距下次测量还有 ${leftDays} 天`;
    el.innerHTML = `<div class="muted small mono">最近测量：${esc(latest.date)}（共 ${list.length} 期${cycleNote}）</div><div class="measure-tags">${pills}</div>`;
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
    renderPrivateRemindDot();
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

  function openTaskEditor(task, note) {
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
    el('taskDate').value = task?.date || logicalTodayStr();
    el('taskDate').min = task?.date && task.date < logicalTodayStr() ? task.date : logicalTodayStr();
    markTaskDate();
    openSheet('sheetTask');
    if (!task && !note) el('inputNewTask').focus();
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
    el('btnFocus').onclick = el('quickFocus').onclick = () => {
      if (!focus) {
        const tasks = getTodayActiveTasks().filter(t => !t.done);
        el('focusTask').replaceChildren(...tasks.map(t => new Option(t.title, t.id)), new Option('自由专注', ''));
        el('focusDone').checked = false;
      }
      renderFocus();
      openSheet('sheetFocus');
    };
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

  function renderAll() {
    renderHeader();
    renderFocus();
    renderNowCard();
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

    // 今日：作息展开、今日结算、任务、红线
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

    el('btnOpenTaskSheet').onclick = () => openTaskEditor();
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

    el('taskList').addEventListener('click', (e) => {
      const editId = e.target.closest('[data-edit]')?.dataset.edit;
      if (editId) return openTaskEditor(state.tasks.find(t => t.id === editId));
      const delId = e.target.closest('[data-del]')?.dataset.del;
      if (delId) {
        const idx = state.tasks.findIndex((t) => t.id === delId);
        if (idx >= 0) {
          const removed = state.tasks.splice(idx, 1)[0];
          saveLocalState();
          renderTasks();
          showToast('已删除任务', () => {
            state.tasks.splice(Math.min(idx, state.tasks.length), 0, removed);
            saveLocalState();
            renderTasks();
            showToast('已恢复任务');
          });
        }
        return;
      }
      const row = e.target.closest('.task-item');
      if (!row) return;
      const t = state.tasks.find((x) => x.id === row.dataset.id);
      if (t) { setTaskDone(t, !t.done); haptic(10); saveLocalState(); renderTasks(); }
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

    const selectMeal = (name) => {
      const meals = el('mealChoices');
      meals.dataset.meal = name;
      el('expLabel').placeholder = el('expCat').value === '餐饮' && !editingExpId ? `备注选填，留空记为「${name}」` : '备注选填，留空使用分类名';
      meals.classList.toggle('hidden', Boolean(editingExpId) || el('expCat').value !== '餐饮');
      meals.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.textContent === name));
    };
    el('mealChoices').onclick = e => { if (e.target.matches('button')) selectMeal(e.target.textContent); };
    el('expCat').onchange = () => selectMeal(el('mealChoices').dataset.meal);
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
      const amt = parseFloat(document.getElementById('expAmount').value);
      const cat = el('expCat').value;
      const note = el('expLabel').value.trim();
      const meal = el('mealChoices').dataset.meal;
      const autoMeal = cat === '餐饮' && !editingExpId;
      const label = note || (autoMeal ? meal : cat);
      if (!amt || amt <= 0) return;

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
              const mpNote = `${label} (¥${amt.toFixed(2)})`;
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
      const amt = parseFloat(document.getElementById('incAmount').value);
      const label = document.getElementById('incLabel').value.trim();
      const target = document.getElementById('incTarget').value;
      if (!amt || amt <= 0 || !label) return;
      state.finance.incomes.push({ id: `inc-${newId()}`, date: todayStr(), time: nowTimeStr(), amount: Number(amt.toFixed(2)), label, target });
      if (target === 'pool') state.finance.savingsPool = Number((Number(state.finance.savingsPool || 0) + amt).toFixed(2));
      else state.finance.weeklyBudget = Number((Number(state.finance.weeklyBudget || 0) + amt).toFixed(2));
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
      state.finance.weeklyBudget = parseFloat(document.getElementById('cfgWeekBudget').value) || 0;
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
      const spent = (fin.expenses || []).reduce((s, e) => s + Number(e.amount || 0), 0);
      const curRemain = Number((Number(fin.weeklyBudget || 0) - spent).toFixed(2));
      const raw = prompt(`当前显示剩余 ¥${curRemain.toFixed(2)}。\n请输入你现在现实兜里（银行卡+微信+支付宝）实际总余额 (¥)：`, curRemain.toFixed(2));
      if (raw === null) return;
      const realBal = parseFloat(raw);
      if (Number.isNaN(realBal) || realBal < 0) { showToast('请输入有效金额'); return; }
      const diff = Number((realBal - curRemain).toFixed(2));
      if (Math.abs(diff) < 0.01) { showToast('余额已对齐，无需调整'); return; }
      if (diff > 0) {
        fin.incomes.push({ id: `inc-${newId()}`, date: todayStr(), time: nowTimeStr(), amount: diff, label: '余额校准（转回/余钱）', target: 'budget' });
        fin.weeklyBudget = Number((Number(fin.weeklyBudget || 0) + diff).toFixed(2));
      } else {
        fin.expenses.push({ id: `e-${newId()}`, date: todayStr(), time: nowTimeStr(), amount: Math.abs(diff), label: '余额校准（漏记差额）', cat: '代付/垫付' });
      }
      saveLocalState();
      renderWallet();
      showToast(`余额已校准为 ¥${realBal.toFixed(2)}`);
    });

    document.getElementById('btnNewWeek').addEventListener('click', () => {
      const fin = state.finance;
      const spent = (fin.expenses || []).reduce((s, e) => s + Number(e.amount || 0), 0);
      const remain = Number((Number(fin.weeklyBudget || 0) - spent).toFixed(2));
      const activeSubMonthly = (fin.subscriptions || []).filter((s) => s.active).reduce((a, b) => a + Number(b.monthlyCny || 0), 0);
      const weeklySubReserve = Number((activeSubMonthly / 4).toFixed(2));
      const nextIncome = Number(fin.weeklyIncome || 368);
      const nextBudget = Number((nextIncome - weeklySubReserve).toFixed(2));
      if (!confirm(`开启新一周结算确认：\n1. 上周剩余 ¥${remain.toFixed(2)} ${remain > 0 ? '自动存入心愿基金池' : ''}\n2. 流水归档至本月，运动打卡重置\n3. 新一周按 ¥${nextIncome} - 订阅预留 ¥${weeklySubReserve} = ¥${nextBudget} 开启`)) return;

      (fin.expenses || []).forEach((e) => {
        const mk = monthKey(e.date);
        fin.monthlyArchive[mk] = fin.monthlyArchive[mk] || [];
        fin.monthlyArchive[mk].push(e);
      });
      if (remain > 0) fin.savingsPool = Number((Number(fin.savingsPool || 0) + remain).toFixed(2));
      fin.expenses = [];
      fin.incomes = [];
      fin.weekStart = todayStr();
      fin.weeklyBudget = nextBudget;
      fin.note = `新一周（${todayStr()}起）已扣订阅预留 ¥${weeklySubReserve}，净预算 ¥${nextBudget}；上周结余已入心愿基金池。`;
      state.fitness.pastWorkouts.push(...state.fitness.workouts);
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
          state.finance.savingsPool = Math.max(0, Number((Number(state.finance.savingsPool || 0) - Number(w.price)).toFixed(2)));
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
          if (rec.target === 'pool') state.finance.savingsPool = Number((Number(state.finance.savingsPool || 0) - Number(rec.amount || 0)).toFixed(2));
          else state.finance.weeklyBudget = Number((Number(state.finance.weeklyBudget || 0) - Number(rec.amount || 0)).toFixed(2));
          saveLocalState();
          renderWallet();
          showToast('已移除入账记录', () => {
            state.finance.incomes.splice(Math.min(idx, state.finance.incomes.length), 0, rec);
            if (rec.target === 'pool') state.finance.savingsPool = Number((Number(state.finance.savingsPool || 0) + Number(rec.amount || 0)).toFixed(2));
            else state.finance.weeklyBudget = Number((Number(state.finance.weeklyBudget || 0) + Number(rec.amount || 0)).toFixed(2));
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

    // 减脂：体重抽屉、餐盘拍照上传、运动打卡抽屉、围度抽屉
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

    document.getElementById('btnOpenMeasureSheet').addEventListener('click', () => openSheet('sheetMeasure'));
    document.getElementById('formAddMeasure').addEventListener('submit', (e) => {
      e.preventDefault();
      const rec = {
        date: todayStr(),
        chest: parseFloat(document.getElementById('mChest').value) || null,
        belly: parseFloat(document.getElementById('mBelly').value) || null,
        shoulder: parseFloat(document.getElementById('mShoulder').value) || null,
        topLen: parseFloat(document.getElementById('mTopLen').value) || null,
        waist: parseFloat(document.getElementById('mWaist').value) || null,
        hip: parseFloat(document.getElementById('mHip').value) || null,
        thigh: parseFloat(document.getElementById('mThigh').value) || null,
        pantsLen: parseFloat(document.getElementById('mPantsLen').value) || null,
        foot: parseFloat(document.getElementById('mFoot').value) || null
      };
      if (Object.values(rec).filter((v) => typeof v === 'number').length === 0) { showToast('请至少填写一项数字'); return; }
      const idx = state.fitness.measurements.findIndex((m) => m.date === rec.date);
      if (idx >= 0) state.fitness.measurements[idx] = { ...state.fitness.measurements[idx], ...rec };
      else state.fitness.measurements.push(rec);
      closeSheet('sheetMeasure');
      saveLocalState();
      renderMeasurements();
      showToast('身体围度已保存并同步');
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
    el('syncConflictDialog').addEventListener('close', e => {
      const choice = e.currentTarget.returnValue;
      const conflict = pendingSyncConflict;
      pendingSyncConflict = null;
      if (conflict && (choice === 'local' || choice === 'remote')) {
        syncWithGitHub({ resolution: { ...conflict, choice } });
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
    if (cat === '餐饮' && photoPath) {
      state.fitness.mealPhotos = state.fitness.mealPhotos || [];
      state.fitness.mealPhotos.push({
        id: `mp-${newId()}`,
        expenseId: expId,
        date: dStr,
        time: tStr,
        photoPath,
        note: `${label} (¥${amount.toFixed(2)})`
      });
    }
    saveLocalState();
    renderWallet();
    renderFitness();
    haptic(12);
    showToast(photoPath ? `已记账并打卡：${label} -¥${amount.toFixed(2)}` : `已记账：${label} -¥${amount.toFixed(2)}`);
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
    const refreshClock = () => {
      if (rolloverDayIfNeeded(true) || lastDate !== todayStr()) {
        lastDate = todayStr();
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
