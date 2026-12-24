// Одноразовий вхід в акаунт Тані. Запускати локально, не на сервері:
//   pnpm --filter ai-core telegram:login
// Telegram надішле код у застосунок Тані. Після входу скрипт друкує
// сесію: її кладемо в AI_CORE_TELEGRAM_SESSION на сервері.
import { createInterface } from 'readline/promises';
import { stdin, stdout } from 'process';
import { Api, type TelegramClient } from 'telegram';
import { computeCheck } from 'telegram/Password';
import { loadTelegramAppEnv } from '../config/env';
import { createTelegramClient } from './client';
import { runLogin, type LoginApi } from './login-flow';

const CALL_TIMEOUT_MS = 30_000;
const CALL_ATTEMPTS = 3;

/** Виконує запити окремими зʼєднаннями, зберігаючи ключ входу між ними. */
class ShortConnections {
    session = '';

    constructor(
        private readonly apiId: number,
        private readonly apiHash: string
    ) {}

    async call<T>(fn: (client: TelegramClient) => Promise<T>): Promise<T> {
        for (let attempt = 1; ; attempt++) {
            const client = createTelegramClient({
                apiId: this.apiId,
                apiHash: this.apiHash,
                session: this.session,
            });
            // Про збої звʼязку скрипт каже сам, простими словами.
            client.setLogLevel('none' as never);
            let timer: NodeJS.Timeout | undefined;
            try {
                return await Promise.race([
                    (async () => {
                        if (!(await client.connect())) {
                            throw new Error('Немає звʼязку з Telegram');
                        }
                        return fn(client);
                    })(),
                    new Promise<never>((_, reject) => {
                        timer = setTimeout(
                            () => reject(new Error('Telegram не відповідає')),
                            CALL_TIMEOUT_MS
                        );
                    }),
                ]);
            } catch (err) {
                // Відповідь самого Telegram (невірний код тощо) не повторюємо.
                const fromTelegram = !!(err as { errorMessage?: string })
                    .errorMessage;
                if (fromTelegram || attempt === CALL_ATTEMPTS) throw err;
                stdout.write('Звʼязок обірвався, пробую ще раз...\n');
            } finally {
                clearTimeout(timer);
                this.session =
                    (client.session.save() as unknown as string) ||
                    this.session;
                await client.destroy();
            }
        }
    }
}

async function main(): Promise<void> {
    const env = loadTelegramAppEnv();
    const apiId = env.AI_CORE_TELEGRAM_API_ID;
    const apiHash = env.AI_CORE_TELEGRAM_API_HASH;
    const telegram = new ShortConnections(apiId, apiHash);

    const api: LoginApi = {
        sendCode: async (phone) =>
            (await telegram.call((c) => c.sendCode({ apiId, apiHash }, phone)))
                .phoneCodeHash,
        signIn: async (phoneNumber, phoneCodeHash, phoneCode) => {
            const res = await telegram.call((c) =>
                c.invoke(
                    new Api.auth.SignIn({
                        phoneNumber,
                        phoneCodeHash,
                        phoneCode,
                    })
                )
            );
            if (res instanceof Api.auth.AuthorizationSignUpRequired) {
                throw new Error('На цьому номері немає акаунта Telegram');
            }
        },
        checkPassword: async (password) => {
            await telegram.call(async (c) => {
                const srp = await c.invoke(new Api.account.GetPassword());
                await c.invoke(
                    new Api.auth.CheckPassword({
                        password: await computeCheck(srp, password),
                    })
                );
            });
        },
        authState: async () => {
            try {
                await telegram.call((c) =>
                    c.invoke(
                        new Api.users.GetUsers({
                            id: [new Api.InputUserSelf()],
                        })
                    )
                );
                return 'authorized';
            } catch (err) {
                const code = (err as { errorMessage?: string }).errorMessage;
                if (code === 'SESSION_PASSWORD_NEEDED') {
                    return 'password-needed';
                }
                if (code) return 'none';
                throw err;
            }
        },
    };

    const rl = createInterface({ input: stdin, output: stdout });
    try {
        await runLogin(api, {
            ask: (question) => rl.question(question),
            say: (text) => stdout.write(`${text}\n`),
        });
    } finally {
        rl.close();
    }

    stdout.write(
        '\nВхід успішний. Це повний доступ до акаунта, нікому не пересилати.\n' +
            'Покласти в AI_CORE_TELEGRAM_SESSION:\n\n' +
            telegram.session +
            '\n'
    );
}

main().then(
    () => process.exit(0),
    (err: Error & { errorMessage?: string; seconds?: number }) => {
        console.error(
            `\nВхід не вдався: ${err.errorMessage ?? err.message}` +
                (err.seconds ? ` (чекати ${err.seconds} с)` : '')
        );
        process.exit(1);
    }
);
