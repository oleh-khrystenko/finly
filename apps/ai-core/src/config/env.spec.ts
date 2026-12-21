import { loadEnv, loadTelegramAppEnv } from './env';

const VARS = {
    AI_CORE_TELEGRAM_API_ID: '12345',
    AI_CORE_TELEGRAM_API_HASH: 'hash',
    AI_CORE_MONGODB_URI: 'mongodb://localhost/ai-core',
    AI_CORE_TELEGRAM_SESSION: 'session',
    AI_CORE_ANTHROPIC_TELEGRAM_KEY: 'sk-ant-test',
};

describe('env', () => {
    const saved = { ...process.env };

    beforeEach(() => Object.assign(process.env, VARS));
    afterEach(() => {
        process.env = { ...saved };
    });

    it('віддає всі змінні, коли вони задані', () => {
        expect(loadEnv()).toEqual({ ...VARS, AI_CORE_TELEGRAM_API_ID: 12345 });
    });

    it.each(Object.keys(VARS))('падає без %s', (name) => {
        delete process.env[name];
        expect(() => loadEnv()).toThrow(name);
    });

    it.each(['0', 'abc', '12x', ' 1'])(
        'падає на нечисловому API_ID "%s"',
        (value) => {
            process.env.AI_CORE_TELEGRAM_API_ID = value;
            expect(() => loadTelegramAppEnv()).toThrow('positive integer');
        }
    );
});
