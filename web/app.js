const TOKEN_KEY = 'go_a_fm_web_token';
const GUEST_KEY = 'go_a_fm_guest_account';

const DEMOS = {
  math: {
    title: '为什么圆的面积等于 πr²？三步推导彻底记牢',
    script:
      '很多同学背了十遍圆的面积公式 S 等于 πr 的平方，一到求阴影部分还是不会用。今天用三步“化曲为直”彻底看懂它。第一步，把一个圆平均切分成 16 份、32 份甚至 64 份相等的小扇形，像齿轮一样上下交错拼起来。你会发现，切得越细，上下两条波浪边就越接近一条直线，整个图形就变成了一个标准的长方形。第二步，对照原来的圆看长和宽：拼成的长方形两条长边正好等于圆的周长，所以单条长就是半个圆周长 πr；而长方形的宽，正好就是圆的半径 r。第三步，长方形面积等于长乘宽，把 πr 乘以 r 代入进去，自然就推出了圆的面积 S 等于 πr 的平方。记住“化曲为直”这四个字，下次遇到圆环或方中圆压轴题，再也不用死记硬背。',
  },
  parent: {
    title: '初中家长最容易踩的 3 个陪读误区，今晚就改',
    script:
      '很多家长每天晚上陪孩子写作业到十一点，结果成绩不升反降，亲子关系还越来越僵。其实只要避开下面三个陪读误区，孩子的学习效率至少翻一倍。第一，不要在孩子写错字或算错数的那一秒立刻打断纠错，等他整页写完再统一复盘，专注力才不会被切碎。第二，把每天问“你作业写完没有”换成“你今天准备先搞定哪一科”，把计划权和主动权还给孩子。第三，每周只盯住一个最薄弱的题型做闭环，不要一着急就全科盲目刷套卷。点赞收藏这条口播，今晚回家直接照着试三天。',
  },
};

const state = {
  token: localStorage.getItem(TOKEN_KEY) || '',
  user: null,
  styleId: 'structured_ppt',
  voiceId: 'zh_female_warm',
  speechRate: 1.0,
  ipPhotoUrls: [],
  tasks: [],
  pollTimer: null,
};

const el = (id) => document.getElementById(id);

function showToast(msg) {
  const node = el('toast');
  node.textContent = msg;
  node.classList.remove('hidden');
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => node.classList.add('hidden'), 2600);
}

async function api(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (state.token) {
    headers.Authorization = `Bearer ${state.token}`;
  }
  const resp = await fetch(`/api${path}`, { ...options, headers });
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    const err = new Error(data.message || data.error || `HTTP ${resp.status}`);
    err.code = data.error;
    throw err;
  }
  return data;
}

function estimateLocally() {
  const text = el('scriptInput').value.trim();
  const len = text.length;
  const estSec = len < 20 ? 0 : Math.max(15, Math.ceil(len / (4.15 * state.speechRate)));
  const unit = state.styleId === 'ip_photo_talk' ? 15 : 10;
  const minCredits = state.styleId === 'ip_photo_talk' ? 8 : 5;
  const frozen = len < 20 ? 0 : Math.max(minCredits, Math.ceil((estSec / 60) * unit));

  el('scriptStats').textContent = `${len} 字 · 预估 ${estSec}s · 约 ${frozen} 积分`;
  el('frozenCreditsDisplay').textContent = String(frozen);
  el('estDurationDisplay').textContent = `（约 ${estSec} 秒）`;
}

function renderAuthUI() {
  const loggedIn = Boolean(state.user);
  el('userChip').classList.toggle('hidden', !loggedIn);
  el('logoutBtn').classList.toggle('hidden', !loggedIn);
  el('openAuthBtn').textContent = loggedIn ? '切换账号' : '登录 / 注册';
  if (loggedIn) {
    el('userName').textContent = state.user.nickname || '创作者';
    el('userCredits').textContent = `${state.user.credits_balance} 分`;
  }
}

function renderPhotoPreviews() {
  const grid = el('photoPreviewGrid');
  el('photoCountBadge').textContent = `已上传 ${state.ipPhotoUrls.length} / 10 张`;
  grid.innerHTML = '';
  state.ipPhotoUrls.forEach((url, idx) => {
    const wrap = document.createElement('div');
    wrap.className = 'photo-thumb';
    const img = document.createElement('img');
    img.src = url;
    img.alt = `IP照片 ${idx + 1}`;
    const btn = document.createElement('button');
    btn.className = 'photo-remove';
    btn.type = 'button';
    btn.textContent = '×';
    btn.onclick = () => {
      state.ipPhotoUrls.splice(idx, 1);
      renderPhotoPreviews();
    };
    wrap.appendChild(img);
    wrap.appendChild(btn);
    grid.appendChild(wrap);
  });
}

function selectStyle(styleId) {
  state.styleId = styleId;
  document.querySelectorAll('.style-card').forEach((card) => {
    card.classList.toggle('active', card.dataset.style === styleId);
  });
  el('ipPhotoSection').classList.toggle('hidden', styleId !== 'ip_photo_talk');
  estimateLocally();
}

function selectVoice(voiceId) {
  state.voiceId = voiceId;
  document.querySelectorAll('.voice-pill').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.voice === voiceId);
  });
}

function selectRate(rate) {
  state.speechRate = rate;
  document.querySelectorAll('.rate-btn').forEach((btn) => {
    btn.classList.toggle('active', Number(btn.dataset.rate) === rate);
  });
  estimateLocally();
}

function openModal(id) {
  if (id === 'authModal') {
    el('authError').classList.add('hidden');
    setTimeout(() => el('authAccountInput').focus(), 20);
  } else if (id === 'redeemModal') {
    el('redeemError').classList.add('hidden');
    setTimeout(() => el('redeemCodeInput').focus(), 20);
  }
  el(id).classList.remove('hidden');
}

function closeModal(id) {
  el(id).classList.add('hidden');
}

function renderTasks() {
  const list = el('worksList');
  const empty = el('worksEmpty');
  if (!state.tasks.length) {
    empty.classList.remove('hidden');
    list.innerHTML = '';
    return;
  }
  empty.classList.add('hidden');
  list.innerHTML = '';

  state.tasks.forEach((task) => {
    const card = document.createElement('div');
    card.className = 'work-card';

    const styleName = task.style_id === 'ip_photo_talk' ? 'IP 照片口播' : '教研知识卡片';
    const statusMap = {
      queued: '排队中',
      scripting: '语义分镜 / 配音',
      rendering: '竖屏渲染中',
      completed: '已完成',
      failed: '已退回积分',
    };

    const top = document.createElement('div');
    top.className = 'work-top';
    top.innerHTML = `
      <div>
        <div class="work-title">${escapeHtml(task.title)}</div>
        <div class="work-meta">${styleName} · 预扣 ${task.frozen_credits} 分${
      task.status === 'completed'
        ? ` · 实长 ${task.actual_seconds}s · 实扣 ${task.actual_credits} 分${
            task.refunded_credits > 0 ? `（已退回 ${task.refunded_credits} 分）` : ''
          }`
        : ''
    }</div>
      </div>
      <span class="status-badge status-${task.status}">${statusMap[task.status] || task.status}</span>
    `;
    card.appendChild(top);

    if (['queued', 'scripting', 'rendering'].includes(task.status)) {
      const track = document.createElement('div');
      track.className = 'progress-track';
      track.innerHTML = `<div class="progress-fill" style="width:${Math.max(6, task.progress || 10)}%"></div>`;
      card.appendChild(track);
      const st = document.createElement('div');
      st.className = 'stage-text';
      st.textContent = `${task.stage_label || '处理中'} (${task.progress || 0}%)`;
      card.appendChild(st);
    }

    if (task.status === 'failed') {
      const err = document.createElement('div');
      err.className = 'form-error';
      err.textContent = `失败原因：${task.error_message || '渲染异常'}（预扣积分已全额退回）`;
      card.appendChild(err);
    }

    if (task.status === 'completed' && task.video_url) {
      const wrap = document.createElement('div');
      wrap.className = 'video-player-wrap';
      const video = document.createElement('video');
      video.controls = true;
      video.playsInline = true;
      video.preload = 'metadata';
      video.src = task.video_url;
      if (task.cover_url) video.poster = task.cover_url;
      wrap.appendChild(video);
      card.appendChild(wrap);

      let titles = [];
      try {
        titles = JSON.parse(task.publish_titles_json || '[]');
      } catch {}

      if (titles.length) {
        const tb = document.createElement('div');
        tb.className = 'titles-box';
        tb.innerHTML =
          `<strong>建议发布标题：</strong>` +
          titles.map((t, i) => `<div>${i + 1}. ${escapeHtml(t)}</div>`).join('');
        card.appendChild(tb);
      }

      const actions = document.createElement('div');
      actions.className = 'work-actions';

      const dl = document.createElement('a');
      dl.className = 'btn btn-pine btn-sm';
      dl.href = task.video_url;
      dl.download = `${task.id}.mp4`;
      dl.textContent = '下载 MP4 成片';
      actions.appendChild(dl);

      if (titles.length) {
        const cp = document.createElement('button');
        cp.className = 'btn btn-outline btn-sm';
        cp.type = 'button';
        cp.textContent = '复制发布标题';
        cp.onclick = async () => {
          await navigator.clipboard.writeText(titles.join('\n'));
          showToast('已复制 3 组发布标题');
        };
        actions.appendChild(cp);
      }

      const reuse = document.createElement('button');
      reuse.className = 'btn btn-chip';
      reuse.type = 'button';
      reuse.textContent = '回填文案换模板';
      reuse.onclick = () => {
        el('titleInput').value = task.title;
        el('scriptInput').value = task.script_text;
        estimateLocally();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        showToast('已回填文案，可切换风格再出一版');
      };
      actions.appendChild(reuse);

      card.appendChild(actions);
    }

    list.appendChild(card);
  });
}

function escapeHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function refreshBootstrap() {
  try {
    const boot = await api('/public/bootstrap?track=edu');
    if (boot.seedBatch) {
      el('seedPill').textContent = `首批体验码剩 ${boot.seedBatch.remainingCodes} / ${boot.seedBatch.maxCodes} 席`;
    }
  } catch {}
}

async function refreshMeAndTasks() {
  if (!state.token) {
    state.user = null;
    state.tasks = [];
    renderAuthUI();
    renderTasks();
    return;
  }
  try {
    const [meRes, taskRes] = await Promise.all([api('/me'), api('/tasks')]);
    state.user = meRes.user;
    state.tasks = taskRes.items || [];
    renderAuthUI();
    renderTasks();
    schedulePolling();
  } catch (err) {
    if (err.code === 'UNAUTHORIZED') {
      state.token = '';
      localStorage.removeItem(TOKEN_KEY);
      state.user = null;
      state.tasks = [];
      renderAuthUI();
      renderTasks();
    }
  }
}

function schedulePolling() {
  clearTimeout(state.pollTimer);
  const hasActive = state.tasks.some((t) => ['queued', 'scripting', 'rendering'].includes(t.status));
  if (hasActive && state.token) {
    state.pollTimer = setTimeout(refreshMeAndTasks, 2500);
  }
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('读取图片失败'));
    reader.readAsDataURL(file);
  });
}

async function handlePhotoUpload(files) {
  if (!state.token) {
    openModal('authModal');
    return;
  }
  const list = Array.from(files || []).slice(0, 10 - state.ipPhotoUrls.length);
  for (const file of list) {
    try {
      const dataUrl = await fileToDataUrl(file);
      const res = await api('/uploads/ip-photo', {
        method: 'POST',
        body: JSON.stringify({ filename: file.name, dataUrl }),
      });
      state.ipPhotoUrls.push(res.url);
      renderPhotoPreviews();
    } catch (err) {
      showToast(err.message || '图片上传失败');
    }
  }
}

async function performLogin(account, nickname, code = '') {
  const errBox = el('authError');
  errBox.classList.add('hidden');
  try {
    const res = await api('/auth/web-login', {
      method: 'POST',
      body: JSON.stringify({ account, nickname }),
    });
    state.token = res.token;
    localStorage.setItem(TOKEN_KEY, res.token);

    if (code) {
      try {
        await api('/redeem', { method: 'POST', body: JSON.stringify({ code }) });
        showToast('登录成功，并已兑换 +300 积分！');
      } catch (rErr) {
        showToast(`登录成功（兑换码提示：${rErr.message}）`);
      }
    } else {
      showToast(res.isNewUser ? '注册成功，已赠送 150 积分！' : '欢迎回来');
    }

    closeModal('authModal');
    await Promise.all([refreshBootstrap(), refreshMeAndTasks()]);
  } catch (err) {
    errBox.textContent = err.message;
    errBox.classList.remove('hidden');
  }
}

async function handleLogin() {
  const account = el('authAccountInput').value.trim();
  const nickname = el('authNicknameInput').value.trim();
  const code = el('authCodeInput').value.trim();
  await performLogin(account, nickname, code);
}

async function handleQuickGuestLogin() {
  let guestId = localStorage.getItem(GUEST_KEY);
  if (!guestId) {
    guestId = `guest_${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(GUEST_KEY, guestId);
  }
  const code = el('authCodeInput').value.trim();
  await performLogin(guestId, '试用老师', code);
}

async function handleRedeem() {
  if (!state.token) {
    closeModal('redeemModal');
    openModal('authModal');
    return;
  }
  const errBox = el('redeemError');
  errBox.classList.add('hidden');
  const code = el('redeemCodeInput').value.trim();
  try {
    const res = await api('/redeem', {
      method: 'POST',
      body: JSON.stringify({ code }),
    });
    el('redeemCodeInput').value = '';
    closeModal('redeemModal');
    showToast(`兑换成功！+${res.creditsGranted} 积分已到账`);
    await Promise.all([refreshBootstrap(), refreshMeAndTasks()]);
  } catch (err) {
    errBox.textContent = err.message;
    errBox.classList.remove('hidden');
  }
}

async function handleSubmitTask() {
  if (!state.token) {
    openModal('authModal');
    return;
  }
  const scriptText = el('scriptInput').value.trim();
  if (scriptText.length < 20) {
    showToast('文案至少需要 20 个字');
    return;
  }
  const btn = el('submitTaskBtn');
  btn.disabled = true;
  btn.textContent = '提交任务中...';
  try {
    await api('/tasks', {
      method: 'POST',
      body: JSON.stringify({
        trackId: 'edu',
        styleId: state.styleId,
        aspectRatio: '9:16',
        title: el('titleInput').value.trim() || undefined,
        scriptText,
        voiceId: state.voiceId,
        speechRate: state.speechRate,
        bgmEnabled: el('bgmCheckbox').checked,
        ipPhotoUrls: state.styleId === 'ip_photo_talk' ? state.ipPhotoUrls : [],
      }),
    });
    showToast('已加入渲染队列，正在制作成片');
    await refreshMeAndTasks();
  } catch (err) {
    showToast(err.message || '提交失败');
    if (err.code === 'INSUFFICIENT_CREDITS') {
      openModal('redeemModal');
    }
  } finally {
    btn.disabled = false;
    btn.textContent = '立即生成 9:16 教研视频';
  }
}

function bindEvents() {
  document.querySelectorAll('[data-demo]').forEach((btn) => {
    btn.onclick = () => {
      const demo = DEMOS[btn.dataset.demo];
      if (!demo) return;
      el('titleInput').value = demo.title;
      el('scriptInput').value = demo.script;
      estimateLocally();
    };
  });

  el('clearScriptBtn').onclick = () => {
    el('titleInput').value = '';
    el('scriptInput').value = '';
    estimateLocally();
  };

  el('scriptInput').addEventListener('input', estimateLocally);

  document.querySelectorAll('.style-card').forEach((c) => {
    c.onclick = () => selectStyle(c.dataset.style);
  });

  document.querySelectorAll('.voice-pill').forEach((v) => {
    v.onclick = () => selectVoice(v.dataset.voice);
  });

  document.querySelectorAll('.rate-btn').forEach((r) => {
    r.onclick = () => selectRate(Number(r.dataset.rate));
  });

  el('pickPhotoBtn').onclick = () => el('photoFileInput').click();
  el('photoFileInput').onchange = (e) => {
    handlePhotoUpload(e.target.files);
    e.target.value = '';
  };

  el('openAuthBtn').onclick = () => openModal('authModal');
  el('openRedeemBtn').onclick = () => {
    if (!state.token) openModal('authModal');
    else openModal('redeemModal');
  };
  el('logoutBtn').onclick = () => {
    state.token = '';
    localStorage.removeItem(TOKEN_KEY);
    refreshMeAndTasks();
    showToast('已退出登录');
  };

  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.onclick = () => closeModal(btn.dataset.closeModal);
  });

  el('confirmAuthBtn').onclick = handleLogin;
  el('quickGuestBtn').onclick = handleQuickGuestLogin;
  el('confirmRedeemBtn').onclick = handleRedeem;
  el('submitTaskBtn').onclick = handleSubmitTask;
  el('refreshTasksBtn').onclick = refreshMeAndTasks;

  ['authAccountInput', 'authNicknameInput', 'authCodeInput'].forEach((id) => {
    el(id).addEventListener('keydown', (e) => {
      if (e.key === 'Enter') handleLogin();
    });
  });
  el('redeemCodeInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') handleRedeem();
  });
}

bindEvents();
estimateLocally();
refreshBootstrap();
refreshMeAndTasks();
