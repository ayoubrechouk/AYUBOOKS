import { useState } from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { createBookCoverDataUrl } from "../utils/coverGenerator.js";

export default function BookCard({ book, index = 0 }) {
  const [spotlight, setSpotlight] = useState({ x: "50%", y: "50%" });
  const [coverSourceIndex, setCoverSourceIndex] = useState(0);
  const [coverFailed, setCoverFailed] = useState(false);
  const isLocalCover = (source) =>
    typeof source === "string" &&
    (source.startsWith("/covers/") || source.startsWith("data:image/svg+xml,"));
  const coverSources = [...new Set([
    ...(book.posterUrl && isLocalCover(book.posterUrl) ? [book.posterUrl] : []),
    ...(book.coverUrls ?? []).filter(isLocalCover),
    ...(isLocalCover(book.fallbackCoverUrl) ? [book.fallbackCoverUrl] : []),
    createBookCoverDataUrl(book),
  ])];
  const coverUrl = coverSources[coverSourceIndex];
  const hasCover = Boolean(coverUrl) && !coverFailed;

  const updateSpotlight = (event) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    setSpotlight({
      x: `${event.clientX - bounds.left}px`,
      y: `${event.clientY - bounds.top}px`,
    });
  };

  const resetSpotlight = () => {
    setSpotlight({ x: "50%", y: "50%" });
  };

  const tryNextCover = () => {
    if (coverSourceIndex + 1 < coverSources.length) {
      setCoverSourceIndex((currentIndex) => currentIndex + 1);
    } else {
      setCoverFailed(true);
    }
  };

  return (
    <motion.article
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0, rotate: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.55, delay: (index % 6) * 0.045, ease: [0.2, 0.8, 0.2, 1] }}
      whileHover={{ y: -6 }}
      className="group"
    >
      <Link
        to={`/book/${book.id}`}
        aria-label={`View ${book.title} by ${book.author}`}
        className="block rounded-[1.35rem] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--page-ink)]"
      >
        <div
          onPointerMove={updateSpotlight}
          onPointerLeave={resetSpotlight}
          className="book-cover relative isolate aspect-[0.72] overflow-hidden border border-black/15 bg-white shadow-[0_16px_34px_-18px_rgba(0,0,0,0.45)] transition-shadow duration-500 group-hover:shadow-[0_22px_48px_-18px_rgba(0,0,0,0.5)]"
          style={{ "--mouse-x": spotlight.x, "--mouse-y": spotlight.y }}
        >
          {hasCover ? (
            <>
              <img
                src={coverUrl}
                alt={`Cover art for ${book.title}`}
                loading="lazy"
                onError={tryNextCover}
                className="absolute inset-0 z-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
              />
              <img
                src={coverUrl}
                alt=""
                aria-hidden="true"
                loading="lazy"
                className="book-cover-color pointer-events-none absolute inset-0 z-10 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
              />
            </>
          ) : (
            <div className="book-cover-fallback absolute inset-0 flex flex-col items-center justify-center px-5 text-center" aria-hidden="true">
              <span>AYUBOOKS</span>
              <strong>{book.title}</strong>
              <small>{book.author}</small>
            </div>
          )}
          <div className={`book-cover-copy pointer-events-none absolute inset-x-3 bottom-3 z-20 text-white sm:inset-x-4 sm:bottom-4 ${hasCover ? "" : "hidden"}`}>
            <h2 className="line-clamp-2 font-serif text-base font-bold leading-[1.05] sm:text-lg">
              {book.title}
            </h2>
            <p className="mt-1 line-clamp-1 text-[10px] text-white/90">{book.author}</p>
          </div>
        </div>
      </Link>
    </motion.article>
  );
}
