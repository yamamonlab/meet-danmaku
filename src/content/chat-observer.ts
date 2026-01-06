/**
 * Chat Observer - Google Meetのチャットを監視（TypeScript版）
 * 2024/2025年のGoogle Meet DOM構造に対応
 */

export type MessageCallback = (text: string, sender: string | null) => void;

export class ChatObserver {
    private callback: MessageCallback;
    private observer: MutationObserver | null = null;
    private bodyObserver: MutationObserver | null = null;
    private chatContainer: Element | null = null;
    private processedMessages: Set<string> = new Set();
    private retryInterval: number | null = null;
    private lastMessageTime: number = 0;

    // Google Meetのチャットセレクタ候補（新旧両方に対応）
    private chatSelectors = [
        // チャットパネル内のメッセージリスト
        '[data-panel-id] [role="list"]',
        '[role="log"]',
        // メッセージコンテナ
        '[jsname="xySENc"]',
        '[jsname="bgckF"]',
        // aria-labelでチャットを特定
        '[aria-label*="チャット" i]',
        '[aria-label*="chat" i]',
        '[aria-label*="message" i]',
        // div内のテキスト領域
        '[data-is-tv-mute-button="false"]',
    ];

    // メッセージテキストを取得するセレクタ候補
    private messageTextSelectors = [
        // プライマリ - data属性
        '[data-message-text]',
        // テキストを含む可能性のある要素
        '[jsname="YSxPC"]',
        '[jsname="dTKtvb"]',
        // 一般的なテキスト方向
        '[dir="auto"]',
        '[dir="ltr"]',
        // スパン内のテキスト
        'span[data-iml]',
    ];

    constructor(callback: MessageCallback) {
        this.callback = callback;
        console.log('[ChatObserver] インスタンスを作成したよ');
    }

    public start(): void {
        console.log('[ChatObserver] チャット監視を開始するよ');
        console.log('[ChatObserver] 検索するセレクタ:', this.chatSelectors);

        this.findChatContainer();

        // 定期的にチャットコンテナを探す
        this.retryInterval = window.setInterval(() => {
            if (!this.chatContainer || !document.body.contains(this.chatContainer)) {
                console.log('[ChatObserver] チャットコンテナを再検索中...');
                this.findChatContainer();
            }
        }, 3000);

        // フォールバック: body全体の変更を監視
        this.setupBodyObserver();
    }

    private findChatContainer(): void {
        console.log('[ChatObserver] チャットコンテナを探しているよ...');

        for (const selector of this.chatSelectors) {
            try {
                const container = document.querySelector(selector);
                if (container) {
                    // 既に同じコンテナを監視中ならスキップ
                    if (container === this.chatContainer) continue;

                    this.chatContainer = container;
                    this.setupObserver(container);
                    console.log('[ChatObserver] ✅ チャットコンテナを見つけたよ:', selector);
                    console.log('[ChatObserver] コンテナ:', container);
                    return;
                }
            } catch (e) {
                console.warn('[ChatObserver] セレクタエラー:', selector, e);
            }
        }

        console.log('[ChatObserver] チャットコンテナが見つからない（チャットパネルを開いてね）');
    }

    private setupBodyObserver(): void {
        if (this.bodyObserver) return;

        console.log('[ChatObserver] body全体の監視を設定');

        this.bodyObserver = new MutationObserver((mutations) => {
            // テキストを含む新しい要素を探す
            for (const mutation of mutations) {
                if (mutation.type === 'childList') {
                    mutation.addedNodes.forEach((node) => {
                        if (node.nodeType === Node.ELEMENT_NODE) {
                            this.checkForNewMessage(node as Element);
                        }
                    });
                }
            }

            // チャットコンテナを再検索
            if (!this.chatContainer) {
                for (const selector of this.chatSelectors) {
                    const container = document.querySelector(selector);
                    if (container && container !== this.chatContainer) {
                        this.chatContainer = container;
                        this.setupObserver(container);
                        console.log('[ChatObserver] ✅ チャットパネルが開かれたよ:', selector);
                        break;
                    }
                }
            }
        });

        this.bodyObserver.observe(document.body, {
            childList: true,
            subtree: true,
            characterData: true
        });
    }

    private setupObserver(container: Element): void {
        if (this.observer) {
            this.observer.disconnect();
        }

        console.log('[ChatObserver] コンテナの監視を設定:', container);

        this.observer = new MutationObserver((mutations) => {
            this.handleMutations(mutations);
        });

        this.observer.observe(container, {
            childList: true,
            subtree: true,
            characterData: true,
            characterDataOldValue: true
        });

        // 既存のメッセージを処理済みとしてマーク
        this.markExistingMessages(container);
    }

    private markExistingMessages(container: Element): void {
        let count = 0;
        for (const selector of this.messageTextSelectors) {
            try {
                const messages = container.querySelectorAll(selector);
                messages.forEach((msg) => {
                    const text = msg.textContent?.trim();
                    if (text && text.length > 0) {
                        this.processedMessages.add(this.generateMessageId(text));
                        count++;
                    }
                });
            } catch (e) {
                // セレクタエラーは無視
            }
        }
        console.log(`[ChatObserver] 既存メッセージ ${count} 件を記録したよ`);
    }

    private generateMessageId(text: string): string {
        // テキスト + タイムスタンプのハッシュ的なID
        return `${text.substring(0, 100)}_${Math.floor(Date.now() / 1000)}`;
    }

    private handleMutations(mutations: MutationRecord[]): void {
        for (const mutation of mutations) {
            if (mutation.type === 'childList') {
                mutation.addedNodes.forEach((node) => {
                    if (node.nodeType === Node.ELEMENT_NODE) {
                        this.extractNewMessages(node as Element);
                    }
                });
            } else if (mutation.type === 'characterData') {
                // テキストの変更を検知
                const text = mutation.target.textContent?.trim();
                if (text && text.length > 2) {
                    this.tryProcessText(text, mutation.target.parentElement);
                }
            }
        }
    }

    private checkForNewMessage(node: Element): void {
        // テキストを含む要素を探す
        const text = node.textContent?.trim();
        if (text && text.length > 2 && text.length < 1000) {
            // チャットメッセージっぽいかチェック
            const isLikelyMessage =
                node.closest('[role="listitem"]') ||
                node.closest('[data-message-text]') ||
                node.matches('[dir="ltr"], [dir="auto"]');

            if (isLikelyMessage) {
                this.tryProcessText(text, node);
            }
        }
    }

    private extractNewMessages(node: Element): void {
        // まず直接テキストをチェック
        const directText = node.textContent?.trim();
        if (directText && directText.length > 1 && directText.length < 500) {
            this.tryProcessText(directText, node);
        }

        // セレクタでも探す
        for (const selector of this.messageTextSelectors) {
            try {
                const messages = node.matches?.(selector)
                    ? [node]
                    : Array.from(node.querySelectorAll(selector));

                messages.forEach((msgElement) => {
                    const text = msgElement.textContent?.trim();
                    if (text && text.length > 0) {
                        this.tryProcessText(text, msgElement);
                    }
                });
            } catch (e) {
                // セレクタエラーは無視
            }
        }
    }

    private tryProcessText(text: string, element: Element | null): void {
        // 短すぎる・長すぎるテキストは無視
        if (!text || text.length < 1 || text.length > 500) return;

        // UIの一部（ボタンラベルなど）を除外
        const excludePatterns = [
            /^(送信|Send|Cancel|キャンセル|閉じる|Close)$/i,
            /^[0-9:]+$/,  // 時刻のみ
            /^(あなた|You)$/i,  // 送信者名のみ
        ];

        for (const pattern of excludePatterns) {
            if (pattern.test(text)) return;
        }

        // 重複チェック（最近のメッセージと比較）
        const simpleId = text.substring(0, 50);
        if (this.processedMessages.has(simpleId)) return;

        // 連続した同じメッセージを防ぐ
        const now = Date.now();
        if (now - this.lastMessageTime < 100) return;
        this.lastMessageTime = now;

        this.processedMessages.add(simpleId);

        // 古いメッセージIDを削除（メモリリーク防止）
        if (this.processedMessages.size > 1000) {
            const arr = Array.from(this.processedMessages);
            arr.slice(0, 500).forEach(id => this.processedMessages.delete(id));
        }

        const sender = element ? this.findSenderName(element) : null;

        console.log(`[ChatObserver] 🎯 新しいメッセージを検知: "${text}" from ${sender || '(unknown)'}`);

        this.callback(text, sender);
    }

    private findSenderName(messageElement: Element): string | null {
        const senderSelectors = [
            '[data-self-name]',
            '[data-sender-name]',
            '[jsname="lqqVSe"]',
            '[jsname="nA0FYe"]',
        ];

        let parent = messageElement.parentElement;
        for (let i = 0; i < 8 && parent; i++) {
            for (const selector of senderSelectors) {
                try {
                    const senderElement = parent.querySelector(selector);
                    if (senderElement) {
                        return senderElement.textContent?.trim() || null;
                    }
                } catch (e) {
                    // 無視
                }
            }
            parent = parent.parentElement;
        }
        return null;
    }

    public stop(): void {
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
