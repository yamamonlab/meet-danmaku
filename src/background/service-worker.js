/**
 * Service Worker - バックグラウンド処理
 * 設定の管理とContent Scriptとの通信
 */

// デフォルト設定
const DEFAULT_CONFIG = {
    enabled: true,
    duration: 10000,
    fontSize: 28,
    opacity: 0.9,
    color: '#ffffff',
    lanes: 15,
    randomColor: true
};

/**
 * 拡張機能インストール時の初期化
 */
chrome.runtime.onInstalled.addListener(async (details) => {
    console.log('[ServiceWorker] インストールされたよ:', details.reason);

    if (details.reason === 'install') {
        // 初回インストール時: デフォルト設定を保存
        await chrome.storage.sync.set(DEFAULT_CONFIG);
        console.log('[ServiceWorker] デフォルト設定を保存したよ');
    }
});

/**
 * ポップアップからのメッセージを処理
 */
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    console.log('[ServiceWorker] メッセージを受信:', message);

    switch (message.type) {
        case 'GET_CONFIG':
            // 設定を取得
            chrome.storage.sync.get(DEFAULT_CONFIG).then((config) => {
                sendResponse({ config });
            });
            return true;  // 非同期レスポンス

        case 'SAVE_CONFIG':
            // 設定を保存
            chrome.storage.sync.set(message.config).then(() => {
                // アクティブなMeetタブに設定を送信
                notifyContentScripts({
                    type: 'UPDATE_CONFIG',
                    config: message.config
                });
                sendResponse({ success: true });
            });
            return true;

        case 'SET_ENABLED':
            // 有効/無効を切り替え
            chrome.storage.sync.set({ enabled: message.enabled }).then(() => {
                notifyContentScripts({
                    type: 'SET_ENABLED',
                    enabled: message.enabled
                });
                sendResponse({ success: true });
            });
            return true;

        case 'TEST_DANMAKU':
            // テスト弾幕を発射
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

/**
 * すべてのGoogle MeetタブのContent Scriptにメッセージを送信
 */
async function notifyContentScripts(message) {
    try {
        const tabs = await chrome.tabs.query({
            url: '*://meet.google.com/*'
        });

        for (const tab of tabs) {
            try {
                await chrome.tabs.sendMessage(tab.id, message);
                console.log(`[ServiceWorker] タブ ${tab.id} にメッセージを送信したよ`);
            } catch (e) {
                // Content Scriptがまだロードされていない場合は無視
                console.log(`[ServiceWorker] タブ ${tab.id} への送信に失敗（Content Scriptがない？）`);
            }
        }
    } catch (e) {
        console.error('[ServiceWorker] タブへの通知に失敗:', e);
    }
}

console.log('[ServiceWorker] 起動したよ！');
