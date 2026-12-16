# 読み上げ音声の生成（引き継ぎ）

> **重要**：mp3 を追加・上書きしたら、push の前に必ず `python3 tools/build_manifest.py` を実行してください。アプリと説明書は `audio/manifest.json` に載っている音声を、中身のハッシュ付きの URL（`?v=...`）で再生します。上書きしたファイルもキャッシュに邪魔されずにすぐ反映されます。

「届けたい体験ノート」の読み上げを、Irodori TTS で作った自然な音声ファイルに置き換えるための手順です。

アプリは、読み上げる文章のハッシュから `audio/<hash>.mp3` を探して再生します。見つからないときは、ブラウザの読み上げ（Web Speech API）に切り替えます。あわせて、その文章を「音声ファイルがまだない文章」としてためておきます。ためた文章は、アプリの「聴く・観る・読む」タブから GitHub Issue で生成を依頼できます。音声を全部そろえなくても、アプリは動きます。

## 0. ファイル名のきまり（ハッシュ）

- ハッシュは、文章から次の手順で作ります。
  1. Unicode NFC に正規化する
  2. 前後の空白を取り除く
  3. UTF-8 にして SHA-256 を計算する
  4. 16進数（小文字）の先頭 12 文字を取る
- ファイル名は `audio/<ハッシュ>.mp3` です。
- 文章を1文字でも変えるとハッシュが変わり、新しい音声が必要になります。古いファイルは残っていても問題ありません。

```python
import hashlib, unicodedata
h = hashlib.sha256(unicodedata.normalize('NFC', text).strip().encode('utf-8')).hexdigest()[:12]
```

## 1. 読み上げる文章

生成する文章は、次の2か所から来ます。

- `audio/scripts.json` の `items`：決まった文章 98 件です（合計約5,600文字）。内訳は次のとおりです。
  - アプリ（index.html）88件：PPV 1、16ボックスの説明 16、やってみるヒント 24、対話クエスト 8、関連記事の要点 6、4つの段の説明 4、しくみの原則 10、ありがとうカードの言葉 53、風土改革の段階 1、問いかけ 3（今日のしたい・会議の終わりの1問・ふりかえり）、つなぎの言葉 6、サイコロの結果 1
  - 説明書（guide.html）10件：id が `guide_` で始まるナレーション
  - アプリも説明書も、同じハッシュの規則で `audio/<hash>.mp3` を探します。
- GitHub Issue「読み上げ音声の生成依頼」：アプリの中で音声ファイルが見つからなかった文章です。本文の JSON に `hash` と `text` が入っています。

```json
{ "id": "box_app", "hash": "8170abd4a0df", "file": "8170abd4a0df.mp3", "text": "大事にされている。届けたい体験のボックスです。…" }
```

`text` はそのまま合成し、ファイル名には `file`（＝ハッシュ）を使ってください。

`scripts.json` はアプリの中身から作っています。アプリや説明書の文章を変えたときは、リポジトリのルートで `node tools/build_scripts.js` を実行します（Playwright が必要）。`index.html#scripts-json` と `guide.html#scripts-json` から文章を集め、`hash`、`file`、`reading` を付けて `scripts.json` を作り直します。

## 2. Irodori TTS について（確認済みの範囲）

- 日本語専用のオープンソース音声合成です。コードは https://github.com/Aratako/Irodori-TTS にあります。
- モデルの例：https://huggingface.co/Aratako/Irodori-TTS-500M-v3 （約5億パラメータ、48kHz出力）
- ライセンス：コードとモデルは MIT です（モデルカードに記載）。生成した音声は、公開にも商用にも使えます。
- 守ること：実在の人の声を、本人の同意なくまねないでください。参照音声に他人の声は使いません。なりすましや誤情報にも使いません。
- GPU を推奨します。CPU でも動きますが、短い文1つに1分前後かかったという報告があります。
- 漢字の読みが弱いことがあるので、生成後に聞いて確認してください。

使う前に、リポジトリとモデルカードで最新のライセンスと使い方を確認してください。

## 3. 生成のしかた

1. Irodori TTS の README に沿ってセットアップします。
2. 声質の指定はありません。生成する環境の判断で選んでください。
   - 参照音声を使う場合は、自分の声か、利用が許可された声だけを使います。
3. 各項目を合成して WAV を作ります。
   - **項目に `reading` があれば、合成には `reading` を渡します。** なければ `text` を渡します。
   - ハッシュとファイル名は、どちらの場合も `text` から作ったもの（項目の `hash`）を使います。`reading` を変えてもハッシュは変わりません。
   - `reading` は `audio/readings.json` の規則から自動で付きます。英語名、記号（★）、数字と助数詞（1分、1タップ など）、読み間違えやすい漢字（出逢い、歓ぶ、想い、繋がり、心くばり など）が対象です。
   - 規則にない語で誤読に気づいたら、`audio/readings.json` の `rules` に `["表記", "読み"]` を足し、`node tools/build_scripts.js` で `scripts.json` を作り直してから、その項目の mp3 を上書きで作り直します。
   - 絵文字で話し方を指定できる場合は、明るすぎない穏やかなトーンにします。
4. MP3 に変換し、音量をそろえます。

```bash
ffmpeg -y -i 8170abd4a0df.wav -af loudnorm=I=-16:TP=-1.5:LRA=11 -ac 1 -ar 44100 -b:a 96k audio/8170abd4a0df.mp3
```

- 形式：MP3、モノラル、44.1kHz、96kbps 前後
- 置き場所：`audio/<hash>.mp3`（例：`audio/8170abd4a0df.mp3`）
- 文の前後の無音は 0.2 秒以内に切ります。文と文のあいだの間は、アプリ側で入れます。

## 4. そろったか確かめる

```python
import json, os
items = json.load(open('audio/scripts.json'))['items']
miss = [x['id'] for x in items if not os.path.exists('audio/' + x['file'])]
print(len(items) - len(miss), '/', len(items), 'missing:', miss)
```

## 5. 確認して push する

1. ローカルで確認します。リポジトリのフォルダで `python3 -m http.server 8000` を実行し、http://localhost:8000/ を開きます。「聴く・観る・読む」タブの「通勤モードで聴く」や、ボックスの「読み上げ」で、生成した声が流れるか確かめます。
2. 同じタブの「すべての決まった文章について、音声ファイルがあるか調べる」を押し、0件になることを確かめます。
3. commit して push します。Issue から生成した場合は、その Issue を閉じます。

```bash
python3 tools/build_manifest.py   # 必須：audio/manifest.json を更新（上書きした音声がキャッシュで古いままになるのを防ぐ）
git add audio/
git commit -m "読み上げ音声を追加（Irodori TTS）"
git push origin main
```

GitHub Pages が有効なら、数分で https://mizuno0522.github.io/BLUEPRINT/ に反映されます。
