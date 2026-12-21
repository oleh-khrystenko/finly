// ============================================================
// FAIL FAST POLICY (docs/conventions/fail-fast.md):
// Every env var is required. No fallbacks. No defaults in code.
// Ядро читає ЛИШЕ свої змінні з префіксом AI_CORE_: секрети api Фінлі
// йому не потрібні, а його секрети не потрібні api.
// ============================================================

import { config } from 'dotenv';
import { resolve } from 'path';

// .env у корені монорепо. У Docker змінні приходять через `environment:`,
// dotenv мовчки пропускає відсутній файл.
config({ path: resolve(__dirname, '../../../../.env'), quiet: true });

export const getEnvVar = (name: string): string => {
    const value = process.env[name];
    if (!value) {
        throw new Error(`❌ Environment variable "${name}" is not defined`);
    }
    return value;
};

const getPositiveIntEnvVar = (name: string): number => {
    const raw = getEnvVar(name);
    if (!/^[1-9]\d*$/.test(raw)) {
        throw new Error(
            `❌ Environment variable "${name}" must be a positive integer (got "${raw}")`
        );
    }
    return Number(raw);
};

/** Застосунок Telegram з my.telegram.org. Потрібен і для входу, і для роботи. */
export const loadTelegramAppEnv = () => ({
    AI_CORE_TELEGRAM_API_ID: getPositiveIntEnvVar('AI_CORE_TELEGRAM_API_ID'),
    AI_CORE_TELEGRAM_API_HASH: getEnvVar('AI_CORE_TELEGRAM_API_HASH'),
});

/** Окрема база ядра. Дані клієнтів EasyFin не змішуються з даними Фінлі. */
export const loadDbEnv = () => ({
    AI_CORE_MONGODB_URI: getEnvVar('AI_CORE_MONGODB_URI'),
});

export const loadEnv = () => ({
    ...loadTelegramAppEnv(),
    ...loadDbEnv(),
    /**
     * Сесія акаунта Тані (видає `pnpm telegram:login`). Це повний доступ до
     * її Telegram: тримати тільки в env на сервері, ніде не логувати.
     */
    AI_CORE_TELEGRAM_SESSION: getEnvVar('AI_CORE_TELEGRAM_SESSION'),
    /** Ключ Anthropic "telegram" з Workspace EasyFin. Тільки для Telegram асистента. */
    AI_CORE_ANTHROPIC_TELEGRAM_KEY: getEnvVar('AI_CORE_ANTHROPIC_TELEGRAM_KEY'),
});

export type AiCoreEnv = ReturnType<typeof loadEnv>;
