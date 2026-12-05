# UI kit

Taken from skin.chat before designing: colours, type and logos, and the photos used in each scenario of the prototype. The same page online: `ui-kit/index.html`. Colour values live in `site/styles.css`.

## Colours

### Text and surfaces

| Name | Value |
|---|---|
| Ink | `#1B1F26` |
| Muted | `rgba(27, 31, 38, .7)` |
| Faint | `rgba(27, 31, 38, .45)` |
| Line | `rgba(27, 31, 38, .1)` |
| Soft | `rgba(27, 31, 38, .06)` |
| White | `#FFFFFF` |

The chat is the same for every brand; only the accent colours change to the brand’s.

### Accents · Skin.Chat

| Name | Value |
|---|---|
| Accent | `#1454D4` |
| Button | `#010101` |
| Accent soft | `#EAF0FD` |
| Portrait | `#EEF3FE` |
| Widget | `#F5F7FE` |
| Chip | `#5784FF`, 12% to 6% |

### Accents · Pascaud

| Name | Value |
|---|---|
| Accent | `#4A3A63` |
| Button | `#4A3A63` |
| Accent soft | `#EDEAF3` |
| Portrait | `#F2EFF7` |
| Widget | `#F8F6F9` |
| Chip | `#AFA6CC`, 24% to 14% |

### Results

| Name | Value |
|---|---|
| Better | `#13774A` |
| Better soft | `#E3F3EA` |
| Steady | `#5F6267` |
| Steady soft | `#EFEFF0` |
| Lower | `#9A5A00` |
| Lower soft | `#FBEED6` |

### Zones on the photos · every brand

Drawn as on haut.ai’s skin metrics: soft blotches for redness and the under-eyes, glitter for hydration, light sparks for evenness and pores, glowing lines for lines, small rings on spots.

| Name | Value |
|---|---|
| Redness | `#FF4FA3` |
| Hydration | `#B07BFF` |
| Eye area | `#FF6FB5` |
| Lines, spots | `#C9A6FF` |

## Type

Inter, from Google Fonts. Static TTF files in `site/assets/fonts/` for the printed documents.

| Style | Size and weight |
|---|---|
| Screen title | 30, 600 |
| Card title | 16, 500 |
| Chat text | 15 / 22.5, 400 |
| Buttons | 14, 500 |
| Tags, captions | 12.5, 400 |

## Logos

| Skin.Chat | Brand logo | Brand icon |
|---|---|---|
| <img src="../assets/skinchat-logo.svg" alt="Skin.Chat" height="28"> | <img src="../assets/brand/pascaud-logo.png" alt="Pascaud" height="28"> | <img src="../assets/brand/pascaud-mark.jpg" alt="Pascaud icon" height="48"> |

## Photos by scenario

The shopper’s portraits are AI-generated images of one woman, one photo per result, aligned by the eyes so the zones fit each of them. The banner in the message is the brand’s cosmetics banner, not the shopper.

| Nov 14, first analysis | Brand banner | Dec 12, Better |
|---|---|---|
| <img src="../assets/face-then.jpg" alt="Nov 14" width="220"> | <img src="../assets/face-promo.jpg" alt="Brand banner" width="220"> | <img src="../assets/face-better.jpg" alt="Better" width="220"> |
| The starting point: red cheeks and nose, dull, dry skin | The cosmetics banner at the top of the WhatsApp message and the email | Calmer skin: less redness, more hydration |

| Dec 12, Steady | Dec 12, Worse | Photo worse than the skin feels |
|---|---|---|
| <img src="../assets/face-steady.jpg" alt="Steady" width="220"> | <img src="../assets/face-lower.jpg" alt="Worse" width="220"> | <img src="../assets/face-cold.jpg" alt="Photo worse than the skin feels" width="220"> |
| About the same, normal at week 4 | More redness after a strong product | Red from the cold outside. The chat offers a retake |

| Poor light |
|---|
| <img src="../assets/face-warm.jpg" alt="Poor light" width="220"> |
| Dim, warm evening light. The light check suggests a new photo |
