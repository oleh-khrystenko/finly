// Одноразовий вхід в акаунт Тані. Запускати локально, не на сервері:
//   pnpm --filter ai-core telegram:login
// Telegram надішле код у застосунок Тані. Після входу скрипт друкує
// сесію: її кладемо в AI_CORE_TELEGRAM_SESSION на сервері.
import { createInterface } from 'readline/promises';
import { stdin, stdout } from 'process';
import { loadTelegramAppEnv } from '../config/env';
import { createTelegramClient } from './client';

async function main(): Promise<void> {
    const env = loadTelegramAppEnv();
    const rl = createInterface({ input: stdin, output: stdout });
    const client = createTelegramClient({
        apiId: env.AI_CORE_TELEGRAM_API_ID,
        apiHash: env.AI_CORE_TELEGRAM_API_HASH,
        session: '',
    });

    await client.start({
        phoneNumber: () => rl.question('Номер телефону (+380...): '),
        phoneCode: () => rl.question('Код з Telegram: '),
        password: () => rl.question('Пароль двоетапної перевірки: '),
        onError: (err) => {
            throw err;
        },
    });

    const session = client.session.save() as unknown as string;
    stdout.write(
        '\nВхід успішний. Це повний доступ до акаунта, нікому не пересилати.\n' +
            'Покласти в AI_CORE_TELEGRAM_SESSION:\n\n' +
            session +
            '\n'
    );
    rl.close();
    await client.disconnect();
}

main().catch((err) => {
    console.error(err);
    process.exit(1);
});
