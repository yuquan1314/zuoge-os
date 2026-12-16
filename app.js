(() => {
  'use strict';

  const CFG_KEY = 'zuoge_os_cfg_v1';
  const DATA_KEY = 'zuoge_os_data_v1';
  const SHA_KEY = 'zuoge_os_sha_v1';
  const DIRTY_KEY = 'zuoge_os_dirty_v1';

  // 公开仓绝不含个人隐私数据，仅作未连接 Token 时的占位演示
  const DEMO_STATE = {
    version: 3,
    updatedAt: new Date().toISOString(),
    updatedBy: 'Demo',
    user: { nickname: '演示用户', heightCm: 170, startWeightKg: 80.0, targetWeightKg: 65.0 },
    aiMessage: {
      date: todayStr(),
      author: 'AI 管家',
      text: '点右上角 ⚙️ 填入你的 GitHub Fine-grained Token，即可直连独立私有数据仓 zuoge-os-data/state.json 实现跨 Agent 双向同步！'
    },
    streak: { currentDays: 1, bestDays: 1, lastCheckDate: '', history: [] },
    schedule: [
      { id: 's1', start: '08:30', end: '12:00', title: '上午专注工作块', location: '实验室', rule: '专注主线任务，不开游戏', tag: 'focus' },
      { id: 's2', start: '12:00', end: '13:30', title: '食堂午饭 + 午休', location: '食堂', rule: '一荤两素半份饭', tag: 'meal' },
      { id: 's3', start: '13:30', end: '17:30', title: '下午专注工作块', location: '实验室', rule: '跑通代码后做 3 分钟原理复盘', tag: 'focus' },
      { id: 's4', start: '17:30', end: '19:30', title: '运动打卡 + 晚饭', location: '健身房', rule: '坡度 10-12 / 40 分钟', tag: 'fitness' },
      { id: 's5', start: '19:30', end: '21:00', title: '轻收尾复盘', location: '实验室', rule: '整理错题与明日计划', tag: 'focus' },
      { id: 's6', start: '21:00', end: '22:45', title: '收工娱乐时间', location: '自由', rule: '完成今日任务后安心放松', tag: 'play' },
      { id: 's7', start: '22:45', end: '23:30', title: '回寝室洗漱', location: '寝室', rule: '绕开夜宵摊', tag: 'routine' },
      { id: 's8', start: '23:30', end: '08:30', title: '关灯睡眠', location: '寝室', rule: '沾床禁刷短视频', tag: 'sleep' }
    ],
    deadlines: [{ id: 'd1', title: '演示死线任务', date: todayStr(), priority: 'P0' }],
    tasks: [{ id: 't1', title: '点击右上角 ⚙️ 连接你的私有数据仓', tag: '配置', done: false, archived: false, date: todayStr() }],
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
      savingsPool: 0,
      note: '配置 Token 后将加载你在私有仓中的真实预算、固定订阅与账单。',
      subscriptions: [{ id: 'sub-demo', name: '演示订阅项', monthlyCny: 15, active: true, note: '示例' }],
      debts: [],
      incomes: [],
      expenses: [],
      monthlyArchive: {}
    },
    fitness: {
      weeklyClimbTarget: 3,
      weekStart: todayStr(),
      workouts: [],
      climbs: [],
      weights: [{ date: todayStr(), kg: 80.0 }],
      measurements: [],
      rules: [
        '永不连续两天摆烂：破戒 1 次不算失败，下一顿立刻回归正常饮食。',
        '下班/离开实验室直接去运动，不先回寝室沾床。'
      ]
    },
    pinnedMemos: [{ id: 'pm-demo', title: '置顶长期备忘示例：重要提醒永远钉在顶部不被刷下去', done: false, createdAt: todayStr() }],
    inbox: []
  };

  let cfg = loadCfg();
  let state = normalizeState(loadLocalState() || structuredClone(DEMO_STATE));
  let remoteSha = localStorage.getItem(SHA_KEY) || '';
  let isDirty = localStorage.getItem(DIRTY_KEY) === '1';
  let pushTimer = null;
  let toastTimer = null;

  let walletScope = 'week'; // week | month
  let inboxFilter = 'active'; // active | archived
  let selectedWorkoutType = '健身房爬坡';
  let debtExpanded = false;

  // ========== 工具函数 ==========
  // 自然日（用于记账流水时间戳与死线日期）
  function todayStr() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  // 逻辑作息日：以凌晨 04:00 作为日界线（00:00–03:59 睡前点红线/结算仍算当天，不错算到明天）
  function logicalTodayStr() {
    const d = new Date(Date.now() - 4 * 3600 * 1000);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function monthKey(dateStr) {
    return (dateStr || todayStr()).slice(0, 7);
  }

  function nowTimeStr() {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }

  function toMinutes(hhmm) {
    const [h, m] = (hhmm || '00:00').split(':').map(Number);
    return h * 60 + m;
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

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // 向下兼容 V1/V2 数据结构
  function normalizeState(raw) {
    const s = raw || structuredClone(DEMO_STATE);
    s.streak = s.streak || { currentDays: 0, bestDays: 0, lastCheckDate: '', history: [] };
    s.tasks = (s.tasks || []).map((t) => ({ archived: false, ...t }));
    s.finance = s.finance || { weekStart: todayStr(), weeklyIncome: 368, weeklyBudget: 245, dailyLimit: 33, savingsPool: 0, subscriptions: [], debts: [], incomes: [], expenses: [], monthlyArchive: {} };
    s.finance.savingsPool = Number(s.finance.savingsPool || 0);
    s.finance.subscriptions = s.finance.subscriptions || [];
    s.finance.incomes = s.finance.incomes || [];
    s.finance.expenses = s.finance.expenses || [];
    s.finance.monthlyArchive = s.finance.monthlyArchive || {};
    s.fitness = s.fitness || { weeklyClimbTarget: 3, weekStart: todayStr(), workouts: [], climbs: [], weights: [], measurements: [], rules: [] };
    if (!s.fitness.workouts) {
      s.fitness.workouts = (s.fitness.climbs || []).map((c) => ({
        id: c.id,
        date: c.date,
        time: c.time || '',
        type: '健身房爬坡',
        mins: 40,
        note: c.note || '健身房爬坡 40min'
      }));
    }
    s.fitness.measurements = s.fitness.measurements || [];
    s.pinnedMemos = s.pinnedMemos || [];
    s.inbox = (s.inbox || []).map((i) => ({ archived: false, ...i }));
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
    cfg = next;
    localStorage.setItem(CFG_KEY, JSON.stringify(cfg));
  }

  function loadLocalState() {
    try {
      const raw = localStorage.getItem(DATA_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function saveLocalState(markDirty = true) {
    state.version = 3;
    state.updatedAt = new Date().toISOString();
    state.updatedBy = 'Phone-PWA';
    localStorage.setItem(DATA_KEY, JSON.stringify(state));
    if (markDirty) {
      isDirty = true;
      localStorage.setItem(DIRTY_KEY, '1');
      updateSyncUI('dirty', cfg.token ? '待同步' : '本地');
      schedulePush();
    }
  }

  function showToast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), 2400);
  }

  function updateSyncUI(status, text) {
    const pill = document.getElementById('btnSync');
    pill.className = `sync-pill ${status}`;
    document.getElementById('syncText').textContent = text;
    document.getElementById('demoBanner').classList.toggle('hidden', Boolean(cfg.token));
    const mig = document.getElementById('migrateBanner');
    if (mig) mig.classList.toggle('hidden', !(Boolean(cfg.token) && cfg.repo === 'my-agent-hub'));
    checkTokenExpiry();
  }

  function checkTokenExpiry() {
    const banner = document.getElementById('tokenExpireBanner');
    if (!banner || !cfg.token || !cfg.tokenExpire) {
      if (banner) banner.classList.add('hidden');
      return;
    }
    const daysLeft = Math.ceil((new Date(cfg.tokenExpire + 'T00:00:00') - new Date(todayStr() + 'T00:00:00')) / 86400000);
    if (daysLeft <= 7) {
      document.getElementById('tokenExpireText').textContent =
        daysLeft <= 0 ? '⚠️ GitHub Token 已到期，点右侧更换新钥匙（数据零丢失）' : `🔑 GitHub Token 还有 ${daysLeft} 天到期，记得抽空续期`;
      banner.classList.remove('hidden');
    } else {
      banner.classList.add('hidden');
    }
  }

  // ========== GitHub 私有仓双向同步 ==========
  function apiUrl() {
    return `https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/contents/${cfg.path}`;
  }

  async function pullFromGitHub(silent = false) {
    if (!cfg.token) {
      updateSyncUI('', '演示模式');
      return false;
    }
    updateSyncUI('syncing', '拉取中...');
    try {
      const resp = await fetch(`${apiUrl()}?ref=main&_t=${Date.now()}`, {
        headers: {
          Authorization: `Bearer ${cfg.token}`,
          Accept: 'application/vnd.github+json'
        }
      });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const json = await resp.json();
      const remoteObj = normalizeState(JSON.parse(decodeBase64UTF8(json.content)));
      remoteSha = json.sha;
      localStorage.setItem(SHA_KEY, remoteSha);

      if (isDirty) {
        state = mergeStates(remoteObj, state);
        rolloverDayIfNeeded(false);
        localStorage.setItem(DATA_KEY, JSON.stringify(state));
        renderAll();
        await pushToGitHub('sync(phone): 合并离线打卡与记账');
      } else {
        state = remoteObj;
        const rolled = rolloverDayIfNeeded(false);
        localStorage.setItem(DATA_KEY, JSON.stringify(state));
        renderAll();
        if (rolled) {
          saveLocalState(true);
        } else {
          updateSyncUI('synced', '已同步');
        }
        if (!silent) showToast('✅ 已拉取最新私有数据仓');
      }
      return true;
    } catch (err) {
      updateSyncUI('error', '同步失败');
      if (!silent) showToast(`⚠️ 拉取失败：${err.message}`);
      return false;
    }
  }

  function mergeStates(remote, local) {
    const merged = normalizeState(structuredClone(remote));
    const dedup = (a, b, keyFn) => {
      const m = new Map();
      (a || []).forEach((x) => m.set(keyFn(x), x));
      (b || []).forEach((x) => m.set(keyFn(x), x));
      return Array.from(m.values());
    };
    merged.finance.expenses = dedup(remote.finance?.expenses, local.finance?.expenses, (e) => e.id);
    merged.finance.incomes = dedup(remote.finance?.incomes, local.finance?.incomes, (i) => i.id);
    merged.finance.subscriptions = dedup(remote.finance?.subscriptions, local.finance?.subscriptions, (s) => s.id);
    merged.finance.savingsPool = Math.max(Number(remote.finance?.savingsPool || 0), Number(local.finance?.savingsPool || 0));
    if (local.finance?.debts?.every((d) => d.paid)) merged.finance.debts = local.finance.debts;

    merged.fitness.weights = dedup(remote.fitness?.weights, local.fitness?.weights, (w) => w.date)
      .sort((a, b) => a.date.localeCompare(b.date));
    merged.fitness.workouts = dedup(remote.fitness?.workouts, local.fitness?.workouts, (w) => w.id);
    merged.fitness.measurements = dedup(remote.fitness?.measurements, local.fitness?.measurements, (m) => m.date)
      .sort((a, b) => a.date.localeCompare(b.date));
    // 合并 inbox 与 tasks 时，确保 archived 单向生效（任一边已归档则保持归档，绝不被旧缓存回滚）
    const dedupMonotonic = (a, b, keyFn) => {
      const m = new Map();
      (a || []).forEach((x) => m.set(keyFn(x), { ...x }));
      (b || []).forEach((x) => {
        const k = keyFn(x);
        const prev = m.get(k);
        if (prev) {
          m.set(k, {
            ...x,
            archived: Boolean(prev.archived || x.archived),
            done: prev.done !== undefined || x.done !== undefined ? Boolean(x.done) : undefined
          });
        } else {
          m.set(k, { ...x });
        }
      });
      return Array.from(m.values());
    };
    merged.pinnedMemos = dedup(remote.pinnedMemos, local.pinnedMemos, (p) => p.id);
    merged.inbox = dedupMonotonic(remote.inbox, local.inbox, (i) => i.id);
    merged.tasks = dedupMonotonic(remote.tasks, local.tasks, (t) => t.id);
    if ((local.streak?.currentDays || 0) >= (remote.streak?.currentDays || 0)) merged.streak = local.streak;
    if (local.redlines?.date === logicalTodayStr()) merged.redlines = local.redlines;
    return merged;
  }

  function schedulePush() {
    if (!cfg.token) return;
    clearTimeout(pushTimer);
    pushTimer = setTimeout(() => {
      pushToGitHub('sync(phone): 更新手机打卡/记账/任务');
    }, 1500);
  }

  async function pushToGitHub(commitMsg) {
    if (!cfg.token) return;
    updateSyncUI('syncing', '同步中...');
    try {
      const body = {
        message: commitMsg || 'sync(phone): update state.json',
        content: encodeBase64UTF8(JSON.stringify(state, null, 2) + '\n'),
        branch: 'main'
      };
      if (remoteSha) body.sha = remoteSha;

      const resp = await fetch(apiUrl(), {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${cfg.token}`,
          Accept: 'application/vnd.github+json',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(body)
      });

      if (resp.status === 409 || resp.status === 422) {
        showToast('🔄 检测到电脑 AI 更新，正在自动合并...');
        await pullFromGitHub(true);
        return;
      }
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const resJson = await resp.json();
      remoteSha = resJson.content?.sha || remoteSha;
      localStorage.setItem(SHA_KEY, remoteSha);
      isDirty = false;
      localStorage.setItem(DIRTY_KEY, '0');
      updateSyncUI('synced', '已同步');
      showToast('✅ 已同步至独立私有仓');
    } catch (err) {
      updateSyncUI('dirty', '离线待同步');
      showToast(`⚠️ 暂存本地（${err.message}），有网后点同步`);
    }
  }

  // 自动跨日维护（以凌晨 04:00 为日界线）：自动归档前一日已完成任务 + 重置红线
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
      if (t.done && !t.archived && t.date && t.date < lToday) {
        t.archived = true;
        changed = true;
      }
    });

    if (changed && autoSave) saveLocalState(true);
    return changed;
  }

  // ========== 清爽完成度计算（无中二段位） ==========
  function calcTodayProgress() {
    const activeTasks = (state.tasks || []).filter((t) => !t.archived);
    const doneTasks = activeTasks.filter((t) => t.done).length;
    const rItems = state.redlines?.items || [];
    const doneRedlines = rItems.filter((r) => r.done).length;

    const totalUnits = activeTasks.length + rItems.length;
    const doneUnits = doneTasks + doneRedlines;
    const pct = totalUnits ? Math.round((doneUnits / totalUnits) * 100) : 0;

    const today = todayStr();
    const todaySpent = (state.finance?.expenses || [])
      .filter((e) => e.date === today && e.cat !== '代付/垫付')
      .reduce((s, e) => s + Number(e.amount || 0), 0);
    const limit = Number(state.finance?.dailyLimit || 33);
    const budgetOk = todaySpent <= limit;

    let label = '稳步推进中';
    if (pct >= 100 && budgetOk) label = '✅ 今日全部达成';
    else if (pct >= 75) label = '状态很稳';
    else if (pct >= 40) label = '进行中';

    return { pct, label, doneTasks, totalTasks: activeTasks.length, doneRedlines, totalRedlines: rItems.length, budgetOk };
  }

  // ========== 渲染模块 ==========
  function renderHeader() {
    const d = new Date();
    const weeks = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    document.getElementById('headerDate').textContent =
      `${d.getMonth() + 1}月${d.getDate()}日 · ${weeks[d.getDay()]}`;
  }

  function findCurrentSlot() {
    const nowMin = toMinutes(nowTimeStr());
    const list = state.schedule || [];
    for (let i = 0; i < list.length; i++) {
      const s = toMinutes(list[i].start);
      const e = toMinutes(list[i].end);
      if (s <= e) {
        if (nowMin >= s && nowMin < e) return { idx: i, slot: list[i], isGap: false };
      } else {
        if (nowMin >= s || nowMin < e) return { idx: i, slot: list[i], isGap: false };
      }
    }
    let bestIdx = 0;
    let minDiff = Infinity;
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
    const card = document.getElementById('nowCard');
    card.className = 'card hero-card';
    if (!slot) return;

    card.classList.add(`tag-${slot.tag || 'focus'}`);
    document.getElementById('nowBadge').textContent = isGap
      ? `● 即将开始 · ${slot.start} – ${slot.end}`
      : `● ${slot.start} – ${slot.end}`;
    document.getElementById('nowTitle').textContent = slot.title;
    document.getElementById('nowLocation').textContent = slot.location ? `📍 ${slot.location}` : '';
    document.getElementById('nowRule').textContent = slot.rule || '';

    const next = list[(idx + 1) % list.length];
    document.getElementById('nextSlotText').textContent =
      next ? `下一时段：${next.start} ${next.title}` : '';

    document.getElementById('scheduleDrawer').innerHTML = list.map((s, i) => `
      <div class="slot-row ${i === idx ? 'current' : ''}">
        <div class="slot-time">${esc(s.start)}-${esc(s.end)}</div>
        <div>
          <div><strong>${esc(s.title)}</strong></div>
          <div class="muted">${esc(s.rule || '')}</div>
        </div>
      </div>
    `).join('');
  }

  function renderScoreCard() {
    const pr = calcTodayProgress();
    document.getElementById('todayScore').textContent = `${pr.pct}%`;
    document.getElementById('rankBadge').textContent = pr.label;
    document.getElementById('scoreBreakdown').textContent =
      `任务 ${pr.doneTasks}/${pr.totalTasks} · 红线 ${pr.doneRedlines}/${pr.totalRedlines} · ${pr.budgetOk ? '预算正常' : '预算超标'}`;
    const st = state.streak || { currentDays: 0, bestDays: 0, lastCheckDate: '' };
    document.getElementById('streakDays').textContent = st.currentDays || 0;
    document.getElementById('streakBest').textContent = st.bestDays || 0;
    const btn = document.getElementById('btnCheckinDay');
    const checkedToday = st.lastCheckDate === logicalTodayStr();
    btn.textContent = checkedToday ? '✅ 今日已结算' : '今日结算';
    btn.disabled = checkedToday;
    btn.style.opacity = checkedToday ? '0.6' : '1';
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
      const target = new Date(dl.date + 'T00:00:00');
      const diff = Math.ceil((target - today) / 86400000);
      const label = diff < 0 ? '已过' : diff === 0 ? '今天！' : `剩 ${diff} 天`;
      const urgent = diff <= 3 && diff >= 0;
      return `
        <div class="dl-chip ${urgent ? 'urgent' : ''}">
          <div class="dl-days">${label}</div>
          <div class="dl-title">${esc(dl.title)}</div>
          <div class="dl-date">${esc(dl.date)}</div>
        </div>
      `;
    }).join('') || '<div class="muted small">暂无死线</div>';
  }

  function renderTasks() {
    const list = (state.tasks || []).filter((t) => !t.archived);
    const done = list.filter((t) => t.done).length;
    document.getElementById('taskProgress').textContent = `${done} / ${list.length}`;
    document.getElementById('taskBar').style.width = `${list.length ? Math.round((done / list.length) * 100) : 0}%`;

    document.getElementById('taskList').innerHTML = list.map((t) => `
      <div class="task-item ${t.done ? 'done' : ''}" data-id="${esc(t.id)}">
        <div class="check-box">${t.done ? '✓' : ''}</div>
        <div class="task-text">${esc(t.title)}</div>
        ${t.tag ? `<span class="task-tag">${esc(t.tag)}</span>` : ''}
        <button class="mini-icon" data-edit="${esc(t.id)}" title="编辑">✎</button>
        <button class="task-del" data-del="${esc(t.id)}" title="删除">✕</button>
      </div>
    `).join('') || '<div class="muted small">今日任务已清空，在下面添一条吧</div>';
    renderScoreCard();
  }

  function renderRedlines() {
    const items = state.redlines?.items || [];
    const done = items.filter((i) => i.done).length;
    document.getElementById('redlineCount').textContent = `${done} / ${items.length}`;
    document.getElementById('redlineGrid').innerHTML = items.map((it) => `
      <button class="redline-btn ${it.done ? 'done' : ''}" data-rid="${esc(it.id)}">
        <span>${it.done ? '✅' : '⬜'}</span>
        <span>${esc(it.label)}</span>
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
    // 今日红线只统计个人消费，帮同学「代付/垫付」不误触饮食红线
    const todaySpent = expenses
      .filter((e) => e.date === today && e.cat !== '代付/垫付')
      .reduce((s, e) => s + Number(e.amount || 0), 0);
    const weekRemain = Number(fin.weeklyBudget || 0) - weekSpent;
    const dailyLimit = Number(fin.dailyLimit || 33);
    const todayRemain = dailyLimit - todaySpent;

    document.getElementById('weekRemain').textContent = `¥${weekRemain.toFixed(2)}`;
    document.getElementById('dailyLimitVal').textContent = dailyLimit.toFixed(0);
    const todayEl = document.getElementById('todayRemain');
    todayEl.textContent = `¥${todayRemain.toFixed(2)}`;
    todayEl.classList.toggle('danger', todayRemain < 0);

    document.getElementById('todaySpent').textContent = `¥${todaySpent.toFixed(2)}`;
    document.getElementById('weekBudget').textContent = `¥${Number(fin.weeklyBudget || 0).toFixed(2)}`;
    document.getElementById('weekSpent').textContent = `¥${weekSpent.toFixed(2)}`;
    document.getElementById('savingsPoolVal').textContent = `¥${Number(fin.savingsPool || 0).toFixed(2)}`;
    document.getElementById('financeNote').textContent = fin.note || '';

    const pct = Math.min(100, Math.round((todaySpent / Math.max(1, dailyLimit)) * 100));
    const bar = document.getElementById('todaySpendBar');
    bar.style.width = `${pct}%`;
    bar.className = `progress-fill ${todaySpent > dailyLimit ? 'fill-danger' : ''}`;

    // 固定订阅台账
    const subs = fin.subscriptions || [];
    const activeSum = subs.filter((s) => s.active).reduce((a, b) => a + Number(b.monthlyCny || 0), 0);
    const totalSum = subs.reduce((a, b) => a + Number(b.monthlyCny || 0), 0);
    document.getElementById('subSummary').textContent =
      `实付 ¥${activeSum.toFixed(0)}/月（常态 ¥${totalSum.toFixed(0)}）`;
    document.getElementById('subList').innerHTML = subs.map((s) => `
      <div class="sub-row ${s.active ? '' : 'paused'}">
        <div style="flex:1;cursor:pointer;" data-subtoggle="${esc(s.id)}">
          <div><strong>${s.active ? '🟢' : '⏸️'} ${esc(s.name)}</strong></div>
          <div class="muted small">${esc(s.note || (s.active ? '每月固定扣除' : '过渡期/已暂停'))}</div>
        </div>
        <span class="sub-cost">¥${Number(s.monthlyCny).toFixed(0)}/月</span>
        <button class="mini-icon" data-subedit="${esc(s.id)}" title="改金额">✎</button>
        <button class="task-del" data-subdel="${esc(s.id)}" title="删除">✕</button>
      </div>
    `).join('') || '<div class="muted small">暂无固定订阅</div>';

    // 负债区（清零后默认折叠为极简绿条）
    const debts = fin.debts || [];
    const unpaid = debts.filter((d) => !d.paid).reduce((s, d) => s + Number(d.amount || 0), 0);
    const debtCard = document.getElementById('debtCard');
    debtCard.classList.toggle('all-paid', unpaid <= 0);
    document.getElementById('debtHeading').textContent = unpaid <= 0 ? '✅ 0 负债（点此看历史）' : '⚠️ 待清零负债';
    document.getElementById('debtTotal').textContent = unpaid <= 0 ? '¥0.00 无债 🎉' : `¥${unpaid.toFixed(2)}`;
    document.getElementById('btnClearAllDebts').classList.toggle('hidden', unpaid <= 0);
    document.getElementById('debtBody').classList.toggle('hidden', unpaid <= 0 && !debtExpanded);
    document.getElementById('debtList').innerHTML = debts.map((d) => `
      <div class="debt-row ${d.paid ? 'paid' : ''}" data-did="${esc(d.id)}">
        <span>${d.paid ? '✅' : '⬜'} ${esc(d.name)}</span>
        <strong>¥${Number(d.amount).toFixed(2)}</strong>
      </div>
    `).join('') || '<div class="muted small">无负债记录</div>';

    // 流水与月度统计
    const curMonth = monthKey(today);
    const archivedMonth = (fin.monthlyArchive?.[curMonth] || []);
    const allMonthExp = [...archivedMonth, ...expenses.filter((e) => monthKey(e.date) === curMonth)];
    const monthSummaryEl = document.getElementById('monthSummary');

    if (walletScope === 'month') {
      const mTotal = allMonthExp.reduce((s, e) => s + Number(e.amount || 0), 0);
      const byCat = {};
      allMonthExp.forEach((e) => {
        const c = e.cat || '餐饮';
        byCat[c] = (byCat[c] || 0) + Number(e.amount || 0);
      });
      const catText = Object.entries(byCat)
        .sort((a, b) => b[1] - a[1])
        .map(([k, v]) => `${k} ¥${v.toFixed(1)}`)
        .join(' · ') || '暂无';
      monthSummaryEl.innerHTML = `<strong>${curMonth} 累计支出：¥${mTotal.toFixed(2)}</strong>（共 ${allMonthExp.length} 笔）<br/>分类：${esc(catText)}`;
      monthSummaryEl.classList.remove('hidden');
    } else {
      monthSummaryEl.classList.add('hidden');
    }

    if (walletScope === 'month') {
      const displayList = allMonthExp.slice().reverse();
      document.getElementById('expenseList').innerHTML = displayList.map((e) => `
        <div class="exp-item">
          <div>
            <strong>${esc(e.label)}</strong>
            <div class="muted small">${esc(e.date)} ${esc(e.time || '')} · ${esc(e.cat || '餐饮')}</div>
          </div>
          <div>
            <span class="exp-amt">-¥${Number(e.amount).toFixed(2)}</span>
          </div>
        </div>
      `).join('') || '<div class="muted small">本月还没有支出记录</div>';
    } else {
      // 本周收支混排：同时展示绿色入账与橙色支出，均可撤销删除
      const combined = [
        ...expenses.map((e) => ({ ...e, _kind: 'exp', _sort: `${e.date} ${e.time || '00:00'}` })),
        ...incomes.map((i) => ({ ...i, _kind: 'inc', _sort: `${i.date} ${i.time || '00:00'}` }))
      ].sort((a, b) => b._sort.localeCompare(a._sort));

      document.getElementById('expenseList').innerHTML = combined.map((row) => {
        if (row._kind === 'inc') {
          const destText = row.target === 'pool' ? '入账→基金池' : '入账→可用余额';
          return `
            <div class="exp-item">
              <div>
                <strong>${esc(row.label)}</strong>
                <div class="muted small">${esc(row.date)} ${esc(row.time || '')} · ${destText}</div>
              </div>
              <div>
                <span class="inc-amt">+¥${Number(row.amount).toFixed(2)}</span>
                <button class="task-del" data-incdel="${esc(row.id)}" title="撤销该笔入账">✕</button>
              </div>
            </div>
          `;
        }
        return `
          <div class="exp-item">
            <div>
              <strong>${esc(row.label)}</strong>
              <div class="muted small">${esc(row.date)} ${esc(row.time || '')} · ${esc(row.cat || '餐饮')}</div>
            </div>
            <div>
              <span class="exp-amt">-¥${Number(row.amount).toFixed(2)}</span>
              <button class="task-del" data-expdel="${esc(row.id)}" title="删除">✕</button>
            </div>
          </div>
        `;
      }).join('') || '<div class="muted small">还没有收支流水，吃食堂后点上面快捷按钮 3 秒搞定</div>';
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

    document.getElementById('curWeight').textContent = cur.toFixed(1);
    document.getElementById('targetWeight').textContent = `${target.toFixed(1)} kg`;
    document.getElementById('remainWeight').textContent = `${remain.toFixed(1)} kg`;
    document.getElementById('weightBar').style.width = `${pct}%`;
    renderWeightChart(weights);

    // 本周运动打卡
    const workouts = fit.workouts || [];
    const targetC = Number(fit.weeklyClimbTarget || 3);
    document.getElementById('climbStatus').textContent =
      workouts.length >= targetC ? `${workouts.length} / ${targetC} 🏆 已达标` : `${workouts.length} / ${targetC}`;

    const shortType = (t) => ({ '健身房爬坡': '爬坡', '上肢核心力量': '力量', '跳绳': '跳绳', '快走': '快走' }[t] || String(t || '运动').slice(0, 3));
    const orbs = [];
    for (let i = 0; i < targetC; i++) {
      const done = i < workouts.length;
      const w = workouts[i];
      orbs.push(`
        <div class="climb-orb ${done ? 'done' : ''}">
          <div style="font-size:17px">${done ? '🔥' : i + 1}</div>
          <div>${done ? esc(shortType(w.type)) : '待打卡'}</div>
        </div>
      `);
    }
    document.getElementById('climbCircles').innerHTML = orbs.join('');
    document.getElementById('climbLog').innerHTML = workouts.slice().reverse().map((w) => `
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <span>✅ ${esc(w.date)} · <strong>${esc(w.type || '爬坡')}</strong> ${w.mins ? `${w.mins}min` : ''} ${w.note ? `(${esc(w.note)})` : ''}</span>
        <button class="task-del" data-wdel="${esc(w.id)}" title="删除">✕</button>
      </div>
    `).join('');

    // 9 项身体围度卡
    renderMeasurements();

    const rules = fit.rules || DEMO_STATE.fitness.rules;
    document.getElementById('fitnessRules').innerHTML = rules.map((r) => `<li>${esc(r)}</li>`).join('');
  }

  function renderMeasurements() {
    const list = (state.fitness?.measurements || []).slice().sort((a, b) => a.date.localeCompare(b.date));
    const el = document.getElementById('measureSummary');
    if (!list.length) {
      el.innerHTML = '<div class="muted small">尚未录入身体围度，软皮尺到货后点右上角展开录入，所有 AI 即可直接帮你网购挑尺码！</div>';
      return;
    }
    const latest = list[list.length - 1];
    const prev = list.length >= 2 ? list[list.length - 2] : null;
    const fields = [
      ['chest', '胸围', 'cm'], ['belly', '腹围', 'cm'], ['shoulder', '肩宽', 'cm'],
      ['topLen', '衣长', 'cm'], ['waist', '裤腰', 'cm'], ['hip', '臀围', 'cm'],
      ['thigh', '大腿', 'cm'], ['pantsLen', '裤长', 'cm'], ['foot', '脚长', 'mm']
    ];
    const pills = fields.filter(([k]) => latest[k]).map(([k, name, unit]) => {
      let deltaHtml = '';
      if (prev && prev[k] && k !== 'foot' && k !== 'topLen' && k !== 'pantsLen') {
        const diff = Number(latest[k]) - Number(prev[k]);
        if (Math.abs(diff) >= 0.1) {
          const cls = diff < 0 ? 'm-delta-good' : 'm-delta-bad';
          deltaHtml = `<span class="${cls}">${diff > 0 ? '+' : ''}${diff.toFixed(1)}</span>`;
        }
      }
      return `<span class="m-pill">${name} <strong>${latest[k]}</strong>${unit}${deltaHtml}</span>`;
    }).join('');
    el.innerHTML = `<div class="muted small">最近测量：${esc(latest.date)}（共 ${list.length} 期记录）</div><div class="measure-tags">${pills}</div>`;
  }

  function renderWeightChart(weights) {
    const wrap = document.getElementById('weightChartWrap');
    if (weights.length < 2) {
      wrap.innerHTML = '<div class="muted small" style="padding:10px;text-align:center;">记录 2 次以上体重后自动生成趋势曲线</div>';
      return;
    }
    const recent = weights.slice(-10);
    const W = 320, H = 110, padX = 24, padY = 20;
    const vals = recent.map((w) => Number(w.kg));
    const minV = Math.min(...vals) - 1;
    const maxV = Math.max(...vals) + 1;
    const range = Math.max(1, maxV - minV);

    const pts = recent.map((w, i) => {
      const x = padX + (i / (recent.length - 1)) * (W - padX * 2);
      const y = H - padY - ((Number(w.kg) - minV) / range) * (H - padY * 2);
      return { x, y, kg: Number(w.kg), date: w.date.slice(5) };
    });

    const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
    const dots = pts.map((p) => `
      <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4" fill="#10b981" stroke="#0a0e17" stroke-width="2" />
      <text x="${p.x.toFixed(1)}" y="${(p.y - 8).toFixed(1)}" fill="#e2e8f0" font-size="10" text-anchor="middle">${p.kg.toFixed(1)}</text>
      <text x="${p.x.toFixed(1)}" y="${H - 4}" fill="#94a3b8" font-size="9" text-anchor="middle">${p.date}</text>
    `).join('');

    wrap.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" width="100%" height="110" style="display:block;">
        <path d="${linePath}" fill="none" stroke="#38bdf8" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />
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
        <div class="check-box">${p.done ? '✓' : ''}</div>
        <div class="task-text">${esc(p.title)}</div>
        <button class="task-del" data-pdel="${esc(p.id)}" title="删除">✕</button>
      </div>
    `).join('') || '<div class="muted small">暂无置顶备忘，重要长期提醒可以钉在这里</div>';
  }

  function renderInbox() {
    renderPinnedMemos();
    const all = state.inbox || [];
    const activeItems = all.filter((i) => !i.archived);
    const archivedItems = all.filter((i) => i.archived);
    document.getElementById('inboxActiveCnt').textContent = activeItems.length;
    document.getElementById('inboxArchivedCnt').textContent = archivedItems.length;

    const list = (inboxFilter === 'archived' ? archivedItems : activeItems).slice().reverse();
    document.getElementById('inboxList').innerHTML = list.map((it) => `
      <div class="inbox-item">
        <div class="inbox-item-top">
          <span><span class="task-tag">${esc(it.tag || '备忘')}</span> ${esc(it.time || '')}</span>
          <span>
            <button class="mini-icon" data-incopy="${esc(it.id)}" title="复制">📋</button>
            <button class="mini-icon amber" data-inpin="${esc(it.id)}" title="置顶到长期备忘">📌</button>
            <button class="mini-icon green" data-inarch="${esc(it.id)}" title="${it.archived ? '移回待整理' : '标记已入日记归档'}">${it.archived ? '↩' : '✓'}</button>
            <button class="task-del" data-indel="${esc(it.id)}" title="删除">✕</button>
          </span>
        </div>
        <div class="inbox-text">${esc(it.text)}</div>
      </div>
    `).join('') || `<div class="muted small">${inboxFilter === 'archived' ? '还没有已入日记的归档碎碎念' : '待整理素材池很清爽，想到啥随时发进来'}</div>`;
  }

  function renderAll() {
    renderHeader();
    renderNowCard();
    renderScoreCard();
    renderAiMessage();
    renderDeadlines();
    renderTasks();
    renderRedlines();
    renderWallet();
    renderFitness();
    renderInbox();
  }

  // ========== 事件绑定 ==========
  function bindEvents() {
    // 底部导航
    document.querySelectorAll('.nav-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tab = btn.dataset.tab;
        document.querySelectorAll('.nav-item').forEach((b) => b.classList.toggle('active', b === btn));
        document.querySelectorAll('.tab-panel').forEach((p) => p.classList.toggle('active', p.id === `tab-${tab}`));
      });
    });

    // 展开/收起全天作息
    document.getElementById('btnToggleSchedule').addEventListener('click', (e) => {
      const hidden = document.getElementById('scheduleDrawer').classList.toggle('hidden');
      e.target.textContent = hidden ? '展开全天作息 ▾' : '收起全天作息 ▴';
    });

    // 今日结算连胜（按凌晨 04:00 逻辑日结算）
    document.getElementById('btnCheckinDay').addEventListener('click', () => {
      const pr = calcTodayProgress();
      const lToday = logicalTodayStr();
      state.streak = state.streak || { currentDays: 0, bestDays: 0, lastCheckDate: '', history: [] };
      if (state.streak.lastCheckDate === lToday) return;
      if (pr.pct < 50 && !confirm(`当前今日完成度 ${pr.pct}%，确定现在结算今日打卡吗？`)) return;
      state.streak.currentDays = (state.streak.currentDays || 0) + 1;
      state.streak.bestDays = Math.max(state.streak.bestDays || 0, state.streak.currentDays);
      state.streak.lastCheckDate = lToday;
      state.streak.history = state.streak.history || [];
      state.streak.history.push({ date: lToday, pct: pr.pct });
      saveLocalState();
      renderScoreCard();
      showToast(`🔥 结算成功！已连续守约 ${state.streak.currentDays} 天！`);
    });

    // 任务：勾选/编辑/删除/归档已完成
    document.getElementById('taskList').addEventListener('click', (e) => {
      const editId = e.target.dataset.edit;
      if (editId) {
        const t = (state.tasks || []).find((x) => x.id === editId);
        if (t) {
          const next = prompt('修改任务内容：', t.title);
          if (next && next.trim()) {
            t.title = next.trim();
            saveLocalState();
            renderTasks();
          }
        }
        return;
      }
      const delId = e.target.dataset.del;
      if (delId) {
        state.tasks = (state.tasks || []).filter((t) => t.id !== delId);
        saveLocalState();
        renderTasks();
        return;
      }
      const row = e.target.closest('.task-item');
      if (!row) return;
      const t = (state.tasks || []).find((x) => x.id === row.dataset.id);
      if (t) {
        t.done = !t.done;
        saveLocalState();
        renderTasks();
      }
    });

    document.getElementById('btnArchiveDoneTasks').addEventListener('click', () => {
      let cnt = 0;
      (state.tasks || []).forEach((t) => {
        if (t.done && !t.archived) { t.archived = true; cnt++; }
      });
      if (!cnt) { showToast('当前没有可归档的已完成任务'); return; }
      saveLocalState();
      renderTasks();
      showToast(`✅ 已归档 ${cnt} 条已完成任务`);
    });

    document.getElementById('formAddTask').addEventListener('submit', (e) => {
      e.preventDefault();
      const input = document.getElementById('inputNewTask');
      const title = input.value.trim();
      if (!title) return;
      state.tasks.push({ id: `t-${Date.now()}`, title, tag: '今日', done: false, archived: false, date: logicalTodayStr() });
      input.value = '';
      saveLocalState();
      renderTasks();
      showToast('已添加任务');
    });

    // 红线打卡（按凌晨 04:00 逻辑日归属）
    document.getElementById('redlineGrid').addEventListener('click', (e) => {
      const btn = e.target.closest('.redline-btn');
      if (!btn) return;
      const item = (state.redlines?.items || []).find((i) => i.id === btn.dataset.rid);
      if (item) {
        item.done = !item.done;
        state.redlines.date = logicalTodayStr();
        saveLocalState();
        renderRedlines();
      }
    });

    // 钱包：快捷记账与自定义记账
    document.querySelectorAll('.quick-chips .chip').forEach((btn) => {
      btn.addEventListener('click', () => addExpense(Number(btn.dataset.amount), btn.dataset.label, btn.dataset.cat));
    });

    document.getElementById('formAddExpense').addEventListener('submit', (e) => {
      e.preventDefault();
      const amt = parseFloat(document.getElementById('expAmount').value);
      const label = document.getElementById('expLabel').value.trim();
      const cat = document.getElementById('expCat').value;
      if (!amt || amt <= 0 || !label) return;
      addExpense(amt, label, cat);
      document.getElementById('expAmount').value = '';
      document.getElementById('expLabel').value = '';
    });

    document.getElementById('expenseList').addEventListener('click', (e) => {
      const incId = e.target.dataset.incdel;
      if (incId) {
        const rec = (state.finance.incomes || []).find((x) => x.id === incId);
        if (rec) {
          if (rec.target === 'pool') state.finance.savingsPool = Number((Number(state.finance.savingsPool || 0) - Number(rec.amount || 0)).toFixed(2));
          else state.finance.weeklyBudget = Number((Number(state.finance.weeklyBudget || 0) - Number(rec.amount || 0)).toFixed(2));
          state.finance.incomes = state.finance.incomes.filter((x) => x.id !== incId);
          saveLocalState();
          renderWallet();
          showToast('已撤销该笔入账并回退余额');
        }
        return;
      }
      const id = e.target.dataset.expdel;
      if (!id) return;
      state.finance.expenses = (state.finance.expenses || []).filter((x) => x.id !== id);
      saveLocalState();
      renderWallet();
      showToast('已删除该笔支出');
    });

    // 钱包：周/月流水切换
    document.getElementById('walletFilterTabs').addEventListener('click', (e) => {
      const btn = e.target.closest('.seg-btn');
      if (!btn) return;
      walletScope = btn.dataset.scope;
      document.querySelectorAll('#walletFilterTabs .seg-btn').forEach((b) => b.classList.toggle('active', b === btn));
      renderWallet();
    });

    // 钱包：记收入弹窗
    const incModal = document.getElementById('incomeModal');
    document.getElementById('btnOpenIncome').addEventListener('click', () => incModal.classList.remove('hidden'));
    document.getElementById('btnCloseIncome').addEventListener('click', () => incModal.classList.add('hidden'));
    incModal.addEventListener('click', (e) => { if (e.target === incModal) incModal.classList.add('hidden'); });

    document.getElementById('formAddIncome').addEventListener('submit', (e) => {
      e.preventDefault();
      const amt = parseFloat(document.getElementById('incAmount').value);
      const label = document.getElementById('incLabel').value.trim();
      const target = document.getElementById('incTarget').value;
      if (!amt || amt <= 0 || !label) return;
      state.finance.incomes.push({
        id: `inc-${Date.now()}`,
        date: todayStr(),
        time: nowTimeStr(),
        amount: Number(amt.toFixed(2)),
        label,
        target
      });
      if (target === 'pool') state.finance.savingsPool = Number((Number(state.finance.savingsPool || 0) + amt).toFixed(2));
      else state.finance.weeklyBudget = Number((Number(state.finance.weeklyBudget || 0) + amt).toFixed(2));
      document.getElementById('incAmount').value = '';
      document.getElementById('incLabel').value = '';
      incModal.classList.add('hidden');
      saveLocalState();
      renderWallet();
      showToast(`💵 已入账 +¥${amt.toFixed(2)}`);
    });

    // 钱包：一键校准真实总余额（1 秒对平现实兜里的钱）
    document.getElementById('btnCalibrateBal').addEventListener('click', () => {
      const fin = state.finance;
      const spent = (fin.expenses || []).reduce((s, e) => s + Number(e.amount || 0), 0);
      const curRemain = Number((Number(fin.weeklyBudget || 0) - spent).toFixed(2));
      const raw = prompt(`当前 APP 显示剩余 ¥${curRemain.toFixed(2)}。\n请输入你现在现实口袋里（银行卡+微信+支付宝）实际总余额 (¥)：`, curRemain.toFixed(2));
      if (raw === null) return;
      const realBal = parseFloat(raw);
      if (Number.isNaN(realBal) || realBal < 0) {
        showToast('请输入有效金额');
        return;
      }
      const diff = Number((realBal - curRemain).toFixed(2));
      if (Math.abs(diff) < 0.01) {
        showToast('✅ 余额本来就分毫不差！');
        return;
      }
      if (diff > 0) {
        fin.incomes.push({
          id: `inc-${Date.now()}`,
          date: todayStr(),
          time: nowTimeStr(),
          amount: diff,
          label: '余额校准（转回/多余零钱）',
          target: 'budget'
        });
        fin.weeklyBudget = Number((Number(fin.weeklyBudget || 0) + diff).toFixed(2));
      } else {
        fin.expenses.push({
          id: `e-${Date.now()}`,
          date: todayStr(),
          time: nowTimeStr(),
          amount: Math.abs(diff),
          label: '余额校准（漏记差额）',
          cat: '代付/垫付'
        });
      }
      saveLocalState();
      renderWallet();
      showToast(`✅ 余额已精准校准为 ¥${realBal.toFixed(2)}（${diff > 0 ? '+' : ''}¥${diff.toFixed(2)}）`);
    });

    // 钱包：一键开启新一周（结余滚存 AI 基金池 + 流水归档 + 重置本周运动）
    document.getElementById('btnNewWeek').addEventListener('click', () => {
      const fin = state.finance;
      const spent = (fin.expenses || []).reduce((s, e) => s + Number(e.amount || 0), 0);
      const remain = Number((Number(fin.weeklyBudget || 0) - spent).toFixed(2));
      const activeSubMonthly = (fin.subscriptions || []).filter((s) => s.active).reduce((a, b) => a + Number(b.monthlyCny || 0), 0);
      const weeklySubReserve = Number((activeSubMonthly / 4).toFixed(2));
      const nextIncome = Number(fin.weeklyIncome || 368);
      const nextBudget = Number((nextIncome - weeklySubReserve).toFixed(2));

      const tip = `开启新一周结算确认：\n` +
        `1. 上周剩余 ¥${remain.toFixed(2)} ${remain > 0 ? '将自动存入「攒钱/AI基金池」' : '（无结余）'}\n` +
        `2. 本周流水将归档至月度统计，运动打卡重置为 0/3\n` +
        `3. 新一周按生活费 ¥${nextIncome} - 固定订阅周预留 ¥${weeklySubReserve} = ¥${nextBudget} 预算开启\n\n确认开启新一周吗？`;
      if (!confirm(tip)) return;

      // 归档上周流水到月度账本
      (fin.expenses || []).forEach((e) => {
        const mk = monthKey(e.date);
        fin.monthlyArchive[mk] = fin.monthlyArchive[mk] || [];
        fin.monthlyArchive[mk].push(e);
      });
      if (remain > 0) {
        fin.savingsPool = Number((Number(fin.savingsPool || 0) + remain).toFixed(2));
      }
      fin.expenses = [];
      fin.incomes = [];
      fin.weekStart = todayStr();
      fin.weeklyBudget = nextBudget;
      fin.dailyLimit = 35;
      fin.note = `新一周（${todayStr()}起）已扣固定订阅预留 ¥${weeklySubReserve}，净预算 ¥${nextBudget}；上周结余已滚存至 AI 基金池。`;

      state.fitness.workouts = [];
      state.fitness.weekStart = todayStr();

      saveLocalState();
      renderAll();
      showToast('🎉 新一周开启成功！上周省下的钱已滚入基金池！');
    });

    // 固定订阅：切换生效/暂停、改金额、删、增
    document.getElementById('subList').addEventListener('click', (e) => {
      const tid = e.target.closest('[data-subtoggle]')?.dataset.subtoggle;
      if (tid) {
        const s = state.finance.subscriptions.find((x) => x.id === tid);
        if (s) { s.active = !s.active; saveLocalState(); renderWallet(); }
        return;
      }
      const eid = e.target.dataset.subedit;
      if (eid) {
        const s = state.finance.subscriptions.find((x) => x.id === eid);
        if (s) {
          const v = parseFloat(prompt(`修改「${s.name}」月费 (¥/月)：`, s.monthlyCny));
          if (!Number.isNaN(v) && v >= 0) { s.monthlyCny = v; saveLocalState(); renderWallet(); }
        }
        return;
      }
      const did = e.target.dataset.subdel;
      if (did) {
        state.finance.subscriptions = state.finance.subscriptions.filter((x) => x.id !== did);
        saveLocalState();
        renderWallet();
      }
    });

    document.getElementById('formAddSub').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('subName').value.trim();
      const cost = parseFloat(document.getElementById('subCost').value);
      if (!name || Number.isNaN(cost) || cost < 0) return;
      state.finance.subscriptions.push({ id: `sub-${Date.now()}`, name, monthlyCny: cost, active: true, note: '手动添加' });
      document.getElementById('subName').value = '';
      document.getElementById('subCost').value = '';
      saveLocalState();
      renderWallet();
      showToast('📅 已添加月度固定订阅');
    });

    // 负债折叠/勾选/一键清零
    document.getElementById('debtToggleHead').addEventListener('click', () => {
      debtExpanded = !debtExpanded;
      renderWallet();
    });

    document.getElementById('debtList').addEventListener('click', (e) => {
      const row = e.target.closest('.debt-row');
      if (!row) return;
      const d = (state.finance.debts || []).find((x) => x.id === row.dataset.did);
      if (d) { d.paid = !d.paid; saveLocalState(); renderWallet(); }
    });

    document.getElementById('btnClearAllDebts').addEventListener('click', () => {
      (state.finance.debts || []).forEach((d) => { d.paid = true; });
      saveLocalState();
      renderWallet();
      showToast('🎉 负债已全部清零！');
    });

    // 减脂：体重记录
    document.getElementById('formAddWeight').addEventListener('submit', (e) => {
      e.preventDefault();
      const input = document.getElementById('inputWeight');
      const kg = parseFloat(input.value);
      if (!kg || kg < 40 || kg > 150) return;
      const today = todayStr();
      const idx = state.fitness.weights.findIndex((w) => w.date === today);
      if (idx >= 0) state.fitness.weights[idx].kg = kg;
      else state.fitness.weights.push({ date: today, kg });
      input.value = '';
      saveLocalState();
      renderFitness();
      showToast(`✅ 已记录今日体重 ${kg.toFixed(1)} kg`);
    });

    // 减脂：多运动打卡
    const workoutHints = {
      '健身房爬坡': '备注（如：坡12 速4.5）',
      '跳绳': '备注（如：1500个 分组）',
      '上肢核心力量': '备注（如：推胸+下拉+平板）',
      '快走': '备注（如：操场5公里）'
    };
    document.getElementById('workoutTypes').addEventListener('click', (e) => {
      const btn = e.target.closest('.wtype-chip');
      if (!btn) return;
      selectedWorkoutType = btn.dataset.type;
      document.querySelectorAll('.wtype-chip').forEach((b) => b.classList.toggle('active', b === btn));
      const noteEl = document.getElementById('workoutNote');
      if (noteEl) noteEl.placeholder = workoutHints[selectedWorkoutType] || '备注（可选）';
    });

    document.getElementById('formAddWorkout').addEventListener('submit', (e) => {
      e.preventDefault();
      const mins = parseInt(document.getElementById('workoutMins').value, 10) || 40;
      const note = document.getElementById('workoutNote').value.trim();
      state.fitness.workouts.push({
        id: `w-${Date.now()}`,
        date: todayStr(),
        time: nowTimeStr(),
        type: selectedWorkoutType,
        mins,
        note
      });
      document.getElementById('workoutNote').value = '';
      saveLocalState();
      renderFitness();
      showToast(`🔥 ${selectedWorkoutType} ${mins}min 打卡成功！`);
    });

    document.getElementById('climbLog').addEventListener('click', (e) => {
      const id = e.target.dataset.wdel;
      if (!id) return;
      state.fitness.workouts = state.fitness.workouts.filter((w) => w.id !== id);
      saveLocalState();
      renderFitness();
    });

    // 减脂：9 项围度录入
    document.getElementById('btnToggleMeasure').addEventListener('click', (e) => {
      const hidden = document.getElementById('formAddMeasure').classList.toggle('hidden');
      e.target.textContent = hidden ? '录入 ▾' : '收起 ▴';
    });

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
      if (Object.values(rec).filter((v) => typeof v === 'number').length === 0) {
        showToast('请至少填写一项围度数字');
        return;
      }
      const idx = state.fitness.measurements.findIndex((m) => m.date === rec.date);
      if (idx >= 0) state.fitness.measurements[idx] = { ...state.fitness.measurements[idx], ...rec };
      else state.fitness.measurements.push(rec);
      document.getElementById('formAddMeasure').classList.add('hidden');
      document.getElementById('btnToggleMeasure').textContent = '录入 ▾';
      saveLocalState();
      renderMeasurements();
      showToast('📏 身体围度已保存并同步给 AI！');
    });

    // 速记：置顶长期备忘
    document.getElementById('formAddPinned').addEventListener('submit', (e) => {
      e.preventDefault();
      const input = document.getElementById('inputPinned');
      const title = input.value.trim();
      if (!title) return;
      state.pinnedMemos.unshift({ id: `pm-${Date.now()}`, title, done: false, createdAt: todayStr() });
      input.value = '';
      saveLocalState();
      renderPinnedMemos();
      showToast('📌 已置顶长期备忘');
    });

    document.getElementById('pinnedList').addEventListener('click', (e) => {
      const delId = e.target.dataset.pdel;
      if (delId) {
        state.pinnedMemos = state.pinnedMemos.filter((p) => p.id !== delId);
        saveLocalState();
        renderPinnedMemos();
        return;
      }
      const row = e.target.closest('.task-item');
      if (!row) return;
      const p = state.pinnedMemos.find((x) => x.id === row.dataset.pid);
      if (p) { p.done = !p.done; saveLocalState(); renderPinnedMemos(); }
    });

    // 速记：5000 字输入与分栏
    const inboxInput = document.getElementById('inputInbox');
    const charCount = document.getElementById('inboxCharCount');
    inboxInput.addEventListener('input', () => {
      charCount.textContent = `${inboxInput.value.length} / 5000`;
    });

    document.getElementById('formAddInbox').addEventListener('submit', (e) => {
      e.preventDefault();
      const text = inboxInput.value.trim();
      if (!text) return;
      state.inbox.push({
        id: `in-${Date.now()}`,
        time: `${todayStr()} ${nowTimeStr()}`,
        tag: document.getElementById('inboxTag').value,
        archived: false,
        text
      });
      inboxInput.value = '';
      charCount.textContent = '0 / 5000';
      saveLocalState();
      renderInbox();
      showToast('📥 已存入素材池，同步给电脑 AI');
    });

    document.getElementById('inboxFilterTabs').addEventListener('click', (e) => {
      const btn = e.target.closest('.seg-btn');
      if (!btn) return;
      inboxFilter = btn.dataset.filter;
      document.querySelectorAll('#inboxFilterTabs .seg-btn').forEach((b) => b.classList.toggle('active', b === btn));
      renderInbox();
    });

    document.getElementById('inboxList').addEventListener('click', (e) => {
      const copyId = e.target.dataset.incopy;
      if (copyId) {
        const it = state.inbox.find((x) => x.id === copyId);
        if (it && navigator.clipboard) {
          navigator.clipboard.writeText(it.text).then(() => showToast('📋 已复制到剪贴板')).catch(() => {});
        }
        return;
      }
      const pinId = e.target.dataset.inpin;
      if (pinId) {
        const it = state.inbox.find((x) => x.id === pinId);
        if (it) {
          state.pinnedMemos.unshift({ id: `pm-${Date.now()}`, title: it.text.slice(0, 200), done: false, createdAt: todayStr() });
          saveLocalState();
          renderPinnedMemos();
          showToast('📌 已复制为置顶长期备忘');
        }
        return;
      }
      const archId = e.target.dataset.inarch;
      if (archId) {
        const it = state.inbox.find((x) => x.id === archId);
        if (it) {
          it.archived = !it.archived;
          saveLocalState();
          renderInbox();
          showToast(it.archived ? '✅ 已归档至日记记录' : '↩ 已移回待整理');
        }
        return;
      }
      const delId = e.target.dataset.indel;
      if (delId) {
        state.inbox = state.inbox.filter((x) => x.id !== delId);
        saveLocalState();
        renderInbox();
      }
    });

    // 一键切仓
    document.getElementById('btnMigrateRepo').addEventListener('click', async () => {
      saveCfg({ ...cfg, repo: 'zuoge-os-data', path: 'state.json' });
      localStorage.removeItem(SHA_KEY);
      remoteSha = '';
      isDirty = false;
      localStorage.setItem(DIRTY_KEY, '0');
      showToast('🚀 已切换至 zuoge-os-data，正在拉取...');
      await pullFromGitHub(false);
    });

    // 同步按钮与设置弹窗
    const openSettings = () => {
      document.getElementById('cfgOwner').value = cfg.owner;
      document.getElementById('cfgRepo').value = cfg.repo;
      document.getElementById('cfgPath').value = cfg.path;
      document.getElementById('cfgToken').value = cfg.token;
      document.getElementById('cfgTokenExpire').value = cfg.tokenExpire || '2027-03-14';
      document.getElementById('settingsModal').classList.remove('hidden');
    };
    const closeSettings = () => document.getElementById('settingsModal').classList.add('hidden');

    document.getElementById('btnSync').addEventListener('click', () => {
      if (!cfg.token) { openSettings(); return; }
      if (isDirty) pushToGitHub('sync(phone): 手动同步');
      else pullFromGitHub(false);
    });
    document.getElementById('btnSettings').addEventListener('click', openSettings);
    document.getElementById('btnBannerConfig').addEventListener('click', openSettings);
    document.getElementById('btnRenewConfig').addEventListener('click', openSettings);
    document.getElementById('btnCloseModal').addEventListener('click', closeSettings);
    document.getElementById('settingsModal').addEventListener('click', (e) => {
      if (e.target.id === 'settingsModal') closeSettings();
    });

    document.getElementById('formSettings').addEventListener('submit', async (e) => {
      e.preventDefault();
      saveCfg({
        owner: document.getElementById('cfgOwner').value.trim(),
        repo: document.getElementById('cfgRepo').value.trim(),
        path: document.getElementById('cfgPath').value.trim(),
        token: document.getElementById('cfgToken').value.trim(),
        tokenExpire: document.getElementById('cfgTokenExpire').value
      });
      closeSettings();
      if (cfg.token) {
        isDirty = false;
        localStorage.setItem(DIRTY_KEY, '0');
        await pullFromGitHub(false);
      } else {
        updateSyncUI('', '演示模式');
      }
    });

    document.getElementById('btnResetLocal').addEventListener('click', () => {
      localStorage.removeItem(DATA_KEY);
      localStorage.removeItem(SHA_KEY);
      localStorage.removeItem(DIRTY_KEY);
      isDirty = false;
      remoteSha = '';
      state = normalizeState(structuredClone(DEMO_STATE));
      renderAll();
      closeSettings();
      showToast('已重置本地缓存');
      if (cfg.token) pullFromGitHub(false);
    });
  }

  function addExpense(amount, label, cat) {
    state.finance.expenses.push({
      id: `e-${Date.now()}`,
      date: todayStr(),
      time: nowTimeStr(),
      amount: Number(amount.toFixed(2)),
      label,
      cat
    });
    saveLocalState();
    renderWallet();
    showToast(`💰 已记账：${label} -¥${amount.toFixed(2)}`);
  }

  // ========== 启动 ==========
  function init() {
    rolloverDayIfNeeded(false);
    bindEvents();
    renderAll();
    setInterval(renderNowCard, 30000);

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }

    if (cfg.token) {
      pullFromGitHub(true);
    } else {
      updateSyncUI('', '演示模式');
    }
  }

  init();
})();
