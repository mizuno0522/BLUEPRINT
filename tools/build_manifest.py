#!/usr/bin/env python3
"""audio/manifest.json を作り直す。mp3 を追加・上書きしたら、push の前に必ず実行する。
アプリと説明書は、このファイルにある音声だけを再生し、URL に ?v=<中身のハッシュ> を付けて読み込む。
そのため、同じファイル名で上書きしても、ブラウザや GitHub Pages の古いキャッシュが使われない。"""
import hashlib, json, pathlib
root = pathlib.Path(__file__).resolve().parent.parent / 'audio'
m = {p.stem: hashlib.sha256(p.read_bytes()).hexdigest()[:8] for p in sorted(root.glob('*.mp3'))}
(root / 'manifest.json').write_text(json.dumps({'note': 'tools/build_manifest.py で自動生成。手で編集しない。', 'files': m}, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
print(len(m), 'files')
