// ============================================================
// FAIL FAST POLICY (docs/conventions/fail-fast.md):
// Every env var is required. No fallbacks. No defaults in code.
// Ядро читає ЛИШЕ свої змінні з префіксом AI_CORE_ — секрети api Фінлі
// йому не потрібні, а його секрети не потрібні api.
// ============================================================

import { config } from 'dotenv';
import { resolve } from 'path';

// .env у корені монорепо. У Docker змінні приходять через `environment:`,
// dotenv мовчки пропускає відсутній файл.
config({ path: resolve(__dirname, '../../../../.env') });

export const getEnvVar = (name: string): string => {
    const value = process.env[name];
    if (!value) {
        throw new Error(`❌ Environment variable "${name}" is not defined`);
    }
    return value;
};

export const loadEnv = () => ({
    /** Ключ Anthropic "telegram" з Workspace EasyFin. Тільки для Telegram асистента. */
    AI_CORE_ANTHROPIC_TELEGRAM_KEY: getEnvVar('AI_CORE_ANTHROPIC_TELEGRAM_KEY'),
});

export type AiCoreEnv = ReturnType<typeof loadEnv>;
