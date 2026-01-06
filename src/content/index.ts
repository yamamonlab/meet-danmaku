/**
 * Content Script エントリーポイント
 * DanmakuEngineとChatObserverを統合
 * Electronオーバーレイへの弾幕送信機能を追加
 */

import { DanmakuEngine } from './danmaku-engine';
import { ChatObserver } from './chat-observer';
import { DanmakuConfig, DEFAULT_CONFIG } from '../types';

let danmakuEngine: DanmakuEngine | null = null;
let chatObserver: ChatObserver | null = null;
let currentConfig: DanmakuConfig = { ...DEFAULT_CONFIG };
let overlaySocket: WebSocket | null = null;

// Electronオーバーレイへの接続設定
const OVERLAY_WS_URL = 'ws://localhost:8765';

async function initialize(): Promise<void> {
    console.log('[MeetDanmaku] 初期化を開始するよ……');

    // 保存された設定を読み込み
    try {
        const keys = Object.keys(DEFAULT_CONFIG);
        const stored = await chrome.storage.sync.get(keys);
        currentConfig = { ...DEFAULT_CONFIG, ...stored } as DanmakuConfig;
    } catch (e) {
        console.warn('[MeetDanmaku] 設定の読み込みに失敗、デフォルトを使うね');
    }

    // Electronオーバーレイに接続を試みる
    connectToOverlay();

    // 弾幕エンジンを初期化（ローカル表示用）
    danmakuEngine = new DanmakuEngine(currentConfig);

    // チャット監視を初期化
    chatObserver = new ChatObserver((text, sender) => {
        // ローカルで弾幕を表示
        danmakuEngine?.fire(text, sender || '');

        // Electronオーバーレイに弾幕を送信
        sendToOverlay(text, sender);

        // Service Worker経由の弾幕ウィンドウにも送信（互換性維持）
        sendToDanmakuWindow(text, sender);
    });

    // 監視を開始
    chatObserver.start();

    // Service Workerからのメッセージを受信
    chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
        handleMessage(message, sendResponse);
        return true;
    });

    console.log('[MeetDanmaku] 初期化完了！ Google Meetで弾幕が流れるよ');
}

// Electronオーバーレイに接続
function connectToOverlay(): void {
    try {
        overlaySocket = new WebSocket(OVERLAY_WS_URL);

        overlaySocket.onopen = () => {
            console.log('[MeetDanmaku] ✅ Electronオーバーレイに接続したよ');
        };

        overlaySocket.onclose = () => {
            console.log('[MeetDanmaku] Electronオーバーレイとの接続が閉じた');
            overlaySocket = null;
            // 5秒後に再接続を試みる
            setTimeout(connectToOverlay, 5000);
        };

        overlaySocket.onerror = () => {
            console.log('[MeetDanmaku] Electronオーバーレイに接続できない（アプリが起動していない？）');
        };
    } catch (e) {
        console.log('[MeetDanmaku] WebSocket接続に失敗');
    }
}

// Electronオーバーレイに弾幕を送信
function sendToOverlay(text: string, sender: string | null): void {
    if (overlaySocket && overlaySocket.readyState === WebSocket.OPEN) {
        overlaySocket.send(JSON.stringify({
            type: 'DANMAKU',
            text: text,
            sender: sender || ''
        }));
        console.log('[MeetDanmaku] オーバーレイに弾幕を送信');
    }
}

// Service Worker経由で弾幕ウィンドウにメッセージを送信（互換性維持）
function sendToDanmakuWindow(text: string, sender: string | null): void {
    try {
        chrome.runtime.sendMessage({
            type: 'DANMAKU_MESSAGE',
            text: text,
            sender: sender || ''
        });
    } catch (e) {
        // Service Workerが応答しない場合は無視
    }
}

function handleMessage(
    message: { type: string; config?: Partial<DanmakuConfig>; enabled?: boolean; text?: string },
    sendResponse: (response: unknown) => void
): void {
    console.log('[MeetDanmaku] メッセージを受信:', message);

    switch (message.type) {
        case 'UPDATE_CONFIG':
            if (message.config) {
                currentConfig = { ...currentConfig, ...message.config };
                danmakuEngine?.updateConfig(currentConfig);
            }
            sendResponse({ success: true });
            break;

        case 'SET_ENABLED':
            if (typeof message.enabled === 'boolean') {
                currentConfig.enabled = message.enabled;
                danmakuEngine?.setEnabled(message.enabled);
            }
            sendResponse({ success: true });
            break;

        case 'GET_CONFIG':
            sendResponse({ config: currentConfig });
            break;

        case 'TEST_DANMAKU':
            const testText = message.text || 'テスト弾幕だよ！';
            danmakuEngine?.fire(testText, '星来');
            sendToOverlay(testText, '星来');
            sendResponse({ success: true });
            break;

        case 'CLEAR_DANMAKU':
            danmakuEngine?.clear();
            sendResponse({ success: true });
            break;

        default:
            sendResponse({ error: 'Unknown message type' });
    }
}

// Google Meetページであることを確認して初期化
if (window.location.hostname === 'meet.google.com') {
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => initialize());
    } else {
        initialize();
    }
}
