# Finly — План спринтів MVP (Phase 1)

> Короткий tree-overview спринтів MVP. Кожен спринт планується далі окремим документом у цій папці.
>
> **Перенумерація 2026-08-23.** Порядок спринтів епіку документів приведено до порядку виконання: видалення акаунта стало 31 (було 32), сховище документів 32, далі 33..36 конвеєр, словник, кабінет і пошуковий двигун, 37 злиття записів (було 31), 38 запрошення власника, 39 юридика і довідка. Злиття поїхало вниз, бо не має живого сценарію до появи запрошень і мусить уміти переносити документи. Слоти 33..36, 38, 39 поки заглушки. Номер спринту в коментарях коду оновлено разом з нумерацією.
>
> **Статус:** оновлено 2026-06-05. Sprint 1, 2 закриті; Sprint 3, 4, 7, 8 — функціональний flow закритий, UAT-прогон pending (раніше згаданий 8.5 follow-up CTA superseded by Sprint 10 SP-7); **Sprint 5, 9–16 — реалізовано (код у `main`)**; Sprint 17 (білінг на WayForPay) — дослідження зроблено, план переписується. **Sprint 9 розщеплено 2026-05-11 на 4 окремі спринти (9, 10, 11, 12)** через надмірний обсяг оригінального плану — деталі у відповідних README. Білінг отримав порядковий номер 17 у дереві, але живе в теці `06-billing` (слот 06 звільнився від оригінального плейсхолдера "Монетизація + лонч").

---

## [1. Архітектурний фундамент](01-foundation/README.md)

- [x] Схеми БД (closed-end, без UI там, де "заготовка")
    - [x] `User`: `lastName` required, `role` enum, `worksAsBookkeeper`
    - [x] `Business`: `type`, nullable `ownerId`, `managers`, реквізити
    - [x] `Invoice`: належить бізнесу, slug, lock-поля
- [x] Юридичні сторінки (TOS / Privacy під Finly)

> Code-deliverables закриті. Open: `pnpm lint` без warnings (86 preexisting → винесено в [`tech-backlog.md`](../product/tech-backlog.md)); юридичне фінал-ревʼю — Sprint 6.

## [2. QR-ядро (генерація + валідація)](02-qr-core/README.md)

- [x] Генератор формату **003** (основний)
- [x] Генератор формату **002** (fallback)
- [x] Валідатори реквізитів (IBAN checksum, ІПН, довжини за версіями)

> Закрито. Sprint 3 §3.0 додав ревізії A2 (дві host-кнопки замість env) і C5 (нормативний asset гривні замість Finly-лого).

## [3. Кабінет бізнесу + публічна вивіска](03-cabinet-public/README.md)

**Реалізовано:**

- [x] Backend: BusinessesModule (CRUD на slug як route-param, BusinessAccessGuard, SlugGeneratorService, payload-mapper) + PublicBusinessesController (whitelist 6 полів + nbuLinks + 2 QR endpoints)
- [x] Schema: case-preserved slug + `slugLower` unique-index, taxationSystem/isVatPayer coupled-rule, seoIndexEnabled, migration 2026-05-03
- [x] Bookkeeper toggle (UsersService.updateProfile + frontend dropdown)
- [x] Frontend cabinet `/business`, `/business/new` (4-step wizard), `/business/[slug]` (inline-edit + preview-toggle + 5s undo delete)
- [x] Публічна сторінка `pay.finly.com.ua/{slug}` через host-aware middleware-rewrite на `/host-pay/[slug]` (Server Component, ISR, canonical-redirect, SEO `noindex` default)
- [x] Manual checks **чек-лист додано** (CAB-1..4 + PUB-1..5; UAT-прогон — pending QA, статус кожного пункту "⬜ ще не зроблено" у docs/manual-checks/README.md)
- [x] Cross-cutting: CLAUDE.md (Project Structure / Domain Model / Module Map / API Overview / Known Complexities), tone.md §7 single-locale, business-flow.md, qr-spec/README.md

**Open deliverable:**

- [ ] **11 SVG логотипів банків** у `apps/web/src/shared/icons/banks/` (Sprint plan §3.9 + B5: "Реальні логотипи зі сайтів банків"). Зараз `PublicBusinessView` рендерить generic text-tile з ініціалом — це working fallback для UAT, але **не Sprint plan deliverable**. B5 generic-варіант передбачений для майбутнього юр-конфлікту ("якщо колись хтось із банків попросить прибрати — заміняємо на generic"), не для initial implementation. Збір assets з brand-guidelines 11 банків — окрема задача (вибір license-clean SVG, нормалізація розмірів).

**Pending QA:**

- [ ] **UAT-прогон** Manual checks CAB-1..4 + PUB-1..5 (потребує реального телефона + 11 банків + іншого пристрою для скана QR). Статус кожного пункту у `docs/manual-checks/README.md` поки `⬜`; результати фіксуються у "Журналі результатів" того ж файла.
- [ ] E2E-прогон публічної сторінки на CI (Sprint 4/5 — потребує DNS-fixture у GH Actions для emulating `pay.finly.com.ua` host у тесті).

> Status summary: функціональний end-to-end flow ФОП → кабінет → wizard → cabinet з QR → публічна сторінка з real NBU app-link CTA працює. **Sprint вважається закритим після** (а) збору 11 SVG логотипів, (б) UAT-прогону manual checks.

## [4. Інвойси](04-invoices/README.md)

**Реалізовано:**

- [x] §4.0 Infra-prep: `MongoMemoryReplSet` test-helper, `extra_hosts` alias у `docker-compose.dev.yml`, README "Mongo replica-set для local dev" з 3 варіантами (Atlas / Docker `--replSet rs0` / local mongod)
- [x] §4.1 Schema + slug-генератор: `Business.invoiceSlugPresetDefault`, `Invoice.{slugCounterScope, slugCounter}` + partial-unique compound, `InvoiceSlugGeneratorService` (4 пресети + counter monotonic per-(business, scope), Kyiv-tz boundary-fix), `humanSlugPartSchema` + `SlugInputSchema` discriminated union, `formatYymmddhhmmss` + `getKyivYearMonth` через `Intl.DateTimeFormat({ timeZone: 'Europe/Kyiv' })`
- [x] §4.2 Backend CRUD (cabinet): `InvoicesService`, `InvoiceAccessGuard`, `InvoicesController` (5 endpoints), розширення `BusinessesController.{list, getBySlug, delete}` на `invoicesCount` + `affectedInvoices`, **cascade hard-delete через `withTransaction`** (atomic-or-nothing, 4 нові RESPONSE_CODE), `applyJsonTransform` для `_id → id` JSON shape
- [x] §4.3 Backend public: `PublicInvoicesController` (3 endpoints, whitelist 7 полів через `PublicInvoiceSchema`, `paymentPurpose` always-resolved через `effectiveInvoicePurpose`), `payload-mapper.ts` (`buildPayloadInputFromInvoice` з amount/lockMask/validUntil)
- [x] §4.4 Frontend cabinet: `InvoicesSection` (paginated list з `mergeUniqueById`-dedup) + `InvoicesSettingsSection` (5 опцій dropdown `invoiceSlugPresetDefault`) на сторінці бізнесу; counter "{N} рахунків" + scroll-target `#invoices` на `BusinessCard`; `useSlugPresetWarningStore` для `with-purpose` privacy-warning; `UiEditableField` переніс у `shared/ui/`
- [x] §4.5 Frontend create: form-route з flat 6-option slug-dropdown, RHF + Zod-resolver, live-validation `humanSlugPartSchema`, лічильник символів `purpose`, coupled SP-6 amount-lock, default-preset з business-level налаштування
- [x] §4.6 Frontend cabinet-invoice: `/business/[slug]/invoice/[invoiceSlug]` з 6 секціями-картками (Amount/Purpose/ValidUntil/Slug/QR/Danger), inline-edit через `UiEditableField`, preview-toggle (SP-2 prefetch-on-mount), 2-step delete (`useDeleteInvoiceConfirmStore` modal + `scheduleInvoiceDeleteWithUndo` 5s-undo)
- [x] §4.7 Frontend public-сторінка: middleware **Branch A2** (2-сегментний path → rewrite на `/host-pay/{biz}/{inv}`), Server Component з canonical-redirect business-slug + `noindex` для всіх invoices, `InvoicePublicView` (heading з amount, sub-info, expired-banner sanity-block)
- [x] §4.8 Cross-cutting docs: CLAUDE.md (Domain Model + Module Map + API Overview + Known Complexities), business-flow.md (Free invoices у §6), qr-decisions.md closure-маркери

**Pending QA:**

- [ ] **UAT-прогон INV-1..7** (`docs/manual-checks/README.md` § Інвойси): live-банк-тести з фіксованою/null-amount QR, expired-banner, cascade-delete, with-purpose-warning, simple-counter monotonic, листинг counter — потребують реального телефона з 3 банками + іншого пристрою для скана.

> Status summary: backend (api unit 575 + e2e 81), frontend (web 302), middleware spec (33), build 3/3 — все зелене. Sprint вважається закритим після UAT-прогону INV-1..7.

## [5. Per-bank deep links (research-driven)](05-per-bank/README.md)

- [x] Research-spike по банках (iOS+Android, payload, fallback) — AASA-дослідження deep-link-ів
- [x] Імплементація per-bank кнопок + policy для непокритих банків

> Реалізовано (код у `main`): per-bank deep-link grid на публічних сторінках + реальні App Store логотипи через примітив `UiBankLogo`.

## 6. Монетизація + лонч

- [ ] Free vs Paid гейти (ліміт бізнесів)
- [ ] Preview-режим у кабінеті + onboarding (2 landing)

> Плейсхолдер майбутньої роботи; окремої теки не має (слот `06-` зайнятий білінгом, див. Sprint 17). Частини оригінального скоупу вже від'єдналися в окремі спринти: vanity-slug — Sprint 15, каркас custom-logo у QR (шар C) — Sprint 14, білінг-провайдер — Sprint 17.

## [7. QR-код не тільки для бізнесу](07-payer-types/README.md)

Зараз сайт думає, що QR-код потрібен тільки підприємцям. Але насправді він стане в нагоді й звичайній людині — скинутись з друзями на вечірку, зібрати на подарунок чи донати на благодійність. Тому додамо вибір з чотирьох варіантів: я особисто, ФОП, ТОВ або організація (як ОСББ чи благодійний фонд), і кожен буде заповнювати лише ті поля, які йому потрібні.

Важливо пам'ятати: у фізособи і ФОП код 10-значний (РНОКПП), а у ТОВ і організацій — 8-значний (ЄДРПОУ), тому перевірка номера буде різна. Поля про систему оподаткування і ПДВ показуємо тільки ФОП і ТОВ — звичайній людині й ОСББ вони не потрібні. Усе інше (рахунок, назва, призначення платежу) однакове для всіх.

## [8. Публічний QR-генератор для незареєстрованих + claim-flow](08-public-qr-preview/README.md)

Лендінг `finly.com.ua` стає інтерактивним: будь-яка людина без реєстрації вводить IBAN + РНОКПП + призначення → за 2 секунди отримує валідний за нормативом НБУ QR-код 003 + universal-link, що відкривається в банк-додатку. Дані живуть у браузері через `localStorage` і не зникають при перезавантаженні. Один клік "Зберегти у кабінет" → реєстрація → бізнес автоматично створюється у БД і прив'язується до акаунта; banner на business-detail запрошує переглянути список банків.

**Реалізовано:**

- [x] §8.0 Shared contract `QrPreviewInputSchema` + `QrPreviewResponseSchema` (reuse `businessNameSchema` / `ibanZod` / `individualTaxIdZod` / `businessPaymentPurposeTemplateSchema`).
- [x] §8.1 Backend: `QrController` з `POST /qr/preview` (без auth, без БД, throttle-bucket `'qr-preview'` 10/min/IP), reuse `QrService.renderForNbuPayload`.
- [x] §8.2 Frontend persistence: entity `qr-landing-draft` (Zustand+persist+localStorage `finly:landing-draft`, version 1, intent state-machine).
- [x] §8.3 Frontend feature `qr-landing-preview`: `QrLandingBlock` (orchestrator з form-lift + hydration-gate), `QrLandingForm` (4 поля + RHF + Zod), `QrLandingResult` (empty/filled state, copy + claim CTA), `publicPostJson` у `shared/api/client.ts`.
- [x] §8.4 Claim-flow: `useClaimLandingDraft` hook у `(protected)/layout.tsx` як sibling до AuthGuard; race-protection через `inProgressRef`; чекає на onboarding completion для гілки B.
- [x] §8.5 Banner `CompletedFromLandingBanner` на business-detail (`?completed-from=landing`), scroll-target `id="banks"` на `BanksSection`.
- [x] §8.6 Hero: widget `landing-hero` з 3 content-complete benefit-tiles, перепис `app/page.tsx`.
- [x] Cross-cutting fixes: NBU-charset refine на entity-Zod (закриває "save → render valid" інваріант для `businessNameSchema` / `businessPaymentPurposeTemplateSchema` / `invoicePaymentPurposeSchema`); `PayloadValidationError` → 400 у `AllExceptionsFilter` з `RESPONSE_CODE.PAYLOAD_TOO_LARGE`.

**Open follow-up (Sprint 8.5):**

- [x] **~~`claim-failed` recovery CTA на `/business`-empty-state~~** — **superseded by Sprint 9 §SP-7** (form-recovery flow). Sprint 9 переписує claim-flow на 2 sequential POST (Business → Account); failure будь-якого з POST-ів робить `router.push('/business/new?from=landing')` або `'/business/{slug}/account/new?from=landing'` з pre-fill з `qrLandingDraftStore.formData`. Це покриває recovery-path детермінoвано і одразу, без ручної навігації user-а на `/business`-empty-state і без потреби в окремому CTA. Додатково Sprint 9 §9.4 видаляє helper `claimLandingDraftAsBusiness`, на якому планував reuse цей CTA, і migrate-ить legacy `intent === 'claim-failed'` → `'idle'` (нові granular states `'claim-failed-business'` / `'claim-failed-account'` обробляються form-recovery flow напряму). Original рядок ticket-у був написаний до Sprint 9 architecture-decision і втратив підставу.

**Pending QA:**

- [ ] **UAT-прогон LAND-1..8** (`docs/manual-checks/README.md` § "Лендінг без реєстрації"): live-телефон + банк-додаток для перевірки сканування anon-QR; reload форми після localStorage-persist; claim-flow гілки A (Google OAuth з повним профілем) і B (magic-link → /profile?mode=new → автоматичний claim після PATCH).

> Status summary: types 517, api unit 642, web 504 — все зелене. Sprint вважається функціонально закритим; повне close після UAT-прогону LAND-1..8. Sprint 8.5 follow-up CTA закрито як superseded by Sprint 9 §SP-7.

## [9. Banking Accounts: розщеплення Business на Business + Account](09-accounts/README.md)

Поточна модель плутає юр-особу (тип, ІПН, оподаткування) і банківський рахунок (IBAN). ФОП з двома рахунками (Privat + Mono) мусить дублювати юр-особу як два бізнеси з ідентичним ІПН — некоректно. Sprint 9 розщеплює `Business` на дві сутності: `Business` (юр-особа) + `Account` (банківський рахунок). `Invoice` отримує `accountId`. Public URL стає матрьошковим (`/{biz}/{accountSlug}/{invoiceSlug}`); cabinet-навігація — теж nested. Інвойсна нумерація — per-account. IBAN immutable; account можна видалити тільки з 0 інвойсів. **CTA "Зберегти у кабінет" на лендінгу тимчасово вимикається** на час між Sprint 9 і Sprint 10 deploy (anon-claim flow ламається на schema-change). Production-міграція не потрібна — даних ще немає, dropDatabase + чистий старт.

**Status:** реалізовано (код у `main`). Розщеплення Business → Business + Account, nested public URL і per-account нумерація — у проді.

## [10. Anon-claim refactor під Business + Account модель](10-anon-claim-refactor/README.md)

Sprint 9 schema-change ламає Sprint 8 anon-claim flow на backend-рівні (чинний body `{ requisites.iban }` reject-ається). Sprint 10 повертає CTA "Зберегти у кабінет" з новою архітектурою: 2 sequential POST (Business → Account) з granular state-machine + form-recovery patern на failure; magic-link через Redis-draft sub-поле для cross-device flow з KEEPTTL-overwrite на anti-spam dedup-hit; idempotency-key захист від duplicate-Business на retry-after-tab-close через partial-unique-index; terms-pre-stamp на backend (закриває acceptTerms ordering window). Новий `LandingClaimModule` як separation of concerns від `AuthService`. Verify-page-handler resolve-ить `claimState`-discriminator (success / business-failed / account-failed) і робить router.replace на канонічний target.

**Status:** реалізовано (код у `main`). CTA "Зберегти у кабінет" повернуто на новій архітектурі (2 sequential POST + form-recovery), `LandingClaimModule` виділено.

## [11. Deep-link UX-recovery після abandoned magic-link claim](11-deep-link-recovery/README.md)

Phone-юзер відкрив magic-link → backend створив Business+Account і виставив session-credentials, але юзер закрив таб ДО `router.replace` claim-target-у (network drop, accident). Без mitigation на наступному cold-login (день/тиждень пізніше) юзер потрапляє на дефолтний cabinet-root і втрачає inструкцію "Перевірте список банків" (banner `?completed-from=landing` не показується). Sprint 11 додає `User.pendingPostLoginTarget`-stamp на success-claim (LandingClaimService extension); same-device flow clear-ить через verify-page-handler; cold-login flow resume-ить через AuthInitializer. Двошарова open-redirect-protection через shared `validateSameOriginPath`-helper.

**Status:** реалізовано (код у `main`). `User.pendingPostLoginTarget` stamp/consume на success-claim + cold-login resume, open-redirect-protection через `validateSameOriginPath`.

## [12. Orphan-Business cleanup: email-pipeline + cron-deletion](12-orphan-cleanup/README.md)

Phone-юзер міг закрити таб і так не дозаповнити firstName/lastName — orphan-Business+Account накопичуються у БД. Sprint 12 додає cron-сервіс з 3-stage email-pipeline (1-й день: soft-reminder; 6-й день: final-warning; 7-й день: cascade-delete). Prereq-guards гарантують cron-downtime resilience: навіть на multi-day-downtime юзер отримує обидва листи перед deletion. Stamping через `User.profileCompletionReminders`-sub-doc; claim-first-pattern race-protection проти double-fire-paralleled-crons. Email templates на classic-polite tone, multi-business pluralization. Cross-field env-invariant `first < final < deletion`.

**Status:** реалізовано (код у `main`). Cron `OrphanProfileCleanupService` з 3-stage email-pipeline + stamping через `User.profileCompletionReminders`.

## [13. Dependency Inversion](13-dependency-inversion/README.md)

Розв'язуємо дві реальні петлі модульних залежностей (`AuthModule` ↔ `LandingClaimModule` ↔ `UsersModule` і `StorageModule` ↔ `UsersModule` ↔ `AuthModule`) інверсією на рівні класів, а не косметичним `forwardRef`. `AuthService` стає механічним (validate token, find/create user, generate tokens), terms-stamp і landing-claim переїздять у оркестрацію `AuthController`. `StorageService` стає pure file-ops, новий `AvatarService` всередині `UsersModule` володіє оркестрацією аватарки. `LandingClaimResult` виноситься у `packages/types` як shared Zod discriminated union; контракт `POST /auth/magic-link/verify` отримує вкладений `claim` замість плоских claim-полів (breaking change у API-shape, mono-repo міграція атомарно). Першим коміттом закомічується tactical unblocker для docker dev (`forwardRef` у StorageModule), останнім — видаляється разом з імпортом UsersModule.

**Status:** реалізовано (код у `main`). Петлі розв'язано інверсією: `AvatarService` у `UsersModule`, `MagicLinkVerifyController` у `LandingClaimModule`, `LandingClaimResult` у `@finly/types`.

## [14. QR-брендинг](14-qr-branding/README.md)

Робимо два типи QR візуально різними і перетворюємо QR на брендований носій для друку. Зараз обидва типи виходять однаковими, а URL-QR (тип-2) узагалі не показується в UI. НБУ-QR (тип-1) лишається строго нормативним (центр зі знаком гривні недоторканний) і отримує підпис "за стандартами НБУ"; URL-QR отримує Finly-брендинг у центрі і слоган. Колір обох лишається чорно-білим, розрізнення несуть центр і рамки навколо коду. Тип-2 виводиться у видимий UI на всіх трьох рівнях (бізнес, рахунок, інвойс) з новим endpoint на рівні бізнесу. Додається завантаження для друку через параметр розміру на тому самому endpoint. Каркас рендеру параметризований під майбутній клієнтський брендинг (шар C, монетизація) без його реалізації.

**Status:** реалізовано (код у `main`). Два візуально різні типи QR, тип-2 виведено в UI на всіх трьох рівнях, download для друку, параметризований рендер-каркас.

## [15. Редаговувані nested-slug-и](15-editable-nested-slugs/README.md)

Account і Invoice отримують редаговуваний красивий slug, як у Business. Знімаємо immutability, переходимо на case-insensitive унікальність у межах батька (бізнес для рахунку, рахунок для інвойсу) і дзеркалимо Sprint 14: окремі history-collection, public lookup з history-fallback, постійний redirect на канонічний URL і anti-squatting на grace-вікно, щоб надруковані QR і збережені посилання на старий slug не ламались. Редагування доступне власнику і менеджерам; flow створення не змінюється; пресет-нумерація інвойсу при rename лишається недоторканою.

**Status:** реалізовано (код у `main`). Account і Invoice отримали редаговувані vanity-slug-и з history-fallback, 308-redirect і кнопкою "Згенерувати нове посилання".

## [16. Публічна довідка + заземлений AI-чат](16-public-help-docs/README.md)

Публічна сторінка довідки `finly.com.ua/help` для ФОП і бухгалтерів: багаторозділовий help-center з окремими статтями за власними URL. Поверх статичних статей живе публічний AI-чат, заземлений на той самий контент. Архітектурний стрижень, один набір markdown-статей у репозиторії як єдине джерело правди: Web рендерить їх у SEO-сторінки, API згодовує той самий текст AI як базу знань, тому документація не дрейфує від продукту. AI скоупиться строго на "як користуватись Finly" і відмовляє у податкових/юридичних/off-topic питаннях. Гаманець захищений двошарово (per-IP ліміт для аноніма + глобальний денний бюджет-circuit-breaker); статична довідка ніколи не залежить від доступності AI. Anon-чат ефемерний, нічого не пише в БД. Переюз існуючого SSE-стріму і чат-UI з кабінету.

**Status:** реалізовано (код у `main`). Публічний help-center `finly.com.ua/help` + заземлений на ті самі статті AI-чат, sitemap/robots.

## [17. Міграція білінгу на WayForPay](06-billing/README.md)

Замінюємо Stripe на WayForPay, бо Stripe офіційно не працює з українськими ФОП. Білінг обслуговує лише оплату самого сервісу (підписка + разові пакети виконань), прийом платежів клієнтами лишається QR/НБУ. Підписників ще немає, тому це чиста заміна (hard cutover) без двопровайдерного співіснування: Stripe видаляється повністю. Спайк виявив дві моделі рекурентності у WayForPay (нативні Regular payments з провайдерським шедулером проти токенізації recToken+Charge з нашим шедулером), вибір A чи B фіналізується у sandbox. Зовнішній блокер: активація рекурентів/токенізації може потребувати запиту в підтримку WayForPay, подати найпершим; паралельно договір (Дія.Підпис). Каталог планів переїжджає зі Stripe Products у статичний типізований конфіг з інваріантом єдиного джерела істини. Власний кабінет керування підпискою замінює готовий Stripe-портал (скасування, зміна плану, оновлення картки через re-bind, список останніх списань) і це реальний фронт-обсяг, а не косметика. Рекуренти гібридні: розклад веде провайдер (Regular payments), а recToken тримаємо для негайної proration-доплати при апгрейді (активація токенізації, як і рекурентів, блокер дня один). У скоупі також trial 1 місяць, скасування з поверненням за невикористаний період (refund) і нова легка колекція платежів як джерело історії й повернень.

**Status:** заплановано з чистого листа (2026-06-05), не стартував. Дослідження `research-spike.md` + план `README.md` готові. Зовнішній блокер дня один: запит у підтримку WayForPay на активацію рекурентів/токенізації + укладання договору (Дія.Підпис).

## [18. Демонтаж cabinet AI-chat і внутрішньої валюти з UI](18-remove-ai-chat-currency/README.md)

AI стає підкапотним, а монетизація йде через підписку і одноразові продажі без user-facing валюти «виконань». Спринт прибирає cabinet AI-chat (`/ai-chat`) як фічу і ховає внутрішню валюту з усіх екранів, ріжучи по чистому шву: споживання (cabinet-чат плюс резерваційна машинерія) зноситься начисто, а нарахування (білінг через ledger) лишається фізично недоторканим до редизайну у WayForPay-спринті. Публічний help-chat не чіпається і стає самодостатнім (власні типи, контролер, сервіс), AI-модуль розриває залежність від Users-модуля. Колекція історії чату дропається без міграції. Відкрите питання, делеговане у Sprint 17: чим стають одноразові продажі без «пакетів виконань».

**Status:** заплановано (2026-06-07), не стартував.

## [19. Платіжний MVP: каталог по цінності + справжні замки](19-payment-mvp/README.md)

Готова WayForPay-каса нарешті починає щось продавати. Каталог переписується з мертвих «виконань» на цінність: 2 підписки (Свій бренд 49, Бухгалтер 99) + 2 one-off місячні доступи (69, 129), без trial. Уперше причіплюємо справжні замки до наявних фіч через єдиний рівень доступу (none < brand < bookkeeper): редагований slug вимагає brand; безлім власних ТОВ/організацій і 11+ клієнтських бізнесів вимагають bookkeeper (фізособа і ФОП завжди по 1 як інваріант реальності). One-off це орендований доступ з датою, не товар. При втраті доступу спрацьовує реконсиляція в дусі ренти: зайві бізнеси блокуються і їхні публічні QR гаснуть, красиві slug-и злітають у 90-денний холд для перепродажу. Логотип у QR і «QR без бренду Finly» свідомо відкладені в Sprint B.

**Status:** заплановано (2026-06-09), не стартував.

---

## [20. Slug upsell flow: відчути цінність до оплати](20-slug-upsell-flow/README.md)

Доробка UX поверх гейтингу slug із Sprint 19, де поле редагування ховалось за сірою нотою «доступно на тарифі» і нічого не продавало. Перевертаємо логіку: поле видиме всім, безкоштовний користувач вводить бажане ім'я, бачить live-доступність, відчуває цінність, а платіжний бар'єр зустрічає лише на Save. Ім'я неплатнику в базу не пишеться і публічно не активується (нічого не ламається), а на 15 хвилин бронюється за ним зі зворотним відліком, щоб не загубилось поки вирішує платити. Намір переноситься через оплату і застосовується на поверненні з білінгу (webhook недоторканий). Race на ім'я прийнятий свідомо в межах короткої броні: перехопили, поки думав, отримує підписку і обирає інше. Скоуп лише slug-потік на трьох сутностях; апсели на лімітах бізнесів дістають лише чіткішу копію.

**Status:** заплановано (2026-06-13), не стартував.

---

## [21. Кастомний брендинг отримувача](21-qr-custom-branding/README.md)

Отримувач на тарифі «Бренд» ставить власний логотип у обидва QR (центр сторінкового, верхня смуга НБУ замість Finly, знак гривні недоторканний) і на публічні pay-сторінки замість дефолтного Finly. Монетизаційний гачок дзеркалить slug-upsell, але без броні й таймера: free вантажить, бачить живе прев'ю, на «Зберегти» зустрічає пейвол, а pending-логотип авто-застосовується після оплати. Завантаження дзеркалить avatar R2 pipeline без кропа; бренд-марка (логотип плюс опційна назва нашим шрифтом) пекеться один раз на commit. Два стани публічно: свій логотип або Finly. Свідомо звужено: без напису-картинки власним шрифтом, без SVG, без пре-модерації, бренд лише на рівні бізнесу. Дві фази: спочатку QR-рендер і завантаження, потім верстка публічних сторінок.

**Status:** заплановано (2026-06-18), не стартував.

---

## [22. Білінг на monobank під керуванням нашого коду](22-self-managed-billing/README.md)

Міняємо провайдера на monobank «Плата» і перевертаємо модель рекурентності. monobank не має власного рекуренту, тож життєвим циклом підписки повністю керує наш код через cron-обхід бази (billing clock) як єдине джерело правди, а monobank дає лише хостований checkout із захопленням токена, разове списання за токеном і запит статусу транзакції. Знімаємо всю машинерію WayForPay Regular Payments. Скоуп звужено до MVP: 2 підписки, 2 one-off, скасування лише в кінці періоду; збій картки веде в dunning зі збереженням доступу на грейс-вікно (10 добових спроб) і відновленням через дію «оплатити зараз». Зрізано зміну тарифу, окрему зміну картки, негайне скасування з поверненням і refund будь-де в коді. Каталог, рівні доступу і реконсиляція зі Sprint 19 не змінюються. Живих підписок немає, тож чистий старт без міграції.

**Status:** реалізовано, код у `main` (модуль monobank, billing clock, dunning; машинерію WayForPay знесено). Тарифну модель поверх цього фундаменту переписав Sprint 27. Межу «зміна картки поза прострочкою» знімає Sprint 43.

---

## [23. SEO: технічний фундамент](23-seo-foundation/README.md)

Перший з трьох SEO-спринтів за результатами аудиту: база виявилась зрілою, блокерів нема, лишилися механічні прогалини в технічному фундаменті. Закриваємо їх одним заходом без нового контенту: web app manifest і повний набір іконок, metadataBase, вузли WebSite і offers у JSON-LD графі головної, растровий логотип для structured data, host-aware robots плюс верифікація публічного API-sitemap, title і явний noindex на auth-сторінках, семантичний заголовок у LandingPartner. Самодостатній, не залежить від даних Search Console.

**Status:** заплановано (2026-06-30), не стартував.

---

## [24. SEO: контент-довіра і перелінкування](24-seo-content-trust/README.md)

Другий SEO-спринт: сигнали довіри до контенту (E-E-A-T) плюс місток лендінг-help. Help-статті отримують іменованого автора (Тетяна Прядко, партнер-бухгалтер з лендінгу, засновниця EasyFin) з видимим byline і Person у structured data, а також дати публікації і оновлення для сигналу свіжості. Додаємо FAQ-секцію на лендінг з FAQPage-розміткою, per-article динамічний OG-банер, і контекстне перелінкування з лендінгу в help плюс пункт Довідка у футері. Залежить від растрового логотипа зі Sprint 23.

**Status:** заплановано (2026-06-30), не стартував.

---

## [25. SEO: семантика і контент-кластер](25-seo-semantic-cluster/README.md)

Третій SEO-спринт і єдиний контентно-важкий: топікал-авторитет під інформаційний намір. Сайт ще не в Search Console, тож спринт починається з підключення вебмастерських інструментів і будує семантику на аналізі видачі і наміру, а не на вигаданих обсягах. Інформаційний контент живе окремим розділом гайдів (третій намір, відмінний від support-help і бренд-лендінгу), pillar плюс хвиля cluster-гайдів, кожен під один намір, з перелінкуванням у продукт і help. Обовʼязковий цикл вимірювання: після накопичення даних звірити гіпотези і скоригувати наступну хвилю. Реалістично виконується хвилями.

**Status:** заплановано (2026-06-30), не стартував.

## [26. Епік «Документи з AI-тегуванням»: загальна архітектура](26-documents-architecture/README.md)

Архітектурний документ епіку Phase 2 (не план одного спринту): сховище документів під Business (документ-папка + незмінні файли + канонічна «ідеальна копія»), AI-конвеєр (тип + поля + теги з глобального курованого словника, чанкування, впевненість), пошук трьох рівнів (фільтри, повнотекст, семантика), переворот білінгу на два незалежні всесвіти («Бренд» = пакети бізнесів, «Документи» = кредити top-up-to-cap) із закриттям «Агенції», запрошення власника у спільний бізнес. Містить попередню карту 7 спринтів епіку; рішення зафіксовані у planning-questions.md.

**Status:** архітектура затверджена (2026-07-07); плани окремих спринтів створюються далі по одному. Передумова до решти епіку — [`research-spike.md`](26-documents-architecture/research-spike.md) (пошуковий двигун, вектори, безпека зберігання) — **виконана 2026-08-06**, висновки внесені в архітектуру. Головне: прод на MongoDB Atlas (припущення «без Atlas» було хибним), тож окремого пошукового двигуна на VPS не буде — повнотекст і вектори живуть у тій самій базі; української морфології немає ні в кого з легких варіантів і її бере на себе семантика; документам потрібен окремий приватний бакет з юрисдикцією ЄС, бо нинішнє сховище публічне за посиланням. Наслідок — [`research-spike-2-vectors-and-redundancy.md`](26-documents-architecture/research-spike-2-vectors-and-redundancy.md) — **виконано 2026-08-09**: вектори рахує прямий Voyage з відмовою від навчання (переговори не потрібні, угода публічна і діє автоматично), власна модель на сервері — друга хвиля; друга копія файлів — Backblaze B2 у Європі з фоновим копіюванням і відкладеним видаленням. Після plan-review (2026-08-10) закриті ще дві розвилки: нульовий баланс кредитів (резерв наперед + стан «чекає кредитів», рента сховища через грейс-вікно, ніякого мінусу) і прийняття запрошення при конфлікті податкового номера. Третій plan-review (2026-08-11) закрив три: отримувача з непорожнім архівом видалити не можна (спершу окрема дія «видалити всі документи» з підтвердженням, те саме правило на видаленні акаунта); середовище пошуку — під розробку заводиться окремий Atlas-кластер, а самі повнотекст і семантика свідомо лишаються поза автотестами і перевіряються руками за чеклістом; і головне — рішення про конфлікт податкового номера **перевернуто**: два записи одного ФОПа в системі не лишаються ніколи (у людини не може бути двох ФОПів з одним номером — це закон), конфлікт розв'язується злиттям записів, яке стало окремим спринтом [37](38-business-merge/planning-questions.md) і передумовою запрошень. Четвертий plan-review (2026-08-11) закрив два наслідки цих рішень: **вихід ≠ видалення** — над отримувачем, за яким стоїть ще хтось, людина відмовляється від прав (бухгалтер виходить зі списку менеджерів, власник обнуляє поле власника), архів лишається тим, хто працює далі, а заборона на видалення при непорожньому архіві діє тільки для останнього; і **власність запрошеному передається на завершенні онбордингу, а не на прийнятті запрошення** — інакше чинне прибирання покинутих профілів забирало б бухгалтерського отримувача з архівом за незаповнене імʼя, а перевірка конфлікту податкового номера тепер спрацьовує у двох точках (нічийні записи на прийнятті, власні — на онбордингу).

## [27. Тарифна платформа: два всесвіти, пакети, кредити](27-tariff-platform/README.md)

Перший спринт епіку документів: білінг перевертається начисто (живих підписок немає) на два незалежні всесвіти. «Бренд» продається пакетами бізнесів з конфігурованою знижковою сіткою і підказкою апгрейду; документний всесвіт отримує повну кредитну механіку (баланс, top-up-to-cap, докупівля, закладена рента сховища) за конфіг-прапором до запуску документів. «Агенція» закривається, ліміти кількості бізнесів знімаються, гейтинг slug/логотипа переїжджає з рівня користувача на прикріплення бізнесу до пакета, залишки «виконань» демонтуються.

**Status:** реалізовано (код у `develop`).

## [28. Адмінка-конструктор гайдів](28-guides-admin/README.md)

Гайди переїжджають з compile-time константи у MongoDB, а в кабінеті зʼявляється перша адмін-поверхня продукту (роль admin, двоє людей): список гайдів і редактор-конструктор блоків (мета-поля, блоки з картинками через R2 presigned upload, FAQ-редактор, превʼю чернетки). Життєвий цикл чернетка/опубліковано, slug блокується після першої публікації, видалення тільки чернеток. Публічні сторінки /guides не змінюють дизайн: міняється джерело даних плюс перегенерація за подією публікації.

**Status:** реалізовано (код у `develop`).

## [29. Публічні отримувачі: каталог, запити на публічність, податкова персоналізація](29-state-payees/README.md)

Каталог перевірених отримувачів як нова головна pay-хоста: системні записи, які адмін створює руками (податкова, фонди), плюс отримувачі користувачів, схвалені через «Запит на публічність» (вимога красивих slug робить шлях у каталог преміальним через Brand). Поверх системних сторінок податкова персоналізація: платник вводить РНОКПП і період, QR генерується анонімно з готовим призначенням; стартове наповнення ЄСВ і військовий збір по областях.

**Status:** реалізовано (код у `develop`).

## [30. Спільна сесія кабінету і pay-хоста, дані платника у профілі](30-shared-session-payer-profile/README.md)

Сесія переїжджає на батьківський домен: один вхід видно і в кабінеті, і на pay-хості, публічні сторінки отримують шапку кабінету (вхід далі відбувається в кабінеті з поверненням назад). Поверх цього податкова сторінка перестає вимагати ручний ввід: у профілі зʼявляються власні податкові дані (по батькові, РНОКПП) і список платників під сценарій бухгалтера, підстановка завжди редагована, а для залогіненого персональні значення більше не осідають в адресному рядку. Анонімний сценарій лишається незмінним.

**Status:** реалізовано (код у `develop`).

## [31. Видалення акаунта: доля отримувачів](31-account-deletion-cascade/README.md)

Закриття прогалини, знайденої при plan-review епіку документів: прибирання видалених акаунтів ніколи не торкалось отримувачів (написане у спринті 1, коли їх ще не існувало), тож після людини лишались записи з посиланням на неіснуючого власника і живими публічними сторінками. Спринт вирівнює і запобіжники: видалення акаунта отримує той самий шаблон підтвердження, що ручне видалення отримувача (вписати кількість вкладеного) — на обох наявних шляхах підтвердження, паролем і листом, які тепер відбуваються після перегляду переліку, а не замість нього; публічність гасне в момент підтвердження (не натискання кнопки — інакше чужа рука за відкритим ноутбуком гасила б платіжні сторінки) при збереженні вікна відновлення; прибираються решта хвостів людини, причому платіжний профіль знищується лише після перерахунку доступів; плюс разова чистка вже накопичених сиріт.

**Status:** реалізовано (код у `develop`). Доопрацювання (вибір долі отримувачів, за якими стоїть ще хтось) поїхало у спринт 39: сьогодні такого стану не буває — механізму додати до запису другу людину немає, тож видалення акаунта забирає геть усе своє. Правило «отримувача з непорожнім архівом не можна видалити» знято 2026-09-03: сховище кріпиться до акаунта, тож архів на записі отримувача не висить.


## [32. Сховище документів](32-documents-storage/README.md)

Другий спринт епіку документів і перший, що торкається файлів. Головне рішення, ухвалене при плануванні і таке, що скасовує попереднє: сховище кріпиться до людини, а не до отримувача. У кожного акаунта своє кореневе сховище, документи в ньому згруповані за отримувачами, а господар документа — той, хто завантажив файли, і це не змінюється. Наслідок: чужих документів усередині отримувача не існує в принципі, тож немає ні архівних отримувачів, ні заборони видаляти отримувача з непорожнім архівом, ні розвилки з долею документів при виході — коли отримувач зникає, з чужих документів просто знімається позначка. Спринт дає приватний бакет з юрисдикцією ЄС, документи і файли, нормалізацію фото зі стисканням, жорсткий ліміт 5 ГБ на акаунт, кошик і журнал доступу; їде в темряві — продаж документного пакета тут не вмикається, доступ на час спринту службовий. Теки і спільний доступ винесено у спринт 33, увесь AI у спринт 34, докупівля обсягу — спринт 42.

**Status:** заплановано (2026-08-28, модель переглянута 2026-09-03), не стартував.

## [33. Теки і спільний доступ до документів](33-documents-sharing/README.md)

Теки як сутність (створити, назвати, вкласти, перенести документи) — переїхали сюди зі спринту 32 (2026-09-03). Поверх них спільна робота: три рівні прав (дивитись, скачати, видалити), бейдж прав біля назви теки, один документ одночасно в кількох теках, вступ нового учасника і зміна прав за згодою всіх, чиї документи в теці лежать, вихід учасника без чиєїсь згоди.

**Status:** заглушка, плану ще немає.

## [34. AI-конвеєр обробки документів](34-ai-pipeline/README.md)

Черга фонової обробки, канонічна «ідеальна копія» вмісту, визначення типу, витяг полів і тегів з чанкуванням словника, впевненість, оцінка вартості з резервом кредитів і станом «чекає кредитів», списання за фактом, прогрес партій, режим «без обробки».

**Status:** заглушка, плану ще немає.

## [35. Словник тегів](35-tag-vocabulary/README.md)

Глобальний курований словник у конфігу репозиторію, увімкнена підмножина на рівні отримувача, пропозиції нових тегів від AI і від людей, звʼязок «тип документа визначає релевантні теги».

**Status:** заглушка, плану ще немає.

## [36. Пошук і кабінет документів](36-documents-cabinet/README.md)

Глобальний розділ «Документи» як робочий стіл бухгалтера і той самий екран усередині отримувача, фільтри по полях і тегах, черга перевірки, ручна правка з пріоритетом над AI, попередження про дублікати, сторінка кошика.

**Status:** заглушка, плану ще немає.

## [37. Пошуковий двигун](37-search-engine/README.md)

Індекси повнотексту і векторів у тій самій базі (Atlas), нормалізація української при індексації без морфології, векторизація фрагментів канонічних копій, запити з ізоляцією по отримувачах із guard-резолву. Першим кроком — окремий Atlas-кластер під розробку і чекліст ручної перевірки у `docs/manual-checks/`, бо обидва рівні свідомо поза автотестами.

**Status:** заглушка, плану ще немає.

## [38. Злиття записів отримувача](38-business-merge/planning-questions.md)

Спринт епіку документів, породжений plan-review 2026-08-11. У людини не може бути двох ФОПів з одним податковим номером, тож два записи того самого реального отримувача — не робочий стан, а розбіжність, яку треба звести в один запис: реквізити, рахунки, документи, історія імен, публічність і бренд переїжджають у переможця, друга публічна адреса закривається. Конфлікт буває двох видів (власний запис клієнта проти нічийного запису бухгалтера і два нічийні записи різних бухгалтерів — типово після зміни бухгалтера), обидва стережуть partial-unique індекси в базі. Передумова спринту запрошень власника: без злиття прийняття запрошення при конфлікті ні виконати, ні чесно відхилити не можна.

**Status:** ініційовано (2026-08-11) — заведені питання для архітектури, відповідей ще немає, плану ще немає. Перенумеровано 2026-08-23 (був 31): злиття не має живого сценарію до появи запрошень і мусить уміти переносити документи, тож його місце — після сховища і конвеєра, перед запрошеннями.


## [39. Запрошення власника у спільний отримувач](39-owner-invitations/README.md)

Бухгалтер запрошує клієнта, клієнт реєструється і бачить той самий запис: доступ дає прийняття, власність — завершення онбордингу. Перевірка конфлікту податкового номера у двох точках, вхід у злиття записів при конфлікті, бухгалтер лишається менеджером.

**Status:** заглушка, плану ще немає.

## [40. Юридика і довідка епіку документів](40-legal-and-help/README.md)

Фінальний спринт епіку і блокер запуску: друга редакція умов і політики конфіденційності під зберігання чужих документів (обидва AI-постачальники поіменно, юрисдикція сховища, строки видалення, резервний постачальник, режим «без обробки»), підняття версії умов, публічна сторінка «Безпека», хвиля help-статей під новий функціонал.

**Status:** заглушка, плану ще немає.

## [41. Бренд купує лише власник](41-brand-owner-only/README.md)

Прикріплення отримувача до складу «Бренд» дозволене лише власнику запису. Сьогодні це може зробити будь-хто з доступом, включно з бухгалтером над чужим або нічийним записом — сценарію під це немає, а станів воно породжує багато. Заведено 2026-09-03 при плануванні спринту 32; до епіку документів не належить, за порядком виконання може йти раніше за номер.

**Status:** заглушка, плану ще немає.

## [42. Докупівля обсягу сховища](42-storage-volume/README.md)

Обсяг понад базові 5 ГБ: що означає розмір документного пакета, чи діє формула «5 ГБ × розмір пакета» з тарифної сітки, щомісячна рента кредитами за перевищення і грейс-вікно при нестачі. У спринті 32 ліміт свідомо жорсткий, без ренти. Місце за порядком виконання — після кабінету документів (спринт 36).

**Status:** заглушка, плану ще немає.

## [43. Життєвий цикл платіжної картки і оборотне скасування](43-payment-method-lifecycle/README.md)

Скасування підписки сьогодні знищує збережену картку разом з наміром не поновлювати, тож платник на весь залишок оплаченого періоду втрачає платні дії, не може відкотити скасування (дії немає) і не може вписати іншу картку (заміни немає в системі взагалі, навіть для активного платника). Спринт розчіплює платіжний інструмент, намір поновлення і право доступу, додає відновлення скасованої підписки і прив'язку картки через верифікаційний рахунок monobank без списання. Заразом переглядає межу Sprint 22, який виніс заміну картки у НЕ-скоуп через відсутність дешевого шляху: дослідження 2026-09-09 показало, що верифікація без списання доступна.

**Status:** реалізовано (2026-09-10), код у гілці розробки. Лишились ручні перевірки на живих грошах (PAY-7..PAY-11) і рядок про строк зберігання картки у другій редакції умов.

## [44. Робоче місце EasyFin: архітектура](44-easyfin-workspace/README.md)

Архітектура зони співробітників на finly.com.ua: окремий вхід, Серце в ядрі, задачі, єдиний список пропозицій від ШІ, поле і чати. Ділить роботу на чотири частини, кожна стане окремим спринтом.

**Status:** план погоджено (2026-12-31), коду немає. Далі окремі плани частин.

## Примітки до структури

- **Спринт 5 — кандидат на паралельний запуск зі Спринтом 3.** Research-spike не блокує верстку публічної сторінки (валідно живе на universal-fallback), але блокує маркетингову обіцянку "тицяй свій банк".
- **Спринт 1 свідомо великий** — економимо на майбутніх міграціях (ролі, ownerless-бізнеси, тип бізнесу).
- **Що навмисне НЕ окремий спринт:** vanity-slug squatting policy, модерація логотипів, preview-деталі, перемикання 002↔003 per-bank — підпункти у відповідних спринтах.
- **Phase 1.5 (трекінг оплат, delegated managers, KYC) і Phase 2 (документи + AI)** свідомо поза цим деревом.
