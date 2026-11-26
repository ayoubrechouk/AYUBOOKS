import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { ArrowDown, ArrowRight, Search } from "lucide-react";
import { Link } from "react-router-dom";
import BookCard from "../components/BookCard";
import { SiteFooter, SiteHeader } from "../components/SiteChrome";
import { fetchPublicDomainBooks, getFallbackBooks } from "../data/gutendex";

const gatsbyFallback = {
  id: "64317",
  title: "The Great Gatsby",
  author: "F. Scott Fitzgerald",
  posterUrl: "https://www.gutenberg.org/cache/epub/64317/pg64317.cover.medium.jpg",
};

export default function Home() {
  const [catalog, setCatalog] = useState(() => ({
    status: "ready",
    books: getFallbackBooks(),
    error: false,
  }));
  const [query, setQuery] = useState("");
  const [activeGenre, setActiveGenre] = useState("All");
  const [attempt, setAttempt] = useState(0);
  const [heroSpotlight, setHeroSpotlight] = useState({ x: "50%", y: "50%" });

  useEffect(() => {
    const controller = new AbortController();
    fetchPublicDomainBooks(controller.signal)
      .then((results) => {
        setCatalog({ status: "ready", books: results, error: false });
      })
      .catch((error) => {
        if (error.name !== "AbortError") {
          console.error("Could not load the Gutendex library.", error);
          setCatalog((current) => ({ ...current, error: true }));
        }
      });

    return () => controller.abort();
  }, [attempt]);
  const status = catalog.status;
  const currentBooks = catalog.books;

  const genres = useMemo(
    () => ["All", ...new Set(currentBooks.map((book) => book.genre))],
    [currentBooks],
  );
  const filteredBooks = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return currentBooks.filter((book) => {
      const matchesGenre = activeGenre === "All" || book.genre === activeGenre;
      const matchesQuery =
        !normalizedQuery ||
        `${book.title} ${book.author} ${book.genre}`.toLowerCase().includes(normalizedQuery);
      return matchesGenre && matchesQuery;
    });
  }, [activeGenre, currentBooks, query]);
  const gatsby = currentBooks.find((book) => book.title.toLowerCase().includes("great gatsby")) ?? gatsbyFallback;
  const updateHeroSpotlight = (event) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    setHeroSpotlight({
      x: `${event.clientX - bounds.left}px`,
      y: `${event.clientY - bounds.top}px`,
    });
  };

  return (
    <div className="min-h-screen bg-[var(--page-bg)] text-[var(--page-ink)]">
      <SiteHeader />
      <main>
        <section className="home-hero mx-auto grid max-w-[1440px] items-center gap-6 px-5 pb-16 pt-12 sm:px-8 sm:pb-20 sm:pt-16 lg:grid-cols-[1.05fr_0.95fr] lg:px-16">
          <div className="relative z-10">
            <p className="eyebrow mb-6">A public library for curious minds</p>
            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65 }}
              className="max-w-3xl font-serif text-[clamp(3.1rem,8vw,7.8rem)] font-black leading-[0.86] tracking-[-0.065em]"
            >
              Read beyond
              <br />
              the ordinary.
            </motion.h1>
            <p className="mt-7 max-w-md text-sm leading-7 text-[var(--page-muted)] sm:text-base">
              Two hundred enduring works, gathered from the open shelves of Project Gutenberg.
              Find a volume and settle in.
            </p>
            <a href="#library" className="button-ink mt-8 inline-flex items-center gap-3">
              Explore the collection <ArrowDown size={14} />
            </a>
          </div>

          <div className="hero-display relative mx-auto grid w-full max-w-[34rem] place-items-center py-9">
            <div className="hero-orbit" aria-hidden="true" />
            <Link
              to={`/read/${gatsby.id}`}
              aria-label={`Read ${gatsby.title} by ${gatsby.author}`}
              className="hero-book-link relative z-10"
              onPointerMove={updateHeroSpotlight}
              style={{ "--spot-x": heroSpotlight.x, "--spot-y": heroSpotlight.y }}
            >
              <div className="hero-book" aria-label={`${gatsby.title} interactive 3D book`}>
                <div className="hero-book-spine" />
                <div className="hero-book-pages" />
                <div className="hero-book-cover">
                  <img className="hero-book-image" src={gatsby.posterUrl} alt="" />
                  <img className="hero-book-image hero-book-image-color" src={gatsby.posterUrl} alt="" aria-hidden="true" />
                  <div className="hero-cover-title">
                    <span>F. Scott Fitzgerald</span>
                    <strong>The Great<br />Gatsby</strong>
                    <i>1925 · A novel</i>
                  </div>
                </div>
              </div>
            </Link>
            <p className="hero-caption absolute bottom-0 left-1/2 -translate-x-1/2 whitespace-nowrap">
              Hover to inspect <span aria-hidden="true">·</span> Click to read
            </p>
          </div>
        </section>

        <section id="library" className="library-section border-t border-[var(--page-border)]">
          <div className="mx-auto max-w-[1440px] px-5 py-14 sm:px-8 sm:py-20 lg:px-12">
            <div className="mb-9 flex flex-col justify-between gap-6 border-b border-[var(--page-border)] pb-7 sm:flex-row sm:items-end">
              <div>
                <p className="eyebrow">The collection / 001—200</p>
                <h2 className="mt-3 font-serif text-4xl font-black tracking-[-0.045em] sm:text-5xl">
                  The open shelves.
                </h2>
                <p className="mt-2 text-sm text-[var(--page-muted)]">Public-domain books, fetched live from Gutendex.</p>
              </div>
              <label className="relative block w-full max-w-sm">
                <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--page-muted)]" />
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search title or author"
                  aria-label="Search books"
                  className="search-field w-full py-3 pl-11 pr-5"
                />
              </label>
            </div>

            {status === "loading" && (
              <p role="status" className="py-24 text-center font-serif text-lg text-[var(--page-muted)]">
                Opening the library…
              </p>
            )}
            {status === "error" && (
              <div role="alert" className="py-20 text-center">
                <p className="font-serif text-xl font-bold">The library could not be reached.</p>
                <p className="mt-2 text-sm text-[var(--page-muted)]">Check your connection and try again.</p>
                <button type="button" className="button-ink mt-6" onClick={() => setAttempt((value) => value + 1)}>
                  Try again <ArrowRight size={14} />
                </button>
              </div>
            )}
            {catalog.error && (
              <div role="status" className="mb-6 flex flex-wrap items-center justify-between gap-3 border border-[var(--page-border)] px-4 py-3 text-sm text-[var(--page-muted)]">
                <span>The live catalogue is unavailable. Showing the saved public-domain collection.</span>
                <button
                  type="button"
                  className="font-mono text-[9px] font-bold uppercase tracking-[0.12em] underline underline-offset-4"
                  onClick={() => {
                    setCatalog((current) => ({ ...current, error: false }));
                    setAttempt((value) => value + 1);
                  }}
                >
                  Retry live catalogue
                </button>
              </div>
            )}
            {status === "ready" && (
              <>
                <div className="mb-7 flex gap-2 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {genres.map((genre) => (
                    <button
                      key={genre}
                      type="button"
                      onClick={() => setActiveGenre(genre)}
                      aria-pressed={activeGenre === genre}
                      className={`genre-pill shrink-0 ${activeGenre === genre ? "genre-pill-active" : ""}`}
                    >
                      {genre}
                    </button>
                  ))}
                </div>
                <div className="mb-5 flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.16em] text-[var(--page-muted)]">
                  <span>{filteredBooks.length} of {currentBooks.length} books</span>
                  <span className="hidden sm:inline">Hover over a cover to reveal its color</span>
                </div>
                {filteredBooks.length ? (
                  <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 sm:gap-x-6 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7">
                    {filteredBooks.map((book, index) => (
                      <BookCard key={book.id} book={book} index={index} />
                    ))}
                  </div>
                ) : (
                  <div className="py-20 text-center font-serif text-xl text-[var(--page-muted)]">
                    No matching books on these shelves.
                  </div>
                )}
              </>
            )}
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
