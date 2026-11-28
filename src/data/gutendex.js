import fallbackData from "./booksFallbackCatalog.json";
import { createBookCoverDataUrl } from "../utils/coverGenerator.js";

const API_URL = "https://gutendex.com/books/";
const BOOK_LIMIT = 200;
const MINIMUM_BOOKS = 100;
const REQUEST_TIMEOUT_MS = 15000;

function requestSignal(signal) {
  const timeoutSignal = AbortSignal.timeout(REQUEST_TIMEOUT_MS);
  return signal ? AbortSignal.any([signal, timeoutSignal]) : timeoutSignal;
}

function getTextFormat(formats = {}) {
  const preferredFormats = [
    "text/plain; charset=utf-8",
    "text/plain; charset=us-ascii",
    "text/plain",
  ];

  for (const preferred of preferredFormats) {
    const format = Object.entries(formats).find(
      ([mime, url]) => mime.toLowerCase() === preferred && isHttpUrl(url),
    );
    if (format) {
      return format[1];
    }
  }

  return Object.entries(formats).find(
    ([mime, url]) => mime.toLowerCase().startsWith("text/plain;") && isHttpUrl(url),
  )?.[1] ?? null;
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

function isHttpUrl(value) {
  if (typeof value !== "string") {
    return false;
  }

  try {
    return ["http:", "https:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

function getCoverUrls(book, author, genre) {
  const id = String(book.id ?? "");
  const localJpeg = `/covers/${encodeURIComponent(id)}.jpg`;
  const localCover = book.posterUrl?.startsWith("/covers/")
    ? book.posterUrl
    : localJpeg;
  const localSvgFallback =
    book.fallbackCoverUrl ??
    book.coverUrls?.find((url) => url.startsWith("/covers/") && url.endsWith(".svg")) ??
    `/covers/${encodeURIComponent(id)}.svg`;
  const generatedFallback = createBookCoverDataUrl({ id, title: book.title, author, genre });
  const localSources = [
    localCover,
    localSvgFallback,
    ...(book.coverUrls ?? []).filter((url) =>
      url.startsWith("/covers/") || url.startsWith("data:image/svg+xml,"),
    ),
    generatedFallback,
  ];

  return [...new Set(localSources)];
}

function normalizeBook(book) {
  const author = book.authors?.map(({ name }) => name).filter(Boolean).join(", ");
  const id = String(book.id ?? "");
  const fullTextUrl =
    getTextFormat(book.formats) ??
    book.fullText?.url ??
    book.fullTextUrl ??
    (/^\d+$/.test(id) ? `https://www.gutenberg.org/cache/epub/${id}/pg${id}.txt` : null);
  const normalizedAuthor = author || book.author || "Unknown author";
  const normalizedGenre = book.category ?? book.genre ?? getGenre(book.subjects);
  const coverUrls = getCoverUrls(book, normalizedAuthor, normalizedGenre);

  return {
    id: String(book.id),
    title: book.title,
    author: normalizedAuthor,
    genre: normalizedGenre,
    description:
      book.description ??
      book.summaries?.[0] ??
      `A public-domain work by ${author || book.author || "an unknown author"}.`,
    posterUrl: coverUrls[0] ?? null,
    coverUrls,
    sampleText: book.sampleText ?? book.content ?? null,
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

export async function fetchFallbackSampleText(id, signal) {
  const bookId = String(id);
  if (!fallbackBooks.some((book) => book.id === bookId)) {
    return null;
  }
  if (signal?.aborted) {
    throw signal.reason ?? new DOMException("The request was aborted.", "AbortError");
  }

  const { default: booksWithSamples } = await import("./booksFallback.json");
  if (signal?.aborted) {
    throw signal.reason ?? new DOMException("The request was aborted.", "AbortError");
  }
  return booksWithSamples.find((book) => book.id === bookId)?.sampleText ?? null;
}

export async function fetchBookText(url, signal) {
  const encodedUrl = encodeURIComponent(url);
  const isGutenbergUrl = new URL(url).hostname.endsWith("gutenberg.org");
  const sources = [
    ...(!isGutenbergUrl ? [url] : []),
    `https://api.allorigins.win/raw?url=${encodedUrl}`,
    `https://corsproxy.io/?url=${encodedUrl}`,
  ];
  const errors = [];

  for (const source of sources) {
    try {
      const response = await fetch(source, { signal: requestSignal(signal) });
      if (!response.ok) {
        throw new Error(`Text source returned HTTP ${response.status}.`);
      }
      const text = await response.text();
      if (!text.trim()) {
        throw new Error("Text source returned an empty response.");
      }
      return text;
    } catch (error) {
      if (signal?.aborted) {
        throw error;
      }
      errors.push(error);
    }
  }

  throw new AggregateError(errors, "Could not load the book text from the available sources.");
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
