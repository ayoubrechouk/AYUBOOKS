import { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Link } from "react-router-dom";
import BookCard from "../components/BookCard";
import { SiteHeader } from "../components/SiteChrome";
import { fetchPublicDomainBooks, getFallbackBooks } from "../data/gutendex";

const timeMachineFallback = {
  id: "35",
  title: "The Time Machine",
  author: "H. G. Wells",
  posterUrl: "/covers/35.jpg",
  fallbackCoverUrl: "/covers/35.svg",
  coverUrls: ["/covers/35.jpg", "/covers/35.svg"],
};

// Public-domain "No Dance" and "Firefly Hunt" screens, c. 1920s, Honolulu Museum of Art.
const heroArtworkUrl = "https://upload.wikimedia.org/wikipedia/commons/thumb/2/22/%27No_Dance%27_and_%27Firefly_Hunt%27%2C_pair_of_two-panel_screens%2C_anonymous%2C_c._1920s%2C_Honolulu_Museum_of_Art.jpg/1920px-%27No_Dance%27_and_%27Firefly_Hunt%27%2C_pair_of_two-panel_screens%2C_anonymous%2C_c._1920s%2C_Honolulu_Museum_of_Art.jpg";

export default function Home() {
  const [catalog, setCatalog] = useState(() => ({
    books: getFallbackBooks(),
    error: false,
  }));
  const [query, setQuery] = useState("");
  const [activeGenre, setActiveGenre] = useState("All");
  const [attempt, setAttempt] = useState(0);
  const [heroSpotlight, setHeroSpotlight] = useState({ x: "50%", y: "50%" });
  const [backgroundMouse, setBackgroundMouse] = useState({ x: "50%", y: "50%" });
  const [heroCoverIndex, setHeroCoverIndex] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetchPublicDomainBooks(controller.signal)
      .then((results) => {
        setCatalog({ books: results, error: false });
      })
      .catch((error) => {
        if (error.name !== "AbortError") {
          console.warn("Gutendex is unavailable; using the saved catalogue.", error);
          setCatalog((current) => ({ ...current, error: true }));
        }
      });

    return () => controller.abort();
  }, [attempt]);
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
  const featuredBook = currentBooks.find((book) => book.title.toLowerCase().includes("time machine")) ?? timeMachineFallback;
  const heroCoverUrls = [...new Set([
    featuredBook.posterUrl,
    ...(featuredBook.coverUrls ?? []),
    featuredBook.fallbackCoverUrl,
    `/covers/${encodeURIComponent(featuredBook.id)}.svg`,
  ].filter(Boolean))];
  const heroCoverUrl = heroCoverUrls[heroCoverIndex] ?? heroCoverUrls[0];
  const updateHeroSpotlight = (event) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    setHeroSpotlight({
      x: `${event.clientX - bounds.left}px`,
      y: `${event.clientY - bounds.top}px`,
    });
  };
  const updateBackgroundSpotlight = (event) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    setBackgroundMouse({
      x: `${event.clientX - bounds.left}px`,
      y: `${event.clientY - bounds.top}px`,
    });
  };
  const handleHeroCoverError = () => {
    setHeroCoverIndex((index) => Math.min(index + 1, heroCoverUrls.length - 1));
  };
  const retryCatalog = () => {
    setCatalog((current) => ({ ...current, error: false }));
    setAttempt((value) => value + 1);
  };

  return (
    <div className="min-h-screen bg-[var(--page-bg)] text-[var(--page-ink)]">
      <SiteHeader />
      <main>
        <section
          className="home-hero mx-auto grid max-w-[1440px] place-items-center px-5 py-5 sm:px-8 sm:py-8 lg:px-12"
          onPointerMove={updateBackgroundSpotlight}
          onPointerLeave={() => setBackgroundMouse({ x: "50%", y: "50%" })}
          style={{
            "--mouse-x": backgroundMouse.x,
            "--mouse-y": backgroundMouse.y,
          }}
        >
          <div className="hero-artwork-backdrop" aria-hidden="true">
            <img className="hero-artwork hero-artwork-mono" src={heroArtworkUrl} alt="" />
            <img className="hero-artwork hero-artwork-color" src={heroArtworkUrl} alt="" />
          </div>
          <div className="hero-display relative grid w-full max-w-[34rem] place-items-center py-9">
            <div className="hero-orbit" aria-hidden="true" />
            <Link
              to={`/read/${featuredBook.id}`}
              aria-label={`Read ${featuredBook.title} by ${featuredBook.author}`}
              className="hero-book-link relative z-10"
              onPointerMove={updateHeroSpotlight}
              style={{ "--spot-x": heroSpotlight.x, "--spot-y": heroSpotlight.y }}
            >
              <div className="hero-book" aria-label={`${featuredBook.title} interactive 3D book`}>
                <div className="hero-book-spine" />
                <div className="hero-book-pages" />
                <div className="hero-book-cover">
                  <img key={heroCoverUrl} className="hero-book-image" src={heroCoverUrl} alt="" onError={handleHeroCoverError} />
                  <img key={`${heroCoverUrl}-color`} className="hero-book-image hero-book-image-color" src={heroCoverUrl} alt="" aria-hidden="true" />
                </div>
              </div>
            </Link>
          </div>
        </section>

        <section id="library" className="library-section border-t border-[var(--page-border)]">
          <div className="mx-auto max-w-[1440px] px-5 py-14 sm:px-8 sm:py-20 lg:px-12">
            <div className="mb-9 flex flex-col justify-between gap-6 border-b border-[var(--page-border)] pb-7 sm:flex-row sm:items-end">
              <div>
                <h1 className="font-serif text-4xl font-black tracking-[-0.045em] sm:text-5xl">
                  Books
                </h1>
              </div>
              <label className="relative block w-full max-w-sm">
                <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--page-muted)]" />
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search books"
                  aria-label="Search books"
                  className="search-field w-full py-3 pl-11 pr-5"
                />
              </label>
            </div>

            {catalog.error && (
              <div role="status" className="mb-6 flex items-center justify-between gap-3 border border-[var(--page-border)] px-4 py-3 text-sm text-[var(--page-muted)]">
                <span>Offline catalogue</span>
                <button
                  type="button"
                  className="font-mono text-[9px] font-bold uppercase tracking-[0.12em] underline underline-offset-4"
                  onClick={retryCatalog}
                >
                  Retry
                </button>
              </div>
            )}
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
            {(query || activeGenre !== "All") && (
              <p className="mb-4 text-sm text-[var(--page-muted)]">{filteredBooks.length} results</p>
            )}
            {filteredBooks.length ? (
              <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 sm:gap-x-6 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7">
                {filteredBooks.map((book, index) => (
                  <BookCard key={book.id} book={book} index={index} />
                ))}
              </div>
            ) : (
              <div className="py-20 text-center font-serif text-xl text-[var(--page-muted)]">
                No results.
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
