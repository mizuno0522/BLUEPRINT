# 読み上げ音声の生成（引き継ぎ）

「届けたい体験ノート」の読み上げを、Irodori TTS で作った自然な音声ファイルに置き換えるための手順です。
アプリは `audio/` に音声があればそれを再生し、なければブラウザの読み上げ（Web Speech API）に自動で切り替わります。音声を全部そろえなくても動きます。

## 1. 読み上げる文

`audio/scripts.json` の `items` に、読み上げる文が 60 件あります。

```json
{ "id": "box_app", "text": "大事にされている。届けたい体験のボックスです。…", "file": "box_app.mp3" }
```

- `id`：音声の識別子。ファイル名は `<id>.mp3`。
- `text`：読み上げる文。**この文字列は変えないでください**（アプリは同じ文字列のときだけ音声を使います）。
- 内訳：PPV 1件、16ボックスの説明 16件、やってみるヒント 24件、対話クエスト 8件、関連記事の要点 6件、つなぎの言葉 5件。

`scripts.json` はアプリの中身から作っています。アプリの文章を変えたら、`index.html#scripts-json` をブラウザで開くと最新の一覧が表示されるので、それで `scripts.json` を更新してください。

## 2. Irodori TTS について（確認済みの範囲）

- 日本語専用のオープンソース音声合成。コード：https://github.com/Aratako/Irodori-TTS
- モデル例：https://huggingface.co/Aratako/Irodori-TTS-500M-v3 （約5億パラメータ、48kHz出力）
- ライセンス：コードとモデルは MIT（モデルカードに記載）。生成した音声は公開・商用で使えます。
- 守ること：実在の人の声を本人の同意なくまねない（参照音声に他人の声を使わない）。なりすましや誤情報に使わない。
- GPU 推奨。CPU でも動くが、短い文1つで1分前後かかるという報告があります。
- 漢字の読みが弱いことがあるので、生成後に聞いて確認してください。

使う前に、リポジトリとモデルカードで最新のライセンスと使い方を確認してください。

## 3. 生成のしかた

1. Irodori TTS の README に沿ってセットアップする。
2. 声を1つ決め、60件すべてを同じ声で作る。
   - 落ち着いた、やさしい、通勤中に聞きやすい声。
   - 参照音声を使う場合は、自分の声か、利用が許可された声だけを使う。
3. `scripts.json` の各 `text` を合成して WAV を作る。
   - 読み間違えやすい語は、**合成に渡す文だけ**ひらがなにしてよい（`scripts.json` は変えない）。
     例：歓び→よろこび、出逢い→であい、想い→おもい、馳せ→はせ、飽くなき→あくなき、主査→しゅさ。
   - 絵文字で話し方を指定できる場合は、明るすぎない穏やかなトーンにする。
4. MP3 に変換し、音量をそろえる。

```bash
ffmpeg -y -i box_app.wav -af loudnorm=I=-16:TP=-1.5:LRA=11 -ac 1 -ar 44100 -b:a 96k audio/box_app.mp3
```

- 形式：MP3、モノラル、44.1kHz、96kbps 前後。
- 置き場所：`audio/<id>.mp3`（例 `audio/ppv.mp3`、`audio/hint_ack_0.mp3`）。
- 文の前後の無音は 0.2 秒以内に切る（アプリ側で文と文のあいだに間を入れます）。

## 4. available.json を作る

生成できたものだけを `audio/available.json` に書きます。アプリはこのファイルを見て、どの音声を使うか決めます。

```json
[
  { "id": "ppv", "text": "（scripts.json の text と同じ文字列）" },
  { "id": "box_app", "text": "…" }
]
```

`scripts.json` から作る例：

```bash
python3 - <<'EOF'
import json, os
items = json.load(open('audio/scripts.json'))['items']
ok = [{'id': x['id'], 'text': x['text']} for x in items if os.path.exists('audio/' + x['file'])]
json.dump(ok, open('audio/available.json', 'w'), ensure_ascii=False, indent=1)
print(len(ok), '/', len(items))
EOF
```

## 5. 確認して push する

1. ローカルで確認：リポジトリのフォルダで `python3 -m http.server 8000` を実行し、http://localhost:8000/ を開く。「聴く・観る・読む」タブの「通勤モードで聴く」や、ボックスの「読み上げ」で生成した声が流れるか確かめる。
2. commit して push する。

```bash
git add audio/
git commit -m "読み上げ音声を追加（Irodori TTS）"
git push origin main
```

GitHub Pages が有効なら、数分で https://mizuno0522.github.io/BLUEPRINT/ に反映されます。
