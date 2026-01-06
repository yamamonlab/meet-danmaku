/**
 * Chat Observer - Google Meetのチャットを監視（TypeScript版）
 * 2026年のGoogle Meet DOM構造に対応（実際のDOM調査に基づく）
 */

export type MessageCallback = (text: string, sender: string | null) => void;

export class ChatObserver {
    private callback: MessageCallback;
    private observer: MutationObserver | null = null;
    private bodyObserver: MutationObserver | null = null;
    private chatContainer: Element | null = null;
    private processedMessages: Set<string> = new Set();
    private retryInterval: number | null = null;

    // 実際のGoogle Meet DOM構造に基づくセレクタ（2026年1月調査結果）
    private chatContainerSelectors = [
        '.aops0b',                    // メッセージコンテナ全体
        '[jsname="xySENc"]',          // チャットパネル
        '[jsname="bgckF"]',           // メッセージリスト
    ];

    // メッセージグループのセレクタ
    private messageGroupSelector = '.jO4O1.chmVPb';

    // メッセージテキストのセレクタ（最重要！）
    private messageTextSelector = '[jsname="dTKtvb"]';

    // 送信者名のセレクタ
    private senderNameSelector = '.YTSe9b';

    constructor(callback: MessageCallback) {
        this.callback = callback;
        console.log('[ChatObserver] インスタンスを作成したよ');
    }

    public start(): void {
        console.log('[ChatObserver] チャット監視を開始するよ');

        // body全体を監視（最も確実）
        this.setupBodyObserver();

        // 定期的にチャットコンテナを探す
        this.retryInterval = window.setInterval(() => {
            this.findChatContainer();
        }, 2000);

        // 初回検索
        this.findChatContainer();
    }

    private findChatContainer(): void {
        for (const selector of this.chatContainerSelectors) {
            try {
                const container = document.querySelector(selector);
                if (container && container !== this.chatContainer) {
                    this.chatContainer = container;
                    this.setupContainerObserver(container);
                    console.log('[ChatObserver] ✅ チャットコンテナを見つけたよ:', selector);

                    // 既存メッセージを処理済みにマーク
                    this.markExistingMessages();
                    return;
                }
            } catch (e) {
                // 無視
            }
        }
    }

    private setupBodyObserver(): void {
        if (this.bodyObserver) return;

        console.log('[ChatObserver] body全体の監視を設定');

        this.bodyObserver = new MutationObserver((mutations) => {
            for (const mutation of mutations) {
                if (mutation.type === 'childList') {
                    mutation.addedNodes.forEach((node) => {
                        if (node.nodeType === Node.ELEMENT_NODE) {
                            const element = node as Element;

                            // 新しいメッセージを探す
                            this.checkForNewMessages(element);
                        }
                    });
                }
            }
        });

        this.bodyObserver.observe(document.body, {
            childList: true,
            subtree: true
        });
    }

    private setupContainerObserver(container: Element): void {
        if (this.observer) {
            this.observer.disconnect();
        }

        console.log('[ChatObserver] コンテナ監視を設定');

        this.observer = new MutationObserver((mutations) => {
            for (const mutation of mutations) {
                if (mutation.type === 'childList') {
                    mutation.addedNodes.forEach((node) => {
                        if (node.nodeType === Node.ELEMENT_NODE) {
                            this.checkForNewMessages(node as Element);
                        }
                    });
                }
            }
        });

        this.observer.observe(container, {
            childList: true,
            subtree: true
        });
    }

    private markExistingMessages(): void {
        const messageElements = document.querySelectorAll(this.messageTextSelector);
        messageElements.forEach((el) => {
            const text = this.extractTextFromMessage(el);
            if (text) {
                this.processedMessages.add(text);
            }
        });
        console.log(`[ChatObserver] 既存メッセージ ${this.processedMessages.size} 件を記録したよ`);
    }

    private checkForNewMessages(element: Element): void {
        // [jsname="dTKtvb"] 要素を探す
        const messageElements = element.matches?.(this.messageTextSelector)
            ? [element]
            : Array.from(element.querySelectorAll(this.messageTextSelector));

        messageElements.forEach((msgEl) => {
            const text = this.extractTextFromMessage(msgEl);
            if (!text) return;

            // 重複チェック
            if (this.processedMessages.has(text)) return;
            this.processedMessages.add(text);

            // 送信者名を探す
            const sender = this.findSenderName(msgEl);

            console.log(`[ChatObserver] 🎯 新しいメッセージを検知: "${text}" from ${sender || '(unknown)'}`);

            // コールバックを呼び出し
            this.callback(text, sender);
        });
    }

    private extractTextFromMessage(element: Element): string | null {
        // [jsname="dTKtvb"]の直下の子divにテキストがある
        const textDiv = element.querySelector('div');
        if (textDiv) {
            return textDiv.textContent?.trim() || null;
        }
        // フォールバック
        return element.textContent?.trim() || null;
    }

    private findSenderName(messageElement: Element): string | null {
        // 親のメッセージグループを探す
        let parent = messageElement.closest(this.messageGroupSelector);
        if (!parent) {
            // フォールバック: 上位5階層まで探す
            parent = messageElement.parentElement;
            for (let i = 0; i < 5 && parent; i++) {
                if (parent.classList.contains('jO4O1')) break;
                parent = parent.parentElement;
            }
        }

        if (parent) {
            const nameEl = parent.querySelector(this.senderNameSelector);
            if (nameEl) {
                return nameEl.textContent?.trim() || null;
            }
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
