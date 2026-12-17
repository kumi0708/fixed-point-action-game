**日本語** | [English](README.en.md)

# 1/256 — 小数を使わずに走る端数アクション

1ピクセルを256に割り、位置も速度も重力も整数だけで動かすアクションゲームです。256に満たない端数を捨てると、**重力が0になって空を飛べます**。

### ▶ [ブラウザで遊ぶ](https://kumi0708.github.io/2d-physics-integration-lab/)

[![タイトル画面](docs/images/hero.png)](https://kumi0708.github.io/2d-physics-integration-lab/)

| [遊ぶ](https://kumi0708.github.io/2d-physics-integration-lab/#/play) | [端数の競走](https://kumi0708.github.io/2d-physics-integration-lab/#/lab) | [重力とジャンプ](https://kumi0708.github.io/2d-physics-integration-lab/#/lab/jump) | [しくみ](https://kumi0708.github.io/2d-physics-integration-lab/#/how) |
|---|---|---|---|
| 全3ステージ。夜の街、回路の中、重力波の谷 | 端数を残す走者と捨てる走者を比べる | 重力、ビット数、更新順を変えて跳ぶ | 触って動かせる5つの図 |

## 端数を捨てると、なぜ飛べるのか

<img src="docs/images/fly.gif" width="720" alt="谷の上でジャンプの頂点から端数カットし、同じ高さのまま水平に飛ぶ">

| | 1フレームの値 | 内部の整数 | 端数を捨てると |
|---|---:|---:|---:|
| 走る速さ | 1.375 px | 352 | 256（1 px） |
| 重力 | 0.25 px | 64 | **0** |

重力は1ピクセルに満たないので、整数部は0です。カット中は縦の速度が変わらず、そのときの整数の速さで進み続けます。頭上の数字が縦の速さで、**0で押せば水平に飛べます**。

空の四角い月は、1ピクセルの拡大図です。いまの端数のぶんだけ光が溜まり、カットすると消えていきます。

走行速度と重力の値は、ファミコンの『ロックマン2』（1988年）の通常時として紹介されている数値です。キャラクターとステージはオリジナルです。

## 操作

| 操作 | キーボード | タッチ |
|---|---|---|
| 移動 | ← →・A D | ◀ ▶ |
| ジャンプ（長押しで高く） | スペース・↑・W・Z | ジャンプ |
| 端数カット | 空中でもう一度長押し、またはShift・X | 空中でもう一度長押し |
| 一時停止 / 最初から | P・Esc / R | Ⅱ |

最高記録の走りは、次からゴーストとして一緒に走ります。保存しているのは入力だけです。整数の物理なので、同じ入力なら同じ走りになります。

## ラボ

[![端数を残す走者と捨てる走者の競走](docs/images/lab.png)](https://kumi0708.github.io/2d-physics-integration-lab/#/lab)

3フレームで、内部の整数は352、704、1056。表示は1、2、4ピクセルです。端数を毎回捨てると、3ピクセルまでしか進みません。

## ローカルで動かす

```bash
python3 -m http.server 8000 --directory docs
```

<http://localhost:8000> を開きます。ビルドも依存ライブラリも不要です。

```bash
node --test test/*.mjs
```

ステージを変えたら、`node tools/solve.mjs` で全ステージをクリアできるか確かめ、デモの入力記録を作り直します。

[物理](docs/js/core.mjs) · [ステージ](docs/js/levels.mjs) · [ゲーム](docs/js/game.mjs) · [ドット絵](docs/js/art.mjs) · [ラボ](docs/js/lab.mjs)
