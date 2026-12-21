// ============================================================
// FAIL FAST POLICY (docs/conventions/fail-fast.md):
// Every env var is required. No fallbacks. No defaults in code.
// Агент читає ЛИШЕ свої змінні з префіксом AGENT_ — секрети api Фінлі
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
    /** Ключ Anthropic з Workspace EasyFin. Окремий від ANTHROPIC_API_KEY api. */
    AGENT_ANTHROPIC_API_KEY: getEnvVar('AGENT_ANTHROPIC_API_KEY'),
});

export type AgentEnv = ReturnType<typeof loadEnv>;
