const CONNECT_LINKS = [
  {
    label: "Instagram",
    emoji: "📸",
    href: "https://www.instagram.com/_._kaito_.__?knvt=b2dqaXFtbmtpYnA4",
    external: true,
    hover: "hover:border-pink-300/50 hover:bg-pink-400/10",
  },
  {
    label: "LinkedIn",
    emoji: "💼",
    href: "https://www.linkedin.com/in/mahanta1412/",
    external: true,
    hover: "hover:border-sky-300/50 hover:bg-sky-400/10",
  },
  {
    label: "GitHub",
    emoji: "🐙",
    href: "https://github.com/Mahanta-G",
    external: true,
    hover: "hover:border-slate-300/40 hover:bg-white/10",
  },
  {
    label: "Email",
    emoji: "✉️",
    href: "mailto:Gaurabm789@gmail.com",
    external: false,
    hover: "hover:border-emerald-300/50 hover:bg-emerald-400/10",
  },
];

export default function ConnectWithMe({
  tone = "dark",
  className = "",
  compact = false,
  inlineOnDesktop = false,
}) {
  const isDark = tone !== "light";
  const label = (
    <p
      className={`text-xs font-bold ${
        isDark ? "text-slate-200" : "text-slate-700"
      }`}
    >
      Connect with me here:
    </p>
  );
  const links = CONNECT_LINKS.map((link) => (
    <a
      key={link.label}
      href={link.href}
      target={link.external ? "_blank" : undefined}
      rel={link.external ? "noopener noreferrer" : undefined}
      aria-label={
        link.label === "Email"
          ? "Email Gaurab Mahanta"
          : `Connect with Gaurab Mahanta on ${link.label}`
      }
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${
        compact
          ? "min-h-8 px-2.5 py-1.5 text-[10px]"
          : "min-h-10 justify-center px-3 py-2 text-[11px]"
      } ${
        isDark
          ? `border-white/10 bg-white/[0.06] text-slate-100 focus-visible:ring-rose-200 focus-visible:ring-offset-slate-950 ${link.hover}`
          : "border-slate-200 bg-white text-slate-700 hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-800 focus-visible:ring-indigo-500"
      }`}
    >
      <span
        aria-hidden="true"
        className={compact ? "text-xs leading-none" : "text-sm leading-none"}
      >
        {link.emoji}
      </span>
      {link.label}
    </a>
  ));

  if (compact) {
    return (
      <div
        className={`flex flex-wrap items-center justify-center gap-2 ${className}`}
      >
        {label}
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {links}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`${
        inlineOnDesktop ? "flex flex-col lg:flex-row lg:items-center lg:gap-4" : ""
      } ${className}`}
    >
      {label}
      <div
        className={`mt-2.5 grid grid-cols-2 gap-2 ${
          inlineOnDesktop ? "lg:mt-0 lg:flex lg:flex-wrap lg:items-center lg:gap-2" : ""
        }`}
      >
        {links}
      </div>
    </div>
  );
}
