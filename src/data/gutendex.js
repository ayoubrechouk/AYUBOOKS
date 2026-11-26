import fallbackData from "./booksFallback.json";

const API_URL = "https://gutendex.com/books/";
const BOOK_LIMIT = 200;
const MINIMUM_BOOKS = 100;
const REQUEST_TIMEOUT_MS = 15000;

function requestSignal(signal) {
  const timeoutSignal = AbortSignal.timeout(REQUEST_TIMEOUT_MS);
  return signal ? AbortSignal.any([signal, timeoutSignal]) : timeoutSignal;
}

function getTextFormat(formats = {}) {
  return Object.entries(formats).find(([mime]) => mime.startsWith("text/plain"))?.[1] ?? null;
}

function getGenre(subjects = []) {
  const subjectText = subjects.join(" ").toLowerCase();
  const genres = [
    ["Mystery", /detective|mystery|crime/],
    ["Adventure", /adventure|travel|sea stories/],
    ["Gothic", /ghost|horror|gothic|vampire/],
    ["Poetry", /poetry|poems|verse/],
    ["Philosophy", /philosophy|ethics|political science/],
    ["Science Fiction", /science fiction|utopia/],
    ["Drama", /drama|plays/],
    ["Children's Literature", /children|juvenile/],
  ];
  return genres.find(([, pattern]) => pattern.test(subjectText))?.[0] ?? "Classics";
}

function normalizeBook(book) {
  const author = book.authors?.map(({ name }) => name).filter(Boolean).join(", ");
  const fullTextUrl = book.fullText?.url ?? book.fullTextUrl ?? getTextFormat(book.formats);

  return {
    id: String(book.id),
    title: book.title,
    author: author || book.author || "Unknown author",
    genre: book.category ?? book.genre ?? getGenre(book.subjects),
    description:
      book.description ??
      book.summaries?.[0] ??
      `A public-domain work by ${author || book.author || "an unknown author"}.`,
    posterUrl:
      book.posterUrl ??
      book.formats?.["image/jpeg"] ??
      `https://www.gutenberg.org/cache/epub/${book.id}/pg${book.id}.cover.medium.jpg`,
    year: book.year ?? (book.authors?.[0]?.death_year
      ? `Author died ${book.authors[0].death_year}`
      : "Public domain"),
    downloads: book.downloads ?? book.download_count ?? 0,
    copyright: book.copyright,
    source: book.source ?? "gutendex",
    fullText: fullTextUrl
      ? {
          url: fullTextUrl,
          sourceUrl: book.fullText?.sourceUrl ?? `https://www.gutenberg.org/ebooks/${book.id}`,
        }
      : null,
  };
}

const fallbackBooks = fallbackData
  .filter((book) => book.copyright === false && book.fullTextUrl)
  .map((book) => normalizeBook({ ...book, source: "fallback" }));

export function getFallbackBooks() {
  return fallbackBooks;
}

async function fetchJson(url, signal) {
  const response = await fetch(url, { signal: requestSignal(signal) });
  if (!response.ok) {
    throw new Error(`Gutendex returned HTTP ${response.status}.`);
  }
  return response.json();
}

export async function fetchPublicDomainBooks(signal) {
  const books = [];
  let nextUrl = `${API_URL}?copyright=false&mime_type=text%2Fplain`;

  while (nextUrl && books.length < BOOK_LIMIT) {
    const result = await fetchJson(nextUrl, signal);
    books.push(
      ...result.results
        .filter((book) => book.copyright === false)
        .map(normalizeBook)
        .filter((book) => book.fullText),
    );
    nextUrl = result.next;
  }

  const uniqueBooks = new Map(books.map((book) => [book.id, book]));
  if (uniqueBooks.size < MINIMUM_BOOKS) {
    for (const book of fallbackBooks) {
      if (!uniqueBooks.has(book.id)) {
        uniqueBooks.set(book.id, book);
      }
    }
  }

  return [...uniqueBooks.values()].slice(0, BOOK_LIMIT);
}

export async function fetchPublicDomainBook(id, signal) {
  if (!/^\d+$/.test(String(id))) {
    return null;
  }
  const fallbackBook = fallbackBooks.find((book) => book.id === String(id));
  if (fallbackBook) {
    return fallbackBook;
  }

  const book = await fetchJson(`${API_URL}${id}/?copyright=false&mime_type=text%2Fplain`, signal);
  return book.copyright === false ? normalizeBook(book) : null;
}
