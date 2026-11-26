import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowLeft as PreviousIcon, ArrowRight as NextIcon, Feather, Minus, Plus } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import {
  fetchBookText,
  fetchFallbackSampleText,
  fetchPublicDomainBook,
} from "../data/gutendex";
import { paginateBookText } from "../utils/bookPages";

export default function Reader() {
  const { id } = useParams();
  const [readState, setReadState] = useState({
    id: null,
    attempt: 0,
    book: null,
    pages: [],
    status: "loading",
    textSource: null,
    textError: false,
  });
  const [pageIndex, setPageIndex] = useState(0);
  const [fontSize, setFontSize] = useState(19);
  const [attempt, setAttempt] = useState(0);
  const penRef = useRef(null);
  const guideRef = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    const loadBook = async () => {
      let result = null;
      let samplePages = [];
      try {
        const sampleTextRequest = fetchFallbackSampleText(id, controller.signal);
        result = await fetchPublicDomainBook(id, controller.signal);
        if (!result) {
          setReadState({
            id,
            attempt,
            book: null,
            pages: [],
            status: "unavailable",
            textSource: null,
            textError: false,
          });
          return;
        }

        let sampleText = result.sampleText ?? null;
        if (!sampleText) {
          try {
            sampleText = await sampleTextRequest;
          } catch (error) {
            if (controller.signal.aborted) {
              throw error;
            }
            console.warn(`Could not load the saved excerpt for book ${id}.`, error);
          }
        }

        if (sampleText) {
          samplePages = paginateBookText(sampleText);
          if (samplePages.length) {
            setReadState({
              id,
              attempt,
              book: result,
              pages: samplePages,
              status: "ready",
              textSource: "sample",
              textError: false,
            });
            setPageIndex(0);
          }
        }

        if (!result.fullText) {
          if (!samplePages.length) {
            setReadState({
              id,
              attempt,
              book: result,
              pages: [],
              status: "unavailable",
              textSource: null,
              textError: false,
            });
          }
          return;
        }

        const text = await fetchBookText(result.fullText.url, controller.signal);
        const bookPages = paginateBookText(text);
        if (!bookPages.length) {
          throw new Error("The selected book has no readable pages.");
        }
        setReadState({
          id,
          attempt,
          book: result,
          pages: bookPages,
          status: "ready",
          textSource: "full",
          textError: false,
        });
        setPageIndex(0);
      } catch (error) {
        if (controller.signal.aborted || error.name === "AbortError") {
          return;
        }
        if (samplePages.length && result) {
          console.warn(`Could not load the full text for book ${id}; keeping the saved excerpt.`, error);
          setReadState({
            id,
            attempt,
            book: result,
            pages: samplePages,
            status: "ready",
            textSource: "sample",
            textError: true,
          });
          return;
        }
        console.error(`Could not load the full text for book ${id}.`, error);
        setReadState({
          id,
          attempt,
          book: result,
          pages: [],
          status: "error",
          textSource: null,
          textError: false,
        });
      }
    };

    loadBook();

    return () => controller.abort();
  }, [attempt, id]);
  const isCurrentState = readState.id === id && readState.attempt === attempt;
  const status = isCurrentState ? readState.status : "loading";
  const book = isCurrentState ? readState.book : null;
  const pages = isCurrentState ? readState.pages : [];
  const textSource = isCurrentState ? readState.textSource : null;
  const textError = isCurrentState && readState.textError;

  useEffect(() => {
    const moveReadingPointer = (event) => {
      if (penRef.current) {
        penRef.current.style.transform = `translate3d(${event.clientX + 12}px, ${event.clientY + 10}px, 0)`;
      }
      if (guideRef.current) {
        guideRef.current.style.transform = `translateY(${event.clientY}px)`;
      }
    };
    window.addEventListener("pointermove", moveReadingPointer, { passive: true });
    return () => window.removeEventListener("pointermove", moveReadingPointer);
  }, []);

  useEffect(() => {
    const changePage = (event) => {
      if (event.key === "ArrowRight") setPageIndex((index) => Math.min(index + 1, pages.length - 1));
      if (event.key === "ArrowLeft") setPageIndex((index) => Math.max(index - 1, 0));
    };
    window.addEventListener("keydown", changePage);
    return () => window.removeEventListener("keydown", changePage);
  }, [pages.length]);

  const goToPage = (nextIndex) => {
    setPageIndex(Math.max(0, Math.min(nextIndex, pages.length - 1)));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const retryLoading = () => {
    setAttempt((value) => value + 1);
  };

  return (
    <div className="reader-shell min-h-screen text-[var(--page-ink)]">
      <header className="reader-toolbar sticky top-0 z-30 border-b border-[var(--page-border)]">
        <div className="mx-auto flex min-h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-8">
          <Link to={`/book/${id}`} aria-label="Book details" className="reader-back">
            <ArrowLeft size={15} /><span className="hidden sm:inline">Book details</span>
          </Link>
          <p className="reader-toolbar-title">{book?.title ?? "The reading room"}</p>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setFontSize((size) => Math.max(16, size - 1))} aria-label="Decrease text size" className="reader-icon-button">
              <Minus size={14} />
            </button>
            <button type="button" onClick={() => setFontSize((size) => Math.min(28, size + 1))} aria-label="Increase text size" className="reader-icon-button">
              <Plus size={14} />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 pb-20 pt-9 sm:px-8 sm:pt-14">
        {book && (
          <header className="mb-8 text-center">
            <p className="eyebrow">{book.genre} / public domain</p>
            <h1 className="mt-3 font-serif text-3xl font-black leading-tight tracking-[-0.045em] sm:text-5xl">{book.title}</h1>
            <p className="mt-2 font-serif text-base italic text-[var(--page-muted)]">{book.author}</p>
          </header>
        )}

        {status === "loading" && <p role="status" className="py-24 text-center font-serif text-lg">Preparing your pages…</p>}
        {status === "unavailable" && (
          <div role="status" className="py-24 text-center">
            <p className="font-serif text-lg">A readable text file is not available for this volume.</p>
            <Link to="/" className="eyebrow mt-6 inline-block underline">Return to the shelves</Link>
          </div>
        )}
        {status === "error" && (
          <div role="alert" className="py-24 text-center">
            <p className="font-serif text-lg">The full text could not be loaded.</p>
            <button type="button" onClick={retryLoading} className="button-ink mt-6">Try again</button>
          </div>
        )}
        {status === "ready" && (
          <>
            {textSource === "sample" && (
              <div role="status" className="mb-5 flex flex-wrap items-center justify-center gap-2 text-center text-sm text-[var(--page-muted)]">
                <span>
                  {textError
                    ? "The full text is unavailable; showing the saved excerpt."
                    : "Loading the full text; showing the saved excerpt."}
                </span>
                {textError && (
                  <button type="button" onClick={retryLoading} className="font-mono text-[9px] font-bold uppercase underline underline-offset-4">
                    Retry
                  </button>
                )}
              </div>
            )}
            <div className="paper-shadow mx-auto max-w-3xl">
              <article className="paper-page" aria-live="polite">
                <p className="paper-running-title">{book.title}</p>
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={pageIndex}
                    initial={{ opacity: 0, rotateY: pageIndex ? -4 : 4 }}
                    animate={{ opacity: 1, rotateY: 0 }}
                    exit={{ opacity: 0, rotateY: pageIndex ? 4 : -4 }}
                    transition={{ duration: 0.24 }}
                    className="paper-text"
                    style={{ fontSize }}
                  >
                    {pages[pageIndex]}
                  </motion.div>
                </AnimatePresence>
                <p className="paper-page-number">{pageIndex + 1}</p>
              </article>
            </div>
            <nav aria-label="Book pages" className="reader-pagination mx-auto mt-7 flex max-w-3xl flex-wrap items-center justify-between gap-4">
              <button type="button" disabled={pageIndex === 0} onClick={() => goToPage(pageIndex - 1)} className="page-control">
                <PreviousIcon size={14} /> Previous
              </button>
              <label className="page-count">
                <span>Page</span>
                <select aria-label="Select page" value={pageIndex} onChange={(event) => goToPage(Number(event.target.value))}>
                  {pages.map((_, index) => <option key={index} value={index}>{index + 1}</option>)}
                </select>
                <span>of {pages.length}</span>
              </label>
              <button type="button" disabled={pageIndex === pages.length - 1} onClick={() => goToPage(pageIndex + 1)} className="page-control page-control-next">
                Next <NextIcon size={14} />
              </button>
            </nav>
            <p className="mt-6 text-center font-mono text-[8px] uppercase tracking-[0.12em] text-[var(--page-muted)]">
              {textSource === "sample" ? "Excerpt from " : "Text courtesy of "}
              <a href={book.fullText.sourceUrl} target="_blank" rel="noreferrer" className="underline underline-offset-2">
                Project Gutenberg
              </a>
            </p>
          </>
        )}
      </main>
      <div ref={guideRef} className="reading-line-guide" aria-hidden="true" />
      <div ref={penRef} className="reading-pen-pointer" aria-hidden="true"><Feather size={22} strokeWidth={1.4} /></div>
    </div>
  );
}
