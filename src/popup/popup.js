/**
 * ポップアップのロジック
 * 設定の読み込み・保存とContent Scriptとの通信
 */

// DOM要素
const enableToggle = document.getElementById('enableToggle');
const durationSlider = document.getElementById('durationSlider');
const durationValue = document.getElementById('durationValue');
const fontSizeSlider = document.getElementById('fontSizeSlider');
const fontSizeValue = document.getElementById('fontSizeValue');
const opacitySlider = document.getElementById('opacitySlider');
const opacityValue = document.getElementById('opacityValue');
const testButton = document.getElementById('testButton');
const settingsSection = document.querySelector('.settings-section');

// デフォルト設定
const DEFAULT_CONFIG = {
    enabled: true,
    duration: 8000,
    fontSize: 24,
    opacity: 0.8
};

/**
 * 初期化
 */
async function initialize() {
    try {
        // 保存された設定を読み込み
        const response = await chrome.runtime.sendMessage({ type: 'GET_CONFIG' });
        const config = response.config || DEFAULT_CONFIG;

        // UIに反映
        applyConfigToUI(config);
    } catch (e) {
        console.error('設定の読み込みに失敗:', e);
        applyConfigToUI(DEFAULT_CONFIG);
    }

    // イベントリスナーを設定
    setupEventListeners();
}

/**
 * 設定をUIに反映
 */
function applyConfigToUI(config) {
    // トグル
    enableToggle.checked = config.enabled !== false;
    updateSettingsSectionState(enableToggle.checked);

    // 速度（ミリ秒→秒）
    const durationSec = Math.round((config.duration || 8000) / 1000);
    durationSlider.value = durationSec;
    durationValue.textContent = `${durationSec}秒`;

    // フォントサイズ
    const fontSize = config.fontSize || 24;
    fontSizeSlider.value = fontSize;
    fontSizeValue.textContent = `${fontSize}px`;

    // 透明度（0-1 → 0-100）
    const opacityPercent = Math.round((config.opacity || 0.8) * 100);
    opacitySlider.value = opacityPercent;
    opacityValue.textContent = `${opacityPercent}%`;
}

/**
 * 設定セクションの有効/無効を更新
 */
function updateSettingsSectionState(enabled) {
    if (enabled) {
        settingsSection.classList.remove('disabled');
    } else {
        settingsSection.classList.add('disabled');
    }
}

/**
 * イベントリスナーを設定
 */
function setupEventListeners() {
    // トグル
    enableToggle.addEventListener('change', () => {
        const enabled = enableToggle.checked;
        updateSettingsSectionState(enabled);
        saveConfig();
    });

    // 速度スライダー
    durationSlider.addEventListener('input', () => {
        durationValue.textContent = `${durationSlider.value}秒`;
    });
    durationSlider.addEventListener('change', saveConfig);

    // フォントサイズスライダー
    fontSizeSlider.addEventListener('input', () => {
        fontSizeValue.textContent = `${fontSizeSlider.value}px`;
    });
    fontSizeSlider.addEventListener('change', saveConfig);

    // 透明度スライダー
    opacitySlider.addEventListener('input', () => {
        opacityValue.textContent = `${opacitySlider.value}%`;
    });
    opacitySlider.addEventListener('change', saveConfig);

    // テストボタン
    testButton.addEventListener('click', async () => {
        try {
            // まず設定を保存
            await saveConfig();

            // テスト弾幕を発射
            await chrome.runtime.sendMessage({
                type: 'TEST_DANMAKU',
                text: 'これはテスト弾幕だよ！'
            });

            // ボタンにフィードバック
            testButton.textContent = '✅ 発射！';
            setTimeout(() => {
                testButton.textContent = '💬 テスト弾幕を発射';
            }, 1500);
        } catch (e) {
            console.error('テスト弾幕の発射に失敗:', e);
            testButton.textContent = '❌ 失敗';
            setTimeout(() => {
                testButton.textContent = '💬 テスト弾幕を発射';
            }, 1500);
        }
    });
}

/**
 * 設定を保存
 */
async function saveConfig() {
    const config = {
        enabled: enableToggle.checked,
        duration: parseInt(durationSlider.value) * 1000,  // 秒→ミリ秒
        fontSize: parseInt(fontSizeSlider.value),
        opacity: parseInt(opacitySlider.value) / 100  // 0-100 → 0-1
    };

    try {
        await chrome.runtime.sendMessage({
            type: 'SAVE_CONFIG',
            config: config
        });
        console.log('設定を保存したよ:', config);
    } catch (e) {
        console.error('設定の保存に失敗:', e);
    }
}

// 初期化実行
document.addEventListener('DOMContentLoaded', initialize);
