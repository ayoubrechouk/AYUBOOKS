import { afterEach, describe, expect, it, vi } from "vitest";
import {
  fetchBookText,
  fetchFallbackSampleText,
  fetchPublicDomainBooks,
  getFallbackBooks,
} from "./gutendex";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("public-domain book catalog", () => {
  it("provides at least 100 complete, explicitly public-domain fallback records", () => {
    const books = getFallbackBooks();

    expect(books.length).toBeGreaterThanOrEqual(100);
    expect(new Set(books.map((book) => book.id)).size).toBe(books.length);
    expect(
      books.every(
        (book) =>
          book.copyright === false &&
          book.title &&
          book.author !== "Unknown author" &&
          book.genre &&
          book.posterUrl.endsWith(".jpg") &&
          book.fullText?.url.endsWith(".txt") &&
          book.coverUrls.length > 0,
      ),
    ).toBe(true);
  });

  it("includes a substantial offline excerpt for every fallback record", async () => {
    const books = getFallbackBooks();
    const samples = await Promise.all(books.map((book) => fetchFallbackSampleText(book.id)));

    expect(samples).toHaveLength(books.length);
    expect(samples.every((sample) => sample.split(/\s+/).length >= 250)).toBe(true);
  });

  it("requests only public-domain plain text and rejects records not marked copyright-free", async () => {
    const requestedUrls = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url) => {
        requestedUrls.push(String(url));
        return new Response(
          JSON.stringify({
            next: null,
            results: [
              {
                id: 900001,
                title: "Public Domain Test",
                authors: [{ name: "Test Author" }],
                copyright: false,
                formats: {
                  "image/jpeg": "https://example.test/public.jpg",
                  "text/plain; charset=utf-8": "https://example.test/public.txt",
                },
              },
              {
                id: 900003,
                title: "Cover Fallback Test",
                authors: [{ name: "Test Author" }],
                copyright: false,
                formats: { "text/plain; charset=utf-8": "https://example.test/fallback.txt" },
              },
              {
                id: 900004,
                title: "ASCII Text Format Test",
                authors: [{ name: "Test Author" }],
                copyright: false,
                formats: { "text/plain; charset=us-ascii": "https://example.test/ascii.txt" },
              },
              {
                id: 900005,
                title: "Constructed Text URL Test",
                authors: [{ name: "Test Author" }],
                copyright: false,
                formats: { "image/jpeg": "https://example.test/cover.jpg" },
              },
              {
                id: 900002,
                title: "Copyrighted Test",
                authors: [{ name: "Test Author" }],
                copyright: true,
                formats: { "text/plain; charset=utf-8": "https://example.test/copyrighted.txt" },
              },
            ],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }),
    );

    const books = await fetchPublicDomainBooks();

    expect(requestedUrls[0]).toContain("copyright=false");
    expect(requestedUrls[0]).toContain("mime_type=text%2Fplain");
    expect(books.some((book) => book.id === "900001")).toBe(true);
    expect(books.some((book) => book.id === "900002")).toBe(false);
    expect(books.every((book) => book.copyright === false)).toBe(true);
    expect(books.find((book) => book.id === "900001").posterUrl).toBe("https://example.test/public.jpg");
    expect(books.find((book) => book.id === "900003").coverUrls).toEqual([
      "https://www.gutenberg.org/cache/epub/900003/pg900003.cover.medium.jpg",
    ]);
    expect(books.find((book) => book.id === "900004").fullText.url).toBe("https://example.test/ascii.txt");
    expect(books.find((book) => book.id === "900005").fullText.url).toBe(
      "https://www.gutenberg.org/cache/epub/900005/pg900005.txt",
    );
  });

  it("uses a backup CORS proxy when the first text proxy fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn()
        .mockResolvedValueOnce(new Response("Unavailable", { status: 503 }))
        .mockResolvedValueOnce(new Response("Clean book text", { status: 200 })),
    );

    await expect(fetchBookText("https://www.gutenberg.org/cache/epub/1342/pg1342.txt"))
      .resolves.toBe("Clean book text");
    expect(fetch).toHaveBeenNthCalledWith(
      1,
      expect.stringContaining("api.allorigins.win/raw"),
      expect.any(Object),
    );
    expect(fetch).toHaveBeenNthCalledWith(
      2,
      expect.stringContaining("corsproxy.io"),
      expect.any(Object),
    );
  });
});
