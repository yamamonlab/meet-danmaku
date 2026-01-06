/**
 * Danmaku Engine - 弾幕レンダリングエンジン
 * ニコニコ動画風の弾幕をオーバーレイとして表示する
 */

class DanmakuEngine {
  constructor(options = {}) {
    // デフォルト設定
    this.config = {
      enabled: true,
      duration: 8000,        // 弾幕が流れる時間（ms）
      fontSize: 24,          // フォントサイズ（px）
      opacity: 0.8,          // 透明度（0-1）
      color: '#ffffff',      // 文字色
      lanes: 12,             // レーン数（縦に何行まで表示するか）
      ...options
    };

    // レーン管理（各レーンの使用終了時刻を保持）
    this.laneEndTimes = new Array(this.config.lanes).fill(0);

    // オーバーレイコンテナ
    this.container = null;

    // 初期化
    this.init();
  }

  /**
   * オーバーレイコンテナを初期化
   */
  init() {
    // 既存のコンテナがあれば削除
    const existing = document.getElementById('danmaku-container');
    if (existing) {
      existing.remove();
    }

    // 新しいコンテナを作成
    this.container = document.createElement('div');
    this.container.id = 'danmaku-container';
    document.body.appendChild(this.container);

    console.log('[Danmaku] 弾幕エンジンを初期化したよ');
  }

  /**
   * 弾幕を発射
   * @param {string} text - 表示するテキスト
   * @param {string} sender - 送信者名（オプション）
   */
  fire(text, sender = '') {
    if (!this.config.enabled || !this.container) {
      return;
    }

    // 表示するテキストを生成
    const displayText = sender ? `${sender}: ${text}` : text;

    // 弾幕要素を作成
    const danmaku = document.createElement('div');
    danmaku.className = 'danmaku-item';
    danmaku.textContent = displayText;

    // スタイルを適用
    danmaku.style.fontSize = `${this.config.fontSize}px`;
    danmaku.style.opacity = this.config.opacity;
    danmaku.style.color = this.config.color;
    danmaku.style.animationDuration = `${this.config.duration}ms`;

    // 空いているレーンを探す
    const lane = this.findAvailableLane();
    const laneHeight = this.config.fontSize + 8; // マージンを含む
    danmaku.style.top = `${lane * laneHeight + 10}px`;

    // レーンの使用終了時刻を更新
    // 弾幕が画面の1/3を過ぎたら次の弾幕を流せるようにする
    this.laneEndTimes[lane] = Date.now() + (this.config.duration / 3);

    // コンテナに追加
    this.container.appendChild(danmaku);

    // アニメーション終了後に削除
    danmaku.addEventListener('animationend', () => {
      danmaku.remove();
    });

    // フォールバック: アニメーションが終わらなかった場合も削除
    setTimeout(() => {
      if (danmaku.parentNode) {
        danmaku.remove();
      }
    }, this.config.duration + 1000);
  }

  /**
   * 空いているレーンを探す
   * @returns {number} レーン番号
   */
  findAvailableLane() {
    const now = Date.now();

    // 空いているレーンを探す
    for (let i = 0; i < this.config.lanes; i++) {
      if (this.laneEndTimes[i] <= now) {
        return i;
      }
    }

    // 全部埋まっている場合は、最も早く空くレーンを返す
    let minLane = 0;
    let minTime = this.laneEndTimes[0];
    for (let i = 1; i < this.config.lanes; i++) {
      if (this.laneEndTimes[i] < minTime) {
        minTime = this.laneEndTimes[i];
        minLane = i;
      }
    }
    return minLane;
  }

  /**
   * 設定を更新
   * @param {Object} newConfig - 新しい設定
   */
  updateConfig(newConfig) {
    this.config = { ...this.config, ...newConfig };

    // レーン数が変わった場合は配列を再初期化
    if (newConfig.lanes && newConfig.lanes !== this.laneEndTimes.length) {
      this.laneEndTimes = new Array(this.config.lanes).fill(0);
    }

    console.log('[Danmaku] 設定を更新したよ:', this.config);
  }

  /**
   * 弾幕の有効/無効を切り替え
   * @param {boolean} enabled
   */
  setEnabled(enabled) {
    this.config.enabled = enabled;
    console.log(`[Danmaku] 弾幕を${enabled ? '有効' : '無効'}にしたよ`);
  }

  /**
   * すべての弾幕をクリア
   */
  clear() {
    if (this.container) {
      this.container.innerHTML = '';
    }
    this.laneEndTimes.fill(0);
  }

  /**
   * エンジンを破棄
   */
  destroy() {
    if (this.container) {
      this.container.remove();
      this.container = null;
    }
  }
}

// グローバルに公開
window.DanmakuEngine = DanmakuEngine;
