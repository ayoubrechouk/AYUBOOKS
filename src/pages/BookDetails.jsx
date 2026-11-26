import { useEffect, useState } from "react";
import { ArrowLeft, BookOpen } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { SiteHeader } from "../components/SiteChrome";
import { fetchPublicDomainBook } from "../data/gutendex";

export default function BookDetails() {
  const { id } = useParams();
  const [bookState, setBookState] = useState({ id: null, book: null, status: "loading" });
  const [spotlight, setSpotlight] = useState({ x: "50%", y: "50%" });

  useEffect(() => {
    const controller = new AbortController();
    fetchPublicDomainBook(id, controller.signal)
      .then((result) => {
        setBookState({ id, book: result, status: result ? "ready" : "missing" });
      })
      .catch((error) => {
        if (error.name !== "AbortError") {
          console.error(`Could not load book ${id} from Gutendex.`, error);
          setBookState({ id, book: null, status: "error" });
        }
      });
    return () => controller.abort();
  }, [id]);
  const status = bookState.id === id ? bookState.status : "loading";
  const book = bookState.id === id ? bookState.book : null;
  const updateSpotlight = (event) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    setSpotlight({
      x: `${event.clientX - bounds.left}px`,
      y: `${event.clientY - bounds.top}px`,
    });
  };

  if (status === "loading") {
    return <PageMessage>Looking up this volume…</PageMessage>;
  }
  if (status === "missing") {
    return <PageMessage>That title is not on our shelves yet.</PageMessage>;
  }
  if (status === "error") {
    return <PageMessage>The book details could not be loaded.</PageMessage>;
  }

  return (
    <div className="min-h-screen bg-[var(--page-bg)] text-[var(--page-ink)]">
      <SiteHeader showAboutLink={false} />
      <main className="mx-auto max-w-[1180px] px-5 pb-20 pt-8 sm:px-8 sm:pt-12">
        <Link to="/#library" className="eyebrow inline-flex items-center gap-2 hover:underline">
          <ArrowLeft size={13} /> Back to the shelves
        </Link>
        <section className="mt-8 grid items-center gap-12 sm:mt-12 lg:grid-cols-[0.8fr_1.2fr] lg:gap-24">
          <div
            className="book-detail-cover book-cover relative mx-auto w-full max-w-[23rem]"
            onPointerMove={updateSpotlight}
            style={{ "--x": spotlight.x, "--y": spotlight.y }}
          >
            <img src={book.posterUrl} alt={`Cover art for ${book.title}`} />
            <img
              src={book.posterUrl}
              alt=""
              aria-hidden="true"
              className="book-cover-color pointer-events-none absolute inset-0 h-full w-full object-cover"
            />
          </div>
          <div>
            <p className="eyebrow">{book.genre} / Project Gutenberg no. {book.id}</p>
            <h1 className="mt-4 font-serif text-5xl font-black leading-[0.94] tracking-[-0.06em] sm:text-7xl">
              {book.title}
            </h1>
            <p className="mt-5 font-serif text-xl italic text-[var(--page-muted)]">by {book.author}</p>
            <div className="my-7 flex flex-wrap gap-3 border-y border-[var(--page-border)] py-4 font-mono text-[9px] uppercase tracking-[0.14em] text-[var(--page-muted)]">
              <span>{book.year}</span>
              <span>{book.downloads?.toLocaleString()} reads</span>
              <span>Public domain</span>
            </div>
            <p className="max-w-xl text-base leading-8 text-[var(--page-muted)]">
              {book.description}
            </p>
            {book.fullText ? (
              <Link to={`/read/${book.id}`} className="button-ink mt-8 inline-flex items-center gap-3">
                <BookOpen size={16} /> Read the book
              </Link>
            ) : (
              <p className="mt-8 font-mono text-[10px] uppercase tracking-[0.15em] text-[var(--page-muted)]">
                Full text unavailable
              </p>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}

function PageMessage({ children }) {
  return (
    <main className="grid min-h-screen place-items-center bg-[var(--page-bg)] px-6 text-center text-[var(--page-ink)]">
      <div>
        <h1 className="font-serif text-3xl font-black">{children}</h1>
        <Link to="/" className="eyebrow mt-6 inline-block underline">Back to the library</Link>
      </div>
    </main>
  );
}
