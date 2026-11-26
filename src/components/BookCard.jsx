import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";

export default function BookCard({ book, index = 0 }) {
  const [spotlight, setSpotlight] = useState({ x: "50%", y: "50%" });

  const updateSpotlight = (event) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    setSpotlight({
      x: `${event.clientX - bounds.left}px`,
      y: `${event.clientY - bounds.top}px`,
    });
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
          className="book-cover relative aspect-[0.72] overflow-hidden border border-black/15 bg-white shadow-[0_16px_34px_-18px_rgba(0,0,0,0.45)] transition-shadow duration-500 group-hover:shadow-[0_22px_48px_-18px_rgba(0,0,0,0.5)]"
          style={{ "--x": spotlight.x, "--y": spotlight.y }}
        >
          <img
            src={book.posterUrl}
            alt={`Cover art for ${book.title}`}
            loading="lazy"
            className="book-cover-muted absolute inset-0 z-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
          />
          <div className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-t from-black/90 via-black/10 to-transparent opacity-80 transition-opacity duration-300 group-hover:opacity-95" />
          <img
            src={book.posterUrl}
            alt=""
            aria-hidden="true"
            loading="lazy"
            className="book-cover-color pointer-events-none absolute inset-0 z-20 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
          />
          <span className="absolute left-3 top-3 z-30 border border-white/70 bg-black/75 px-2.5 py-1 font-mono text-[8px] uppercase tracking-[0.15em] text-white">
            {book.genre}
          </span>
          <div className="absolute inset-x-3 bottom-3 z-30 text-white sm:inset-x-4 sm:bottom-4">
            <p className="mb-1 font-mono text-[8px] uppercase tracking-[0.18em] text-white/75">
              {book.year}
            </p>
            <h2 className="line-clamp-2 font-serif text-base font-bold leading-[1.05] sm:text-lg">
              {book.title}
            </h2>
            <div className="mt-3 flex items-center justify-between border-t border-white/25 pt-2.5">
              <span className="line-clamp-1 text-[9px] text-white/75">{book.author}</span>
              <ArrowUpRight size={15} className="shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </div>
          </div>
        </div>
      </Link>
    </motion.article>
  );
}
