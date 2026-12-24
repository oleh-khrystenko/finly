# apps/ai-core

Ядро ШІ EasyFin: оркестратор, агенти, база знань (RAG), інтеграції
(Telegram, таск менеджер). Перші задачі: Telegram асистент Тані і контроль задач.

Окрема сутність у монорепо Finly:

- свій процес і свій контейнер, падіння ядра не зачіпає api Фінлі;
- свої змінні оточення з префіксом `AI_CORE_`, api їх не читає;
- своя база, окремо від даних Фінлі.

## Telegram

Ядро підключається як акаунт Тані (не бот) і слухає нові повідомлення.
Telegram віддає акаунту всі чати, тому обмеження живе в нашому коді:

- **білий список** (`allowed_chats`): повідомлення з інших чатів відкидаються
  до будь-якої обробки, не логуються і не зберігаються;
- зміни списку підхоплюються за 30 с без перезапуску;
- за замовчуванням зберігаються тільки нові повідомлення. Старі ядро забирає
  окремою командою для окремого чату, після згоди його учасників;
- ядро **нічого не надсилає** в Telegram, тільки читає.

Колекції: `allowed_chats` (білий список), `known_chats` (довідник усіх чатів
акаунта, оновлює саме ядро раз на годину), `messages` (повідомлення з дозволених
чатів, один запис на `chatId + messageId`).

### Перший запуск

1. На робочому номері Тані створити застосунок на my.telegram.org.
   `api_id` і `api_hash` у `AI_CORE_TELEGRAM_API_ID` / `AI_CORE_TELEGRAM_API_HASH`.
2. Локально: `pnpm --filter ai-core telegram:login`. Телефон, код з Telegram
   Тані, пароль двоетапної перевірки, якщо є. Скрипт друкує сесію.
3. Сесію в `AI_CORE_TELEGRAM_SESSION` на сервері. Локальну копію стерти.
4. Звичайний деплой: мердж у main.
5. Обрати чати:
    ```
    docker compose exec ai-core node dist/chats/list-chats.js
    docker compose exec ai-core node dist/chats/allow-chat.js allow <chatId> "<назва>"
    docker compose exec ai-core node dist/chats/allow-chat.js deny <chatId>
    docker compose exec ai-core node dist/chats/allow-chat.js history <chatId>
    ```
    `history` замовляє всю стару переписку чату. Ядро починає протягом 30 с,
    після перезапуску продовжує з того ж місця. Повторний виклик показує стан.
    `deny` зупиняє завантаження, але вже збережене лишається в базі.

Не запускати дві копії ядра з однією сесією: Telegram може відкликати сесію.
Тому `list-chats` читає довідник з бази, а не ходить у Telegram. Для локальної
розробки окремий вхід `telegram:login`: кожен вхід дає свою сесію.

## Змінні оточення

| Змінна                           | Що це                                            |
| -------------------------------- | ------------------------------------------------ |
| `AI_CORE_MONGODB_URI`            | Окрема база ядра                                 |
| `AI_CORE_TELEGRAM_API_ID`        | Застосунок Telegram з my.telegram.org            |
| `AI_CORE_TELEGRAM_API_HASH`      | Застосунок Telegram з my.telegram.org            |
| `AI_CORE_TELEGRAM_SESSION`       | Сесія акаунта Тані, повний доступ. Тільки сервер |
| `AI_CORE_ANTHROPIC_TELEGRAM_KEY` | Ключ Anthropic "telegram" з Workspace EasyFin    |

## Команди

```
pnpm --filter ai-core build
pnpm --filter ai-core test
pnpm --filter ai-core telegram:login
```
