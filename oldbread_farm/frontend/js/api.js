const API_BASE = '/api';

const api = {
  token: null,

  setToken(t) { this.token = t; if (t) localStorage.setItem('farm_token', t); },
  clearToken() { this.token = null; localStorage.removeItem('farm_token'); },
  getToken() { return this.token || localStorage.getItem('farm_token'); },

  headers(auth = false) {
    const h = { 'Content-Type': 'application/json' };
    const t = auth ? 'Bearer ' + this.getToken() : '';
    if (this.getToken() && auth) h['Authorization'] = t;
    return h;
  },

  async request(method, path, body = null, auth = false) {
    const opts = { method, headers: this.headers(auth) };
    if (body) opts.body = JSON.stringify(body);
    const controller = new AbortController();
    opts.signal = controller.signal;
    const timeout = setTimeout(() => controller.abort(), 8000);
    try {
      const res = await fetch(API_BASE + path, opts);
      clearTimeout(timeout);
      if (!res.ok) {
        const err = await res.json().catch(() => ({ detail: '请求失败' }));
        throw new Error(err.detail || '请求失败');
      }
      return res.json();
    } catch (e) {
      clearTimeout(timeout);
      if (e.name === 'AbortError') throw new Error('请求超时，请检查网络连接');
      throw e;
    }
  },

  register(username, password, avatarType, profession, motto) {
    return this.request('POST', '/register', { username, password, avatar_type: avatarType, profession, motto });
  },

  login(username, password) {
    const formData = new URLSearchParams();
    formData.append('username', username);
    formData.append('password', password);
    return fetch(API_BASE + '/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: formData,
    }).then(async r => {
      if (!r.ok) {
        const e = await r.json().catch(() => ({ detail: '登录失败' }));
        throw new Error(e.detail || '登录失败');
      }
      return r.json();
    });
  },

  getFarmState() {
    return this.request('GET', '/farm/state');
  },

  getStats() {
    return this.request('GET', '/stats');
  },

  getUsers() {
    return this.request('GET', '/users');
  },

  getUser(id) {
    return this.request('GET', '/users/' + id);
  },

  updateMe(data) {
    return this.request('PUT', '/users/me', data, true);
  },

  getMessages(type = 'public') {
    return this.request('GET', '/messages?msg_type=' + type);
  },

  sendMessage(content, msgType = 'public', targetId = null) {
    return this.request('POST', '/messages', { content, msg_type: msgType, target_user_id: targetId }, true);
  },

  getBulletins() {
    return this.request('GET', '/bulletins');
  },

  chatWithButler(message) {
    return this.request('POST', '/butler/chat', { message }, !!this.getToken());
  },

  getAchievements(userId) {
    return this.request('GET', '/achievements/' + userId);
  },

  checkAchievement(key) {
    return this.request('POST', `/achievements/check?key=${key}`, null, true);
  },

  getGardenStatus() {
    return this.request('GET', '/garden/status');
  },

  getOrchardTrees() {
    return this.request('GET', '/orchard/trees');
  },

  harvestTree(treeId) {
    return this.request('POST', '/orchard/harvest/' + treeId, null, true);
  },

  buildFence() {
    return this.request('POST', '/house/fence', null, true);
  },

  getBackpack() {
    return this.request('GET', '/backpack', null, true);
  },
};

export default api;
