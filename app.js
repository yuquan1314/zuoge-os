(() => {
  'use strict';

  const CFG_KEY = 'zuoge_os_cfg_v1';
  const DATA_KEY = 'zuoge_os_data_v1';
  const SHA_KEY = 'zuoge_os_sha_v1';
  const DIRTY_KEY = 'zuoge_os_dirty_v1';

  // 公开仓绝不含真实隐私数据，仅作未连接 Token 时的占位演示
  const DEMO_STATE = {
    version: 1,
    updatedAt: new Date().toISOString(),
    updatedBy: 'Demo',
    user: { nickname: '演示用户', heightCm: 170, startWeightKg: 80.0, targetWeightKg: 65.0 },
    aiMessage: {
      date: todayStr(),
      author: 'AI 管家',
      text: '点右上角 ⚙️ 填入你的 GitHub Fine-grained Token，即可直连独立私有数据仓 zuoge-os-data/state.json 实现跨 Agent 双向同步！'
    },
    schedule: [
      { id: 's1', start: '08:30', end: '12:00', title: '上午专注工作块', location: '实验室', rule: '专注主线任务，不开游戏', tag: 'focus' },
      { id: 's2', start: '12:00', end: '13:30', title: '食堂午饭 + 午休', location: '食堂', rule: '一荤两素半份饭', tag: 'meal' },
      { id: 's3', start: '13:30', end: '17:30', title: '下午专注工作块', location: '实验室', rule: '跑通代码后做 3 分钟原理复盘', tag: 'focus' },
      { id: 's4', start: '17:30', end: '19:30', title: '运动爬坡 + 晚饭', location: '健身房', rule: '坡度 10-12 / 40 分钟', tag: 'fitness' },
      { id: 's5', start: '21:00', end: '22:45', title: '收工娱乐时间', location: '自由', rule: '完成今日任务后安心放松', tag: 'play' },
      { id: 's6', start: '23:30', end: '08:30', title: '关灯睡眠', location: '寝室', rule: '沾床禁刷短视频', tag: 'sleep' }
    ],
    deadlines: [
      { id: 'd1', title: '演示死线任务', date: todayStr(), priority: 'P0' }
    ],
    tasks: [
      { id: 't1', title: '点击右上角 ⚙️ 连接你的私有大脑仓', tag: '配置', done: false, date: todayStr() }
    ],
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
      note: '配置 Token 后将加载你在私有仓中的真实预算与账单。',
      debts: [],
      expenses: []
    },
    fitness: {
      weeklyClimbTarget: 3,
      weekStart: todayStr(),
      climbs: [],
      weights: [{ date: todayStr(), kg: 80.0 }],
      rules: [
        '永不连续两天摆烂：破戒 1 次不算失败，下一顿立刻回归正常饮食。',
        '下班/离开实验室直接去运动，不先回寝室沾床。'
      ]
    },
    pinnedMemos: [
      { id: 'pm-demo', title: '置顶长期备忘示例：重要提醒永远钉在顶部不被刷下去', done: false, createdAt: todayStr() }
    ],
    inbox: []
  };

  let cfg = loadCfg();
  let state = loadLocalState() || structuredClone(DEMO_STATE);
  let remoteSha = localStorage.getItem(SHA_KEY) || '';
  let isDirty = localStorage.getItem(DIRTY_KEY) === '1';
  let pushTimer = null;
  let toastTimer = null;

  // ========== 工具函数 ==========
  function todayStr() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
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

  function loadCfg() {
    try {
      const raw = JSON.parse(localStorage.getItem(CFG_KEY) || '{}');
      return {
        owner: raw.owner || 'yuquan1314',
        repo: raw.repo || 'zuoge-os-data',
        path: raw.path || 'state.json',
        token: raw.token || ''
      };
    } catch {
      return { owner: 'yuquan1314', repo: 'zuoge-os-data', path: 'state.json', token: '' };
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
    const isOldRepo = Boolean(cfg.token) && cfg.repo === 'my-agent-hub';
    const mig = document.getElementById('migrateBanner');
    if (mig) mig.classList.toggle('hidden', !isOldRepo);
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
      if (!resp.ok) {
        throw new Error(`HTTP ${resp.status}`);
      }
      const json = await resp.json();
      const remoteObj = JSON.parse(decodeBase64UTF8(json.content));
      remoteSha = json.sha;
      localStorage.setItem(SHA_KEY, remoteSha);

      // 若本地有未推送修改，智能合并后立即回推
      if (isDirty) {
        state = mergeStates(remoteObj, state);
        localStorage.setItem(DATA_KEY, JSON.stringify(state));
        renderAll();
        await pushToGitHub('sync(phone): 合并离线打卡与记账');
      } else {
        state = remoteObj;
        localStorage.setItem(DATA_KEY, JSON.stringify(state));
        ensureDailyRedlines();
        renderAll();
        updateSyncUI('synced', '已同步');
        if (!silent) showToast('✅ 已拉取最新大脑仓数据');
      }
      return true;
    } catch (err) {
      updateSyncUI('error', '同步失败');
      if (!silent) showToast(`⚠️ 拉取失败：${err.message}`);
      return false;
    }
  }

  function mergeStates(remote, local) {
    // 以远端 AI 下发的 schedule / aiMessage / deadlines 为主，保留手机端新产生的 expenses / weights / climbs / inbox
    const merged = structuredClone(remote);
    const dedupByKey = (arrA, arrB, keyFn) => {
      const map = new Map();
      (arrA || []).forEach((x) => map.set(keyFn(x), x));
      (arrB || []).forEach((x) => map.set(keyFn(x), x));
      return Array.from(map.values());
    };
    merged.finance = merged.finance || {};
    merged.finance.expenses = dedupByKey(remote.finance?.expenses, local.finance?.expenses, (e) => e.id);
    if (local.finance?.debts?.every((d) => d.paid)) {
      merged.finance.debts = local.finance.debts;
    }
    merged.fitness = merged.fitness || {};
    merged.fitness.weights = dedupByKey(remote.fitness?.weights, local.fitness?.weights, (w) => w.date)
      .sort((a, b) => a.date.localeCompare(b.date));
    merged.fitness.climbs = dedupByKey(remote.fitness?.climbs, local.fitness?.climbs, (c) => c.id);
    merged.pinnedMemos = dedupByKey(remote.pinnedMemos, local.pinnedMemos, (p) => p.id);
    merged.inbox = dedupByKey(remote.inbox, local.inbox, (i) => i.id);
    merged.tasks = dedupByKey(remote.tasks, local.tasks, (t) => t.id);
    if (local.redlines?.date === todayStr()) {
      merged.redlines = local.redlines;
    }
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
        // 远端被电脑 AI 更新过，先拉取合并再推
        showToast('🔄 检测到电脑 AI 更新，正在自动合并...');
        await pullFromGitHub(true);
        return;
      }
      if (!resp.ok) {
        throw new Error(`HTTP ${resp.status}`);
      }
      const resJson = await resp.json();
      remoteSha = resJson.content?.sha || remoteSha;
      localStorage.setItem(SHA_KEY, remoteSha);
      isDirty = false;
      localStorage.setItem(DIRTY_KEY, '0');
      updateSyncUI('synced', '已同步');
      showToast('✅ 已同步回私有大脑仓');
    } catch (err) {
      updateSyncUI('dirty', '离线待同步');
      showToast(`⚠️ 暂存本地（${err.message}），有网后点同步`);
    }
  }

  function ensureDailyRedlines() {
    const today = todayStr();
    if (!state.redlines) {
      state.redlines = { date: today, items: structuredClone(DEMO_STATE.redlines.items) };
      return;
    }
    // 跨日后自动重置红线打卡（不改动未同步标志，等用户点时再同步）
    if (state.redlines.date && state.redlines.date < today) {
      state.redlines.date = today;
      state.redlines.items.forEach((it) => { it.done = false; });
    }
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
    // 若作息表存在时间空档，自动定位即将开始的下一个时段，而不是跳回早晨第一条
    let bestIdx = 0;
    let minDiff = Infinity;
    for (let i = 0; i < list.length; i++) {
      let diff = toMinutes(list[i].start) - nowMin;
      if (diff <= 0) diff += 1440;
      if (diff < minDiff) {
        minDiff = diff;
        bestIdx = i;
      }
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

    // 完整时间轴
    const drawer = document.getElementById('scheduleDrawer');
    drawer.innerHTML = list.map((s, i) => `
      <div class="slot-row ${i === idx ? 'current' : ''}">
        <div class="slot-time">${esc(s.start)}-${esc(s.end)}</div>
        <div>
          <div><strong>${esc(s.title)}</strong></div>
          <div class="muted">${esc(s.rule || '')}</div>
        </div>
      </div>
    `).join('');
  }

  function renderAiMessage() {
    const msg = state.aiMessage || {};
    document.getElementById('aiMeta').textContent =
      `${msg.author || 'AI'} · ${msg.date || ''}`;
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
    const list = state.tasks || [];
    const done = list.filter((t) => t.done).length;
    document.getElementById('taskProgress').textContent = `${done} / ${list.length}`;
    const pct = list.length ? Math.round((done / list.length) * 100) : 0;
    document.getElementById('taskBar').style.width = `${pct}%`;

    const el = document.getElementById('taskList');
    el.innerHTML = list.map((t) => `
      <div class="task-item ${t.done ? 'done' : ''}" data-id="${esc(t.id)}">
        <div class="check-box">${t.done ? '✓' : ''}</div>
        <div class="task-text">${esc(t.title)}</div>
        ${t.tag ? `<span class="task-tag">${esc(t.tag)}</span>` : ''}
        <button class="task-del" data-del="${esc(t.id)}" title="删除">✕</button>
      </div>
    `).join('') || '<div class="muted small">今天还没有任务，在下面添一条吧</div>';
  }

  function renderRedlines() {
    const items = state.redlines?.items || [];
    const done = items.filter((i) => i.done).length;
    document.getElementById('redlineCount').textContent = `${done} / ${items.length}`;
    const grid = document.getElementById('redlineGrid');
    grid.innerHTML = items.map((it) => `
      <button class="redline-btn ${it.done ? 'done' : ''}" data-rid="${esc(it.id)}">
        <span>${it.done ? '✅' : '⬜'}</span>
        <span>${esc(it.label)}</span>
      </button>
    `).join('');
  }

  function renderWallet() {
    const fin = state.finance || { weeklyBudget: 244.64, dailyLimit: 35, debts: [], expenses: [] };
    const today = todayStr();
    const expenses = fin.expenses || [];
    const weekSpent = expenses.reduce((s, e) => s + Number(e.amount || 0), 0);
    const todaySpent = expenses.filter((e) => e.date === today).reduce((s, e) => s + Number(e.amount || 0), 0);
    const weekRemain = Number(fin.weeklyBudget || 0) - weekSpent;
    const dailyLimit = Number(fin.dailyLimit || 35);
    const todayRemain = dailyLimit - todaySpent;

    document.getElementById('weekRemain').textContent = `¥${weekRemain.toFixed(2)}`;
    document.getElementById('dailyLimitVal').textContent = dailyLimit.toFixed(0);
    const todayEl = document.getElementById('todayRemain');
    todayEl.textContent = `¥${todayRemain.toFixed(2)}`;
    todayEl.classList.toggle('danger', todayRemain < 0);

    document.getElementById('todaySpent').textContent = `¥${todaySpent.toFixed(2)}`;
    document.getElementById('weekBudget').textContent = `¥${Number(fin.weeklyBudget || 0).toFixed(2)}`;
    document.getElementById('weekSpent').textContent = `¥${weekSpent.toFixed(2)}`;
    document.getElementById('financeNote').textContent = fin.note || '';

    const pct = Math.min(100, Math.round((todaySpent / Math.max(1, dailyLimit)) * 100));
    const bar = document.getElementById('todaySpendBar');
    bar.style.width = `${pct}%`;
    bar.className = `progress-fill ${todaySpent > dailyLimit ? 'fill-danger' : ''}`;

    // 负债区
    const debts = fin.debts || [];
    const unpaid = debts.filter((d) => !d.paid).reduce((s, d) => s + Number(d.amount || 0), 0);
    const debtCard = document.getElementById('debtCard');
    debtCard.classList.toggle('all-paid', unpaid <= 0);
    document.getElementById('debtTotal').textContent = unpaid <= 0 ? '¥0.00 无债一身轻 🎉' : `¥${unpaid.toFixed(2)}`;
    document.getElementById('btnClearAllDebts').classList.toggle('hidden', unpaid <= 0);
    document.getElementById('debtList').innerHTML = debts.map((d) => `
      <div class="debt-row ${d.paid ? 'paid' : ''}" data-did="${esc(d.id)}">
        <span>${d.paid ? '✅' : '⬜'} ${esc(d.name)}</span>
        <strong>¥${Number(d.amount).toFixed(2)}</strong>
      </div>
    `).join('') || '<div class="muted small">无待还负债</div>';

    // 流水列表
    document.getElementById('expenseCount').textContent = `${expenses.length} 笔`;
    const listEl = document.getElementById('expenseList');
    const sorted = expenses.slice().reverse();
    listEl.innerHTML = sorted.map((e) => `
      <div class="exp-item">
        <div>
          <strong>${esc(e.label)}</strong>
          <div class="muted small">${esc(e.date)} ${esc(e.time || '')} · ${esc(e.cat || '餐饮')}</div>
        </div>
        <div>
          <span class="exp-amt">-¥${Number(e.amount).toFixed(2)}</span>
          <button class="task-del" data-expdel="${esc(e.id)}" title="删除">✕</button>
        </div>
      </div>
    `).join('') || '<div class="muted small">本周还没有记账，吃食堂后点上面快捷按钮 3 秒搞定</div>';
  }

  function renderFitness() {
    const u = state.user || { startWeightKg: 85, targetWeightKg: 62 };
    const fit = state.fitness || { weeklyClimbTarget: 3, climbs: [], weights: [] };
    const weights = (fit.weights || []).slice().sort((a, b) => a.date.localeCompare(b.date));
    const cur = weights.length ? Number(weights[weights.length - 1].kg) : Number(u.startWeightKg || 85);
    const start = Number(u.startWeightKg || 85);
    const target = Number(u.targetWeightKg || 62);
    const remain = Math.max(0, cur - target);
    const pct = Math.max(0, Math.min(100, Math.round(((start - cur) / Math.max(1, start - target)) * 100)));

    document.getElementById('curWeight').textContent = cur.toFixed(1);
    document.getElementById('targetWeight').textContent = `${target.toFixed(1)} kg`;
    document.getElementById('remainWeight').textContent = `${remain.toFixed(1)} kg`;
    document.getElementById('weightBar').style.width = `${pct}%`;

    renderWeightChart(weights);

    // 爬坡打卡
    const climbs = fit.climbs || [];
    const targetC = Number(fit.weeklyClimbTarget || 3);
    document.getElementById('climbStatus').textContent =
      climbs.length >= targetC ? `${climbs.length} / ${targetC} 🏆 已达标` : `${climbs.length} / ${targetC}`;

    const orbs = [];
    for (let i = 0; i < targetC; i++) {
      const done = i < climbs.length;
      orbs.push(`
        <div class="climb-orb ${done ? 'done' : ''}">
          <div style="font-size:18px">${done ? '🔥' : i + 1}</div>
          <div>${done ? esc(climbs[i].date.slice(5)) : '待打卡'}</div>
        </div>
      `);
    }
    document.getElementById('climbCircles').innerHTML = orbs.join('');
    document.getElementById('climbLog').innerHTML = climbs.slice().reverse().map((c) => `
      <div>✅ ${esc(c.date)} ${esc(c.time || '')} · ${esc(c.note || '健身房爬坡 40min')}</div>
    `).join('');

    const rules = fit.rules || DEMO_STATE.fitness.rules;
    document.getElementById('fitnessRules').innerHTML = rules.map((r) => `<li>${esc(r)}</li>`).join('');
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
    const el = document.getElementById('pinnedList');
    el.innerHTML = list.map((p) => `
      <div class="task-item ${p.done ? 'done' : ''}" data-pid="${esc(p.id)}">
        <div class="check-box">${p.done ? '✓' : ''}</div>
        <div class="task-text">${esc(p.title)}</div>
        <button class="task-del" data-pdel="${esc(p.id)}" title="删除">✕</button>
      </div>
    `).join('') || '<div class="muted small">暂无置顶备忘，在下面添加一条永远不被刷下去的长期提醒</div>';
  }

  function renderInbox() {
    renderPinnedMemos();
    const items = (state.inbox || []).slice().reverse();
    document.getElementById('inboxCount').textContent = `${items.length} 条`;
    document.getElementById('inboxList').innerHTML = items.map((it) => `
      <div class="inbox-item">
        <div class="inbox-item-top">
          <span><span class="task-tag">${esc(it.tag || '备忘')}</span> ${esc(it.time || '')}</span>
          <span>
            <button class="pin-btn" data-inpin="${esc(it.id)}" title="提升为置顶备忘">📌</button>
            <button class="task-del" data-indel="${esc(it.id)}" title="删除">✕</button>
          </span>
        </div>
        <div class="inbox-text">${esc(it.text)}</div>
      </div>
    `).join('') || '<div class="muted small">还没有碎碎念，想到啥随时写下来交给电脑 AI</div>';
  }

  function renderAll() {
    renderHeader();
    renderNowCard();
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
    // 底部 Tab 切换
    document.querySelectorAll('.nav-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tab = btn.dataset.tab;
        document.querySelectorAll('.nav-item').forEach((b) => b.classList.toggle('active', b === btn));
        document.querySelectorAll('.tab-panel').forEach((p) => p.classList.toggle('active', p.id === `tab-${tab}`));
      });
    });

    // 展开/收起作息表
    document.getElementById('btnToggleSchedule').addEventListener('click', (e) => {
      const d = document.getElementById('scheduleDrawer');
      const hidden = d.classList.toggle('hidden');
      e.target.textContent = hidden ? '展开全天作息 ▾' : '收起全天作息 ▴';
    });

    // 勾选/删除任务
    document.getElementById('taskList').addEventListener('click', (e) => {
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

    // 添加任务
    document.getElementById('formAddTask').addEventListener('submit', (e) => {
      e.preventDefault();
      const input = document.getElementById('inputNewTask');
      const title = input.value.trim();
      if (!title) return;
      state.tasks = state.tasks || [];
      state.tasks.push({ id: `t-${Date.now()}`, title, tag: '今日', done: false, date: todayStr() });
      input.value = '';
      saveLocalState();
      renderTasks();
      showToast('已添加任务');
    });

    // 红线打卡
    document.getElementById('redlineGrid').addEventListener('click', (e) => {
      const btn = e.target.closest('.redline-btn');
      if (!btn) return;
      const item = (state.redlines?.items || []).find((i) => i.id === btn.dataset.rid);
      if (item) {
        item.done = !item.done;
        state.redlines.date = todayStr();
        saveLocalState();
        renderRedlines();
      }
    });

    // 快捷记账按钮
    document.querySelectorAll('.quick-chips .chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        addExpense(Number(btn.dataset.amount), btn.dataset.label, btn.dataset.cat);
      });
    });

    // 自定义记账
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

    // 删除流水
    document.getElementById('expenseList').addEventListener('click', (e) => {
      const id = e.target.dataset.expdel;
      if (!id) return;
      state.finance.expenses = (state.finance.expenses || []).filter((x) => x.id !== id);
      saveLocalState();
      renderWallet();
      showToast('已删除该笔记录');
    });

    // 单个负债切换 & 一键清零
    document.getElementById('debtList').addEventListener('click', (e) => {
      const row = e.target.closest('.debt-row');
      if (!row) return;
      const d = (state.finance.debts || []).find((x) => x.id === row.dataset.did);
      if (d) {
        d.paid = !d.paid;
        saveLocalState();
        renderWallet();
      }
    });

    document.getElementById('btnClearAllDebts').addEventListener('click', () => {
      (state.finance.debts || []).forEach((d) => { d.paid = true; });
      saveLocalState();
      renderWallet();
      showToast('🎉 恭喜佐哥负债清零！记得关掉所有先用后付！');
    });

    // 记录体重
    document.getElementById('formAddWeight').addEventListener('submit', (e) => {
      e.preventDefault();
      const input = document.getElementById('inputWeight');
      const kg = parseFloat(input.value);
      if (!kg || kg < 40 || kg > 150) return;
      const today = todayStr();
      state.fitness = state.fitness || { weeklyClimbTarget: 3, climbs: [], weights: [] };
      const idx = state.fitness.weights.findIndex((w) => w.date === today);
      if (idx >= 0) state.fitness.weights[idx].kg = kg;
      else state.fitness.weights.push({ date: today, kg });
      input.value = '';
      saveLocalState();
      renderFitness();
      showToast(`✅ 已记录今日体重 ${kg.toFixed(1)} kg`);
    });

    // 爬坡打卡
    document.getElementById('btnAddClimb').addEventListener('click', () => {
      state.fitness = state.fitness || { weeklyClimbTarget: 3, climbs: [], weights: [] };
      state.fitness.climbs.push({
        id: `c-${Date.now()}`,
        date: todayStr(),
        time: nowTimeStr(),
        note: '健身房爬坡 40min'
      });
      saveLocalState();
      renderFitness();
      showToast('🔥 爬坡 +1！干得漂亮！');
    });

    // 置顶备忘：新增、勾选、删除
    document.getElementById('formAddPinned').addEventListener('submit', (e) => {
      e.preventDefault();
      const input = document.getElementById('inputPinned');
      const title = input.value.trim();
      if (!title) return;
      state.pinnedMemos = state.pinnedMemos || [];
      state.pinnedMemos.unshift({ id: `pm-${Date.now()}`, title, done: false, createdAt: todayStr() });
      input.value = '';
      saveLocalState();
      renderPinnedMemos();
      showToast('📌 已置顶长期备忘');
    });

    document.getElementById('pinnedList').addEventListener('click', (e) => {
      const delId = e.target.dataset.pdel;
      if (delId) {
        state.pinnedMemos = (state.pinnedMemos || []).filter((p) => p.id !== delId);
        saveLocalState();
        renderPinnedMemos();
        return;
      }
      const row = e.target.closest('.task-item');
      if (!row) return;
      const p = (state.pinnedMemos || []).find((x) => x.id === row.dataset.pid);
      if (p) {
        p.done = !p.done;
        saveLocalState();
        renderPinnedMemos();
      }
    });

    // 速记箱字数实时统计（5000 字）
    const inboxInput = document.getElementById('inputInbox');
    const charCount = document.getElementById('inboxCharCount');
    if (inboxInput && charCount) {
      inboxInput.addEventListener('input', () => {
        charCount.textContent = `${inboxInput.value.length} / 5000`;
      });
    }

    // 速记箱
    document.getElementById('formAddInbox').addEventListener('submit', (e) => {
      e.preventDefault();
      const input = document.getElementById('inputInbox');
      const text = input.value.trim();
      if (!text) return;
      const tag = document.getElementById('inboxTag').value;
      state.inbox = state.inbox || [];
      state.inbox.push({ id: `in-${Date.now()}`, time: `${todayStr()} ${nowTimeStr()}`, tag, text });
      input.value = '';
      if (charCount) charCount.textContent = '0 / 5000';
      saveLocalState();
      renderInbox();
      showToast('📥 已存入独立数据仓，电脑 AI 拉取即可看到');
    });

    document.getElementById('inboxList').addEventListener('click', (e) => {
      const pinId = e.target.dataset.inpin;
      if (pinId) {
        const it = (state.inbox || []).find((x) => x.id === pinId);
        if (it) {
          state.pinnedMemos = state.pinnedMemos || [];
          state.pinnedMemos.unshift({ id: `pm-${Date.now()}`, title: it.text.slice(0, 200), done: false, createdAt: todayStr() });
          saveLocalState();
          renderPinnedMemos();
          showToast('📌 已复制为置顶长期备忘');
        }
        return;
      }
      const id = e.target.dataset.indel;
      if (!id) return;
      state.inbox = (state.inbox || []).filter((x) => x.id !== id);
      saveLocalState();
      renderInbox();
    });

    // 旧仓一键切到新独立数据仓 zuoge-os-data
    const btnMig = document.getElementById('btnMigrateRepo');
    if (btnMig) {
      btnMig.addEventListener('click', async () => {
        saveCfg({ ...cfg, repo: 'zuoge-os-data', path: 'state.json' });
        localStorage.removeItem(SHA_KEY);
        remoteSha = '';
        isDirty = false;
        localStorage.setItem(DIRTY_KEY, '0');
        showToast('🚀 已切换至 zuoge-os-data，正在拉取...');
        await pullFromGitHub(false);
      });
    }

    // 手动同步按钮
    document.getElementById('btnSync').addEventListener('click', () => {
      if (!cfg.token) {
        openSettings();
        return;
      }
      if (isDirty) pushToGitHub('sync(phone): 手动同步');
      else pullFromGitHub(false);
    });

    // 设置弹窗
    const openSettings = () => {
      document.getElementById('cfgOwner').value = cfg.owner;
      document.getElementById('cfgRepo').value = cfg.repo;
      document.getElementById('cfgPath').value = cfg.path;
      document.getElementById('cfgToken').value = cfg.token;
      document.getElementById('settingsModal').classList.remove('hidden');
    };
    const closeSettings = () => document.getElementById('settingsModal').classList.add('hidden');

    document.getElementById('btnSettings').addEventListener('click', openSettings);
    document.getElementById('btnBannerConfig').addEventListener('click', openSettings);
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
        token: document.getElementById('cfgToken').value.trim()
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
      state = structuredClone(DEMO_STATE);
      renderAll();
      closeSettings();
      showToast('已重置本地缓存');
      if (cfg.token) pullFromGitHub(false);
    });
  }

  function addExpense(amount, label, cat) {
    state.finance = state.finance || { weeklyBudget: 244.64, dailyLimit: 35, debts: [], expenses: [] };
    state.finance.expenses = state.finance.expenses || [];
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
    ensureDailyRedlines();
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
