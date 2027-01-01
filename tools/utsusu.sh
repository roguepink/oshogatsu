#!/bin/sh
# 居酒屋ノブ(roguepink/izakaya)の 3つのゲームと 立体の道具を、ここへ写し直す。js/game-kit.js は 直した写しなので 写さない。
set -e
cd "$(dirname "$0")/.."
SRC="${1:?使い方: utsusu.sh <居酒屋ノブのフォルダ>}"
for f in _3d.js joya.js tako.js mochi.js; do cp "$SRC/games/$f" "games/$f"; done
echo "写した。つぎに: python tools/miru.py _check/a で 画面を確かめる"
