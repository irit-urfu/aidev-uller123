# Прогоны методики 0.6.0

В командах ниже `<рабочая-папка>` означает папку задачи, созданную `run.py start`. Отчёт, карта влияния, документ синхронизации, манифест и результаты открытого режима сохранены рядом с этим файлом.

| Команда | Код выхода | Фактический результат |
|---|---:|---|
| `python method/checks/scan_secrets.py . --history` | 1 | Шаблоны отметили совпадения в исходных материалах и истории. Классификация не завершена. |
| `python method/checks/run.py start <рабочая-папка>` | 0 | Создан каркас задачи. |
| `python method/checks/run.py holes <рабочая-папка>` | 0 | В начальном пустом реестре ещё не было карточек. |
| `python -X utf8 method/checks/run.py next <рабочая-папка> --stage init --repo . --base origin/main` | 1 → 0 | При открытом режиме скрипт потребовал remote. Записан фактический URL репозитория проекта, его пробное клонирование прошло. |
| `python method/checks/run.py next <рабочая-папка> --stage after-a --repo . --base origin/main` | 1 | При чтении русскоязычного diff в Windows возникла ошибка декодирования. |
| `python -X utf8 method/checks/run.py next <рабочая-папка> --stage after-a --repo . --base origin/main` | 0 | Постановка, окружение и согласование проверены. |
| `python -X utf8 method/checks/test_runner.py --repo . --base 188fd69 --tests <рабочая-папка>/tests --command "node acceptance_tests/favorites-preview.mjs" --out <рабочая-папка>/evidence.json` | 1 | Ожидаемое падение при отсутствии «Остановок». Стенд Vite на 127.0.0.1:4192 отдавал исходную версию. В опубликованном выводе локальный путь заменён относительным. |
| `python -X utf8 method/scripts/check_test_tree.py check lab/lab12/tests lab/lab12/test-manifest.json` | 0 | Итоговое дерево приёмочных тестов совпало с манифестом. |
| `python -X utf8 method/checks/run.py next <рабочая-папка> --stage after-e --repo . --base origin/main` | 1 | `invisible` отклонила терминологию задания в коммите и документах, хотя выбран открытый режим. Остальные проверки этого прогона зелёные. |
| `python -X utf8 method/checks/run.py merge-gate <рабочая-папка> --repo . --base origin/main` | 1 | Сработала `invisible`. `worktree` также отметил три тестовых коммита и коммит реализации, для которых не выполнен отдельный переход оркестратора. |

Пропуски через `--skip-check` не применялись. Полные ворота остаются красными. Ветку можно просмотреть и проверить в черновике PR.
