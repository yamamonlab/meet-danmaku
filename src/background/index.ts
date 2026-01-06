/**
 * Service Worker - バックグラウンド処理
 */

import { DanmakuConfig, DEFAULT_CONFIG } from '../types';

// インストール時の初期化
chrome.runtime.onInstalled.addListener(async (details) => {
    console.log('[ServiceWorker] インストールされたよ:', details.reason);

    if (details.reason === 'install') {
        await chrome.storage.sync.set(DEFAULT_CONFIG);
        console.log('[ServiceWorker] デフォルト設定を保存したよ');
    }
});

// メッセージ処理
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    console.log('[ServiceWorker] メッセージを受信:', message);

    switch (message.type) {
        case 'GET_CONFIG':
            chrome.storage.sync.get(DEFAULT_CONFIG).then((config) => {
                sendResponse({ config });
            });
            return true;

        case 'SAVE_CONFIG':
            chrome.storage.sync.set(message.config).then(() => {
                notifyContentScripts({
                    type: 'UPDATE_CONFIG',
                    config: message.config
                });
                sendResponse({ success: true });
            });
            return true;

        case 'SET_ENABLED':
            chrome.storage.sync.set({ enabled: message.enabled }).then(() => {
                notifyContentScripts({
                    type: 'SET_ENABLED',
                    enabled: message.enabled
                });
                sendResponse({ success: true });
            });
            return true;

        case 'TEST_DANMAKU':
            notifyContentScripts({
                type: 'TEST_DANMAKU',
                text: message.text || 'テスト弾幕だよ！'
            });
            sendResponse({ success: true });
            return true;

        default:
            sendResponse({ error: 'Unknown message type' });
    }
});

async function notifyContentScripts(message: Record<string, unknown>): Promise<void> {
    try {
        const tabs = await chrome.tabs.query({ url: '*://meet.google.com/*' });

        for (const tab of tabs) {
            if (tab.id) {
                try {
                    await chrome.tabs.sendMessage(tab.id, message);
                    console.log(`[ServiceWorker] タブ ${tab.id} にメッセージを送信したよ`);
                } catch {
                    console.log(`[ServiceWorker] タブ ${tab.id} への送信に失敗`);
                }
            }
        }
    } catch (e) {
        console.error('[ServiceWorker] タブへの通知に失敗:', e);
    }
}

console.log('[ServiceWorker] 起動したよ！');
