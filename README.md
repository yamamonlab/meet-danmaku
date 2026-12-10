# Meet Danmaku 🎯💬

> **English summary:** A Chrome Extension (Manifest V3, TypeScript + Vite) that overlays Google Meet chat messages onto the screen in real time as Niconico-style scrolling "danmaku" comments—with customizable speed, font size, opacity, and one-click toggle.

Google Meetのチャットメッセージをニコニコ動画風の「弾幕」として画面に流すChrome拡張機能

![Chrome Extension](https://img.shields.io/badge/Chrome-Extension-4285F4?logo=googlechrome&logoColor=white)
![Manifest V3](https://img.shields.io/badge/Manifest-V3-brightgreen)
![License](https://img.shields.io/badge/License-MIT-blue)

## ✨ Features

- 🔄 **リアルタイム弾幕表示** - チャットメッセージが送信されると即座に画面を流れる
- 🎛️ **カスタマイズ可能** - 速度、サイズ、透明度を調整可能
- 🔘 **ワンクリックON/OFF** - ポップアップからすぐに切り替え
- 💾 **設定保存** - 好みの設定が自動保存される

## 🚀 Installation

### 開発者モードでインストール

1. このリポジトリをクローン
   ```bash
   git clone https://github.com/yamamonlab/meet-danmaku.git
   ```

2. Chromeで `chrome://extensions/` を開く

3. 右上の「デベロッパーモード」をONにする

4. 「パッケージ化されていない拡張機能を読み込む」をクリック

5. クローンしたフォルダを選択

## 📖 Usage

1. Google Meetでミーティングを開始

2. チャットパネルを開く

3. メッセージを送信すると弾幕が流れる！

4. ツールバーの拡張機能アイコンから設定を変更

## ⚙️ Settings

| 設定 | 説明 | デフォルト |
|------|------|-----------|
| Enable | 弾幕表示のON/OFF | ON |
| Speed | 弾幕が流れる速度 | 8秒 |
| Font Size | 文字サイズ | 24px |
| Opacity | 透明度 | 80% |

## 🛠️ Development

```bash
# プロジェクトをクローン
git clone https://github.com/yamamonlab/meet-danmaku.git
cd meet-danmaku

# Chromeで拡張機能を読み込んで開発
# 変更後は拡張機能ページでリロード
```

## 📂 Project Structure

```
meet-danmaku/
├── manifest.json          # 拡張機能の設定
├── src/
│   ├── content/          # コンテンツスクリプト
│   │   ├── main.js       # エントリーポイント
│   │   ├── chat-observer.js   # チャット監視
│   │   ├── danmaku-engine.js  # 弾幕エンジン
│   │   └── danmaku-styles.css # スタイル
│   ├── background/       # Service Worker
│   │   └── service-worker.js
│   └── popup/            # ポップアップUI
│       ├── popup.html
│       ├── popup.css
│       └── popup.js
├── icons/                # アイコン
└── .agent/               # GA-Workspace
```

## ⚠️ Notes

- Google MeetのUI更新により動作しなくなる場合があります
- その場合はアップデートをお待ちください

---

> [!NOTE]
> このリポジトリはGA-Workspaceで作成されました
> 🌸 Powered by ZERO_GRAVITY
> https://github.com/Sunwood-ai-labs/ZERO_GRAVITY
