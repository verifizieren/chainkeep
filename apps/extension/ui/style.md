# ChainKeep popup style

Components come from shadcn/ui. Every default token is replaced with the values here before a component is used.

## Space

- Popup is 360 by 580. Side padding 20, gap between groups 12.
- Content sits in white groups on a grey canvas. Groups have no border and no shadow.
- Rows inside a group are 56 high and separated by an inset hairline.
- One primary action per screen, full width, pinned to the bottom.
- Left aligned everywhere. Nothing is centred except text inside buttons.

## Type

- One typeface: Instrument Sans. Weights 400, 500 and 600.
- Sizes 12, 13, 15, 22 and 30. Titles are 600 with tight tracking.
- Atkinson Hyperlegible Mono only for text that is read character by character: passwords, recovery words, addresses.
- Sentence case. No all-caps labels.

## Colour

- Canvas `#f1f2f4`, surface `#ffffff`, control fill `#e4e6ea`.
- Ink `#14161a`, secondary text `#6a6f7a`, faint text `#a3a8b3`.
- No accent colour. Selection, focus and primary actions use ink.
- Two status colours, used only where they report log state: pending `#c27c0e`, conflict `#d1403f`.

## Shape

- Buttons and small controls are pills. Fields have a 16 radius, groups 24, sheets 28.
- No square corners anywhere.

## Motion

- Every press scales the control to 0.97.
- Screens slide in 12 px from the side they come from, 200 ms.
- Copy swaps its icon for a check and shows a toast.
- Sheets rise from the bottom. Pending writes pulse.
- All of it is off under `prefers-reduced-motion`.

## Banned

- Borders around inputs, cards with a border and a small shadow, 8 px radii.
- A second typeface for headings. Gradients. Decorative icons.
- Any accent colour. Coloured backgrounds behind sections.
