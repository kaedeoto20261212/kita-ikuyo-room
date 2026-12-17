// Wood texture for the 留言板 button and dialog (2026-12-17):
// warm planks with a subtle grain, same rounded/shadow feel as
// the other feature buttons. Kept in its own tiny module so the
// main-screen button can use it without pulling in the lazy
// board dialog.
export const WOOD_STYLE = {
  backgroundImage:
    "repeating-linear-gradient(93deg, rgba(59,32,12,0.16) 0 2px, rgba(255,214,160,0.05) 2px 4px, transparent 4px 11px), repeating-linear-gradient(178deg, rgba(59,32,12,0.10) 0 1px, transparent 1px 26px), linear-gradient(180deg, #b57e46 0%, #96622f 55%, #7c4f26 100%)",
} as const;
