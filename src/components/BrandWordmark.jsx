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
      {/* Light mode: single original Minddo logo image */}
      <img
        src={mindoLogo}
        alt="Minddo"
        className={`brand-logo-light ${imgClassName || defaultImgClass} block max-w-full dark:hidden`}
      />

      {/* Dark mode: ONLY pure white "minddo" text wordmark (zero icon/image, zero duplicate) */}
      <span
        aria-label="Minddo"
        className="brand-logo-dark hidden dark:inline-flex items-center font-extrabold tracking-tight leading-none select-none whitespace-nowrap text-white"
        style={{ fontSize: compact ? "1.65rem" : "2.4rem" }}
      >
        minddo
      </span>

      {showTagline && (
        <span className="sr-only">Everything on your mind, organized.</span>
      )}
    </div>
  );
}
