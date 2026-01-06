/**
 * Meet Danmaku - メインエントリーポイント
 * DanmakuEngineとChatObserverを統合
 */

(function () {
    'use strict';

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

    // グローバル変数
    let danmakuEngine = null;
    let chatObserver = null;
    let currentConfig = { ...DEFAULT_CONFIG };

    /**
     * 拡張機能を初期化
     */
    async function initialize() {
        console.log('[MeetDanmaku] 初期化を開始するよ……');

        // 保存された設定を読み込み
        try {
            const stored = await chrome.storage.sync.get(DEFAULT_CONFIG);
            currentConfig = { ...DEFAULT_CONFIG, ...stored };
        } catch (e) {
            console.warn('[MeetDanmaku] 設定の読み込みに失敗、デフォルトを使うね');
        }

        // 弾幕エンジンを初期化
        danmakuEngine = new DanmakuEngine(currentConfig);

        // チャット監視を初期化
        chatObserver = new ChatObserver((text, sender) => {
            // 新しいメッセージが来たら弾幕を発射
            danmakuEngine.fire(text, sender);
        });

        // 監視を開始
        chatObserver.start();

        // Service Workerからのメッセージを受信
        chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
            handleMessage(message, sendResponse);
            return true;  // 非同期レスポンスを許可
        });

        console.log('[MeetDanmaku] 初期化完了！ Google Meetで弾幕が流れるよ');
    }

    /**
     * Service Workerからのメッセージを処理
     */
    function handleMessage(message, sendResponse) {
        console.log('[MeetDanmaku] メッセージを受信:', message);

        switch (message.type) {
            case 'UPDATE_CONFIG':
                // 設定を更新
                currentConfig = { ...currentConfig, ...message.config };
                if (danmakuEngine) {
                    danmakuEngine.updateConfig(currentConfig);
                }
                sendResponse({ success: true });
                break;

            case 'SET_ENABLED':
                // 有効/無効を切り替え
                currentConfig.enabled = message.enabled;
                if (danmakuEngine) {
                    danmakuEngine.setEnabled(message.enabled);
                }
                sendResponse({ success: true });
                break;

            case 'GET_CONFIG':
                // 現在の設定を返す
                sendResponse({ config: currentConfig });
                break;

            case 'TEST_DANMAKU':
                // テスト用弾幕を発射
                if (danmakuEngine) {
                    danmakuEngine.fire(message.text || 'テスト弾幕だよ！', '星来');
                }
                sendResponse({ success: true });
                break;

            case 'CLEAR_DANMAKU':
                // すべての弾幕をクリア
                if (danmakuEngine) {
                    danmakuEngine.clear();
                }
                sendResponse({ success: true });
                break;

            default:
                sendResponse({ error: 'Unknown message type' });
        }
    }

    // Google Meetページであることを確認して初期化
    if (window.location.hostname === 'meet.google.com') {
        // ページが十分にロードされてから初期化
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', initialize);
        } else {
            initialize();
        }
    }

})();
