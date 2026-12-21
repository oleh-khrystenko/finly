import { loadEnv } from './env';

describe('loadEnv', () => {
    const KEY = 'AI_CORE_ANTHROPIC_TELEGRAM_KEY';
    const saved = process.env[KEY];

    afterEach(() => {
        if (saved === undefined) delete process.env[KEY];
        else process.env[KEY] = saved;
    });

    it('падає без ключа Anthropic', () => {
        delete process.env[KEY];
        expect(() => loadEnv()).toThrow(KEY);
    });

    it('віддає ключ, коли він заданий', () => {
        process.env[KEY] = 'sk-ant-test';
        expect(loadEnv().AI_CORE_ANTHROPIC_TELEGRAM_KEY).toBe('sk-ant-test');
    });
});
