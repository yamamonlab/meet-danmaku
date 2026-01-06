/**
 * Chat Observer - Google Meetのチャットを監視（TypeScript版）
 */

export type MessageCallback = (text: string, sender: string | null) => void;

export class ChatObserver {
    private callback: MessageCallback;
    private observer: MutationObserver | null = null;
    private bodyObserver: MutationObserver | null = null;
    private chatContainer: Element | null = null;
    private processedMessages: Set<string> = new Set();
    private retryInterval: number | null = null;

    // Google Meetのチャットセレクタ候補
    private chatSelectors = [
        '[data-panel-id="2"] [role="list"]',
        '[aria-label*="chat" i] [role="list"]',
        '[data-message-text]',
    ];

    private messageTextSelectors = [
        '[data-message-text]',
        '[dir="ltr"]',
    ];

    private senderSelectors = [
        '[data-self-name]',
        '[data-sender-name]',
    ];

    constructor(callback: MessageCallback) {
        this.callback = callback;
    }

    public start(): void {
        console.log('[ChatObserver] チャット監視を開始するよ');
        this.findChatContainer();

        // 定期的にチャットコンテナを探す
        this.retryInterval = window.setInterval(() => {
            if (!this.chatContainer || !document.body.contains(this.chatContainer)) {
                this.findChatContainer();
            }
        }, 2000);
    }

    private findChatContainer(): void {
        for (const selector of this.chatSelectors) {
            const container = document.querySelector(selector);
            if (container) {
                this.chatContainer = container;
                this.setupObserver(container);
                console.log('[ChatObserver] チャットコンテナを見つけたよ:', selector);
                return;
            }
        }

        // body全体を監視してチャットパネルが開かれたら検知
        this.setupBodyObserver();
    }

    private setupBodyObserver(): void {
        if (this.bodyObserver) return;

        this.bodyObserver = new MutationObserver(() => {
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

    private setupObserver(container: Element): void {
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

    private markExistingMessages(container: Element): void {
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

    private generateMessageId(text: string): string {
        return text.substring(0, 50);
    }

    private handleMutations(mutations: MutationRecord[]): void {
        for (const mutation of mutations) {
            if (mutation.type === 'childList') {
                mutation.addedNodes.forEach((node) => {
                    if (node.nodeType === Node.ELEMENT_NODE) {
                        this.extractNewMessages(node as Element);
                    }
                });
            }
        }
    }

    private extractNewMessages(node: Element): void {
        for (const selector of this.messageTextSelectors) {
            const messages = node.matches?.(selector)
                ? [node]
                : Array.from(node.querySelectorAll(selector));

            messages.forEach((msgElement) => {
                const text = msgElement.textContent?.trim();
                if (!text) return;

                const messageId = this.generateMessageId(text);
                if (this.processedMessages.has(messageId)) return;

                this.processedMessages.add(messageId);

                const sender = this.findSenderName(msgElement);

                console.log(`[ChatObserver] 新しいメッセージを検知: "${text}" from ${sender || '(unknown)'}`);

                this.callback(text, sender);
            });
        }
    }

    private findSenderName(messageElement: Element): string | null {
        let parent = messageElement.parentElement;
        for (let i = 0; i < 5 && parent; i++) {
            for (const selector of this.senderSelectors) {
                const senderElement = parent.querySelector(selector);
                if (senderElement) {
                    return senderElement.textContent?.trim() || null;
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
