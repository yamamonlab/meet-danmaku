/**
 * Popup UI ロジック（TypeScript版）
 * 弾幕ウィンドウを開く機能を追加
 */

import { DanmakuConfig, DEFAULT_CONFIG } from '../types';

const openWindowButton = document.getElementById('openWindowButton') as HTMLButtonElement;
const enableToggle = document.getElementById('enableToggle') as HTMLInputElement;
const durationSlider = document.getElementById('durationSlider') as HTMLInputElement;
const durationValue = document.getElementById('durationValue') as HTMLSpanElement;
const fontSizeSlider = document.getElementById('fontSizeSlider') as HTMLInputElement;
const fontSizeValue = document.getElementById('fontSizeValue') as HTMLSpanElement;
const opacitySlider = document.getElementById('opacitySlider') as HTMLInputElement;
const opacityValue = document.getElementById('opacityValue') as HTMLSpanElement;
const randomColorToggle = document.getElementById('randomColorToggle') as HTMLInputElement;
const testButton = document.getElementById('testButton') as HTMLButtonElement;
const settingsSection = document.getElementById('settingsSection') as HTMLDivElement;

async function initialize(): Promise<void> {
    try {
        const response = await chrome.runtime.sendMessage({ type: 'GET_CONFIG' });
        const config = (response.config || DEFAULT_CONFIG) as DanmakuConfig;
        applyConfigToUI(config);
    } catch (e) {
        console.error('設定の読み込みに失敗:', e);
        applyConfigToUI(DEFAULT_CONFIG);
    }

    setupEventListeners();
}

function applyConfigToUI(config: DanmakuConfig): void {
    enableToggle.checked = config.enabled !== false;
    updateSettingsSectionState(enableToggle.checked);

    const durationSec = Math.round(config.duration / 1000);
    durationSlider.value = String(durationSec);
    durationValue.textContent = `${durationSec}秒`;

    fontSizeSlider.value = String(config.fontSize);
    fontSizeValue.textContent = `${config.fontSize}px`;

    const opacityPercent = Math.round(config.opacity * 100);
    opacitySlider.value = String(opacityPercent);
    opacityValue.textContent = `${opacityPercent}%`;

    randomColorToggle.checked = config.randomColor;
}

function updateSettingsSectionState(enabled: boolean): void {
    if (enabled) {
        settingsSection.classList.remove('disabled');
    } else {
        settingsSection.classList.add('disabled');
    }
}

function setupEventListeners(): void {
    // 弾幕ウィンドウを開く
    openWindowButton.addEventListener('click', async () => {
        try {
            await chrome.runtime.sendMessage({ type: 'OPEN_DANMAKU_WINDOW' });
            openWindowButton.textContent = '✅ 開いたよ！';
            setTimeout(() => {
                openWindowButton.textContent = '🖥️ 弾幕ウィンドウを開く';
            }, 2000);
        } catch (e) {
            console.error('弾幕ウィンドウを開けなかった:', e);
        }
    });

    enableToggle.addEventListener('change', () => {
        updateSettingsSectionState(enableToggle.checked);
        saveConfig();
    });

    durationSlider.addEventListener('input', () => {
        durationValue.textContent = `${durationSlider.value}秒`;
    });
    durationSlider.addEventListener('change', saveConfig);

    fontSizeSlider.addEventListener('input', () => {
        fontSizeValue.textContent = `${fontSizeSlider.value}px`;
    });
    fontSizeSlider.addEventListener('change', saveConfig);

    opacitySlider.addEventListener('input', () => {
        opacityValue.textContent = `${opacitySlider.value}%`;
    });
    opacitySlider.addEventListener('change', saveConfig);

    randomColorToggle.addEventListener('change', saveConfig);

    testButton.addEventListener('click', async () => {
        await saveConfig();
        try {
            await chrome.runtime.sendMessage({
                type: 'TEST_DANMAKU',
                text: 'これはテスト弾幕だよ！'
            });
            testButton.textContent = '✅ 発射！';
            setTimeout(() => { testButton.textContent = '💬 テスト弾幕を発射'; }, 1500);
        } catch (e) {
            console.error('テスト弾幕の発射に失敗:', e);
        }
    });
}

async function saveConfig(): Promise<void> {
    const config: Partial<DanmakuConfig> = {
        enabled: enableToggle.checked,
        duration: parseInt(durationSlider.value) * 1000,
        fontSize: parseInt(fontSizeSlider.value),
        opacity: parseInt(opacitySlider.value) / 100,
        randomColor: randomColorToggle.checked,
    };

    try {
        await chrome.runtime.sendMessage({ type: 'SAVE_CONFIG', config });
        console.log('設定を保存したよ:', config);
    } catch (e) {
        console.error('設定の保存に失敗:', e);
    }
}

document.addEventListener('DOMContentLoaded', initialize);
