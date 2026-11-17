#!/usr/bin/env python3
# -*- coding: utf-8 -*-
# apply.py — применяет патчи из буфера обмена с проверкой результата.

import os
import sys
import shutil
from datetime import datetime
from pathlib import Path

try:
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8', errors='replace')
        sys.stderr.reconfigure(encoding='utf-8', errors='replace')
except Exception:
    pass


def normalize(text):
    return text.replace('\r\n', '\n').replace('\r', '\n')


def read_file_normalized(path):
    with open(path, 'r', encoding='utf-8', newline='') as f:
        return normalize(f.read())


def write_file_lf(path, content):
    path.parent.mkdir(parents=True, exist_ok=True)
    with open(path, 'w', encoding='utf-8', newline='\n') as f:
        f.write(content)


def read_clipboard():
    try:
        import tkinter
    except ImportError:
        print('[ !! ] tkinter не найден.')
        print('[ ?? ] Установи полную версию Python с python.org')
        sys.exit(2)
    try:
        root = tkinter.Tk()
        root.withdraw()
        text = root.clipboard_get()
        root.destroy()
    except Exception as e:
        print(f'[ !! ] Не удалось прочитать буфер обмена: {e}')
        sys.exit(2)
    if not text:
        print('[ !! ] Буфер обмена пуст.')
        sys.exit(2)
    return normalize(text)


def check_project_root():
    if not Path('index.html').is_file():
        print('[ !! ] index.html не найден в текущей папке.')
        print('[ ?? ] Запусти apply.bat из корня проекта.')
        sys.exit(2)


def parse_blocks(text):
    lines = text.split('\n')
    blocks = []
    i = 0
    while i < len(lines):
        line = lines[i].strip()

        if line.startswith('===FILE:'):
            path = line[len('===FILE:'):].rstrip('=').strip()
            content = []
            i += 1
            closed = False
            while i < len(lines):
                if lines[i].strip() == '===ENDFILE===':
                    closed = True
                    break
                content.append(lines[i])
                i += 1
            if not closed:
                raise ValueError(f'Не найден ===ENDFILE=== для "{path}"')
            blocks.append({
                'type': 'FILE',
                'path': path,
                'content': '\n'.join(content),
            })
            i += 1

        elif line.startswith('===PATCH:'):
            path = line[len('===PATCH:'):].rstrip('=').strip()
            i += 1
            if i >= len(lines) or lines[i].strip() != 'FIND:':
                raise ValueError(f'Ожидалось FIND: после PATCH "{path}"')
            i += 1
            find_lines = []
            closed_find = False
            while i < len(lines):
                if lines[i].strip() == '===':
                    closed_find = True
                    break
                find_lines.append(lines[i])
                i += 1
            if not closed_find:
                raise ValueError(f'Не найден закрывающий === для FIND в "{path}"')
            i += 1
            if i >= len(lines) or lines[i].strip() != 'REPLACE:':
                raise ValueError(f'Ожидалось REPLACE: после FIND в "{path}"')
            i += 1
            replace_lines = []
            closed_rep = False
            while i < len(lines):
                if lines[i].strip() == '===ENDPATCH===':
                    closed_rep = True
                    break
                replace_lines.append(lines[i])
                i += 1
            if not closed_rep:
                raise ValueError(f'Не найден ===ENDPATCH=== для "{path}"')
            blocks.append({
                'type': 'PATCH',
                'path': path,
                'find': '\n'.join(find_lines),
                'replace': '\n'.join(replace_lines),
            })
            i += 1

        else:
            i += 1

    return blocks


def safe_path(root, rel):
    rel = rel.replace('\\', '/').strip()
    if not rel:
        raise ValueError('Пустой путь')
    if os.path.isabs(rel):
        raise ValueError(f'Абсолютный путь запрещён: {rel}')
    p = (root / rel).resolve()
    try:
        p.relative_to(root.resolve())
    except ValueError:
        raise ValueError(f'Путь вне проекта: {rel}')
    return p


def show_preview(blocks):
    print()
    print('=' * 60)
    print(' ПРЕДПРОСМОТР')
    print('=' * 60)
    if not blocks:
        print('[ ?? ] В буфере нет блоков FILE или PATCH.')
        return False
    for idx, b in enumerate(blocks, 1):
        if b['type'] == 'FILE':
            size = len(b['content'].encode('utf-8'))
            print(f'[ ?? ] #{idx} FILE   {b["path"]}  ({size} байт)')
        else:
            fs = len(b['find'].encode('utf-8'))
            rs = len(b['replace'].encode('utf-8'))
            print(f'[ ?? ] #{idx} PATCH  {b["path"]}  (find {fs}b -> replace {rs}b)')
    print('=' * 60)
    return True


def dry_run(blocks, root):
    state = {}
    errors = []

    for idx, b in enumerate(blocks, 1):
        try:
            p = safe_path(root, b['path'])
        except ValueError as e:
            errors.append(f'#{idx} {b["path"]} — {e}')
            continue

        rel = str(p.relative_to(root.resolve())).replace('\\', '/')

        if b['type'] == 'FILE':
            content = b['content']
            if not content.endswith('\n'):
                content += '\n'
            state[rel] = content
            continue

        if rel in state:
            src = state[rel]
        elif p.is_file():
            try:
                src = read_file_normalized(p)
            except Exception as e:
                errors.append(f'#{idx} PATCH {b["path"]} — ошибка чтения: {e}')
                continue
        else:
            errors.append(f'#{idx} PATCH {b["path"]} — файл не найден')
            continue

        cnt = src.count(b['find'])
        if cnt == 0:
            first_line = b['find'].split('\n')[0].strip()
            if first_line:
                where = src.find(first_line)
                if where >= 0:
                    line_no = src[:where].count('\n') + 1
                    errors.append(
                        f'#{idx} PATCH {b["path"]} — FIND не найден целиком, '
                        f'но его первая строка встречается на строке {line_no}. '
                        f'Вероятно, соседние строки изменились.'
                    )
                else:
                    errors.append(
                        f'#{idx} PATCH {b["path"]} — FIND не найден '
                        f'(даже первая строка отсутствует)'
                    )
            else:
                errors.append(f'#{idx} PATCH {b["path"]} — FIND не найден')
            continue
        if cnt > 1:
            errors.append(f'#{idx} PATCH {b["path"]} — FIND встречается {cnt} раз, нужно 1')
            continue

        state[rel] = src.replace(b['find'], b['replace'], 1)

    return state, errors


def make_backup(root, rel_paths):
    ts = datetime.now().strftime('%Y-%m-%d_%H-%M-%S')
    backup_root = root / '.backup' / ts
    backed = []
    for rel in rel_paths:
        src = root / rel
        if not src.is_file():
            continue
        dst = backup_root / rel
        try:
            dst.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(src, dst)
            backed.append(rel)
        except Exception as e:
            print(f'[ !! ] Не удалось сохранить копию {rel}: {e}')
    return backup_root, backed


def apply_state(state, root):
    ok = 0
    err = 0
    for rel, content in state.items():
        p = root / rel
        try:
            write_file_lf(p, content)
            print(f'[ OK ] записан {rel}')
            ok += 1
        except Exception as e:
            print(f'[ !! ] {rel} — ошибка записи: {e}')
            err += 1
    return ok, err


def verify_blocks(blocks, root):
    ok = 0
    err = 0
    for idx, b in enumerate(blocks, 1):
        try:
            p = safe_path(root, b['path'])
        except ValueError:
            err += 1
            continue
        if not p.is_file():
            print(f'[ ERR ] #{idx} {b["path"]} — файл отсутствует после записи')
            err += 1
            continue
        try:
            actual = read_file_normalized(p)
        except Exception as e:
            print(f'[ ERR ] #{idx} {b["path"]} — не читается ({e})')
            err += 1
            continue

        if b['type'] == 'FILE':
            expected = b['content']
            if not expected.endswith('\n'):
                expected += '\n'
            if actual.rstrip('\n') == expected.rstrip('\n'):
                ok += 1
            else:
                print(f'[ ERR ] #{idx} FILE   {b["path"]} — содержимое не совпадает')
                err += 1
        else:
            if b['replace'] in actual:
                ok += 1
            else:
                print(f'[ ERR ] #{idx} PATCH  {b["path"]} — REPLACE отсутствует в файле')
                err += 1
    return ok, err


def main():
    print()
    print('=' * 60)
    print(' auto-apply: применяю патчи из буфера обмена')
    print('=' * 60)

    check_project_root()
    root = Path('.').resolve()
    print(f'[ OK ] Проект: {root}')

    text = read_clipboard()
    print(f'[ OK ] Из буфера получено {len(text)} символов.')

    try:
        blocks = parse_blocks(text)
    except ValueError as e:
        print(f'[ !! ] Ошибка разбора: {e}')
        sys.exit(2)

    if not show_preview(blocks):
        sys.exit(1)

    state, errors = dry_run(blocks, root)
    if errors:
        print()
        print('=' * 60)
        print(' ОШИБКИ (патчи не применены)')
        print('=' * 60)
        for e in errors:
            print(f'[ !! ] {e}')
        print('=' * 60)
        sys.exit(1)

    print()
    print(f'[ OK ] Проверка пройдена. Затронуто файлов: {len(state)}')
    print('[ ?? ] Файлы, которые будут записаны/изменены:')
    for rel in sorted(state.keys()):
        print(f'        · {rel}')

    try:
        ans = input('\nПрименить? [Enter/Y — да, N — отмена]: ').strip().lower()
    except EOFError:
        ans = 'n'

    if ans not in ('', 'y', 'yes', 'д', 'да'):
        print('[ ?? ] Отменено пользователем.')
        sys.exit(0)

    backup_root, backed = make_backup(root, list(state.keys()))
    if backed:
        print(f'[ OK ] Резервная копия: .backup/{backup_root.name}/  ({len(backed)} файл(ов))')
    else:
        print('[ ?? ] Резервная копия не создана (новые файлы).')

    print()
    print('=' * 60)
    print(' ПРИМЕНЕНИЕ')
    print('=' * 60)

    ok, err = apply_state(state, root)

    print()
    print('=' * 60)
    print(' ПРОВЕРКА РЕЗУЛЬТАТА')
    print('=' * 60)
    vok, verr = verify_blocks(blocks, root)

    print('=' * 60)
    print(f' ИТОГ: записано {ok}, ошибок записи {err}; '
          f'проверка: OK {vok}, ERR {verr}')
    print('=' * 60)
    sys.exit(0 if err == 0 and verr == 0 else 1)


if __name__ == '__main__':
    try:
        main()
    except KeyboardInterrupt:
        print()
        print('[ ?? ] Прервано пользователем.')
        sys.exit(130)
    except Exception as e:
        print()
        print(f'[ !! ] Непредвиденная ошибка: {e}')
        sys.exit(2)