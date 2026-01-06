/**
 * Danmaku Engine - 弾幕レンダリングエンジン（TypeScript版）
 * requestAnimationFrameを使用したスムーズなアニメーション
 */

import { DanmakuConfig, ParsedCommand, DEFAULT_CONFIG, COLOR_PALETTE, DanmakuColor } from '../types';

interface ActiveDanmaku {
    element: HTMLDivElement;
    startTime: number;
    startX: number;
    endX: number;
    y: number;
}

export class DanmakuEngine {
    private config: DanmakuConfig;
    private container: HTMLDivElement | null = null;
    private activeDanmaku: ActiveDanmaku[] = [];
    private laneEndTimes: number[] = [];
    private animationFrameId: number | null = null;
    private isRunning = false;

    constructor(options: Partial<DanmakuConfig> = {}) {
        this.config = { ...DEFAULT_CONFIG, ...options };
        this.laneEndTimes = new Array(this.config.lanes).fill(0);
        this.init();
    }

    private init(): void {
        // 既存のコンテナがあれば削除
        const existing = document.getElementById('danmaku-container');
        if (existing) {
            existing.remove();
        }

        // 新しいコンテナを作成
        this.container = document.createElement('div');
        this.container.id = 'danmaku-container';
        document.body.appendChild(this.container);

        // アニメーションループを開始
        this.startAnimationLoop();

        console.log('[Danmaku] 弾幕エンジンを初期化したよ');
    }

    private startAnimationLoop(): void {
        if (this.isRunning) return;
        this.isRunning = true;

        const animate = (currentTime: number): void => {
            if (!this.isRunning) return;

            // 各弾幕の位置を更新
            this.activeDanmaku = this.activeDanmaku.filter((danmaku) => {
                const elapsed = currentTime - danmaku.startTime;
                const progress = elapsed / this.config.duration;

                if (progress >= 1) {
                    // アニメーション完了、要素を削除
                    danmaku.element.remove();
                    return false;
                }

                // 位置を計算（右から左へ）
                const currentX = danmaku.startX + (danmaku.endX - danmaku.startX) * progress;
                danmaku.element.style.transform = `translate(${currentX}px, ${danmaku.y}px)`;

                return true;
            });

            this.animationFrameId = requestAnimationFrame(animate);
        };

        this.animationFrameId = requestAnimationFrame(animate);
    }

    private parseCommand(text: string): ParsedCommand {
        const result: ParsedCommand = {
            color: null,
            size: null,
            position: null,
            effect: null,
            text: text
        };

        const colorCommands: Record<string, DanmakuColor> = {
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

        const sizeCommands: Record<string, 'small' | 'medium' | 'large'> = {
            'big': 'large', 'large': 'large', '大': 'large',
            'small': 'small', '小': 'small',
            'medium': 'medium', '中': 'medium',
        };

        const effectCommands: Record<string, 'rainbow' | 'glow'> = {
            'rainbow': 'rainbow', '虹': 'rainbow',
            'glow': 'glow', '光': 'glow',
        };

        const words = text.split(/\s+/);
        const remainingWords: string[] = [];

        for (const word of words) {
            const cleanWord = word.toLowerCase().replace(/^\//, '');

            if (colorCommands[cleanWord]) {
                result.color = colorCommands[cleanWord];
            } else if (sizeCommands[cleanWord]) {
                result.size = sizeCommands[cleanWord];
            } else if (effectCommands[cleanWord]) {
                result.effect = effectCommands[cleanWord];
            } else {
                remainingWords.push(word);
            }
        }

        result.text = remainingWords.join(' ');
        return result;
    }

    private findAvailableLane(): number {
        const now = Date.now();

        for (let i = 0; i < this.config.lanes; i++) {
            if (this.laneEndTimes[i] <= now) {
                return i;
            }
        }

        // 全て埋まっている場合は最も早く空くレーンを返す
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

    public fire(text: string, sender: string = ''): void {
        if (!this.config.enabled || !this.container) {
            return;
        }

        const parsed = this.parseCommand(text);
        const displayText = sender ? `${sender}: ${parsed.text}` : parsed.text;

        if (!displayText.trim()) {
            return;
        }

        // 弾幕要素を作成
        const danmaku = document.createElement('div');
        danmaku.className = 'danmaku-item';
        danmaku.textContent = displayText;

        // カラーを決定
        let color: DanmakuColor = 'white';
        if (parsed.color) {
            color = parsed.color as DanmakuColor;
        } else if (this.config.randomColor) {
            color = COLOR_PALETTE[Math.floor(Math.random() * COLOR_PALETTE.length)];
        }
        danmaku.classList.add(`danmaku-color-${color}`);

        // サイズを適用
        if (parsed.size) {
            danmaku.classList.add(`danmaku-size-${parsed.size}`);
        }

        // エフェクトを適用
        if (parsed.effect) {
            danmaku.classList.add(`danmaku-effect-${parsed.effect}`);
        }

        // フォントサイズを設定
        const fontSize = parsed.size === 'large' ? 36 : (parsed.size === 'small' ? 18 : this.config.fontSize);
        danmaku.style.fontSize = `${fontSize}px`;
        danmaku.style.opacity = String(this.config.opacity);

        // コンテナに追加（位置計算のため）
        this.container.appendChild(danmaku);

        // 幅を取得
        const danmakuWidth = danmaku.offsetWidth;
        const screenWidth = window.innerWidth;

        // 位置を計算
        const lane = this.findAvailableLane();
        const laneHeight = fontSize + 8;
        const y = lane * laneHeight + 20;

        // 開始位置と終了位置
        const startX = screenWidth;  // 画面右端
        const endX = -danmakuWidth;  // 画面左端（弾幕が完全に消えるまで）

        // 初期位置を設定
        danmaku.style.transform = `translate(${startX}px, ${y}px)`;

        // レーンの使用終了時刻を更新
        this.laneEndTimes[lane] = Date.now() + (this.config.duration / 3);

        // アクティブな弾幕リストに追加
        this.activeDanmaku.push({
            element: danmaku,
            startTime: performance.now(),
            startX,
            endX,
            y
        });

        console.log(`[Danmaku] 弾幕発射: "${displayText}" color=${color}`);
    }

    public updateConfig(newConfig: Partial<DanmakuConfig>): void {
        this.config = { ...this.config, ...newConfig };

        if (newConfig.lanes && newConfig.lanes !== this.laneEndTimes.length) {
            this.laneEndTimes = new Array(this.config.lanes).fill(0);
        }

        console.log('[Danmaku] 設定を更新したよ:', this.config);
    }

    public setEnabled(enabled: boolean): void {
        this.config.enabled = enabled;
        console.log(`[Danmaku] 弾幕を${enabled ? '有効' : '無効'}にしたよ`);
    }

    public clear(): void {
        this.activeDanmaku.forEach(d => d.element.remove());
        this.activeDanmaku = [];
        this.laneEndTimes.fill(0);
    }

    public destroy(): void {
        this.isRunning = false;
        if (this.animationFrameId) {
            cancelAnimationFrame(this.animationFrameId);
        }
        if (this.container) {
            this.container.remove();
            this.container = null;
        }
        this.activeDanmaku = [];
    }
}
