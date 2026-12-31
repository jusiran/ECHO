# ECHO • Хаб — версия 5

Для игры достаточно открыть ECHO.html в браузере на компьютере. Сборка без зависимостей командой `node build.cjs` из этой папки. Файл echo/index.html служит шаблоном, запускайте собранный ECHO.html.

Если браузер ограничивает микрофон при открытии файла, запустите в папке с ECHO.html команду `python3 -m http.server 8000 --bind 127.0.0.1` и откройте http://127.0.0.1:8000/ECHO.html в Chrome. Для распознавания браузер может использовать сетевой сервис и отправлять ему голос. Игра хранит прогресс в localStorage, аудиозаписи не сохраняет. Продолжайте игру в одном профиле по тому же адресу. При смене адреса или очистке данных браузера сохранение может стать недоступным.

## Первое занятие

- Загрузите terms.json из меню или используйте три встроенных примера. TXT в UTF-8 тоже подходит, каждая строка имеет вид «Термин | Ответ». Файлы TXT/JSON до 500 КБ. Word DOCX и двоичный DOC Word 97–2003 до 20 МБ — текст извлекается в браузере, без отправки документа. Для Word рекомендованы таблицы из двух колонок или записи «Термин | Определение»; в DOCX также распознаются строки с тире/двоеточием и стандартные заголовки с абзацами. Перед сохранением откроется редактор пар и полный извлечённый текст — проверь полноту и формат. Старые форматы, зашифрованные DOC, сканы, изображения и сложные формулы Word не поддерживаются; сохрани как DOCX или TXT и впиши формулы словами. При импорте книга пополняется, полные дубликаты пропускаются. Сложные формулы лучше записать словами.
- Нажмите «Новая игра». WASD управляет движением с любой раскладкой. Идите вправо до золотой стрелки на мини-карте, затем вверх через две лестницы. На третьем этаже идите влево к столу, нажмите E. Навигатор и Архивариус пока без диалогов.
- Выберите термин. После озвучки разрешите микрофон, произнесите весь текст, завершите запись и проверьте расшифровку. При ошибке распознавания перезапишите ответ. Можно напечатать его и нажать Enter. Отключение озвучки в настройках также отключает автоматический старт микрофона.
- Пять повторов с текстом, за ошибку минус один до нуля. Затем ответ по памяти, при ошибке можно повторить проверку. Первая сдача даёт 25 XP. Полоска заполняется каждые 100 XP. I открывает и закрывает изученное, B — путеводитель, E — ближайший объект, в том числе книгу и открытые из неё окна. Esc по-прежнему закрывает окно или переключает паузу. При наборе текста клавиши I/B/E не закрывают окно. Новая игра сбрасывает прогресс после подтверждения, материалы остаются.

## Разработка

- echo/world.js отвечает за движение, камеру, отрисовку и анимацию.
- echo/hub.js задаёт расположение объектов, коллизии, свет, лестницы и параллакс.
- echo/ui.js содержит меню, HUD, взаимодействия и локальное сохранение.
- echo/study.js — учебный цикл и проверка; echo/word.js — разбор DOC/DOCX и редактор импорта; echo/voice.js — выбор голосов, разрешение на микрофон, локальный нейросетевой клиент.
- echo/art содержит графику. При сборке все изображения встраиваются в HTML.

Для проверок разработчика установите Playwright и Chromium командой `npm install -D playwright && npx playwright install chromium`. После сборки выполните `node test.cjs flow` и `node test.cjs voice`. Первый сценарий проверяет маршрут, импорт, ответы и восстановление. Второй имитирует события речи, включая отказ в доступе. Для проверки качества распознавания нужен реальный микрофон.

## Голос: два режима

**Без установки**: открой ECHO.html в Chrome как раньше. В настройках «Браузер и голоса macOS» выбери русский голос, нажми «Проверить систему». На Mac можно скачать улучшенный русский системный голос в настройках универсального доступа (название раздела зависит от версии macOS). Микрофон запускается только после явного разрешения в игре и браузере; браузерное распознавание может использовать сетевой сервис. Расшифровку можно проверить, исправить или повторить запись до проверки ответа. При отсутствии русского голоса или распознавания доступен ручной ответ.

**Локальная нейросеть**: этот необязательный режим использует multilingual Whisper (распознавание) и Piper (озвучка на русском) на твоём Mac. API-ключ и подписка API не нужны. Нужен Python 3.10–3.12 и Интернет для первой установки и скачивания моделей. Размер зависит от моделей, сотни мегабайт. В этой версии модели в ZIP не вложены. После загрузки модели работают локально; аудио и текст не отправляются в облачный API и не сохраняются сервером. Качество на твоём микрофоне нужно проверить экспериментально.

Открой Terminal в распакованной папке ECHO и выполни:

```sh
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements-voice.txt
python -m piper_tts.download_voices ru_RU-irina-medium
python voice_server.py --download-whisper
```
Если установлен Piper более ранней версии и модуль `piper_tts.download_voices` не найден, используй `python -m piper.download_voices ru_RU-irina-medium`. В папке должны появиться `ru_RU-irina-medium.onnx` и `ru_RU-irina-medium.onnx.json`. Если Whisper не загрузился, проверь сообщения терминала и подключение к интернету. Для более быстрого, но менее точного распознавания на слабом устройстве можно выбрать `--whisper-model base` (вместе с `--download-whisper` при первом запуске).

Перейди в Chrome на **http://127.0.0.1:8000/ECHO.html**, открой «Настройки», выбери «Локальная нейросеть · Whisper + Piper», разреши микрофон, нажми «Проверить систему». Если оба модуля готовы, иди к книге и протестируй. Для следующего запуска:

```sh
source .venv/bin/activate
python voice_server.py
```

Сервер принимает только локальные запросы от игры; для остановки нажми Ctrl+C. Локальный адрес и файл имеют разные хранилища браузера: старые сохранения при смене адреса или имени файла могут не подхватиться. Сохрани старую сборку отдельно. Документация: [faster-whisper](https://github.com/SYSTRAN/faster-whisper), [Piper](https://github.com/OHF-Voice/piper1-gpl), [Piper Russian voice](https://huggingface.co/rhasspy/piper-voices/tree/main/ru/ru_RU/irina/medium).

В режиме Whisper запись ограничена двумя минутами; по кнопке завершения отправляется локальному серверу, и после получения текста его всё равно нужно проверить. Нейросеть не подсказывается ожидаемым ответом; критерий пяти повторений и точной проверки памяти не изменён. Если модели не установлены, выбери браузерную систему или введи ответ вручную.

## Проверки версии 2

В Chromium пройдены исходные сценарии `node test.cjs flow` и `node test.cjs voice`, а также `node test.cjs revision`: перемещение между этажами, загрузка TXT, пять повторов, ошибка, память, 25 XP, восстановление сохранения; голосовые события в имитации; загрузка реального DOCX и минимального тестового двоичного DOC, отклонение повреждённого файла, открытие/закрытие E/I/B/Esc, набор текста без закрытия. Для DOC ещё рекомендуется проверить реальные документы пользователя (формат сложный и имеет варианты). `node tests/document-node.cjs` проверяет Word-извлечение отдельно; `python3 tests/voice-server.py` проверяет локальные запросы, WAV/текст и ограничения доступа на тестовых моделях. Настоящие Whisper/Piper модели, микрофон и качество звучания на macOS не проверены в облачном окружении. Для ручной проверки — зайди на третий этаж, выбери определение, повтори голосом; сначала проверь систему в настройках.

## Версия 3 — визуальное обновление хаба

- Новый игровой фон трёх раздельных этажей: каменные готические арки, деревянные галереи и балюстрады, книжные ниши, бордовые гобелены, красная листва, янтарные свечи. Архитектурные изображения сгенерированы для игрового слоя по художественному ориентиру ECHO; концепт-борд не используется как игровой фон.
- В интерактивном игровом мире появились отдельные кресла, столы для отдыха и чтения, табуреты, шкафы, ящики со свитками, торшеры и висящие люстры. На каждом этаже свой набор объектов; новые столы и ящики дают небольшие описания по E. Коллизии оставляют свободный путь к лестнице и книге.
- Камера показывает больше высоты и окружения, сохраняя перемещение и небольшой параллакс стен. Лестницы получили перспективные фактурные ступени, боковые стойки и порог. Передние балюстрады имеют реальную точку опоры, лестничные проходы не перекрыты.
- Удалён старый декоративный слой горшков, не связанный с физическими координатами; все напольные растения теперь рисуются с единым основанием, тенями и глубинной сортировкой. Оригинальные персонажи и их позы сохранены; светлая кромка обработана повторно по узкому внешнему контуру, прозрачность сглажена, середина рисунков не перерисована. Текстуры и предметы приведены к более сходному масштабу и фильтрации.
- Сохранены все механики версии 2: Word-импорт, пять повторений, проверка памяти и 25 XP, обе голосовые системы, переключение окон E/I/B/Esc.

Новые программные части: `echo/hub.js` (расстановка, игровой свет, ковры, балюстрады, лестницы), `echo/world.js` (кадрирование, фильтрация, контактные тени), `echo/ui.js` (описания новых объектов). Фактические игровые ассеты в `echo/art/` полностью включены в сборку. `tools/refine_assets.py` и `tools/slice_hub_art.py` — вспомогательные сценарии подготовки из прежних или сгенерированных атласов; повторно прогонять их на уже обработанных ассетах не нужно. Исходный пользовательский концепт не вложен в репозиторий. В версии 3 музыка не добавлялась.

Проверено в Chromium при 1280×800 CSS и 1×/2× масштабах: визуальные кадры трёх этажей и контуры персонажей, загрузка всех новых игровых ресурсов, реальные клавиши передвижения, физическая расстановка растений и коллизии, подъём и спуск по лестницам, взаимодействие с книгой/закрытие окон. Сценарий `node test.cjs hub` добавлен. Повторно успешно пройдены `flow`, `voice`, `revision`, `tests/document-node.cjs`, `tests/voice-server.py`. Реальный микрофон и локальные ML-модели по-прежнему требуют проверки на компьютере пользователя.

## Версия 4 — производительность, опора предметов и глаза Странницы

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

## Версия 5 — управление музыкой и статический веб-вход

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

## v6 — sound effects

- CC0 SpritePilot foley: six stone/four wooden footstep variants. Steps use actual accepted character displacement, not keydown, with wood in the stair corridor and stone on hall floors. Subtle randomized pitch, no immediate repeated variant.
- Positional quiet fire from existing light locations, fades with movement; pauses in menus/panels and while speech preview or learning is active.
- Page rustle for the study book, restrained menu/interaction cues; effects are silent during the actual lesson.
- Independent saved effects slider (default 32%) and mute in the existing settings. Music remains unchanged at its own saved level; user-selected local override remains supported.
- All clips bundled locally and decoded after user gesture, no remote runtime audio dependency. Rebuild `node build.cjs`; deploy `index.html`, `echo/art/`, `echo/audio/quiet-village-1.mp3`, and `echo/audio/sfx/*.ogg`. Preserve the exact approved asset paths in Git. Sources and CC0 license: `CREDITS.md` and `echo/audio/sfx/README.md`.

## v7 — neural voice available on the public website

Why the previous selector was disabled: the optional Python service only listens on localhost, and GitHub Pages serves static files. The new **«Нейросеть на сайте · Whisper + Piper»** option is entirely different: it runs open neural models in Web Workers inside the player's browser. No backend installation, account, API key, or per-request usage charge is needed. The older browser mode and optional localhost Python server remain available.

1. Open ECHO via its HTTPS public link (or a static localhost server). Use a modern browser with WebAssembly, Worker, Web Audio and microphone access.
2. Go to Settings → «Голосовая система» → «Нейросеть на сайте · Whisper + Piper». Choose multilingual Whisper Small (default; about 350 MB for both engines and runtimes initially) or Base (about 180 MB, lighter, generally less accurate). The download depends on cached files. Choose «Подготовить нейросети» to preload; progress and Cancel are shown. Alternatively, explicitly click «Прослушать» or «Микрофон» during a lesson to download only the required model when needed.
3. Piper uses the Russian Denis voice. Press «Прослушать»; after preparing a neural voice in this session, automatic reading follows the existing speech toggle. Microphone starts **only** on the user's explicit action in the new mode, after separate mic consent and browser permission.
4. Click «Микрофон», speak, then «Завершить запись». Whisper obtains Russian speech transcription; check the editable recognized text before «Проверить». The study check still requires the same normalized words, not fuzzy matching; ordinary punctuation variants do not count as word errors. Whisper may make errors, especially technical terms. Correct the transcript if it did not reflect what you actually said, or type the response manually.

Whisper and Piper inference run on dedicated workers; a WebGPU-compatible adapter is tried where fp16 support is advertised, with a CPU/WASM fallback when initialization/inference fails. Browser-specific performance varies. Pages doesn't set COOP/COEP, so the WASM fallback uses one thread and doesn't require SharedArrayBuffer. The source models and libraries are pinned to public files on Hugging Face/jsDelivr. Model artifacts can be cached in the browser storage, so evicted caches, first use or blocked downloads can require internet and time. There is no model download on initial page load, nor simply on selection. A used worker stays warm for a short period (90 s) and is then released. Closing a panel or clicking Cancel terminates pending recording/download/inference promptly. No microphone audio or definition text is transmitted to any server in the website neural mode: the worker receives these data only locally, through browser messages. Ordinary browser speech may use the browser's own remote recognition service, which is why the consent remains separate.

For weak devices, use Whisper Base or the original browser system/text mode. If an initial loading error occurs, cancellation/retry or the lighter model is available. If playback is blocked, click «Прослушать» again. Browser microphone recognition (as before) still depends on permission and availability. Neural website mode is not guaranteed in a file:// standalone HTML; use HTTPS/localhost. Files for this feature are all local game source (echo/web-voice.js, echo/web-voice-worker.js, echo/voice.js, echo/study.js); build embeds both worker and controller in the two generated HTML files. No extra deployment files or service configuration are needed beyond v6's existing art, music and SFX. See CREDITS for licensing and model versions.

Real-model integration test: serve static index.html and run ECHO_TEST_URL=http://127.0.0.1:8000/index.html ECHO_RUSSIAN_WAV=/path/to/russian-test.wav ECHO_RECORD_MS=8500 node tests/web-voice-model.cjs. Provide a 16-bit mono licensed speech WAV of the right duration; the test does not include third-party recording data. The test verifies opt-in/cancellation, genuine Russian WAV synthesis/playback, microphone capture with the input fixture, model transcript, exact assessment with editable text, persisted controls and no POST requests. Chromium WASM actual integration: both models loaded in ~14 s in our fast cloud test; first read played to completion in ~6.1 s, transcription of an 8.5 s human speech recording took ~9.45 s. Most words matched, but Whisper misrecognized the proper name Аристарх. These times vary and the test does not establish error-free speech recognition or WebGPU/Safari behavior.

## v8 — faster, bounded and safer Whisper (supersedes v7 model defaults)

The public website now defaults to multilingual Whisper Base q8, single-beam greedy decoding and CPU/WASM. Existing saved v7 choices migrate once to Base + CPU because Small and automatically chosen browser GPUs were causing long recognition waits or corrupted speech output on the owner's Mac. Existing progress, imported definitions, soundtrack and SFX are unchanged. Players may explicitly select Tiny (faster but less reliable) or Small (more accurate but slower). GPU is experimental, not recommended on Mac and not selected automatically; only explicit opt-in may try it. If an opted-in GPU job errors, hangs for 12 seconds, or yields clearly corrupted text, the original recording is retried in a fresh CPU worker within a combined 40-second inference budget. Default CPU recognition is capped at 35 seconds. If it times out, select Tiny, shorten pauses, or type the response; no online audio upload or fabricated answer.

- Open settings → select «Нейросеть на сайте · Whisper + Piper» → «Whisper Base · быстрый» and «CPU · надёжный» → «Подготовить нейросети». Model download/init has its own progress and cancellation (up to 150 seconds for ASR; Piper separate). During a lesson, clicking «Микрофон» with a cold model prepares it without opening the microphone; after the ready message, click again to start capture.
- The worker is retained for 6 minutes between actions; no model computation runs while idle. The warm worker is reused through repeated definitions. Download, audio preparation, actual recognition, and elapsed seconds are shown separately. Recording is explicit, up to 2 minutes. Only clearly silent leading/trailing audio is trimmed with padding; all words and internal pauses remain, and the complete longer recording is processed in Whisper's overlapping chunks, subject to the deadline. The transcript is editable.
- Clearly corrupt text (replacement/control characters, Japanese/Chinese/Korean script in a Russian speech result), other-language-only gibberish, empty strings, or music/laughter-only results are rejected, with a retry message; Latin variable names and Greek math notation in Russian definitions remain valid. The check is still exact normalized wording, not fuzzy matching.
- Chromium real-model comparison on the same 7.3 s human Russian speech WAV resampled to 16 kHz: Base greedy 2.85 s, Tiny 1.69 s; Tiny made substantially more word errors, so Base is recommended. Real static ECHO UI v8: both engines prepared in 11.76 s in our fast cloud test; playback finished in 6.11 s; transcribed an 8.5 s actual captured Russian recording in 3.62 s, vs v7's Small 9.45 s. Proper names and numerals may still be misrecognized, so verify transcript. Exact timings depend on hardware, cache and connection. The CPU timeout and GPU failure/corruption retry logic are simulated-test verified; actual Mac/Safari/WebGPU performance remains unverified. No recognition or synthesis requests leave the browser.
- Tests: run tests/web-voice-model.cjs as described in v7. Run node test.cjs web-voice-speed for bounded timeout, warm reuse, migration, cold microphone guard, local same-audio CPU fallback and invalid-text rejection using controlled worker failures.

Technical definition speed test (temporary synthetic Piper speech, not included in build): Base CPU returned a Cyrillic-only, editable transcript in 3.12 s for «Бинарное отношение — это подмножество декартова произведения двух множеств». It misrecognized «бинарное», «подмножество» and «декартова» as technical word variants, so recognition is not guaranteed exact. No expected words were substituted, and strict checking remains unchanged.

## v9 — recognition review without unfair repetition penalties

Speech recognition is not a reliable judge of what the player actually said. The new review flow separates the raw transcript from assessment: an exact voice answer advances as before; a difference opens a review instead of immediately reducing the repetition counter.

During **visible practice**, a conservative ordered word alignment checks only plausible near-spellings/phonetic variants (echo/voice-review.js, no new dependencies or remote requests). It requires matching word count and order, at least half the words exact, no unsafe differences, and at most four proposed individual corrections. A single weaker phonetic match may be suggested only when there are other near-matches and nearby exact anchors. Negation, protected mathematical/logical terms, numerals/formulas, changed prefixes, omitted/extra/reordered and unrelated words are never offered as automatic corrections. Formula-bearing differences take the neutral review path. The original transcript remains displayed. The player explicitly confirms only if the highlighted substitutions are the words they actually spoke; then only the displayed word substitutions are applied and the resulting wording must match exactly. If alignment is uncertain, repeat without penalty or edit what you actually said. Choosing «Это моя ошибка» applies the original failed repetition penalty; typed-only answers are still checked exactly.

In **hidden recall**, no expected words or substitution hints are exposed. A mismatched transcript has no reward or penalty; replay or retry it, or independently edit it to match what was actually said. The final normalized wording still has to match before an XP reward, which can only be earned once. The existing five-repetition flow is unchanged. For Whisper/Piper and other neural recording modes, a temporary local recording is held only by the active lesson and «Прослушать мою запись» allows replay from the review panel. Closing/switching/retrying a lesson discards it; v9 adds no upload or persistence. Browser SpeechRecognition does not expose a recording blob and uses the textual review only.

The player's actual report («Бенарное отношение - это подмышится декортовое произведение двух множеств.») is now covered by the UI test. The four highlighted corrections are proposed only during visible practice, and no score changes until explicitly confirmed. The test also covers meaningful negation/omissions/changed key terms, word order, numbers and formula changes, empty transcripts, neutral retry, actual mistake penalties, exact typed answers, strict recall without hints, and once-only XP.

Testing: node test.cjs voice-review with the running static web entry; the recognizer result is controlled to reproduce the reported transcript while the game UI and grading are real. Existing real-model tests remain available. No claimed automatic speech understanding or word-level ASR confidence: if a transcript is ambiguous the player, not the checker, verifies what was said.

## v10 — one-click player-confirmed voice answer (supersedes v9 confirmation policy)

After a completed, nonempty valid speech recognition result that differs from the definition, the review now has one **«Ошибка распознавания · мой ответ верный»** button instead of «Исправить распознанный текст вручную» and the narrower suggestion-confirmation button. Pressing it immediately marks that repetition correct on the player's explicit attestation, even if the recognizer's errors are too extensive for the conservative word-alignment suggestions. No words are invented, inserted or automatically approved. Original transcript, recording replay (neural modes), visible-practice alignment suggestions, retry without penalty and the explicit actual-mistake penalty are retained. The answer field remains editable and typed-only answers are still graded exactly.

At hidden recall, the same self-attestation works without showing the definition or correction hints, including after self-confirmed completion. Feedback explicitly says that the answer was credited on the player's confirmation rather than the recognized text. A valid finished nonempty voice result is required; incomplete/interim, cancelled, failed, empty, punctuation-only, nonsense/no-speech and clearly corrupt recognition cannot be self-confirmed. Repeated clicks cannot count twice; the original once-only XP award remains enforced. Model behavior/inference, assets, soundtrack and sound effects are unchanged.

Run node test.cjs voice-review with the running static entry for one-click review tests of the original near-miss and ambiguous rank-matrix speech, explicit attestation vs no auto acceptance, retry and actual mistakes, typed exact checking, hidden recall, no empty/failed/interim/no-speech override, and duplicate XP protection.

## v11 — Пепельный архив
Подойди к карте у Навигатора на I этаже (центральный зал), нажми E, выбери «Отправиться в архив», затем «Войти». Три отдельные комнаты — вестибюль, запретная библиотека и сердце архива — с растущим количеством теней. Цель: очистить каждый зал, пройти к открытой золотой двери справа. В финале вернись к Навигатору. Лучший счёт и число завершённых экспедиций сохраняются; термины/XP и координаты хаба не меняются.
- WASD или стрелки — движение; мышь — прицел; ЛКМ / пробел — удар катаной; Shift — рывок; Esc — пауза; R / пробел после гибели — повтор текущего зала. Монстры дают телеграф перед броском, броня стража выдерживает два удара. Удар направленный, за стеной не проходит; очки за серию.
- Сенсорный запасной вариант внутри уровня: виртуальный джойстик, кнопки удара, рывка и паузы. Управление в самом хабе осталось прежним; игра ориентирована на компьютер.
- Оригинальный бодрый электронный саундтрек Ash Archive (148 BPM) проигрывается только в активном боевом уровне и подчиняется существующей громкости и выключателю музыки. В паузе, после гибели, победы и при выходе в хаб он прекращается.
- Оригинальная рисованная геометрия тёмных помещений отрисовывается на canvas с кэшированием статических слоёв; новые оверлей и сцена не меняют хаб, обучение, голос и импорт.
- Сборка: `node build.cjs`. Для сайта добавлены `echo/audio/ash-archive.mp3` и `echo/audio/sfx/archive-{dash,hit,slash}.ogg`; `index.html` содержит всё новое JS/CSS. ECHO.html содержит аудио и изображения внутри.

## v12 — переработанный Пепельный архив
Заменяет планировки и боевую модель v11 (больше нет трёх прямоугольных залов).
- Навигатор → E у карты → I «Запретная библиотека». После первого уровня в карте открывается II «Подземное святилище» (можно начать отдельно позже). Два разных взаимосвязанных лабиринта 1600×1000, 11/13 монстров, узкие проходы, деревянные читальни и каменные ритуальные комнаты; карта, камера и миникарта. Когда остались две тени, их позиции всегда показаны на миникарте. Очисти зал и подойди к золотому знаку выхода.
- 17 новых оригинальных рисованных спрайтов (12 предметов обстановки и 5 персонажей/монстров), фактурные каменные/деревянные полы, мебель, ковры, обломки, свечи, тени и свет. Без неона.
- Катана: 85 мс замах, 120 мс визуальный удар, 600 мс полный цикл восстановления. За один удар поражаются только реально находящиеся в дуге до двух целей; дальность 82 ед., угол около 98°, стены блокируют удар. В замахе/ударе скорость 36%, в восстановлении 74%; ранний рывок запрещён. Удержание кнопки не повторяет удар. Индикаторы катаны и рывка. Рывок 1,35 с КД.
- Тени патрулируют, замечают героиню, слышат бой, преследуют через проходы и стараются обходить с разных сторон. Быстрые гончие, тени, тяжёлые двухударные стражи и дальние колдуны с магическими снарядами, видимые предупреждения и окна для контратаки. Два попадания до гибели. R или пробел после гибели — быстрый повтор уровня; R также перезапускает текущий уровень. Esc — пауза, можно уменьшить тряску камеры.
- Новый оригинальный саундтрек Black Relay — 140 BPM, 109,74 сек. Он заменяет трек Ash Archive только в боевом уровне. Музыка хаба прежняя, настройки звука сохранены; учебный прогресс не сбрасывается.
- Проверки включают фактическую игру браузерными WASD/мышью с исходного спауна хаба до победы (без записи координат/HP/врагов), отдельные детерминированные проверки коллизий и прогресса, Retina 2x, мобильное управление внутри уровня. Сама навигация хаба прежняя и рассчитана на клавиатуру.
- Статический сайт: собрать `node build.cjs`; добавить все `echo/art/action_*.webp`, `echo/audio/black-relay.mp3`, обновить `index.html`. В v12 удалены неиспользуемые `echo/audio/ash-archive.mp3` и `tools/compose_ash_archive.py`. Standalone ECHO.html содержит всё локальное. Голосовые/учебные модули прежние.

## Рабочие ветки

- `main` — стабильная версия; переносим сюда только после проверки.
- `develop` — единственная рабочая ветка и источник GitHub Pages (корень), сайт автоматически обновляется после push: https://jusiran.github.io/ECHO/.
- Теги `v1`, `v2`, … сохраняют каждую версию; новые feature-ветки не создаём.
