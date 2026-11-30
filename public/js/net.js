// 云水堂联机 —— WebSocket 房间客户端
// 断线/无法连接时静默降级为单机模式

export class Net {
  constructor(handlers) {
    this.handlers = handlers; // { onInit, onRoster, onJoin, onLeave, onMove, onAction, onMerit, onLantern, onOffline, onReconnected, onFull }
    this.ws = null;
    this.online = false;
    this.id = 0;
    this._moveQueue = null;
    this._moveTimer = null;
    this._retries = 0;
    this._everConnected = false; // 连通过一次（之后的断线才算"掉线"，可提示回归）
    this._suppressRetry = false; // 满员换院时由主程序主动重连，跳过自动退避
  }

  connect(query = '') {
    this._query = query;
    const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    let ws;
    try {
      ws = new WebSocket(`${proto}//${location.host}/ws${query}`);
    } catch {
      this._offline();
      return;
    }
    this.ws = ws;

    ws.onopen = () => {
      const wasDropped = this._everConnected; // 之前连通过又断了
      this.online = true;
      this._everConnected = true;
      this._retries = 0;
      if (wasDropped) this.handlers.onReconnected?.();
      // 移动节流：8Hz 上报
      clearInterval(this._moveTimer);
      this._moveTimer = setInterval(() => {
        if (this._moveQueue && this.ws.readyState === 1) {
          this.ws.send(JSON.stringify(this._moveQueue));
          this._moveQueue = null;
        }
      }, 125);
    };

    ws.onmessage = (e) => {
      let msg;
      try { msg = JSON.parse(e.data); } catch { return; }
      const h = this.handlers;
      switch (msg.t) {
        case 'init': this.id = msg.id; h.onInit?.(msg); break;
        case 'roster': h.onRoster?.(msg.users); break;
        case 'join': h.onJoin?.(msg); break;
        case 'leave': h.onLeave?.(msg); break;
        case 'move': h.onMove?.(msg); break;
        case 'action': h.onAction?.(msg); break;
        case 'merit': h.onMerit?.(msg); break;
        case 'lantern': h.onLantern?.(msg); break;
        case 'full': this._suppressRetry = true; h.onFull?.(msg); this.ws.close(); break;
      }
    };

    ws.onclose = () => { this._offline(); };
    ws.onerror = () => { /* onclose 会跟进 */ };
  }

  _offline() {
    if (this._suppressRetry) { // 满员换院：主程序会带新参数重连
      this._suppressRetry = false;
      this.online = false;
      clearInterval(this._moveTimer);
      return;
    }
    if (this.online || this._retries === 0) this.handlers.onOffline?.();
    this.online = false;
    clearInterval(this._moveTimer);
    // 无限指数退避重连（2s 起，封顶 30s）
    this._retries++;
    const delay = Math.min(30000, 2000 * Math.pow(2, this._retries - 1));
    setTimeout(() => this.connect(this._query), delay);
  }

  sendMove(x, z, r) {
    this._moveQueue = { t: 'move', x, z, r };
  }

  sendAction(a, x, z) {
    this._raw({ t: 'action', a, x, z });
  }

  sendMerit(n) {
    this._raw({ t: 'merit', n });
  }

  sendLantern(text) {
    this._raw({ t: 'lantern', text });
  }

  _raw(obj) {
    if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify(obj));
  }
}
