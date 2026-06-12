import api from './api.js';

const AVATAR_ICONS = {
  '兔子村民': '🐰', '小熊村民': '🐻', '狐狸村民': '🦊',
  '经典农场主': '🧑‍🌾', '神秘稻草人': '🎭', '猫咪旅人': '🐱',
};

const PROFESSION_PERKS = {
  '农夫': '每天可收获一次虚拟金币，用于装饰你的小房子',
  '牧羊人': '可领养一只小动物在房子周围漫步',
  '烘焙师': '能在面包工坊为他人制作虚拟礼物',
  '园丁': '可以给房子种植独特的植物装饰',
  '旅行商人': '定期收到来自远方的神秘包裹',
  '吟游诗人': '可在留言板发布带音乐🎵的留言',
};

class App {
  constructor(scene) {
    this.scene = scene;
    this.currentUser = null;
    this.soundEnabled = true;
    this.panels = { messages: true, bulletin: false };

    this.elements = {
      loading: document.getElementById('loading-screen'),
      msgList: document.getElementById('messages-list'),
      msgInput: document.getElementById('msg-input'),
      modalOverlay: document.getElementById('modal-overlay'),
      bulletinList: document.getElementById('bulletins-list'),
      userArea: document.getElementById('user-area'),
      userPanel: document.getElementById('user-panel'),
      butlerChat: document.getElementById('butler-chat'),
      butlerInput: document.getElementById('butler-input'),
      gardenModal: document.getElementById('garden-modal'),
      panelMessages: document.getElementById('panel-messages'),
      panelBulletin: document.getElementById('panel-bulletin'),
      notifContainer: document.getElementById('notification-container'),
      controlsHint: document.getElementById('controls-hint'),
    };

    this.init();
  }

  async init() {
    this.bindEvents();
    this.initAuthForms();
    this.initButler();
    this.initWishModal();

    this.scene.onInteract = (type, data) => this.handleInteraction(type, data);

    const token = api.getToken();
    if (token) {
      try {
        const state = await api.getFarmState();
        const me = state.users.find(u => u.username === this._getStoredUsername());
        if (me) {
          api.setToken(token);
          this.currentUser = me;
          this.updateUIForLogin();
        }
      } catch (e) {
        api.clearToken();
      }
    }

    await this.loadFarmState();
    this.loadBulletins();
    this.loadMessages();
    this.updateStats();

    setInterval(() => this.updateStats(), 30000);
    setInterval(() => this.loadMessages(), 15000);
  }

  bindEvents() {
    document.getElementById('btn-login-register').addEventListener('click', () => this.showAuthModal());
    document.getElementById('modal-close-auth').addEventListener('click', () => this.hideAuthModal());
    document.getElementById('btn-bulletin').addEventListener('click', () => this.togglePanel('bulletin'));
    document.getElementById('btn-directory').addEventListener('click', () => this.togglePanel('directory'));
    document.getElementById('btn-shop').addEventListener('click', () => this.toggleShop());
    document.getElementById('shop-panel-close').addEventListener('click', () => {
      document.getElementById('shop-panel').style.display = 'none';
    });
    document.getElementById('tree-close').addEventListener('click', () => {
      document.getElementById('tree-modal').style.display = 'none';
    });
    document.getElementById('btn-messages').addEventListener('click', () => this.togglePanel('messages'));
    document.getElementById('btn-send-msg').addEventListener('click', () => this.sendMessage());
    document.getElementById('btn-sound').addEventListener('click', () => this.toggleSound());
    document.getElementById('btn-help').addEventListener('click', () => this.showHelp());
    document.getElementById('btn-logout').addEventListener('click', () => this.logout());
    document.getElementById('btn-update-status').addEventListener('click', () => this.updateStatus());
    document.getElementById('farm-logo').addEventListener('click', () => this.showGardenStatus());
    document.getElementById('garden-close').addEventListener('click', () => {
      document.getElementById('garden-modal').style.display = 'none';
    });
    document.getElementById('btn-weather-info').addEventListener('click', () => this.toggleWeather());

    document.querySelectorAll('.panel-close').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const panelId = e.target.dataset.panel;
        if (panelId) {
          document.getElementById(panelId).classList.add('hidden');
          this.panels[panelId.replace('panel-', '')] = false;
        }
      });
    });

    this.elements.msgInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        this.sendMessage();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') this.hideAuthModal();
      if (e.key === 'm' && !e.ctrlKey && document.activeElement === document.body) {
        this.elements.panelMessages.classList.toggle('hidden');
      }
      if (e.key === 'b' && !e.ctrlKey && document.activeElement === document.body) {
        this.togglePanel('bulletin');
      }
    });

    document.getElementById('modal-overlay').addEventListener('click', (e) => {
      if (e.target === e.currentTarget) this.hideAuthModal();
    });
  }

  initAuthForms() {
    document.querySelectorAll('.switch-tab').forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const tab = e.target.dataset.tab;
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
        document.querySelectorAll('.auth-form').forEach(f => f.classList.toggle('active', f.id === `form-${tab}`));
      });
    });

    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const tab = btn.dataset.tab;
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b === btn));
        document.querySelectorAll('.auth-form').forEach(f => f.classList.toggle('active', f.id === `form-${tab}`));
      });
    });

    document.getElementById('form-login').addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleLogin();
    });

    document.getElementById('form-register').addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleRegister();
    });

    document.querySelectorAll('.avatar-option').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.avatar-option').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        document.getElementById('avatar-label').textContent = btn.dataset.avatar;
      });
    });

    document.querySelectorAll('.prof-option').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.prof-option').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        document.getElementById('prof-desc').textContent = PROFESSION_PERKS[btn.dataset.prof] || '';
      });
    });
  }

  initButler() {
    document.getElementById('butler-toggle').addEventListener('click', () => {
      document.getElementById('butler-widget').classList.toggle('collapsed');
    });

    document.getElementById('btn-butler-send').addEventListener('click', () => this.sendButlerMessage());
    document.getElementById('butler-input').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        this.sendButlerMessage();
      }
    });
  }

  showAuthModal() {
    this.elements.modalOverlay.style.display = 'flex';
  }

  hideAuthModal() {
    this.elements.modalOverlay.style.display = 'none';
  }

  _getSelectedAvatar() {
    const active = document.querySelector('.avatar-option.active');
    return active ? active.dataset.avatar : '经典农场主';
  }

  _getSelectedProfession() {
    const active = document.querySelector('.prof-option.active');
    return active ? active.dataset.prof : '农夫';
  }

  async handleLogin() {
    const username = document.getElementById('login-username').value.trim();
    const password = document.getElementById('login-password').value.trim();
    if (!username || !password) return this.notify('请填写完整', 'error');

    try {
      const result = await api.login(username, password);
      api.setToken(result.access_token);
      this.currentUser = result.user;
      localStorage.setItem('farm_username', username);
      this.hideAuthModal();
      this.updateUIForLogin();
      await this.loadFarmState();
      this.notify('欢迎回家，' + username + '！', 'success');
    } catch (e) {
      this.notify(e.message, 'error');
    }
  }

  async handleRegister() {
    const username = document.getElementById('reg-username').value.trim();
    const password = document.getElementById('reg-password').value.trim();
    const avatar = this._getSelectedAvatar();
    const profession = this._getSelectedProfession();
    const motto = document.getElementById('reg-motto').value.trim();

    if (!username || !password) return this.notify('请填写完整信息', 'error');
    if (username.length < 2) return this.notify('昵称至少2个字', 'error');
    if (password.length < 4) return this.notify('密码至少4位', 'error');

    try {
      const result = await api.register(username, password, avatar, profession, motto);
      api.setToken(result.access_token);
      this.currentUser = result.user;
      localStorage.setItem('farm_username', username);
      this.hideAuthModal();
      this.updateUIForLogin();
      this.notify('欢迎入住！你的小房子正在晨雾中建造... 🏠', 'success');
      await this.loadFarmState();
      await this.loadBulletins();
      this.scene.triggerPetals();
    } catch (e) {
      this.notify(e.message, 'error');
    }
  }

  logout() {
    api.clearToken();
    this.currentUser = null;
    localStorage.removeItem('farm_username');
    document.getElementById('user-area').innerHTML = '<button class="btn-primary" id="btn-login-register">🏡 入住农场</button>';
    document.getElementById('btn-login-register').addEventListener('click', () => this.showAuthModal());
    document.getElementById('user-panel').style.display = 'none';
    document.getElementById('message-input-area').style.display = 'none';
    document.getElementById('backpack-section').style.display = 'none';
    this.notify('下次再来哦~ 老面包会一直等你。', 'info');
  }

  updateUIForLogin() {
    if (!this.currentUser) return;
    document.getElementById('user-area').innerHTML = `
      <span class="user-mini" id="user-mini-btn">
        <span class="user-avatar-icon">${AVATAR_ICONS[this.currentUser.avatar_type] || '🧑‍🌾'}</span>
        <span class="user-name-mini">${this.currentUser.username}</span>
      </span>`;
    document.getElementById('user-mini-btn').addEventListener('click', () => this.toggleUserPanel());
    document.getElementById('message-input-area').style.display = 'flex';

    document.getElementById('up-avatar').textContent = AVATAR_ICONS[this.currentUser.avatar_type] || '🧑‍🌾';
    document.getElementById('up-name').textContent = this.currentUser.username;
    document.getElementById('up-profession').textContent = this.currentUser.profession;
    document.getElementById('up-gold').textContent = this.currentUser.gold;
    document.getElementById('up-house').textContent = '#' + (this.currentUser.house_number || '?');
    document.getElementById('up-region').textContent = this.currentUser.region;
    document.getElementById('up-status').value = this.currentUser.status_message || '';
    this.loadBackpack();
  }

  toggleUserPanel() {
    const panel = document.getElementById('user-panel');
    panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
  }

  async updateStatus() {
    const status = document.getElementById('up-status').value.trim();
    if (!status) return;
    try {
      await api.updateMe({ status_message: status });
      this.currentUser.status_message = status;
      this.notify('心情已更新~', 'success');
    } catch (e) {
      this.notify(e.message, 'error');
    }
  }

  _getStoredUsername() {
    return localStorage.getItem('farm_username') || '';
  }

  async loadFarmState() {
    try {
      const state = await api.getFarmState();
      for (const user of state.users) {
        const houseData = state.houses.find(h => h.user_id === user.id);
        if (houseData) {
          this.scene.addHouse(user, houseData);
        }
      }

      const prevMilestones = JSON.parse(localStorage.getItem('seen_milestones') || '[]');
      for (const ms of state.milestones) {
        if (!prevMilestones.includes(ms.type)) {
          this.notify('🎉 ' + ms.description, 'milestone');
          prevMilestones.push(ms.type);
        }
      }
      localStorage.setItem('seen_milestones', JSON.stringify(prevMilestones));

      document.getElementById('stat-users').textContent = state.total_users;
    } catch (e) {
      console.warn('Failed to load farm state:', e.message);
    }
  }

  async loadMessages() {
    try {
      const msgs = await api.getMessages('public');
      const list = this.elements.msgList;
      if (msgs.length === 0) {
        list.innerHTML = '<div class="empty-hint">还没有留言，来做第一个打招呼的人吧~</div>';
        return;
      }
      list.innerHTML = '';
      const displayMsgs = [...msgs].reverse();
      for (const msg of displayMsgs) {
        const time = msg.created_at ? new Date(msg.created_at).toLocaleString('zh-CN', {
          month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit',
        }) : '刚刚';
        list.innerHTML += `
          <div class="msg-item">
            <div class="msg-header">
              <span class="msg-avatar">${AVATAR_ICONS[msg.sender_avatar] || '🧑‍🌾'}</span>
              <span class="msg-sender">${this._escapeHtml(msg.sender_name)}</span>
              <span class="msg-prof">${msg.sender_profession || '农夫'}</span>
              <span class="msg-time">${time}</span>
            </div>
            <div class="msg-content">${this._escapeHtml(msg.content)}</div>
          </div>`;
      }
      list.scrollTop = list.scrollHeight;
      document.getElementById('stat-msgs').textContent = msgs.length;
    } catch (e) {
      console.warn('Failed to load messages:', e.message);
    }
  }

  async sendMessage() {
    const content = this.elements.msgInput.value.trim();
    if (!content) return;
    if (!this.currentUser) {
      this.notify('请先登录再留言哦~', 'error');
      return;
    }
    try {
      await api.sendMessage(content);
      this.elements.msgInput.value = '';
      await this.loadMessages();
      this.notify('留言已贴在公告栏旁边的梧桐树上~ 🌳', 'success');
    } catch (e) {
      this.notify(e.message, 'error');
    }
  }

  async loadBulletins() {
    try {
      const bulletins = await api.getBulletins();
      const list = this.elements.bulletinList;
      if (bulletins.length === 0) {
        list.innerHTML = '<div class="empty-hint">暂无公告</div>';
        return;
      }
      list.innerHTML = '';
      for (const b of bulletins) {
        const date = b.created_at ? new Date(b.created_at).toLocaleDateString('zh-CN') : '';
        list.innerHTML += `
          <div class="bulletin-item">
            <h3>📌 ${this._escapeHtml(b.title)}</h3>
            <p>${this._escapeHtml(b.content)}</p>
            <div class="bulletin-date">${date} ${b.task_type ? '· 🎯 农场任务' : ''}</div>
          </div>`;
      }

      try {
        const stats = await api.getStats();
        if (stats.pioneers && stats.pioneers.length > 0) {
          list.innerHTML += `<div style="margin-top:15px;padding-top:10px;border-top:1px solid #eee;">
            <h4 style="color:var(--soft-brown);margin-bottom:8px;">🏅 土地开垦顺序榜</h4><div class="pioneer-list"></div></div>`;
          const pioneerList = list.querySelector('.pioneer-list');
          stats.pioneers.forEach((p, i) => {
            pioneerList.innerHTML += `
              <div class="pioneer-item" data-user-id="${p.username}">
                <span class="pioneer-avatar">${AVATAR_ICONS[p.avatar_type] || '🧑‍🌾'}</span>
                <span class="pioneer-name">${this._escapeHtml(p.username)}</span>
                <span class="pioneer-house">🏠 #${p.house_number}</span>
              </div>`;
          });
        }
      } catch (e) { /* stats optional */ }
    } catch (e) {
      console.warn('Failed to load bulletins:', e.message);
    }
  }

  async updateStats() {
    try {
      const stats = await api.getStats();
      document.getElementById('stat-users').textContent = stats.total_users || 0;
      document.getElementById('stat-today').textContent = stats.today_new_users || 0;
    } catch (e) { /* silent */ }
  }

  togglePanel(name) {
    const panel = document.getElementById('panel-' + name);
    const visible = !panel.classList.contains('hidden');
    if (visible) {
      panel.classList.add('hidden');
      this.panels[name] = false;
    } else {
      panel.classList.remove('hidden');
      this.panels[name] = true;
      if (name === 'bulletin') this.loadBulletins();
      if (name === 'messages') this.loadMessages();
      if (name === 'directory') this.loadDirectory();
    }
  }

  async sendButlerMessage() {
    const input = document.getElementById('butler-input');
    const msg = input.value.trim();
    if (!msg) return;
    input.value = '';

    const chat = this.elements.butlerChat;
    chat.innerHTML += `
      <div class="chat-msg user">
        <span class="chat-avatar">${this.currentUser ? AVATAR_ICONS[this.currentUser.avatar_type] || '🧑‍🌾' : '👤'}</span>
        <span class="chat-text">${this._escapeHtml(msg)}</span>
      </div>`;

    try {
      const reply = await api.chatWithButler(msg);
      chat.innerHTML += `
        <div class="chat-msg butler">
          <span class="chat-avatar">🥖</span>
          <span class="chat-text">${this._escapeHtml(reply.butler_reply)}</span>
        </div>`;
    } catch (e) {
      chat.innerHTML += `
        <div class="chat-msg butler">
          <span class="chat-avatar">🥖</span>
          <span class="chat-text">嗯...老面包正在烤面包，请稍后再来聊~ 🍞</span>
        </div>`;
    }
    chat.scrollTop = chat.scrollHeight;
  }

  async showGardenStatus() {
    try {
      const status = await api.getGardenStatus();
      const modal = document.getElementById('garden-modal');
      const titles = {
        'visible': '🌿 迷雾中的花园',
        'glimpse': '🔍 虚掩的门扉',
        'partially_open': '🌅 半开的秘密花园',
        'fully_open': '🌸 老面包的秘密花园',
      };
      document.getElementById('garden-title').textContent = titles[status.status] || '🌿 迷雾中的花园';
      document.getElementById('garden-hint').textContent = status.hint;
      const progress = Math.min(100, (status.requirements.current / status.requirements.fully_open) * 100);
      document.getElementById('garden-fill').style.width = progress + '%';
      document.getElementById('garden-detail').textContent =
        `进度：${status.requirements.current} / ${status.requirements.fully_open} 位居民`;
      modal.style.display = 'block';
    } catch (e) {
      this.notify('花园还在沉睡中...', 'info');
    }
  }

  toggleSound() {
    this.soundEnabled = !this.soundEnabled;
    document.getElementById('btn-sound').textContent = this.soundEnabled ? '🔊' : '🔇';

    const bgm = document.getElementById('bgm');
    if (!this.soundEnabled) {
      bgm.pause();
    } else {
      this._playBGM();
    }
  }

  _playBGM() {
    const bgm = document.getElementById('bgm');
    bgm.volume = 0.3;
    const ctx = new (window.AudioContext || window.webkitAudioContext)();

    const playNote = (freq, start, dur, gainVal = 0.05, type = 'sine') => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(gainVal, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + dur);
    };

    const melody = [
      523, 587, 659, 698, 784, 698, 659, 587,
      523, 659, 784, 880, 784, 659, 587, 523,
    ];
    const startTime = ctx.currentTime;
    melody.forEach((freq, i) => {
      playNote(freq, startTime + i * 0.5, 0.4, 0.04);
    });

    setTimeout(() => this._playBGM(), melody.length * 500);
  }

  toggleWeather() {
    if (this.scene.weather === 'clear') {
      this.scene.triggerRain();
      this.notify('🌧️ 农场下起了小雨...空气中弥漫着泥土的清香', 'info');
      setTimeout(() => {
        this.scene.stopRain();
        this.notify('🌈 雨停了！天空中出现了一道彩虹', 'info');
      }, 20000);
    } else {
      this.scene.stopRain();
      this.notify('☀️ 雨停了！', 'info');
    }
  }

  showHelp() {
    const msg = '🏡 欢迎来到老面包的农场！\n\n'
      + '🖱️ 鼠标拖拽旋转视角 | 滚轮缩放 | 右键平移\n'
      + '⌨️ 快捷键：M=留言板 B=公告栏 ESC=关闭弹窗\n'
      + '💬 右下角可以和老面包管家聊天\n'
      + '🌙 农场会根据时间变换昼夜\n'
      + '🔍 点击左上角LOGO查看秘密花园进度\n'
      + '📋 点击公告栏按钮查看农场动态\n\n'
      + '核心信念：每一间房子，都是一颗归来的心。';
    alert(msg);
  }

  notify(message, type = 'info') {
    const icons = { success: '✨', error: '❌', info: '💡', milestone: '🎉' };
    const titles = { success: '成功', error: '提示', info: '消息', milestone: '喜讯' };
    const el = document.createElement('div');
    el.className = 'notification';
    el.innerHTML = `
      <span class="notif-icon">${icons[type]}</span>
      <div>
        <div class="notif-title">${titles[type]}</div>
        <div class="notif-text">${message}</div>
      </div>`;
    this.elements.notifContainer.appendChild(el);
    setTimeout(() => {
      el.classList.add('removing');
      setTimeout(() => el.remove(), 400);
    }, 4000);
  }

  _escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  handleInteraction(type, data) {
    if (type === 'wishingWell') {
      if (!this.currentUser) { this.notify('请先登录~', 'error'); return; }
      if (this.currentUser.gold < 5) { this.notify('许愿需要5金币，你的金币不够哦~ 🪙', 'error'); return; }
      this.showWishModal();
    } else if (type === 'swing') {
      this.notify('荡啊荡，烦恼都飞走了~ 🍃', 'info');
      window.farmScene.flyTo(28, 0, 25);
    } else if (type === 'ownHouse') {
      if (!this.currentUser) return;
      api.getFarmState().then(state => {
        const house = state.houses.find(h => h.user_id === this.currentUser.id);
        if (house && house.has_fence) {
          this.notify('你的围栏已经建好了~ 🏡', 'info');
        } else {
          if (confirm('花费100金币建造围栏，让你的小房子更温馨？')) {
            api.buildFence().then(r => {
              this.currentUser.gold = r.gold;
              this.updateUIForLogin();
              this.notify('围栏已建成！-100金币', 'success');
              this.loadFarmState();
            }).catch(e => this.notify(e.message, 'error'));
          }
        }
      });
    } else if (type === 'orchardTree') {
      this.showTreeDetail(data);
    }
  }

  showTreeDetail(data) {
    const treeId = data.treeId;
    const treeType = data.treeType;
    api.getOrchardTrees().then(trees => {
      const t = trees.find(tr => tr.id === treeId);
      if (!t) return;
      const modal = document.getElementById('tree-modal');
      modal.style.display = 'flex';
      document.getElementById('tree-title').textContent = `🌳 ${treeType}树 #${treeId}`;
      const detail = document.getElementById('tree-detail');
      const btn = document.getElementById('btn-harvest');
      if (t.mature) {
        detail.innerHTML = `✅ 已成熟，可以采摘！<br>📊 已采摘 ${t.harvest_count} 次`;
        btn.style.display = '';
        btn.onclick = () => {
          if (!this.currentUser) { this.notify('请先登录~', 'error'); return; }
          api.harvestTree(treeId).then(r => {
            this.notify(`采摘了 ${r.emoji} ${r.harvested}！+${r.gold}金币`, 'success');
            this.loadBackpack();
            modal.style.display = 'none';
            if (this.currentUser) this.currentUser.gold += r.gold;
            this.updateUIForLogin();
          }).catch(e => this.notify(e.message, 'error'));
        };
      } else {
        const mins = Math.floor(t.remaining_seconds / 60);
        const secs = t.remaining_seconds % 60;
        detail.innerHTML = `⏳ 生长中... 还需 ${mins}分${secs}秒<br>📊 已采摘 ${t.harvest_count} 次`;
        btn.style.display = 'none';
      }
    });
  }


  loadBackpack() {
    if (!this.currentUser) return;
    api.getBackpack().then(items => {
      const section = document.getElementById('backpack-section');
      const container = document.getElementById('backpack-items');
      section.style.display = 'block';
      if (items.length === 0) {
        container.innerHTML = '<span style="color:#999;font-size:12px;">空空如也~</span>';
        return;
      }
      container.innerHTML = items.map(i => `<span class="bp-item">${i.emoji}×${i.quantity}</span>`).join('');
    });
  }

  showWishModal() {
    document.getElementById('wish-modal').style.display = 'flex';
    document.getElementById('wish-input').value = '';
    document.getElementById('wish-result').style.display = 'none';
    document.getElementById('btn-submit-wish').style.display = '';
    document.getElementById('wish-input').style.display = '';
  }

  initWishModal() {
    document.getElementById('btn-submit-wish').addEventListener('click', () => {
      const wish = document.getElementById('wish-input').value.trim();
      if (!wish) { this.notify('写下愿望再投币哦~ 🪙', 'error'); return; }
      document.getElementById('wish-input').style.display = 'none';
      document.getElementById('btn-submit-wish').style.display = 'none';
      // Deduct 5 gold
      if (this.currentUser) {
        this.currentUser.gold = Math.max(0, this.currentUser.gold - 5);
        this.updateUIForLogin();
        api.updateMe({ gold: this.currentUser.gold }).catch(() => {});
      }
      const fortunes = [
        '老面包收到了你的愿望，他会帮你实现的~ 🌟', '硬币沉入水底，愿望升上天空... ✨',
        '星光湖的天鹅听到了，正在传递你的心愿 🦢', '面包树上的果子摇了摇，好像知道了什么 🍞',
        '风车转了转，把你的愿望吹向远方 🌬️', '今晚的月亮会格外明亮，守护你的心愿 🌕',
        '许愿井里的水泛起涟漪，愿望已送达 💫', '果园的果实更甜了，那是你的心愿在生长 🍎',
      ];
      const result = document.getElementById('wish-result');
      result.innerHTML = `<span class="wish-echo">"${this._escapeHtml(wish)}"</span><br><br>${fortunes[Math.floor(Math.random() * fortunes.length)]}`;
      result.style.display = 'block';
    });
    document.getElementById('wish-close').addEventListener('click', () => {
      document.getElementById('wish-modal').style.display = 'none';
    });
    document.querySelector('.wish-overlay').addEventListener('click', (e) => {
      if (e.target.classList.contains('wish-overlay')) document.getElementById('wish-modal').style.display = 'none';
    });
  }

  async loadDirectory() {
    try {
      const state = await api.getFarmState();
      const list = document.getElementById('directory-list');

      const landmarks = [
        { name: '老面包雕像', icon: '🥖', detail: '🏛️ 农场中心', pos: { x: 0, y: 3, z: 0 } },
        { name: '秘密花园', icon: '🌸', detail: '🔮 农场深处 · 迷雾中的大门', pos: { x: -35, y: 3, z: 15 } },
        { name: '🍎 果园', icon: '🍎', detail: '🌳 16棵果树 · 四种水果', pos: { x: -30, y: 3, z: -10 } },
        { name: '🐾 动物乐园', icon: '🐾', detail: '🦒🐘🐑🐄🐔🦚 · 五大区域', pos: { x: 35, y: 3, z: -18 } },
        { name: '🌊 星光湖', icon: '🌊', detail: '🦢 天鹅 · 睡莲 · 湖景', pos: { x: -10, y: 3, z: -25 } },
        { name: '🌬️ 风车', icon: '🌬️', detail: '⚙️ 自动旋转 · 风车磨坊旁', pos: { x: 16, y: 5, z: -14 } },
        { name: '⛲ 许愿井', icon: '⛲', detail: '✨ 点击许愿 · 随机祝福', pos: { x: -3, y: 3, z: -3 } },
        { name: '🪑 秋千', icon: '🪑', detail: '🌳 大树下 · 点击飞过去', pos: { x: 28, y: 3, z: 25 } },
        { name: '🌾 麦田', icon: '🌾', detail: '🌿 随风摇曳 · 稻草人守护', pos: { x: 8, y: 3, z: -22 } },
      ];

      let html = '<div class="directory-count">📍 农场地点</div>';
      for (const lm of landmarks) {
        html += `
          <div class="directory-item landmark" data-x="${lm.pos.x}" data-y="${lm.pos.y}" data-z="${lm.pos.z}">
            <span class="dir-avatar">${lm.icon}</span>
            <div class="dir-info">
              <div class="dir-name">${lm.name}</div>
              <div class="dir-detail">${lm.detail}</div>
            </div>
            <button class="dir-goto">📍</button>
          </div>`;
      }

      if (state.users && state.users.length > 0) {
        html += '<div class="directory-count" style="margin-top:12px;">🏠 居民 (' + state.total_users + '位)</div>';
        const regionIcons = {
          '晨雾田园区': '🌅', '风车磨坊旁': '🌬️', '星光湖畔区': '✨',
          '老面包的果园': '🍎', '秘密隧道入口': '🔮',
        };
        for (const u of state.users) {
          const icon = AVATAR_ICONS[u.avatar_type] || '🧑‍🌾';
          const regionIcon = regionIcons[u.region] || '🏡';
          html += `
            <div class="directory-item" data-user-id="${u.id}">
              <span class="dir-avatar">${icon}</span>
              <div class="dir-info">
                <div class="dir-name">${this._escapeHtml(u.username)} <span class="dir-house">#${u.house_number || '?'}</span></div>
                <div class="dir-detail">${regionIcon} ${this._escapeHtml(u.region)} · ${this._escapeHtml(u.profession)}</div>
              </div>
              <button class="dir-goto" data-user-id="${u.id}">📍</button>
            </div>`;
        }
      }

      list.innerHTML = html;
      list.querySelectorAll('.directory-item').forEach(el => {
        el.addEventListener('click', (e) => {
          e.stopPropagation();
          const uid = el.dataset.userId;
          if (uid && window.farmScene) {
            window.farmScene.focusOnHouse(parseInt(uid));
          } else if (el.dataset.x && window.farmScene) {
            window.farmScene.flyTo(
              parseFloat(el.dataset.x),
              parseFloat(el.dataset.y),
              parseFloat(el.dataset.z)
            );
          }
        });
      });
    } catch (e) {
      document.getElementById('directory-list').innerHTML = '<div class="empty-hint">加载失败</div>';
    }
  }

  toggleShop() {
    const panel = document.getElementById('shop-panel');
    panel.style.display = panel.style.display === 'flex' ? 'none' : 'flex';
    if (panel.style.display === 'flex') this.renderShop();
    document.querySelector('.shop-overlay').addEventListener('click', (e) => {
      if (e.target.classList.contains('shop-overlay')) panel.style.display = 'none';
    }, { once: true });
  }

  renderShop() {
    const products = [
      { cat: '🌾 种子肥料', items: [
        { name: '蔬菜种子大全', desc: '番茄、黄瓜、辣椒等200+品种', url: 'https://search.jd.com/Search?keyword=蔬菜种子', icon: '🌱' },
        { name: '有机复合肥', desc: '果树花卉通用缓释肥', url: 'https://search.jd.com/Search?keyword=有机复合肥', icon: '🧪' },
        { name: '营养土', desc: '育苗基质多肉通用土', url: 'https://search.jd.com/Search?keyword=营养土', icon: '🪴' },
        { name: '花卉种子', desc: '四季开花阳台盆栽花籽', url: 'https://search.jd.com/Search?keyword=花卉种子', icon: '🌸' },
      ]},
      { cat: '🔧 农具工具', items: [
        { name: '园艺铲', desc: '折叠工兵铲户外种植工具', url: 'https://search.jd.com/Search?keyword=园艺铲', icon: '🪏' },
        { name: '修枝剪刀', desc: '果树修剪园艺剪枝工具', url: 'https://search.jd.com/Search?keyword=修枝剪', icon: '✂️' },
        { name: '喷壶', desc: '气压式喷雾器浇花水壶', url: 'https://search.jd.com/Search?keyword=园艺喷壶', icon: '🚿' },
        { name: '园艺手套', desc: '园艺工作防护手套', url: 'https://search.jd.com/Search?keyword=园艺手套', icon: '🧤' },
      ]},
      { cat: '🎣 渔具钓具', items: [
        { name: '碳素手竿', desc: '超轻超硬钓鱼竿台钓竿', url: 'https://search.jd.com/Search?keyword=碳素手竿', icon: '🎣' },
        { name: '纺车轮', desc: '金属线杯远投绕线轮', url: 'https://search.jd.com/Search?keyword=纺车轮', icon: '⚙️' },
        { name: '鱼线鱼钩套装', desc: '主线子线全套配件', url: 'https://search.jd.com/Search?keyword=鱼线鱼钩套装', icon: '🪝' },
        { name: '钓鱼椅', desc: '便携户外钓鱼凳马扎', url: 'https://search.jd.com/Search?keyword=钓鱼椅', icon: '🪑' },
        { name: '渔具包', desc: '多层大容量钓鱼装备包', url: 'https://search.jd.com/Search?keyword=渔具包', icon: '🎒' },
        { name: '夜光浮漂', desc: '高灵敏电子夜钓漂', url: 'https://search.jd.com/Search?keyword=夜光浮漂', icon: '💡' },
      ]},
      { cat: '🏡 养殖设备', items: [
        { name: '自动喂食器', desc: '定时投喂鸡鸭鸽子食盒', url: 'https://search.jd.com/Search?keyword=自动喂食器', icon: '🍽️' },
        { name: '孵化器', desc: '全自动控温小鸡小鸭孵化', url: 'https://search.jd.com/Search?keyword=孵化器', icon: '🥚' },
        { name: '围栏网', desc: '养殖塑料铁丝防护网格', url: 'https://search.jd.com/Search?keyword=养殖围栏网', icon: '🚧' },
      ]},
      { cat: '🌿 园林装饰', items: [
        { name: '太阳能草坪灯', desc: '户外庭院草坪插地灯', url: 'https://search.jd.com/Search?keyword=太阳能草坪灯', icon: '☀️' },
        { name: '花架', desc: '多层铁艺阳台置物架', url: 'https://search.jd.com/Search?keyword=花架多层', icon: '🏗️' },
        { name: '流水摆件', desc: '室内落地盆景装饰', url: 'https://search.jd.com/Search?keyword=假山流水摆件', icon: '⛲' },
      ]},
    ];
    const body = document.getElementById('shop-body');
    let html = '';
    for (const cat of products) {
      html += `<div class="shop-category"><h3>${cat.cat}</h3><div class="shop-grid">`;
      for (const item of cat.items) {
        html += `<a class="shop-card" href="${item.url}" target="_blank"><span class="shop-icon">${item.icon}</span><div><div class="shop-name">${item.name}</div><div class="shop-desc">${item.desc}</div></div></a>`;
      }
      html += '</div></div>';
    }
    body.innerHTML = html;
  }
}

export default App;
