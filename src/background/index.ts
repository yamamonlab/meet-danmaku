/**
 * Service Worker - バックグラウンド処理
 * 弾幕ウィンドウへのメッセージ中継機能を追加
 */

import { DEFAULT_CONFIG } from '../types';

// 弾幕ウィンドウのタブID
let danmakuWindowTabId: number | null = null;

// インストール時の初期化
chrome.runtime.onInstalled.addListener(async (details) => {
    console.log('[ServiceWorker] インストールされたよ:', details.reason);

    if (details.reason === 'install') {
        await chrome.storage.sync.set(DEFAULT_CONFIG);
        console.log('[ServiceWorker] デフォルト設定を保存したよ');
    }
});

// メッセージ処理
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    console.log('[ServiceWorker] メッセージを受信:', message);

    switch (message.type) {
        case 'GET_CONFIG':
            chrome.storage.sync.get(Object.keys(DEFAULT_CONFIG)).then((config) => {
                sendResponse({ config: { ...DEFAULT_CONFIG, ...config } });
            });
            return true;

        case 'SAVE_CONFIG':
            chrome.storage.sync.set(message.config).then(() => {
                notifyAllTargets({
                    type: 'UPDATE_CONFIG',
                    config: message.config
                });
                sendResponse({ success: true });
            });
            return true;

        case 'SET_ENABLED':
            chrome.storage.sync.set({ enabled: message.enabled }).then(() => {
                notifyAllTargets({
                    type: 'SET_ENABLED',
                    enabled: message.enabled
                });
                sendResponse({ success: true });
            });
            return true;

        case 'TEST_DANMAKU':
            notifyAllTargets({
                type: 'TEST_DANMAKU',
                text: message.text || 'テスト弾幕だよ！'
            });
            // 弾幕ウィンドウにも送信
            sendToDanmakuWindow({
                type: 'DANMAKU_MESSAGE',
                text: message.text || 'テスト弾幕だよ！',
                sender: '星来'
            });
            sendResponse({ success: true });
            return true;

        case 'DANMAKU_MESSAGE':
            // Content Scriptからの弾幕メッセージ → 弾幕ウィンドウへ中継
            sendToDanmakuWindow({
                type: 'DANMAKU_MESSAGE',
                text: message.text,
                sender: message.sender
            });
            sendResponse({ success: true });
            return true;

        case 'OPEN_DANMAKU_WINDOW':
            openDanmakuWindow().then(() => {
                sendResponse({ success: true });
            });
            return true;

        case 'REGISTER_DANMAKU_WINDOW':
            // 弾幕ウィンドウが自身を登録
            danmakuWindowTabId = sender.tab?.id || null;
            console.log('[ServiceWorker] 弾幕ウィンドウを登録:', danmakuWindowTabId);
            sendResponse({ success: true });
            return true;

        default:
            sendResponse({ error: 'Unknown message type' });
    }
});

// 弾幕ウィンドウを開く
async function openDanmakuWindow(): Promise<void> {
    try {
        // 既に開いている場合はフォーカス
        if (danmakuWindowTabId) {
            try {
                const tab = await chrome.tabs.get(danmakuWindowTabId);
                if (tab) {
                    await chrome.tabs.update(danmakuWindowTabId, { active: true });
                    return;
                }
            } catch {
                danmakuWindowTabId = null;
            }
        }

        // 新しいウィンドウを作成
        // 新しいウィンドウを作成
        const createdWindow = await chrome.windows.create({
            url: chrome.runtime.getURL('src/danmaku-window/danmaku-window.html'),
            type: 'popup',
            width: 1920,
            height: 1080,
            left: 0,
            top: 0,
        });

        if (createdWindow.tabs && createdWindow.tabs[0]) {
            danmakuWindowTabId = createdWindow.tabs[0].id || null;
        }

        console.log('[ServiceWorker] 弾幕ウィンドウを開いたよ');
    } catch (e) {
        console.error('[ServiceWorker] 弾幕ウィンドウを開けなかった:', e);
    }
}

// 弾幕ウィンドウにメッセージを送信
async function sendToDanmakuWindow(message: Record<string, unknown>): Promise<void> {
    if (!danmakuWindowTabId) {
        console.log('[ServiceWorker] 弾幕ウィンドウが開いていない');
        return;
    }

    try {
        await chrome.tabs.sendMessage(danmakuWindowTabId, message);
        console.log('[ServiceWorker] 弾幕ウィンドウにメッセージを送信');
    } catch (e) {
        console.log('[ServiceWorker] 弾幕ウィンドウへの送信に失敗（閉じられた？）');
        danmakuWindowTabId = null;
    }
}

// 全ターゲット（Meetタブ + 弾幕ウィンドウ）に通知
async function notifyAllTargets(message: Record<string, unknown>): Promise<void> {
    // Meetタブに通知
    try {
        const tabs = await chrome.tabs.query({ url: '*://meet.google.com/*' });
        for (const tab of tabs) {
            if (tab.id) {
                try {
                    await chrome.tabs.sendMessage(tab.id, message);
                } catch {
                    // 無視
                }
            }
        }
    } catch (e) {
        console.error('[ServiceWorker] タブへの通知に失敗:', e);
    }

    // 弾幕ウィンドウにも通知
    await sendToDanmakuWindow(message);
}

console.log('[ServiceWorker] 起動したよ！');
