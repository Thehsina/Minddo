import mindoLogo from "../assets/minddo logo.png";

export default function BrandWordmark({
  compact = false,
  className = "",
  imgClassName = "",
  showTagline = true,
}) {
  const defaultImgClass = compact
    ? "h-auto w-[150px] sm:w-[175px] object-contain"
    : "h-auto w-[280px] sm:w-[360px] md:w-[440px] object-contain";

  return (
    <div className={`inline-flex items-center justify-center ${className}`}>
      {/* Light mode: original Minddo logo image */}
      <img
        src={mindoLogo}
        alt="Minddo"
        className={`${imgClassName || defaultImgClass} dark:hidden`}
        style={{ display: "block", maxWidth: "100%" }}
      />

      {/* Dark mode: crisp high-contrast white "mind" + luminous purple "do" wordmark */}
      <span
        aria-label="Minddo"
        className="hidden dark:inline-flex items-center font-extrabold tracking-tight leading-none select-none"
        style={{ fontSize: compact ? "1.85rem" : "2.4rem" }}
      >
        <span className="text-white">mind</span>
        <span className="text-[#a782f7]">do</span>
      </span>

      {showTagline && (
        <span className="sr-only">Everything on your mind, organized.</span>
      )}
    </div>
  );
}
