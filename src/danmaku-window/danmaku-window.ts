/**
 * 弾幕専用ウィンドウ - メインロジック
 * Service Workerからメッセージを受信して弾幕を表示
 */

import { DanmakuConfig, DEFAULT_CONFIG, COLOR_PALETTE, DanmakuColor } from '../types';

interface ActiveDanmaku {
    element: HTMLDivElement;
    startTime: number;
    startX: number;
    endX: number;
    y: number;
}

class DanmakuWindow {
    private container: HTMLDivElement;
    private config: DanmakuConfig;
    private activeDanmaku: ActiveDanmaku[] = [];
    private laneEndTimes: number[] = [];
    private animationFrameId: number | null = null;
    private isRunning = false;

    constructor() {
        this.container = document.getElementById('danmaku-container') as HTMLDivElement;
        this.config = { ...DEFAULT_CONFIG, fontSize: 36 };  // 画面共有用に大きめ
        this.laneEndTimes = new Array(this.config.lanes).fill(0);

        this.registerWithServiceWorker();
        this.setupMessageListener();
        this.setupControlButtons();
        this.startAnimationLoop();

        console.log('[DanmakuWindow] 弾幕ウィンドウを初期化したよ');
    }

    // Service Workerに自身を登録
    private async registerWithServiceWorker(): Promise<void> {
        try {
            await chrome.runtime.sendMessage({ type: 'REGISTER_DANMAKU_WINDOW' });
            console.log('[DanmakuWindow] Service Workerに登録完了');
        } catch (e) {
            console.error('[DanmakuWindow] Service Workerへの登録に失敗:', e);
        }
    }

    private setupMessageListener(): void {
        // Service Workerからのメッセージを受信
        chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
            console.log('[DanmakuWindow] メッセージ受信:', message);

            if (message.type === 'DANMAKU_MESSAGE') {
                this.fire(message.text, message.sender);
                sendResponse({ success: true });
            } else if (message.type === 'UPDATE_CONFIG') {
                this.config = { ...this.config, ...message.config };
                sendResponse({ success: true });
            }

            return true;
        });
    }

    private setupControlButtons(): void {
        const testBtn = document.getElementById('test-btn');
        const clearBtn = document.getElementById('clear-btn');
        const closeBtn = document.getElementById('close-btn');

        testBtn?.addEventListener('click', () => {
            this.fire('テスト弾幕だよ！🎉', '星来');
        });

        clearBtn?.addEventListener('click', () => {
            this.clear();
        });

        closeBtn?.addEventListener('click', () => {
            window.close();
        });
    }

    private startAnimationLoop(): void {
        if (this.isRunning) return;
        this.isRunning = true;

        const animate = (currentTime: number): void => {
            if (!this.isRunning) return;

            this.activeDanmaku = this.activeDanmaku.filter((danmaku) => {
                const elapsed = currentTime - danmaku.startTime;
                const progress = elapsed / this.config.duration;

                if (progress >= 1) {
                    danmaku.element.remove();
                    return false;
                }

                const currentX = danmaku.startX + (danmaku.endX - danmaku.startX) * progress;
                danmaku.element.style.transform = `translate(${currentX}px, ${danmaku.y}px)`;

                return true;
            });

            this.animationFrameId = requestAnimationFrame(animate);
        };

        this.animationFrameId = requestAnimationFrame(animate);
    }

    private findAvailableLane(): number {
        const now = Date.now();

        for (let i = 0; i < this.config.lanes; i++) {
            if (this.laneEndTimes[i] <= now) {
                return i;
            }
        }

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
        const displayText = sender ? `${sender}: ${text}` : text;

        if (!displayText.trim()) return;

        const danmaku = document.createElement('div');
        danmaku.className = 'danmaku-item';
        danmaku.textContent = displayText;

        // ランダムカラー
        const color = COLOR_PALETTE[Math.floor(Math.random() * COLOR_PALETTE.length)];
        danmaku.classList.add(`danmaku-color-${color}`);

        // フォントサイズ
        danmaku.style.fontSize = `${this.config.fontSize}px`;
        danmaku.style.opacity = String(this.config.opacity);

        this.container.appendChild(danmaku);

        const danmakuWidth = danmaku.offsetWidth;
        const screenWidth = window.innerWidth;

        const lane = this.findAvailableLane();
        const laneHeight = this.config.fontSize + 12;
        const y = lane * laneHeight + 30;

        const startX = screenWidth;
        const endX = -danmakuWidth;

        danmaku.style.transform = `translate(${startX}px, ${y}px)`;

        this.laneEndTimes[lane] = Date.now() + (this.config.duration / 3);

        this.activeDanmaku.push({
            element: danmaku,
            startTime: performance.now(),
            startX,
            endX,
            y
        });

        console.log(`[DanmakuWindow] 弾幕発射: "${displayText}"`);
    }

    public clear(): void {
        this.activeDanmaku.forEach(d => d.element.remove());
        this.activeDanmaku = [];
        this.laneEndTimes.fill(0);
        console.log('[DanmakuWindow] 弾幕をクリアしたよ');
    }
}

// 初期化
document.addEventListener('DOMContentLoaded', () => {
    new DanmakuWindow();
});
