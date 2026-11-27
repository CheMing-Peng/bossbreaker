# 戰鬥首批生成提示詞

以下三張母稿使用內建 ImageGen 產製。對照戰鬥長板貼牆稿的輪廓與正式藍色操作框的材質，以文字描述生成透明母稿。

參考 [戰鬥長板貼牆概念稿](../../concepts/observatory-battle-revised/paddle-and-walls.png) 與 [降維戰爭 Design System](../../DESIGN-SYSTEM.md)。

## 正式素材與切片

母稿像素從左上角起算，裁切矩形的右、下座標為開區間。正式圖為 4× 透明 PNG。右端都從左端水平鏡射，中段沿用端件接縫的像素欄，橫向伸縮時保留端件比例。

| 母稿 | 裁切與正式檔 | 遊戲掛點 |
| --- | --- | --- |
| `paddle-rail-master.png` | 左端裁切 `(142, 326)–(323, 400)`，縮至 48×64 的 `img/battle-paddle-end.png`。接縫取樣成 16×64 的 `img/battle-paddle-edge.png`。 | 中心對齊擋板中心，高 16 遊戲單位，兩端各 12。圖像範圍內保留端帽斜角，外軌按完整 `paddleWidth` 繪製。 |
| `paddle-core-master.png` | 左端裁切 `(112, 270)–(294, 453)`，縮至 32×52，放進 32×64 的 `img/battle-core-end.png`，上下各留 6 px 透明區。接縫取樣成 16×64 的 `img/battle-core-edge.png`。 | 與擋板共用中心，按 `hitboxWidth` 繪製，兩端各 8、寬度 ≤16 時用程式細框。上下透明區各 1.5 遊戲單位，讓接球邊線露出。 |
| `health-frame-master.png` | 左端裁切 `(132, 321)–(310, 400)`，縮至 12×20，鏡射右端。中段 56 px，合成 80×20 的 `img/battle-hp-frame.png`，切線 x=12、68。填量窗 y=4–15 為透明。 | 中心下方 25 遊戲單位，高 5，左右端各 3。填量從完整外軌左端按生命比例計算，再由畫布裁切。 |

爆裂護層、受傷保護線、反彈線和生命填量由程式繪製。牆線及擋板圖片的光和透明區不參與碰撞。

## paddle-rail

```text
Use case: ui-mockup. Production transparent sprite for the original mobile game Dimensional War. Art direction: deep navy observatory science fiction, cold blue instruments, smoked indigo glass, brushed blue steel, clean chamfered silhouettes, thin double edge lighting and restrained cyan-white highlights. Front-facing orthographic 2D equipment graphic, precise pixel-aligned horizontal silhouette, zero perspective or tilt. A true RGBA transparent canvas. One isolated horizontal component exactly in the image center, occupying about 85% image width, with generous transparent margin around all sides. Preserve symmetry across horizontal and vertical axes. No text, numbers, logos, room, backdrop, ground, diffuse fog, or drop shadow. The horizontal profile must be straight and identical over the center 60% so one central column can be stretched without a discontinuity. Hard readable silhouette at miniature scale, balanced luminance, tightly bounded glow. Asset: a single very slender, low horizontal cyan-blue ball-rebound rail, width about 10 times its solid height. Long rectangular body with perfectly flat top contact face and two clean SHORT machined steel wedge endcaps, each no more than 8% width. Narrow cyan and silver edge trims, dark smoked blue metal and glass in the long middle, subtle uniform left-to-right finish. Put all engraved detail and white metallic highlights at the mirrored bevel tips. Side bevels do not interrupt the two long straight horizontal edges across the center. Tiny subtle cyan light only at short endcaps. A quiet instrument component seen from the front.
```

## paddle-core

```text
Use case: ui-mockup. Production transparent sprite for the original mobile game Dimensional War. Art direction: deep navy observatory science fiction, cold blue instruments, smoked indigo glass, brushed blue steel, clean chamfered silhouettes, thin double edge lighting and restrained cyan-white highlights. Front-facing orthographic 2D equipment graphic, precise pixel-aligned horizontal silhouette, zero perspective or tilt. A true RGBA transparent canvas. One isolated horizontal component exactly in the image center, occupying about 85% image width, with generous transparent margin around all sides. Preserve symmetry across horizontal and vertical axes. No text, numbers, logos, room, backdrop, ground, diffuse fog, or drop shadow. The horizontal profile must be straight and identical over the center 60% so one central column can be stretched without a discontinuity. Hard readable silhouette at miniature scale, balanced luminance, tightly bounded glow. Asset: a single vulnerable core bezel, a very compact low cold mauve and silver technical metal insert with dark indigo glass center, about 5 times as wide as it is high as a master for slicing and shortening. The long thin pale lavender straight top and bottom rails are continuous and perfectly uniform between the ends. Short chamfered silver-lavender endcaps each carry one subtle inward-facing bracket-shaped engraved highlight, making the boundary unmistakable. The center is quiet dark mauve glass, with no emblem, no repeated divisions. Restrained violet tint, precise neutral silver highlights. This is a visually separate collision core, layered over a blue rebound rail in the game.
```

## health-frame

```text
Use case: ui-mockup. Production transparent sprite for the original mobile game Dimensional War. Art direction: deep navy observatory science fiction, cold blue instruments, smoked indigo glass, brushed blue steel, clean chamfered silhouettes, thin double edge lighting and restrained cyan-white highlights. Front-facing orthographic 2D equipment graphic, precise pixel-aligned horizontal silhouette, zero perspective or tilt. A true RGBA transparent canvas. One isolated horizontal component exactly in the image center, occupying about 85% image width, with generous transparent margin around all sides. Preserve symmetry across horizontal and vertical axes. No text, numbers, logos, room, backdrop, ground, diffuse fog, or drop shadow. The horizontal profile must be straight and identical over the center 60% so one central column can be stretched without a discontinuity. Hard readable silhouette at miniature scale, balanced luminance, tightly bounded glow. Asset: single ultra-thin fixed-height read-only horizontal health-meter bezel, for a 5-pixel tall health line. Width about 15 times its height. Dark navy metal, one thin neutral desaturated steel-blue top and bottom outline, and two compact beveled terminators. Flat smoked dark transparent indigo open inset, empty, no green fill, no glyph, no heart, no dividers. The center 70% stays perfectly straight and uninterrupted. No aura, place the brighter accent only in the last few pixels at the endcaps. Simple and precise enough to reduce to miniature scale.
```
