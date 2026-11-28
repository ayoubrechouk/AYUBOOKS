import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { books } from "../src/data/books.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const coversDirectory = path.join(root, "public/covers");
const concurrency = 3;
const ignoredWords = new Set(["a", "an", "and", "by", "for", "in", "of", "on", "or", "the", "to", "with"]);
const delay = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

function normalizeText(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function meaningfulWords(value) {
  return normalizeText(value).split(/\s+/).filter((word) => word && !ignoredWords.has(word));
}

async function fetchWithRetry(url) {
  let lastError;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    try {
      const response = await fetch(url, {
        headers: { "User-Agent": "AYUBOOKS local cover downloader/1.0" },
        signal: AbortSignal.timeout(20000),
      });
      if (response.ok) {
        return response;
      }

      lastError = new Error(`Request failed with HTTP ${response.status}: ${url}`);
      if (![429, 500, 502, 504].includes(response.status)) {
        lastError.nonRetryable = true;
        throw lastError;
      }
    } catch (error) {
      lastError = error;
      if (error.nonRetryable || attempt === 3) {
        throw error;
      }
    }

    await delay(500 * (attempt + 1));
  }

  throw lastError;
}

function isJpeg(image) {
  return image.length >= 4096 && image[0] === 0xff && image[1] === 0xd8;
}

async function downloadImage(url, destination) {
  const response = await fetchWithRetry(url);
  const image = Buffer.from(await response.arrayBuffer());
  if (!isJpeg(image)) {
    throw new Error(`The response was not a usable JPEG: ${url}`);
  }
  await writeFile(destination, image);
  return image.length;
}

async function findOpenLibraryCovers(book) {
  const query = new URLSearchParams({
    title: book.title,
    author: book.author,
    limit: "10",
    fields: "title,author_name,cover_i",
  });
  const response = await fetchWithRetry(`https://openlibrary.org/search.json?${query}`);
  const { docs = [] } = await response.json();
  const titleWords = meaningfulWords(book.title);
  const authorSurname = meaningfulWords(book.author).at(-1);

  return docs
    .map((edition) => {
      const editionWords = new Set(meaningfulWords(edition.title));
      const titleMatches = titleWords.filter((word) => editionWords.has(word)).length;
      const authors = (edition.author_name ?? []).map(normalizeText).join(" ");
      const authorMatches = !authorSurname || authors.split(/\s+/).includes(authorSurname);
      return {
        coverId: edition.cover_i,
        score: titleWords.length ? titleMatches / titleWords.length : 0,
        eligible: Boolean(edition.cover_i) && authorMatches && titleMatches >= Math.ceil(titleWords.length * 0.6),
      };
    })
    .filter((edition) => edition.eligible)
    .sort((left, right) => right.score - left.score)
    .map((edition) => edition.coverId);
}

async function findAndDownloadCover(book, destination) {
  if (book.coverId) {
    try {
      const bytes = await downloadImage(`https://covers.openlibrary.org/b/id/${book.coverId}-L.jpg`, destination);
      return { bytes, source: `openlibrary:${book.coverId}` };
    } catch (error) {
      console.warn(`Open Library cover ${book.coverId} unavailable for ${book.title}: ${error.message}`);
    }
  }

  if (/^\d+$/.test(book.id)) {
    const url = `https://www.gutenberg.org/cache/epub/${book.id}/pg${book.id}.cover.medium.jpg`;
    try {
      const bytes = await downloadImage(url, destination);
      return { bytes, source: url };
    } catch (error) {
      console.warn(`Project Gutenberg cover unavailable for ${book.title}: ${error.message}`);
    }
  }

  const coverIds = await findOpenLibraryCovers(book);
  for (const coverId of coverIds) {
    try {
      const bytes = await downloadImage(`https://covers.openlibrary.org/b/id/${coverId}-L.jpg`, destination);
      return { bytes, source: `openlibrary:${coverId}` };
    } catch (error) {
      console.warn(`Open Library cover ${coverId} unavailable for ${book.title}: ${error.message}`);
    }
  }

  return null;
}

async function forEachLimit(items, limit, callback) {
  let nextIndex = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (nextIndex < items.length) {
      const index = nextIndex++;
      await callback(items[index], index);
    }
  });
  await Promise.all(workers);
}

async function readJson(relativePath) {
  return JSON.parse(await readFile(path.join(root, relativePath), "utf8"));
}

function uniqueBooks(records) {
  const byId = new Map();
  for (const book of records) {
    if (!byId.has(String(book.id))) {
      byId.set(String(book.id), {
        ...book,
        id: String(book.id),
        title: book.title,
        author: book.author ?? "Unknown author",
      });
    }
  }
  return [...byId.values()];
}

await mkdir(coversDirectory, { recursive: true });

const [fallbackBooks, fallbackCatalog] = await Promise.all([
  readJson("src/data/booksFallback.json"),
  readJson("src/data/booksFallbackCatalog.json"),
]);
const allBooks = uniqueBooks([...books, ...fallbackBooks, ...fallbackCatalog]);
const downloadedCovers = new Map();

await forEachLimit(allBooks, concurrency, async (book, index) => {
  const filename = `${encodeURIComponent(book.id)}.jpg`;
  const destination = path.join(coversDirectory, filename);
  try {
    const result = await findAndDownloadCover(book, destination);
    if (result) {
      downloadedCovers.set(book.id, { file: `/covers/${filename}`, ...result });
      console.log(`[${index + 1}/${allBooks.length}] Saved ${book.title} (${result.bytes} bytes).`);
    } else {
      console.log(`[${index + 1}/${allBooks.length}] No photographic cover found for ${book.title}; keeping its SVG fallback.`);
    }
  } catch (error) {
    console.warn(`[${index + 1}/${allBooks.length}] Could not find a cover for ${book.title}: ${error.message}`);
  }
  await delay(200);
});

for (const relativePath of ["src/data/booksFallback.json", "src/data/booksFallbackCatalog.json"]) {
  const records = await readJson(relativePath);
  for (const book of records) {
    const id = String(book.id);
    const cover = `/covers/${encodeURIComponent(id)}.jpg`;
    const svgFallback = `/covers/${encodeURIComponent(id)}.svg`;
    book.posterUrl = cover;
    book.fallbackCoverUrl = svgFallback;
    book.coverUrls = [cover, svgFallback];
    delete book.externalCoverUrl;
    delete book.coverSource;
  }
  await writeFile(
    path.join(root, relativePath),
    `[\n${records.map((book) => `  ${JSON.stringify(book)}`).join(",\n")}\n]\n`,
  );
}

await writeFile(
  path.join(coversDirectory, "cover-sources.json"),
  `${JSON.stringify(Object.fromEntries(downloadedCovers), null, 2)}\n`,
);

console.log(`Downloaded ${downloadedCovers.size} local JPEG covers for ${allBooks.length} catalog books.`);
