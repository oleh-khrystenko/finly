/**
 * Кроки входу в акаунт без привʼязки до мережі і термінала.
 *
 * Чому не `client.start()`: він тримає одне зʼєднання, поки людина шукає код
 * чи пароль. Якщо воно рветься, відповідь Telegram губиться і вхід зависає.
 * Тут кожен запит іде окремим коротким зʼєднанням (див. login.ts), а після
 * збою ми питаємо Telegram, на якому етапі вхід насправді.
 */
export type AuthState = 'authorized' | 'password-needed' | 'none';

export interface LoginApi {
    /** Просить Telegram надіслати код, повертає phoneCodeHash. */
    sendCode(phone: string): Promise<string>;
    signIn(phone: string, codeHash: string, code: string): Promise<void>;
    checkPassword(password: string): Promise<void>;
    authState(): Promise<AuthState>;
}

export interface LoginIo {
    ask(question: string): Promise<string>;
    say(text: string): void;
}

const errorCode = (err: unknown): string | undefined =>
    (err as { errorMessage?: string } | null)?.errorMessage;

export async function runLogin(api: LoginApi, io: LoginIo): Promise<void> {
    const phone = await askPhone(io);
    const codeHash = await api.sendCode(phone);
    io.say('Код надіслано. Якщо їх прийшло кілька, бери останній.');

    const state = await enterCode(api, io, phone, codeHash);
    if (state === 'password-needed') await enterPassword(api, io);
}

async function askPhone(io: LoginIo): Promise<string> {
    for (;;) {
        const raw = await io.ask('Номер телефону (+380...): ');
        const phone = raw.replace(/[\s()-]/g, '');
        if (/^\+\d{10,15}$/.test(phone)) return phone;
        io.say('Номер має починатися з + і коду країни, наприклад +380...');
    }
}

async function enterCode(
    api: LoginApi,
    io: LoginIo,
    phone: string,
    codeHash: string
): Promise<AuthState> {
    for (;;) {
        const code = (await io.ask('Код з Telegram: ')).trim();
        if (!code) continue;
        try {
            await api.signIn(phone, codeHash, code);
            return 'authorized';
        } catch (err) {
            if (errorCode(err) === 'SESSION_PASSWORD_NEEDED') {
                return 'password-needed';
            }
            if (errorCode(err) === 'PHONE_CODE_INVALID') {
                io.say('Код невірний. Спробуй ще раз.');
                continue;
            }
            // Код міг спрацювати, а відповідь загубитись: тоді повтор дає
            // «прострочений код», хоча вхід уже чекає на пароль.
            const state = await api.authState();
            if (state !== 'none') return state;
            throw err;
        }
    }
}

async function enterPassword(api: LoginApi, io: LoginIo): Promise<void> {
    io.say('Код прийнято. Тепер постійний пароль, не код. Можна не поспішати.');
    for (;;) {
        // Без trim: пробіл може бути частиною пароля.
        const password = await io.ask('Пароль двоетапної перевірки: ');
        if (!password) continue;
        try {
            await api.checkPassword(password);
            return;
        } catch (err) {
            if (errorCode(err) === 'PASSWORD_HASH_INVALID') {
                io.say('Пароль невірний. Спробуй ще раз.');
                continue;
            }
            if ((await api.authState()) === 'authorized') return;
            throw err;
        }
    }
}
