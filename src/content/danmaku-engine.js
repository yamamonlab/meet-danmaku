/**
 * Danmaku Engine - 弾幕レンダリングエンジン
 * ニコニコ動画風の弾幕をオーバーレイとして表示する
 */

class DanmakuEngine {
  constructor(options = {}) {
    // デフォルト設定
    this.config = {
      enabled: true,
      duration: 10000,       // 弾幕が流れる時間（ms）- 長めに
      fontSize: 28,          // フォントサイズ（px）- 少し大きく
      opacity: 0.9,          // 透明度（0-1）
      color: '#ffffff',      // 文字色
      lanes: 15,             // レーン数（縦に何行まで表示するか）
      randomColor: true,     // ランダムカラーを有効にする
      ...options
    };

    // レーン管理（各レーンの使用終了時刻を保持）
    this.laneEndTimes = new Array(this.config.lanes).fill(0);

    // カラーパレット（ニコニコ風）
    this.colorPalette = [
      'white', 'red', 'pink', 'orange', 'yellow',
      'green', 'cyan', 'blue', 'purple'
    ];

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
   * コマンドを解析（ニコニコ風）
   * 例: "/red big ue こんにちは" → { color: 'red', size: 'large', position: 'top', text: 'こんにちは' }
   * @param {string} text - コマンド付きテキスト
   * @returns {Object} 解析結果
   */
  parseCommand(text) {
    const result = {
      color: null,
      size: null,
      position: null,  // 'top', 'bottom', or null (flow)
      effect: null,    // 'rainbow', 'glow', etc.
      text: text
    };

    // コマンドパターン
    const colorCommands = {
      'white': 'white', 'shiro': 'white', '白': 'white',
      'red': 'red', 'aka': 'red', '赤': 'red',
      'pink': 'pink', 'ピンク': 'pink',
      'orange': 'orange', 'オレンジ': 'orange',
      'yellow': 'yellow', 'ki': 'yellow', '黄': 'yellow',
      'green': 'green', 'midori': 'green', '緑': 'green',
      'cyan': 'cyan', 'シアン': 'cyan',
      'blue': 'blue', 'ao': 'blue', '青': 'blue',
      'purple': 'purple', 'murasaki': 'purple', '紫': 'purple',
    };

    const sizeCommands = {
      'big': 'large', 'large': 'large', '大': 'large', 'ookii': 'large',
      'small': 'small', '小': 'small', 'chiisai': 'small',
      'medium': 'medium', '中': 'medium',
    };

    const positionCommands = {
      'ue': 'top', 'top': 'top', '上': 'top',
      'shita': 'bottom', 'bottom': 'bottom', '下': 'bottom',
    };

    const effectCommands = {
      'rainbow': 'rainbow', '虹': 'rainbow', 'niji': 'rainbow',
      'glow': 'glow', '光': 'glow', 'hikari': 'glow',
    };

    // スラッシュコマンドを解析
    const words = text.split(/\s+/);
    const remainingWords = [];

    for (const word of words) {
      const lowerWord = word.toLowerCase();
      const cleanWord = lowerWord.replace(/^\//, '');  // 先頭のスラッシュを除去

      if (colorCommands[cleanWord]) {
        result.color = colorCommands[cleanWord];
      } else if (sizeCommands[cleanWord]) {
        result.size = sizeCommands[cleanWord];
      } else if (positionCommands[cleanWord]) {
        result.position = positionCommands[cleanWord];
      } else if (effectCommands[cleanWord]) {
        result.effect = effectCommands[cleanWord];
      } else {
        remainingWords.push(word);
      }
    }

    result.text = remainingWords.join(' ');
    return result;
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

    // コマンドを解析
    const parsed = this.parseCommand(text);
    const displayText = sender ? `${sender}: ${parsed.text}` : parsed.text;

    if (!displayText.trim()) {
      return;  // 空のテキストは無視
    }

    // 弾幕要素を作成
    const danmaku = document.createElement('div');
    danmaku.className = 'danmaku-item';
    danmaku.textContent = displayText;
    danmaku.style.left = '0';  // 初期位置はleft:0、CSSアニメーションでtranslateXを使う

    // カラーを決定
    let colorClass = 'danmaku-color-white';
    if (parsed.color) {
      colorClass = `danmaku-color-${parsed.color}`;
    } else if (this.config.randomColor) {
      // ランダムカラー
      const randomColor = this.colorPalette[Math.floor(Math.random() * this.colorPalette.length)];
      colorClass = `danmaku-color-${randomColor}`;
    }
    danmaku.classList.add(colorClass);

    // サイズを適用
    if (parsed.size) {
      danmaku.classList.add(`danmaku-size-${parsed.size}`);
    }

    // 位置を適用
    if (parsed.position) {
      danmaku.classList.add(`danmaku-position-${parsed.position}`);
    }

    // エフェクトを適用
    if (parsed.effect) {
      danmaku.classList.add(`danmaku-effect-${parsed.effect}`);
    }

    // スタイルを適用
    const fontSize = parsed.size === 'large' ? 36 : (parsed.size === 'small' ? 18 : this.config.fontSize);
    danmaku.style.fontSize = `${fontSize}px`;
    danmaku.style.opacity = this.config.opacity;
    danmaku.style.animationDuration = `${this.config.duration}ms`;

    // 位置を設定
    if (parsed.position === 'top' || parsed.position === 'bottom') {
      // 固定表示の場合はレーン管理しない
      if (parsed.position === 'top') {
        danmaku.style.top = '10%';
      }
    } else {
      // 通常の流れる弾幕 - 空いているレーンを探す
      const lane = this.findAvailableLane();
      const laneHeight = fontSize + 8;
      danmaku.style.top = `${lane * laneHeight + 20}px`;

      // レーンの使用終了時刻を更新
      this.laneEndTimes[lane] = Date.now() + (this.config.duration / 3);
    }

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

    console.log(`[Danmaku] 弾幕発射: "${displayText}" color=${colorClass}`);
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
