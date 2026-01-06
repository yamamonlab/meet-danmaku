/**
 * 弾幕設定の型定義
 */
export interface DanmakuConfig {
    enabled: boolean;
    duration: number;      // 弾幕が流れる時間（ms）
    fontSize: number;      // フォントサイズ（px）
    opacity: number;       // 透明度（0-1）
    lanes: number;         // レーン数
    randomColor: boolean;  // ランダムカラーを有効にする
}

/**
 * コマンド解析結果
 */
export interface ParsedCommand {
    color: string | null;
    size: 'small' | 'medium' | 'large' | null;
    position: 'top' | 'bottom' | null;
    effect: 'rainbow' | 'glow' | null;
    text: string;
}

/**
 * チャットメッセージ
 */
export interface ChatMessage {
    text: string;
    sender: string | null;
    timestamp: number;
}

/**
 * デフォルト設定
 */
export const DEFAULT_CONFIG: DanmakuConfig = {
    enabled: true,
    duration: 10000,
    fontSize: 28,
    opacity: 0.9,
    lanes: 15,
    randomColor: true,
};

/**
 * カラーパレット
 */
export const COLOR_PALETTE = [
    'white', 'red', 'pink', 'orange', 'yellow',
    'green', 'cyan', 'blue', 'purple'
] as const;

export type DanmakuColor = typeof COLOR_PALETTE[number];
