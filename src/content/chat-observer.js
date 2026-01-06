/**
 * Chat Observer - Google Meetのチャットを監視
 * MutationObserverを使用して新しいメッセージを検知
 */

class ChatObserver {
    constructor(callback) {
        this.callback = callback;  // 新しいメッセージが来たら呼ばれるコールバック
        this.observer = null;
        this.chatContainer = null;
        this.lastMessageCount = 0;
        this.processedMessages = new Set();  // 重複検知用

        // Google Meetのチャットコンテナを探すセレクタ候補
        // ※ Google MeetのUI更新で変わる可能性があるため、複数のパターンを用意
        this.chatSelectors = [
            '[data-panel-id="2"] [role="list"]',              // チャットパネル内のリスト
            '[aria-label*="chat"] [role="list"]',             // aria-labelでチャットを特定
            '[data-message-text]',                             // メッセージテキストを持つ要素
            '.z38b6',                                          // 特定のクラス（変わりやすい）
            '[jsname="xySENc"]',                               // jsname属性
        ];

        // メッセージテキストを取得するセレクタ候補
        this.messageTextSelectors = [
            '[data-message-text]',
            '[jsname="dTKtvb"]',
            '.oIy2qc',
            '[dir="ltr"]',
        ];

        // 送信者名を取得するセレクタ候補
        this.senderSelectors = [
            '[data-self-name]',
            '[jsname="lqqVSe"]',
            '.YTbUzc',
        ];
    }

    /**
     * 監視を開始
     */
    start() {
        console.log('[ChatObserver] チャット監視を開始するよ');

        // 定期的にチャットコンテナを探す（Meet は SPA なので動的に生成される）
        this.findChatContainer();

        // 見つからない場合は定期的にリトライ
        this.retryInterval = setInterval(() => {
            if (!this.chatContainer || !document.body.contains(this.chatContainer)) {
                this.findChatContainer();
            }
        }, 2000);
    }

    /**
     * チャットコンテナを探して監視を設定
     */
    findChatContainer() {
        // 各セレクタを試す
        for (const selector of this.chatSelectors) {
            const container = document.querySelector(selector);
            if (container) {
                this.chatContainer = container;
                this.setupObserver(container);
                console.log('[ChatObserver] チャットコンテナを見つけたよ:', selector);
                return;
            }
        }

        // 見つからない場合はbody全体を監視（パフォーマンス注意）
        // チャットが開かれたら検知できるよう、浅い監視のみ
        this.setupBodyObserver();
    }

    /**
     * body全体を浅く監視（チャットパネルが開かれたら検知）
     */
    setupBodyObserver() {
        if (this.bodyObserver) {
            return;  // 既に監視中
        }

        this.bodyObserver = new MutationObserver((mutations) => {
            // チャットコンテナが追加されたかチェック
            for (const selector of this.chatSelectors) {
                const container = document.querySelector(selector);
                if (container && container !== this.chatContainer) {
                    this.chatContainer = container;
                    this.setupObserver(container);
                    console.log('[ChatObserver] チャットパネルが開かれたよ');
                    break;
                }
            }
        });

        this.bodyObserver.observe(document.body, {
            childList: true,
            subtree: true
        });
    }

    /**
     * 特定のコンテナにMutationObserverを設定
     */
    setupObserver(container) {
        // 既存のオブザーバーを停止
        if (this.observer) {
            this.observer.disconnect();
        }

        this.observer = new MutationObserver((mutations) => {
            this.handleMutations(mutations);
        });

        this.observer.observe(container, {
            childList: true,
            subtree: true,
            characterData: true
        });

        // 既存のメッセージを処理済みとしてマーク
        this.markExistingMessages(container);
    }

    /**
     * 既存のメッセージをIDとして記録（重複防止）
     */
    markExistingMessages(container) {
        for (const selector of this.messageTextSelectors) {
            const messages = container.querySelectorAll(selector);
            messages.forEach((msg) => {
                const text = msg.textContent?.trim();
                if (text) {
                    this.processedMessages.add(this.generateMessageId(text));
                }
            });
        }
        console.log(`[ChatObserver] 既存メッセージ ${this.processedMessages.size} 件を記録したよ`);
    }

    /**
     * メッセージIDを生成（簡易的な重複チェック用）
     */
    generateMessageId(text) {
        // 単純にテキストの最初の50文字をIDとする
        return text.substring(0, 50);
    }

    /**
     * MutationObserverのコールバック
     */
    handleMutations(mutations) {
        for (const mutation of mutations) {
            if (mutation.type === 'childList') {
                mutation.addedNodes.forEach((node) => {
                    if (node.nodeType === Node.ELEMENT_NODE) {
                        this.extractNewMessages(node);
                    }
                });
            }
        }
    }

    /**
     * 追加されたノードから新しいメッセージを抽出
     */
    extractNewMessages(node) {
        // メッセージテキストを探す
        for (const selector of this.messageTextSelectors) {
            const messages = node.matches?.(selector)
                ? [node]
                : node.querySelectorAll?.(selector) || [];

            messages.forEach((msgElement) => {
                const text = msgElement.textContent?.trim();
                if (!text) return;

                const messageId = this.generateMessageId(text);
                if (this.processedMessages.has(messageId)) {
                    return;  // 既に処理済み
                }

                this.processedMessages.add(messageId);

                // 送信者名を取得（可能であれば）
                const sender = this.findSenderName(msgElement);

                console.log(`[ChatObserver] 新しいメッセージを検知: "${text}" from ${sender || '(unknown)'}`);

                // コールバックを呼び出し
                if (this.callback) {
                    this.callback(text, sender);
                }
            });
        }
    }

    /**
     * メッセージ要素の近くから送信者名を探す
     */
    findSenderName(messageElement) {
        // メッセージの親要素を辿って送信者名を探す
        let parent = messageElement.parentElement;
        for (let i = 0; i < 5 && parent; i++) {
            for (const selector of this.senderSelectors) {
                const senderElement = parent.querySelector(selector);
                if (senderElement) {
                    return senderElement.textContent?.trim();
                }
            }
            parent = parent.parentElement;
        }
        return null;
    }

    /**
     * 監視を停止
     */
    stop() {
        if (this.observer) {
            this.observer.disconnect();
            this.observer = null;
        }
        if (this.bodyObserver) {
            this.bodyObserver.disconnect();
            this.bodyObserver = null;
        }
        if (this.retryInterval) {
            clearInterval(this.retryInterval);
            this.retryInterval = null;
        }
        console.log('[ChatObserver] チャット監視を停止したよ');
    }
}

// グローバルに公開
window.ChatObserver = ChatObserver;
