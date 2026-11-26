import { Menu } from "lucide-react";
import { Link } from "react-router-dom";
import logo from "../assets/logo.png";

const logoLinkClass =
  "inline-flex shrink-0 items-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--page-accent)]";

export function BrandLogo({ className = "" }) {
  return (
    <Link
      to="/"
      aria-label="AYUBOOKS home"
      className={`${logoLinkClass} ${className}`}
    >
      <img
        src={logo}
        alt="AYUBOOKS"
        className="h-12 w-12 object-contain sm:h-14 sm:w-14"
      />
    </Link>
  );
}

export function SiteHeader() {
  return (
    <header className="relative z-20 border-b border-[color:var(--page-border)] bg-[var(--page-bg)] backdrop-blur-xl">
      <div className="mx-auto flex h-[4.5rem] max-w-[1440px] items-center justify-between px-5 sm:px-8 lg:px-12">
        <div className="flex items-center gap-3">
          <BrandLogo />
        </div>
        <nav className="hidden items-center gap-8 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--page-muted)] md:flex">
          <Link className="transition-colors hover:text-[var(--page-accent)]" to="/">Books</Link>
        </nav>
        <Link
          className="inline-flex items-center gap-2 rounded-full bg-[var(--page-ink)] px-4 py-2.5 text-[10px] font-bold uppercase tracking-[0.15em] text-[var(--page-bg)] transition hover:bg-[var(--page-accent)] hover:text-[var(--page-accent-contrast)] sm:px-5"
          to="/#library"
        >
          <span className="hidden sm:inline">Find a book</span>
          <span className="sm:hidden"><Menu size={15} /></span>
        </Link>
      </div>
    </header>
  );
}
