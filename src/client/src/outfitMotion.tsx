// Outfit figures (2026-12-17): per-outfit motion loops, particles
// and auras were switched off at 玩家's request — every outfit now
// just does the same gentle idle bob in the room and the wardrobe
// previews, over the existing transparent outfit art. Temporary
// interaction animations (jump/sway/sleep) can still take over
// briefly via overrideClass.
export function OutfitFigure({
  src,
  alt,
  variant,
  locked = false,
  overrideClass = null,
  imgClassName = "",
}: {
  outfitId: string;
  src: string;
  alt: string;
  variant: "room" | "preview";
  locked?: boolean;
  /** Temporary interaction animation (jump/sway/sleep) that briefly
   *  takes over from the idle bob in the room. */
  overrideClass?: string | null;
  imgClassName?: string;
}) {
  return (
    <div
      className={`outfit-figure outfit-figure-${variant}${variant === "room" ? " flex h-full w-full items-end justify-end outfit-enter" : ""}`}
    >
      {/* Inner box hugs the artwork's own width (wide outfits
          overflow the fixed figure box), so the contact shadow
          centres on the character and sits directly under the feet
          for every outfit. */}
      <span
        className={`relative inline-block shrink-0${variant === "room" ? " h-full" : ""}`}
      >
        <span className="outfit-shadow" aria-hidden />
        <img
          src={src}
          alt={alt}
          loading={variant === "preview" ? "lazy" : undefined}
          decoding="async"
          draggable={false}
          className={`outfit-figure-img block ${overrideClass ?? "outfit-idle-bob"} ${locked ? "opacity-35 grayscale" : ""} ${imgClassName}`}
        />
      </span>
    </div>
  );
}
