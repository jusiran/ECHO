# История изменений ECHO

Здесь фиксируются изменения игры по версиям, от новых к старым. Это исторические заметки: некоторые описанные ранее механики, параметры и способы запуска заменены последующими релизами. Актуальные управление и инструкции находятся в [README.md](README.md), сведения об авторстве и лицензиях — в [CREDITS.md](CREDITS.md).

## v22.2 — Спокойные позы

- Навигатор и Архивариус дышат, моргают с разным ритмом и изредка чуть меняют позу. Анимации работают в хабе и при разговоре; мимика синхронизирована с исходным спрайтом.
- Персонажи рисуются отдельными небольшими слоями с сортировкой глубины. Ноги, тени и коллизии остаются на месте; статичная архитектура по-прежнему кэшируется.

## v22.1 — Живые разговоры

- Навигатор и Архивариус открывают рот синхронно с появлением текста: три формы рта, паузы на знаках препинания и разные оригинальные вокальные звуки. Работает через общий регулятор эффектов, без сетевых запросов.
- Во время разговора движение Странницы блокируется, но она принимает спокойную позу и поворачивается к собеседнику. Время фоновых частиц и звук окружения продолжаются. При пропуске реплики и закрытии окна рот и звук останавливаются.

## v22 — Голоса Дома странников

- Навигатор и Архивариус теперь доступны для разговоров отдельно от карты и книги: разные темы, варианты ответов, реакция персонажей на выбор, повторные приветствия и переходы к экспедициям или учёбе.
- Диалоговое окно внизу экрана: фактурная бумага, неровные края, именные ярлыки, анимированное появление текста и плашек. Пробел или щелчок по реплике показывает текст сразу; цифры 1–4, мышь и геймпад выбирают ответ, E / Esc — выход. Учитывается настройка уменьшенного движения.

## v21.1 — Партитура Регента

- Порядок печатей задаёт мелодию забега. В Колокольне её нужно воспроизвести, а в финале снять три щита Регента и разбить сердце.
- Добавлены мост, звуковые и визуальные подсказки, бонусы за скорость, контрудар и отдельный трек Choir Breaker.

## v21 — Собор резонанса

- Вторая, отдельно выбираемая на карте Навигатора экспедиция: настоящий трёхмерный вид от первого лица на WebGL, три оригинальные арены с вертикальными маршрутами и готическими механизмами. Пепельный архив сохранён.
- Передвижение с инерцией, прыжок, рывок и скольжение; два оригинальных энергетических орудия, несколько видов теней, резонансные серии, восстановление в ближнем бою, контрольные точки и быстрый повтор.
- Оригинальные низкополигональные модели и синтезированные звуки; Iron Vespers используется в новой экспедиции независимо от прежних режимов. Поддержка мыши, клавиатуры, стандартных геймпадов и сенсорных элементов; адаптивное и ручное низкое разрешение, резервный обзор без захвата мыши и возможность вернуться в хаб, если WebGL недоступен.

## v20 — Напор второго этажа и контакт катаны

- Второй этаж получил собственный более быстрый электронный саундтрек; Black Relay на первом этаже и музыка хаба не изменены. При переходе слышен плавный спад старого трека и появление нового без наложения.
- Три оригинальных контактных эффекта переработаны: более плотный низкий удар и резкий режущий звук без металлического звона. Промах по-прежнему звучит отдельно.
- Усилен тактильный отклик при подтверждённом попадании, добавлена диагностика и проверка вибрации подключённого геймпада. Сайт показывает доступность API и результат команды, не обещая аппаратную поддержку там, где браузер её не предоставляет.

## v19 — Открытая карта и ощутимые попадания

- Убраны зависящие от света игрока маска видимости и отсечение противников. Все живые тени текущего этажа показаны в комнате и красными точками на полной мини-карте. Стены по-прежнему блокируют удары и влияют на обнаружение игрока.
- Только подтверждённое касание катаны вызывает оригинальный контактный звук, локальную вспышку и искры, короткую паузу удара и направленный толчок камеры. Поддерживаемые активные геймпады дают короткую вибрацию; её можно отключить в настройках. Промах не вызывает контактного звука или вибрации.

## v18 — Мягкое осветление меню

- Выбранная плашка дополнительно становится на 9% светлее, сохраняя исходный оттенок и анимацию выдвижения. Остальные и недоступные пункты не меняются.

## v17 — Живые плашки главного меню

- Плашки отделены от рисунка меню: ни одна не выделяется постоянно. Наведение мышью, фокус клавиатуры или выбор геймпадом слегка выдвигают именно выбранную плашку вместо жёлтой подсветки; при уходе она возвращается. Недоступное продолжение приглушено, области нажатия остаются неподвижны.

## v16 — Поддержка геймпадов

- Стандартный Gamepad API: аналоговая ходьба и крестовина, независимый прицел правым стиком, действия, атака, рывок, повтор этажа, пауза и возврат. Контекстное управление безопасно переключается между хабом, меню, обучением и боем.
- Навигация всех игровых окон с видимым фокусом; выбор, прокрутка, ползунки, списки, переключатели, голосовые действия и экранная клавиатура RU/EN, не нарушая обычный ввод с мыши и клавиатуры.
- Обнаружение подключения и отключения, радиальная мёртвая зона, защита от переноса удержанных кнопок между экранами и честные подсказки для системных ограничений браузера. Все боевые механики, учебная проверка, графика и музыка сохранены.

## v15 — Удар по всей траектории катаны

- Прицел задаёт направление одного взмаха, а не точку попадания. После замаха клинок проходит широкую направленную дугу около 170°; урон рассчитывается вдоль всей реальной траектории клинка в течение активных кадров, включая края дуги и движущиеся цели.
- Убран искусственный предел в два противника за взмах. Каждый противник, которого клинок действительно касается, получает один смертельный удар; цель за спиной или за препятствием не поражается. Направление фиксируется при нажатии, перезарядка катаны остаётся 0,60 с.
- Эффект взмаха следует за закреплённым в руке клинком и его реальной, проверяемой коллизиями траекторией; покрытие дуги сохраняется при пропуске кадров. Оригинальные спрайты, свет, планировки, музыка, обучение и остальные механики без изменений.

## v14 — Удобная навигация и исправленный хват катаны

- Привязка рукояти к координатам кисти каждого ракурса и кадра ходьбы; дискретные боковые позы взмаха используют утверждённые спрайты Странницы. Кисть поверх эфеса, клинок и след взмаха поворачиваются относительно точки хвата, тело не вращается.
- Стены, проходы, мебель и полы теперь различимы во всей видимой камере, даже вне текущей зоны обзора; лёгкое затемнение сохраняет атмосферу. Миникарта показывает план помещений и открытые области, но не расположение/число монстров. Тени и их атаки по-прежнему скрыты за препятствиями и вне прямой видимости.
- Все виды противников, включая тяжёлого стража, погибают от одного действительного удара катаной. Убраны запас прочности и полоски здоровья; скорость, атаки и расположение монстров прежние. Прямой удар по героине по-прежнему смертелен.
- Изолированная проверка движения и отрисовки уровня II в Chromium Retina 2×: 59,3 FPS, P95 16,8 мс (в тестовом сценарии поражение отключено для непрерывного движения, AI работает). Производительность на Mac пользователя отдельно не измерялась.

## v13 — Одна экспедиция, скрытые комнаты, живые тени

- У карты Навигатора одна карточка «Пепельный архив». Размеры, комнаты, препятствия, исходные позиции всех монстров v12 сохранены без изменений (оба этажа 1600×1000). После зачистки первого этажа подойди к лестнице: краткое затемнение, автоматический переход на второй этаж без меню/перезапуска музыки. Если погибла, R/пробел повторяет текущий этаж; при выходе в хаб контрольная точка второго этажа сохраняется. Можно начать заново.
- Комнаты раскрываются только в радиусе видимости вдоль реальных стен и высоких стеллажей. Уже разведанные участки остаются затемнены; монстры вне текущей прямой видимости не рисуются. Миникарта содержит только открытые участки и текущую позицию, без вражеских меток и счётчика врагов. Статус выхода виден только рядом с ним.
- Прямое попадание тени смертельно, в том числе при рывке: рывок ускоряет движение, а не даёт иммунитет. Касание краем при уходе с траектории может дать видимый «ЗАДЕЛО», без гибели. У монстров больше нет стадии ожидания замаха: тени и стражи сразу атакуют в ближнем радиусе, колдуны запускают снаряд, гончие делают быстрый направленный рывок с пылевым следом и восстановлением. После начала движения/удара бой активен; входной экран не отдаёт игрока под удар до первой команды.
- Убийство замечают другие ближайшие монстры, если видят его или слышат через короткий доступный проход; появляется знак !, монстр идёт к последней известной точке и ищет героиню. Далёкие враги не получают информацию автоматически.
- Героиня снова использует утверждённые оригинальные боковой/задний спрайты хаба и согласованный передний ракурс. Другие монстры также не вращаются: только отражение влево/вправо; клинок и дуга атаки направляются отдельно. Четыре дискретные фазы анимации: замах, основной взмах, завершение взмаха, возврат. КД катаны прежние 0,60 с, реальная дуга 90 единиц.
- После убийства остаются стилизованные бордовые следы. В паузе их можно убрать, также доступна меньшая тряска камеры. Все учебные функции, Black Relay и музыка хаба не изменены.
- Новые ресурсы для сайта: `echo/art/action_hero_up.webp` и `echo/art/action_hero_down.webp`; обновлены `echo/art/action_hero.webp` и `index.html`. В отдельном HTML всё встроено.

- Оптимизированы кэшированные слои препятствий и тумана: изолированный контрольный замер в Chromium Retina 2× — 57,6 FPS, P95 16,8 мс (в тестовом сценарии отключено поражение для непрерывного движения, AI работает). Производительность на Mac пользователя отдельно не измерялась.

## v12 — Переработанный Пепельный архив

Заменяет планировки и боевую модель v11 (больше нет трёх прямоугольных залов).
- Навигатор → E у карты → I «Запретная библиотека». После первого уровня в карте открывается II «Подземное святилище» (можно начать отдельно позже). Два разных взаимосвязанных лабиринта 1600×1000, 11/13 монстров, узкие проходы, деревянные читальни и каменные ритуальные комнаты; карта, камера и миникарта. Когда остались две тени, их позиции всегда показаны на миникарте. Очисти зал и подойди к золотому знаку выхода.
- 17 новых оригинальных рисованных спрайтов (12 предметов обстановки и 5 персонажей/монстров), фактурные каменные/деревянные полы, мебель, ковры, обломки, свечи, тени и свет. Без неона.
- Катана: 85 мс замах, 120 мс визуальный удар, 600 мс полный цикл восстановления. За один удар поражаются только реально находящиеся в дуге до двух целей; дальность 82 ед., угол около 98°, стены блокируют удар. В замахе/ударе скорость 36%, в восстановлении 74%; ранний рывок запрещён. Удержание кнопки не повторяет удар. Индикаторы катаны и рывка. Рывок 1,35 с КД.
- Тени патрулируют, замечают героиню, слышат бой, преследуют через проходы и стараются обходить с разных сторон. Быстрые гончие, тени, тяжёлые двухударные стражи и дальние колдуны с магическими снарядами, видимые предупреждения и окна для контратаки. Два попадания до гибели. R или пробел после гибели — быстрый повтор уровня; R также перезапускает текущий уровень. Esc — пауза, можно уменьшить тряску камеры.
- Новый оригинальный саундтрек Black Relay — 140 BPM, 109,74 сек. Он заменяет трек Ash Archive только в боевом уровне. Музыка хаба прежняя, настройки звука сохранены; учебный прогресс не сбрасывается.
- Проверки включают фактическую игру браузерными WASD/мышью с исходного спауна хаба до победы (без записи координат/HP/врагов), отдельные детерминированные проверки коллизий и прогресса, Retina 2x, мобильное управление внутри уровня. Сама навигация хаба прежняя и рассчитана на клавиатуру.
- Статический сайт: собрать `node build.cjs`; добавить все `echo/art/action_*.webp`, `echo/audio/black-relay.mp3`, обновить `index.html`. В v12 удалены неиспользуемые `echo/audio/ash-archive.mp3` и `tools/compose_ash_archive.py`. Standalone ECHO.html содержит всё локальное. Голосовые/учебные модули прежние.

## v11 — Пепельный архив

Подойди к карте у Навигатора на I этаже (центральный зал), нажми E, выбери «Отправиться в архив», затем «Войти». Три отдельные комнаты — вестибюль, запретная библиотека и сердце архива — с растущим количеством теней. Цель: очистить каждый зал, пройти к открытой золотой двери справа. В финале вернись к Навигатору. Лучший счёт и число завершённых экспедиций сохраняются; термины/XP и координаты хаба не меняются.
- WASD или стрелки — движение; мышь — прицел; ЛКМ / пробел — удар катаной; Shift — рывок; Esc — пауза; R / пробел после гибели — повтор текущего зала. Монстры дают телеграф перед броском, броня стража выдерживает два удара. Удар направленный, за стеной не проходит; очки за серию.
- Сенсорный запасной вариант внутри уровня: виртуальный джойстик, кнопки удара, рывка и паузы. Управление в самом хабе осталось прежним; игра ориентирована на компьютер.
- Оригинальный бодрый электронный саундтрек Ash Archive (148 BPM) проигрывается только в активном боевом уровне и подчиняется существующей громкости и выключателю музыки. В паузе, после гибели, победы и при выходе в хаб он прекращается.
- Оригинальная рисованная геометрия тёмных помещений отрисовывается на canvas с кэшированием статических слоёв; новые оверлей и сцена не меняют хаб, обучение, голос и импорт.
- Сборка: `node build.cjs`. Для сайта добавлены `echo/audio/ash-archive.mp3` и `echo/audio/sfx/archive-{dash,hit,slash}.ogg`; `index.html` содержит всё новое JS/CSS. ECHO.html содержит аудио и изображения внутри.

## v10 — Самоподтверждение ответа одной кнопкой

After a completed, nonempty valid speech recognition result that differs from the definition, the review now has one **«Ошибка распознавания · мой ответ верный»** button instead of «Исправить распознанный текст вручную» and the narrower suggestion-confirmation button. Pressing it immediately marks that repetition correct on the player's explicit attestation, even if the recognizer's errors are too extensive for the conservative word-alignment suggestions. No words are invented, inserted or automatically approved. Original transcript, recording replay (neural modes), visible-practice alignment suggestions, retry without penalty and the explicit actual-mistake penalty are retained. The answer field remains editable and typed-only answers are still graded exactly.

At hidden recall, the same self-attestation works without showing the definition or correction hints, including after self-confirmed completion. Feedback explicitly says that the answer was credited on the player's confirmation rather than the recognized text. A valid finished nonempty voice result is required; incomplete/interim, cancelled, failed, empty, punctuation-only, nonsense/no-speech and clearly corrupt recognition cannot be self-confirmed. Repeated clicks cannot count twice; the original once-only XP award remains enforced. Model behavior/inference, assets, soundtrack and sound effects are unchanged.

Run node test.cjs voice-review with the running static entry for one-click review tests of the original near-miss and ambiguous rank-matrix speech, explicit attestation vs no auto acceptance, retry and actual mistakes, typed exact checking, hidden recall, no empty/failed/interim/no-speech override, and duplicate XP protection.

## v9 — Проверка ошибок распознавания без потери прогресса

Speech recognition is not a reliable judge of what the player actually said. The new review flow separates the raw transcript from assessment: an exact voice answer advances as before; a difference opens a review instead of immediately reducing the repetition counter.

During **visible practice**, a conservative ordered word alignment checks only plausible near-spellings/phonetic variants (echo/voice-review.js, no new dependencies or remote requests). It requires matching word count and order, at least half the words exact, no unsafe differences, and at most four proposed individual corrections. A single weaker phonetic match may be suggested only when there are other near-matches and nearby exact anchors. Negation, protected mathematical/logical terms, numerals/formulas, changed prefixes, omitted/extra/reordered and unrelated words are never offered as automatic corrections. Formula-bearing differences take the neutral review path. The original transcript remains displayed. The player explicitly confirms only if the highlighted substitutions are the words they actually spoke; then only the displayed word substitutions are applied and the resulting wording must match exactly. If alignment is uncertain, repeat without penalty or edit what you actually said. Choosing «Это моя ошибка» applies the original failed repetition penalty; typed-only answers are still checked exactly.

In **hidden recall**, no expected words or substitution hints are exposed. A mismatched transcript has no reward or penalty; replay or retry it, or independently edit it to match what was actually said. The final normalized wording still has to match before an XP reward, which can only be earned once. The existing five-repetition flow is unchanged. For Whisper/Piper and other neural recording modes, a temporary local recording is held only by the active lesson and «Прослушать мою запись» allows replay from the review panel. Closing/switching/retrying a lesson discards it; v9 adds no upload or persistence. Browser SpeechRecognition does not expose a recording blob and uses the textual review only.

The player's actual report («Бенарное отношение - это подмышится декортовое произведение двух множеств.») is now covered by the UI test. The four highlighted corrections are proposed only during visible practice, and no score changes until explicitly confirmed. The test also covers meaningful negation/omissions/changed key terms, word order, numbers and formula changes, empty transcripts, neutral retry, actual mistake penalties, exact typed answers, strict recall without hints, and once-only XP.

Testing: node test.cjs voice-review with the running static web entry; the recognizer result is controlled to reproduce the reported transcript while the game UI and grading are real. Existing real-model tests remain available. No claimed automatic speech understanding or word-level ASR confidence: if a transcript is ambiguous the player, not the checker, verifies what was said.

## v8 — Быстрое и ограниченное по времени распознавание Whisper

The public website now defaults to multilingual Whisper Base q8, single-beam greedy decoding and CPU/WASM. Existing saved v7 choices migrate once to Base + CPU because Small and automatically chosen browser GPUs were causing long recognition waits or corrupted speech output on the owner's Mac. Existing progress, imported definitions, soundtrack and SFX are unchanged. Players may explicitly select Tiny (faster but less reliable) or Small (more accurate but slower). GPU is experimental, not recommended on Mac and not selected automatically; only explicit opt-in may try it. If an opted-in GPU job errors, hangs for 12 seconds, or yields clearly corrupted text, the original recording is retried in a fresh CPU worker within a combined 40-second inference budget. Default CPU recognition is capped at 35 seconds. If it times out, select Tiny, shorten pauses, or type the response; no online audio upload or fabricated answer.

- Open settings → select «Нейросеть на сайте · Whisper + Piper» → «Whisper Base · быстрый» and «CPU · надёжный» → «Подготовить нейросети». Model download/init has its own progress and cancellation (up to 150 seconds for ASR; Piper separate). During a lesson, clicking «Микрофон» with a cold model prepares it without opening the microphone; after the ready message, click again to start capture.
- The worker is retained for 6 minutes between actions; no model computation runs while idle. The warm worker is reused through repeated definitions. Download, audio preparation, actual recognition, and elapsed seconds are shown separately. Recording is explicit, up to 2 minutes. Only clearly silent leading/trailing audio is trimmed with padding; all words and internal pauses remain, and the complete longer recording is processed in Whisper's overlapping chunks, subject to the deadline. The transcript is editable.
- Clearly corrupt text (replacement/control characters, Japanese/Chinese/Korean script in a Russian speech result), other-language-only gibberish, empty strings, or music/laughter-only results are rejected, with a retry message; Latin variable names and Greek math notation in Russian definitions remain valid. The check is still exact normalized wording, not fuzzy matching.
- Chromium real-model comparison on the same 7.3 s human Russian speech WAV resampled to 16 kHz: Base greedy 2.85 s, Tiny 1.69 s; Tiny made substantially more word errors, so Base is recommended. Real static ECHO UI v8: both engines prepared in 11.76 s in our fast cloud test; playback finished in 6.11 s; transcribed an 8.5 s actual captured Russian recording in 3.62 s, vs v7's Small 9.45 s. Proper names and numerals may still be misrecognized, so verify transcript. Exact timings depend on hardware, cache and connection. The CPU timeout and GPU failure/corruption retry logic are simulated-test verified; actual Mac/Safari/WebGPU performance remains unverified. No recognition or synthesis requests leave the browser.
- Tests: run tests/web-voice-model.cjs as described in v7. Run node test.cjs web-voice-speed for bounded timeout, warm reuse, migration, cold microphone guard, local same-audio CPU fallback and invalid-text rejection using controlled worker failures.

Technical definition speed test (temporary synthetic Piper speech, not included in build): Base CPU returned a Cyrillic-only, editable transcript in 3.12 s for «Бинарное отношение — это подмножество декартова произведения двух множеств». It misrecognized «бинарное», «подмножество» and «декартова» as technical word variants, so recognition is not guaranteed exact. No expected words were substituted, and strict checking remains unchanged.

## v7 — Нейросетевой голос на публичном сайте

Why the previous selector was disabled: the optional Python service only listens on localhost, and GitHub Pages serves static files. The new **«Нейросеть на сайте · Whisper + Piper»** option is entirely different: it runs open neural models in Web Workers inside the player's browser. No backend installation, account, API key, or per-request usage charge is needed. The older browser mode and optional localhost Python server remain available.

1. Open ECHO via its HTTPS public link (or a static localhost server). Use a modern browser with WebAssembly, Worker, Web Audio and microphone access.
2. Go to Settings → «Голосовая система» → «Нейросеть на сайте · Whisper + Piper». Choose multilingual Whisper Small (default; about 350 MB for both engines and runtimes initially) or Base (about 180 MB, lighter, generally less accurate). The download depends on cached files. Choose «Подготовить нейросети» to preload; progress and Cancel are shown. Alternatively, explicitly click «Прослушать» or «Микрофон» during a lesson to download only the required model when needed.
3. Piper uses the Russian Denis voice. Press «Прослушать»; after preparing a neural voice in this session, automatic reading follows the existing speech toggle. Microphone starts **only** on the user's explicit action in the new mode, after separate mic consent and browser permission.
4. Click «Микрофон», speak, then «Завершить запись». Whisper obtains Russian speech transcription; check the editable recognized text before «Проверить». The study check still requires the same normalized words, not fuzzy matching; ordinary punctuation variants do not count as word errors. Whisper may make errors, especially technical terms. Correct the transcript if it did not reflect what you actually said, or type the response manually.

Whisper and Piper inference run on dedicated workers; a WebGPU-compatible adapter is tried where fp16 support is advertised, with a CPU/WASM fallback when initialization/inference fails. Browser-specific performance varies. Pages doesn't set COOP/COEP, so the WASM fallback uses one thread and doesn't require SharedArrayBuffer. The source models and libraries are pinned to public files on Hugging Face/jsDelivr. Model artifacts can be cached in the browser storage, so evicted caches, first use or blocked downloads can require internet and time. There is no model download on initial page load, nor simply on selection. A used worker stays warm for a short period (90 s) and is then released. Closing a panel or clicking Cancel terminates pending recording/download/inference promptly. No microphone audio or definition text is transmitted to any server in the website neural mode: the worker receives these data only locally, through browser messages. Ordinary browser speech may use the browser's own remote recognition service, which is why the consent remains separate.

For weak devices, use Whisper Base or the original browser system/text mode. If an initial loading error occurs, cancellation/retry or the lighter model is available. If playback is blocked, click «Прослушать» again. Browser microphone recognition (as before) still depends on permission and availability. Neural website mode is not guaranteed in a file:// standalone HTML; use HTTPS/localhost. Files for this feature are all local game source (echo/web-voice.js, echo/web-voice-worker.js, echo/voice.js, echo/study.js); build embeds both worker and controller in the two generated HTML files. No extra deployment files or service configuration are needed beyond v6's existing art, music and SFX. See CREDITS for licensing and model versions.

Real-model integration test: serve static index.html and run ECHO_TEST_URL=http://127.0.0.1:8000/index.html ECHO_RUSSIAN_WAV=/path/to/russian-test.wav ECHO_RECORD_MS=8500 node tests/web-voice-model.cjs. Provide a 16-bit mono licensed speech WAV of the right duration; the test does not include third-party recording data. The test verifies opt-in/cancellation, genuine Russian WAV synthesis/playback, microphone capture with the input fixture, model transcript, exact assessment with editable text, persisted controls and no POST requests. Chromium WASM actual integration: both models loaded in ~14 s in our fast cloud test; first read played to completion in ~6.1 s, transcription of an 8.5 s human speech recording took ~9.45 s. Most words matched, but Whisper misrecognized the proper name Аристарх. These times vary and the test does not establish error-free speech recognition or WebGPU/Safari behavior.

## v6 — Звуковые эффекты

- CC0 SpritePilot foley: six stone/four wooden footstep variants. Steps use actual accepted character displacement, not keydown, with wood in the stair corridor and stone on hall floors. Subtle randomized pitch, no immediate repeated variant.
- Positional quiet fire from existing light locations, fades with movement; pauses in menus/panels and while speech preview or learning is active.
- Page rustle for the study book, restrained menu/interaction cues; effects are silent during the actual lesson.
- Independent saved effects slider (default 32%) and mute in the existing settings. Music remains unchanged at its own saved level; user-selected local override remains supported.
- All clips bundled locally and decoded after user gesture, no remote runtime audio dependency. Rebuild `node build.cjs`; deploy `index.html`, `echo/art/`, `echo/audio/quiet-village-1.mp3`, and `echo/audio/sfx/*.ogg`. Preserve the exact approved asset paths in Git. Sources and CC0 license: `CREDITS.md` and `echo/audio/sfx/README.md`.

## v5 — Музыка и статический веб-вход

### Музыка хаба

Выбранный трек: **Quiet Village 1 — HoliznaCC0**, альбом *Gamer Soundtrack: Quiet Towns* (2023), инструментал 3:33, CC0 1.0 Universal. [Карточка автора на Free Music Archive](https://freemusicarchive.org/music/holiznacc0/gamer-soundtrack-quiet-towns/quiet-village-1/) · [лицензия CC0](https://creativecommons.org/publicdomain/zero/1.0/). Автор указан здесь и в настройках игры, несмотря на то что CC0 обычно не требует атрибуции.

**Аудиофайл включён по умолчанию:** владелица проекта предоставила выбранный MP3. Название файла совпадает с выбранным треком; измеренная длительность 213,960 секунды соответствует 3:33 на официальной карточке. MP3 (320 кбит/с, 48 кГц, стерео) сохранён без изменения байтов. В метаданных нет полей ID3 title/artist; независимое сравнение аудио с оригиналом FMA не выполнялось. Лицензия подтверждена официальной карточкой FMA. Другие композиции не добавлены. В Настройках → Музыка хаба можно при желании выбрать другой локальный пользовательский файл; по умолчанию играет вложенная запись. Поддерживаемые браузером MP3/WAV/OGG/M4A/FLAC можно проигрывать локально. Файл остаётся в браузере (IndexedDB в этом происхождении) и не отправляется ни в облако, ни на локальный голосовой сервер. Если сохранение аудиофайла не поддерживается браузером, он работает до окончания текущего сеанса. Для удаления используй кнопку «Убрать локальный файл».

- Музыка начинает играть только после действия пользователя и входа в хаб, зацикливается на реальном аудиоэлементе.
- Отдельная громкость по умолчанию 18%, независимая от озвучивания определений. Громкость и кнопка выключения запоминаются при перезагрузке.
- В главном меню запись остановлена и сброшена к началу; на занятии автоматически приостанавливается до завершения экрана изучения, включая голосовую проверку. При возвращении в хаб продолжается с прежней позиции. В скрытой вкладке/при уходе со страницы также приостанавливается.
- Запись находится в `echo/audio/quiet-village-1.mp3`; `node build.cjs` автоматически встраивает её в автономный HTML и подключает как локальный ресурс веб-версии. Не используй другой файл под этим именем.

### Веб-версия и автономный файл

`node build.cjs` теперь создаёт **оба** варианта:

- `ECHO.html` — готовый автономный HTML, открывай в браузере как прежде. Выбранный MP3 встроен в файл.
- `index.html` — полноценный статический веб-вход: использует собственные `echo/art/` и `echo/audio/quiet-village-1.mp3`. Картинки загружаются с того же сайта и нормально кешируются браузером. Для статической публикации достаточно разместить `index.html` и папку `echo/` на одном статическом HTTPS-хостинге. В корне добавлен `.nojekyll` для совместимости с GitHub Pages; сам сайт в этой сборке не опубликован.

Локальная проверка веб-версии:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
# открой http://127.0.0.1:8000/index.html
```

На публичном HTTPS-сайте доступны обычная браузерная речь/распознавание с разрешением на микрофон и текстовый режим. Локальный Whisper + Piper сохранён в автономном варианте, запускаемом существующим `voice_server.py` на localhost. Публичный сайт не подключается к локальному HTTP-серверу голосовых моделей тайно или автоматически; для него понадобится отдельная безопасная настройка соединения, пока не выполненная. Сохранения (и локально выбранный аудиофайл) привязаны к источнику/URL браузера: они не мигрируют автоматически между автономным файлом, localhost и будущим публичным сайтом.

### Проверка версии 5

В Chromium на настоящем HTMLAudioElement (не замоканная музыка) с двухсекундным **тестовым тишинным WAV**, созданным в процессе теста и не входящим в сборку, проверены: отсутствие автоматического звука в меню, цикл, независимая громкость 37%, mute, пауза на экране занятия, продолжение в хабе, сброс в меню, восстановление файла и громкости после перезагрузки через IndexedDB, ошибка повреждённого файла без уничтожения предыдущего, удаление выбранной записи. `node test.cjs music` (автономный HTML); для веб-входа запусти статический сервер и `ECHO_TEST_URL=http://127.0.0.1:8000/index.html node test.cjs music`. Отдельный тест `node test.cjs music-bundled` проверяет уже сам вложенный MP3 на настоящем аудиоэлементе: метаданные 213,96 секунды, запуск после входа, цикл с позиции непосредственно перед концом, паузу занятия/возвращение и сброс в меню. Тест использует реальную запись; не подменяет её тишинным тестовым файлом.

Повторно прошли тесты `hub` (веб-вход, Retina), `flow`, `voice`, `revision`, `tests/document-node.cjs`, `tests/voice-server.py`. Прежняя графика и все игровые механики v4 сохранены.

## v4 — Производительность, опора предметов и глаза Странницы

Визуальный дизайн, расстановка мебели, архитектура, управление и учебные механики версии 3 сохранены. Новая система `echo/render.js` заранее растеризует неизменяемые стены, три этажа с мебелью, коврами, лестницами и перилами с исходной детализацией. Отдельные композиционные слои сцены, героини, интерфейса и виньетки не перерисовывают весь экран при каждом кадре; при перемещении камеры сохраняются прежний небольшой параллакс стен и сортировка глубины. При изменении размера окна кэш пересобирается по необходимости, предыдущие снимки освобождаются. Динамические части — передвижение, пыль, положение на карте, взаимодействия. Незначительная пульсация неподвижных источников света теперь запечена в окружение. Крупные кадры движения разбиваются на безопасные короткие шаги, чтобы движение не замедлялось искусственно при временном падении FPS. Основной экран по-прежнему рисуется с Retina-плотностью.

Контактные тени вычисляются по нижней непрозрачной кромке каждой ножки, опоры, горшка или подошвы, с небольшим мягким переходом возле основания; общий отсоединённый тёмный эллипс убран. В исходных пяти позах Странницы (idle и step0–3) восстановлены именно исходные пиксели зрачков и белков из v1 внутри маски лица: 60, 44, 38, 41 и 44 изменённых пикселя соответственно. Внешний очищенный контур не трогался, персонажа не перерисовывали.

### Замер производительности

Один контролируемый тест на том же облачном headless Chromium: CSS 1280×800, четыре цикла по 700 мс движения D и A после секунды прогрева, одинаковая плотность до и после. `node tests/performance.cjs ECHO.html` (Playwright/Chromium, опционально `ECHO_CHROMIUM=/path/to/chromium`). Результат в данном окружении:

| Плотность | v3 FPS | v4 FPS | v3 P95 интервала кадра | v4 P95 интервала кадра |
|---|---:|---:|---:|---:|
| 1× (1280×800) | 59,8 | 60,0 | 16,7 мс | 16,7 мс |
| 2× (2560×1600) | 22,5 | 59,1 | 66,6 мс | 16,8 мс |

Это примерно 2,6× повышение частоты кадра на Retina в данном тесте, не обещание конкретного FPS на Mac пользователя. Измеряются интервалы requestAnimationFrame, а не только длительность JS-вызова. На реальном Mac производительность зависит от браузера/GPU, других вкладок, масштаба и размера окна.

Проверены в Chromium: визуальные кадры всех этажей при 2×, контактная тень под 108 участками опор, реальные WASD/лестницы в обе стороны, книга и закрытие E, все предыдущие тесты flow/voice/revision/document-node/voice-server. Реальный микрофон и ML-модели остаются непроверенными на Mac. `tools/restore_hero_eyes.py` — точечный сценарий восстановления из оригинального архива v1, не обязательный для запуска или сборки.

## v3 — Визуальное обновление хаба

- Новый игровой фон трёх раздельных этажей: каменные готические арки, деревянные галереи и балюстрады, книжные ниши, бордовые гобелены, красная листва, янтарные свечи. Архитектурные изображения сгенерированы для игрового слоя по художественному ориентиру ECHO; концепт-борд не используется как игровой фон.
- В интерактивном игровом мире появились отдельные кресла, столы для отдыха и чтения, табуреты, шкафы, ящики со свитками, торшеры и висящие люстры. На каждом этаже свой набор объектов; новые столы и ящики дают небольшие описания по E. Коллизии оставляют свободный путь к лестнице и книге.
- Камера показывает больше высоты и окружения, сохраняя перемещение и небольшой параллакс стен. Лестницы получили перспективные фактурные ступени, боковые стойки и порог. Передние балюстрады имеют реальную точку опоры, лестничные проходы не перекрыты.
- Удалён старый декоративный слой горшков, не связанный с физическими координатами; все напольные растения теперь рисуются с единым основанием, тенями и глубинной сортировкой. Оригинальные персонажи и их позы сохранены; светлая кромка обработана повторно по узкому внешнему контуру, прозрачность сглажена, середина рисунков не перерисована. Текстуры и предметы приведены к более сходному масштабу и фильтрации.
- Сохранены все механики версии 2: Word-импорт, пять повторений, проверка памяти и 25 XP, обе голосовые системы, переключение окон E/I/B/Esc.

Новые программные части: `echo/hub.js` (расстановка, игровой свет, ковры, балюстрады, лестницы), `echo/world.js` (кадрирование, фильтрация, контактные тени), `echo/ui.js` (описания новых объектов). Фактические игровые ассеты в `echo/art/` полностью включены в сборку. `tools/refine_assets.py` и `tools/slice_hub_art.py` — вспомогательные сценарии подготовки из прежних или сгенерированных атласов; повторно прогонять их на уже обработанных ассетах не нужно. Исходный пользовательский концепт не вложен в репозиторий. В версии 3 музыка не добавлялась.

Проверено в Chromium при 1280×800 CSS и 1×/2× масштабах: визуальные кадры трёх этажей и контуры персонажей, загрузка всех новых игровых ресурсов, реальные клавиши передвижения, физическая расстановка растений и коллизии, подъём и спуск по лестницам, взаимодействие с книгой/закрытие окон. Сценарий `node test.cjs hub` добавлен. Повторно успешно пройдены `flow`, `voice`, `revision`, `tests/document-node.cjs`, `tests/voice-server.py`. Реальный микрофон и локальные ML-модели по-прежнему требуют проверки на компьютере пользователя.

## v2 — Импорт Word, голосовые режимы и управление окнами

- Импорт DOCX и бинарного Word DOC (с предварительной проверкой пар терминов и определений), обработка на устройстве. TXT и JSON сохранены.
- Настройки браузерного голоса и необязательного локального Whisper/Piper; разрешение микрофона.
- Повторная клавиша закрывает открытое окно (E/I/B/Esc), не мешая набору текста.

В Chromium пройдены исходные сценарии `node test.cjs flow` и `node test.cjs voice`, а также `node test.cjs revision`: перемещение между этажами, загрузка TXT, пять повторов, ошибка, память, 25 XP, восстановление сохранения; голосовые события в имитации; загрузка реального DOCX и минимального тестового двоичного DOC, отклонение повреждённого файла, открытие/закрытие E/I/B/Esc, набор текста без закрытия. Для DOC ещё рекомендуется проверить реальные документы пользователя (формат сложный и имеет варианты). `node tests/document-node.cjs` проверяет Word-извлечение отдельно; `python3 tests/voice-server.py` проверяет локальные запросы, WAV/текст и ограничения доступа на тестовых моделях. Настоящие Whisper/Piper модели, микрофон и качество звучания на macOS не проверены в облачном окружении. Для ручной проверки — зайди на третий этаж, выбери определение, повтори голосом; сначала проверь систему в настройках.

## v1 — Первый прототип Дома странников

Первый играбельный браузерный прототип: Дом странников на трёх этажах, управление Странницей, карта Навигатора и библиотека Архивариуса, загрузка учебных определений, повторения с текстом и проверка по памяти с начислением XP. Сборка в автономный HTML и локальное сохранение прогресса.
