# Science Map — скрипт таблицы (progress backend)

`Code.gs` — Google Apps Script, привязанный к Google-таблице на школьном аккаунте. Таблица — рабочее место учителя. Таблиц две, у каждой группы своя, и у каждой свой скрипт со своим адресом (см. «Две таблицы»); **файл скрипта у обеих один и тот же**. Версия 2 (17 декабря 2026) добавила личные ссылки учеников, журнал `Checks` и таблицу `Completed`; 20 декабря — слой класса на карте; 21 декабря — вторую карту (11–14) в том же файле. Запросы версии 1 (имя + код: тренажёры, старые карты) работают как раньше.

## Две таблицы

| Группа | Что в таблице | Скрипт | Кто с ним говорит |
| --- | --- | --- | --- |
| 11–14 (Symbiosis) | с ноября 2026: `Students`, `Events`, `State`; после замены скрипта — всё, что описано ниже, для карты 11–14 | версия 1, пока Оксана не вставит этот файл и не выпустит New version (адрес прежний); в этом файле карта 11–14 есть с редакции `2026-12-21b` | карта 11–14 (`PROGRESS_URL` в `tools/goals-map/build.py`), STEM-карта; тренажёры — по умолчанию (адрес вписан в страницу, `PROGRESS_URL`) |
| 15–18 | всё, что описано ниже, для карты 15–18 | версия 2, с 21 декабря 2026 (редакция `2026-12-21`; новую можно поставить, но не обязательно: для 15–18 в ней ничего не меняется) | карта 15–18 (`PROGRESS_URL` в `tools/goals-map-15-18/build.py`); тренажёры — для учеников, вошедших на этой карте |

Тренажёры общие для обеих карт. Куда отправить результат, решает запись ученика на устройстве, `meridian-kid` в localStorage: `{name, code, api}`. Поле `api` — адрес скрипта той таблицы, где ведутся записи этого ученика; его пишет карта, на которой ученик вошёл по личной ссылке. Тренажёр шлёт результат по `api`, а если поля нет или в нём не адрес веб-приложения Google Apps Script (`https://script.google.com/macros/s/<id>/exec`) — по адресу, вписанному в страницу. Проверяет это `tools/progress/test_pages.py` на каждой странице сайта, у которой есть `awardTrainer()`.

Новый тренажёр, собранный из частей существующего (см. хэндофф по публикации), получает это поведение вместе с блоком `progress hooks`. Ссылки на сами таблицы в репозиторий не кладутся: он публичный.

**Один файл на обе таблицы.** Какой карте служит таблица, скрипт узнаёт по колонке Group листа `Students`: `15-18` или `11-14`. Листы `Completed` и `Tasks` он заводит только для той карты, чьи ученики в таблице есть; на вопрос о чужой карте отвечает пустым списком и листов не создаёт. Запрос без карты относится к карте этой таблицы. Ключ ученика действует только на его карте: коды целей у карт совпадают (`U1.K1` есть на обеих), и ключ 11–14, предъявленный карте 15–18, получает отказ. Обе группы в одной таблице тоже возможны: у каждой карты тогда свои листы.

## Листы

| Лист | Что в нём | Кто пишет |
| --- | --- | --- |
| `Students` | Name, Code, Key, Group, Link | Name и Group — учитель; остальное — пункт меню |
| `Checks` | Журнал: строка — одно задание одного ученика на одной цели | тренажёры, ученик с карты, учитель руками |
| `Completed 15–18` или `Completed 11–14` | По образцу mastery sheet: цели вниз, ученики вправо, в ячейке — что выполнено и когда | собирается из `Checks` сама; учитель пишет только в колонку `Taught?` |
| `Tasks 15–18` или `Tasks 11–14` | Копия списка заданий карты | скрипт |
| `Events`, `State`, `Quiz log`, `Quiz stats` | Как в версии 1: ачивки и попытки квизов. В `Quiz log` строка на каждую попытку; ошибочные вопросы пишутся как `Q3, Q4, Q6` | скрипт |

Значки в `Completed`: `✓` выполнено (тренажёр или ученик), `✓✓` проверено учителем, `○` назначено, `↻` переделать. Колонка «Mastery row» — номер строки этой цели в mastery sheet школы, «Done by» — у скольких учеников по цели есть выполненное, «Taught?» — слово учителя, «On the map» — что карта показывает классу по этой цели.

## Где класс: пройдено / сейчас / впереди

Карта показывает всем посетителям, что класс прошёл и над чем работает сейчас (подложка под пройденными целями, маяк на текущих, кнопка Now). Решается это здесь, по каждой цели:

| Условие | Что на карте |
| --- | --- |
| Задание по цели выполнено (`done` или `checked`) не меньше чем у половины группы | covered — пройдено |
| Задание кому-то назначено (`planned`, `redo`) или выполнено меньше чем у половины | now — сейчас |
| Ничего | впереди: цель выглядит как всегда |

«Группа» — ученики, у которых в Group стоит карта этой таблицы (`15-18` или `11-14`); половина округляется вверх (2 из 3, 2 из 4, 3 из 5).

**Колонка `Taught?` в листе `Completed 15–18` сильнее подсчёта.** Это единственная колонка этого листа, в которую пишет учитель:

| Слово | Что значит |
| --- | --- |
| `yes` | класс цель прошёл |
| `now` | класс над ней работает |
| `no` | оставить «впереди», что бы ни показывал подсчёт (например, один ученик ушёл вперёд) |
| пусто | решает подсчёт |

Понимаются также `да`, `сейчас`, `нет`, `+`, `✓`, отмеченный флажок. Слово, которого скрипт не знает, ничего не меняет. Результат сразу виден в соседней колонке `On the map`.

Всё, что класс прошёл до появления этой таблицы, скрипт знать не может: там нет строк в `Checks`. Это отмечается один раз: выделить в `Taught?` ячейки пройденных целей и вписать `yes` (можно вставить сразу в несколько ячеек).

Как скрипт бережёт эту колонку: пока в листе те же цели в том же порядке, он пишет слева и справа от неё и саму колонку не трогает — слово, которое учитель набирает в ту секунду, когда ученик что-то сдаёт, потеряться не может. Если лист отсортировали или список целей изменился, таблица пишется целиком, а слова возвращаются на свои цели по коду. Колонку нельзя переименовывать и переносить.

Наружу уходит только это: `{covered: [коды целей], now: [коды целей]}`. Имён, чисел и размера группы в ответе нет. Ответ держится в кэше 10 минут и заменяется при каждой пересборке `Completed`; правка в листе `Students` (например, Group) дойдёт до карты в течение этих 10 минут или сразу после пункта меню Rebuild.

Если вы вписали в `Students` себя, чтобы проверить ссылку, — после проверки сотрите у себя Group: иначе вы считаетесь учеником группы и в «Done by», и в подсчёте для карты.

## Individual tracks: interest trail and modules (edition `2026-12-29a`)

For the 15–18 map only (`tracks` in `CFG`, set in `tools/goals-map-15-18/build.py`). The map shows none of it until the sheet's script is this edition or a later one: the page looks for `track` in the script's answer to a personal link, and an earlier script does not send it.

What a student gets under their personal link:

- **Interest trail.** If the student switches recording on, the map notes which cards they open and which materials they open from a card. The stations they came back to become a trail of their own, first in the Trails list (“🧭 My interest trail”) and drawn in its own colour.
- **Modules.** On any card the student can put the station into a module they name: up to 5 modules, up to 12 stations in each, names up to 40 characters. A module is also a trail the student can walk. Modules need no recording: a module is the student's own statement.

**Consent.** The map asks once (“Start my trail” / “Not now”) and notes nothing before the answer. The answer is kept in `State` (columns `track` and `track:seen`), so it follows the student to another device and the teacher can see who chose what. Under their name the student can pause the recording, start it again, and erase what was recorded. `Events` keeps a line for each switch (type `track`, for example `15-18:off:erased 4`).

| Tab | What it holds | Who writes |
| --- | --- | --- |
| `Visits` | One row per student and station: Opens, Days, Materials, Materials opened (name, kind, how many times), First, Last | the script, only while that student's recording is on |
| `Modules` | One row per student and module: the stations by code and by name, Updated | the script, when the student changes a module |
| `Tracks 15–18` | One row per student: Trail recording (`on (since …)`, `paused`, `off (said “not now”)`, `not answered yet`), Last visit, Interest trail (the first seven), Materials opened most (the first eight), Modules | the script, from the two tabs above |
| `Interest 15–18` | One row per station that anyone opened or put into a module, one column per student, sorted by `In modules of`, then by `Returned to by`: the table for forming module groups | the script, from the two tabs above |

**How a trail is ranked.** A station is on the trail when it was opened on two or more days, or a material was opened from it, or it was opened twice. The order is: more days, then more materials, then more opens, then the more recent. The page draws the student's trail by the same rule (`interestSteps` in `app.js`, `rankVisits_` here); a trail needs at least two such stations.

**What counts.** A card counts once in ten minutes and a material once in two minutes. Cards that open while a student walks their own trail or module do not count. Time spent, search and movement over the map are not recorded.

The two summary tabs are written anew when a student changes a module or the recording switch, at most every ten minutes while students browse, and from the menu **Science Map → Rebuild interest tables**. Do not edit them by hand.

```
GET ?key=K&map=15-18                                  → … and track:{on, seen, since}, visits:[…], modules:[…]
GET ?key=K&map=15-18&action=track&on=1|0[&erase=1]    switch recording on, pause it, erase what is recorded
GET ?key=K&map=15-18&action=seen&ev=U3.K1~o;U3.K1~m~trainer~Build the Protein
                                                      cards opened (o) and materials opened (m); refused with error "off" unless recording is on
GET ?key=K&map=15-18&action=modules&mods=Name~U3.K1,U6.S1;Other~U3.K3
                                                      all of the student's modules; replaces the list
```

The names of the stations in these tabs come from the catalogue of the map (`tasks-15-18.json`: `goals`, and `others` for the student stations and the Nobel Prizes). A node the catalogue does not list is refused, and so are a sixth module, a thirteenth station in a module, and an empty or repeated module name. Text that comes from a student loses control characters, the signs `; ~ |`, and a leading `= + - @`.

**Privacy.** `Visits`, `Modules`, `Tracks` and `Interest` hold names next to what each student opened and chose. They exist only in the teacher's sheet: nothing of them is in the repository or on the site, every request is made under the student's own key, and no student can read another's record. The public answer to `action=class` is unchanged (goal codes only).

**Checks.** Section 12 of `test_backend.js`, section C of `tools/goals-map-15-18/test_map.py`, and one check in `tools/goals-map/test_map.py` that the 11–14 map asks nothing, offers nothing and notes nothing. On 29 and 30 December 2026 nine deliberate faults in the script and seven in the page each made these suites fail. This edition has not yet run in a real sheet.

## Обновить скрипт (учителю, один раз на версию)

1. Открыть таблицу группы → **Extensions → Apps Script** (под тем аккаунтом, под которым скрипт развёрнут).
2. Выделить весь текст в `Code.gs`, удалить, вставить текст из этого файла, сохранить.
3. **Deploy → Manage deployments → карандаш → Version: New version → Deploy.** Адрес остаётся прежним. (Не New deployment: тот выдаёт новый адрес, а карты и тренажёры знают прежний.) Если Google попросит разрешения для скрипта — работать с этой таблицей и обращаться к внешнему адресу (список заданий, опубликованный вместе с картой), — разрешить.
4. Вернуться в таблицу и перезагрузить её. Появится меню **Science Map**.

Какая редакция стоит, видно снаружи: `<адрес скрипта>?mode=ping` отвечает `{"ok":true,"v":2,"rev":"…"}`.

Дальше в таблице (одинаково для обеих групп; ниже — на примере 11–14):

1. **Science Map → Make personal links.** В `Students` появятся колонки Key, Group, Link; скрипт скажет, что группы ещё нет.
2. В колонке **Group** поставить ученикам карты `11-14` (в таблице 15–18 — `15-18`); можно выбрать из списка в ячейке. Себя для проверки тоже можно вписать.
3. **Science Map → Make personal links** ещё раз. В колонке Link появятся личные ссылки, в таблице — листы `Completed 11–14` и `Tasks 11–14`, у каждого ученика группы своя колонка в `Completed`. Каждую ссылку отдать своему ученику лично: она работает как пароль. Новая получается, если стереть Key и запустить пункт ещё раз.
4. **Science Map → Rebuild “Completed” table.** Тренажёры, которые ученики прошли раньше (они записаны в `State`), лягут на цели карты со своими датами.
5. В `Completed 11–14`, в колонке **Taught?**, вписать `yes` у целей, которые класс уже прошёл, и `now` у тех, над которыми работает сейчас (подробнее — раздел «Где класс»).

Проверка: открыть свою ссылку, пройти любой тренажёр карты на полный балл — в `Checks` появится строка, в `Completed` заполнится ячейка. Потом стереть у себя Group и нажать Rebuild.

До того как в таблице появятся ключи и отметки, доступ к ней должен быть ограничен (Share → Restricted, плюс те учителя, кому она нужна): по ссылке из колонки Link любой входит от имени ученика.

### Таблица читает написанное скриптом так же, как набранное руками

Две ловушки, найденные 21 декабря 2026 при первом запуске в настоящей таблице. Обе закрыты в скрипте и в проверках.

- **`11-14` для таблицы — дата, 14 ноября** (в таблице с американскими настройками; `15-18` датой не становится). Поэтому Make personal links делает колонку Group текстовой до того, как в неё что-то впишут, и даёт в ячейке список из двух групп; группу, набранную раньше и уже ставшую датой, скрипт читает обратно из даты и переписывает текстом. Колонка Map листа `Checks` тоже текстовая; строку, где карта всё же стала датой, скрипт понимает.
- **Список ошибочных вопросов `3, 4, 6` таблица показала как дату `3, 4, 2006`.** Теперь пишется `Q3, Q4, Q6`.

Подмена таблицы для проверок (`gas_mock.js`) ведёт себя так же: текст, похожий на дату, становится датой, если ячейка не текстовая, и каждая такая замена текста, написанного скриптом, записывается. Одна проверка смотрит по всем прогонам, что таких замен нет.


## Записать проверку руками

В `Checks` достаточно трёх ячеек: **Student**, **Goal** (например `U3.K1`), **Status**. Остальное заполнится само.

- Task пустой — это стандартная проверка цели (её строка Evidence).
- Task вписан — это задание лично этому ученику; он увидит его на узле первым, как «Your check». Link — где лежит задание.
- Status: `planned` (назначено), `done` (выполнено), `checked` (проверено), `redo` (переделать). Пустой Status станет `planned`.
- Score (0–10) и Note ученик видит на своём узле. Не хотите показывать — не заполняйте.
- Ученик сам может отметить только то, что сдаётся: задания-файлы карты и ваши личные задания вида artefact, problems, case, project. Test, oral и practical записываете вы. После `checked` ученик строку изменить не может.

## Меню Science Map

| Пункт | Что делает |
| --- | --- |
| Make personal links | Колонки Key, Group, Link; ключи, ссылки и недостающие коды для учеников, у которых Group — `15-18` или `11-14`; сразу пересобирает `Completed`, чтобы у каждого появилась колонка |
| Rebuild “Completed” table | Пересобирает таблицу, дозаполняет строки `Checks`, переносит тренажёры, пройденные раньше (из `State`), с датой, когда они были пройдены |
| Refresh task list | Перечитывает список заданий карты и говорит, откуда он взят |

## API

Web app: Execute as Me, Access: Anyone. Везде работает `&callback=` (JSONP). Каждый ответ версии 2 несёт `v: 2` — по нему карта отличает новую версию от старой.

```
GET ?mode=ping                                    → {ok, v, rev}
GET ?key=K&map=15-18                              → {ok, name, code, group, map, keys, checks}   (map — 15-18 или 11-14; ключ действует на своей карте)
GET ?key=K&map=15-18&action=done&goal=U6.A2&task=a:…[&link=https://…]
GET ?key=K&map=15-18&action=undo&goal=…&task=…
GET ?name=…&code=…                                → {ok, name, keys}        (тренажёры, как раньше)
GET ?name=…&code=…&action=mark&type=trainer&id=copycode
GET ?action=class&map=15-18                       → {ok, covered:[…], now:[…]}    (только коды целей)
```

Откуда скрипт знает, на каких целях висит тренажёр: читает каталог карты, `tasks-15-18.json` или `tasks-11-14.json` (сначала с GitHub, потом с сайта), держит 10 минут в кэше и хранит копию в листе `Tasks …` на случай, когда сеть недоступна. Каталог собирается вместе с картой: `tools/goals-map-15-18/build.py` и `tools/goals-map/build.py`.

Группа ученика решает, на какую карту ложатся его тренажёры: тренажёр, который висит на обеих картах (Read the Tree, Build a Tree, Meet the Molecule), записывается на цели карты ученика.

## Проверки без Google

```
node tools/progress/test_backend.js          # логика скрипта
python3 tools/progress/test_pages.py         # куда каждая страница сайта шлёт результат ученика
python3 tools/goals-map-15-18/test_map.py    # карта 15–18 против этого же скрипта
python3 tools/goals-map/test_map.py          # карта 11–14 против него же; обе карты на одном устройстве
```

`gas_mock.js` подменяет сервисы Google (таблица в памяти с текстовым форматом ячеек и чтением дат, кэш, UrlFetchApp), `mock_server.js` выставляет скрипт на локальный адрес для браузерного теста (вторым аргументом `11-14` — как таблица группы 11–14). Число заданий тесты берут из каталогов: новый тренажёр на карте их не ломает. В настоящей таблице скрипт проверен 21 декабря 2026 в таблице группы 15–18: меню, ссылки, вход, квизы, зачёт за тренажёр.

## Приватность

- Ключ — 12 знаков, первый всегда буква. Оценки, комментарии и ссылки ученика скрипт отдаёт только по ключу.
- Имя + четырёхзначный код по-прежнему пускают тренажёры (запись ачивки и попыток квиза) и читают список ачивок. К `Checks` по коду доступа нет.
- Всё, что приходит от ученика, проверяется: код цели и id задания по шаблону, ссылка обязана начинаться с `http`. Текст, начинающийся с `=`, в таблицу не попадает.
- Вопрос «где класс» открыт всем, поэтому в ответе на него только коды целей.
- В репозитории и на сайте имён учеников нет. Имена в тестах выдуманы.
