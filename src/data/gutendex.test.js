import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchPublicDomainBooks, getFallbackBooks } from "./gutendex";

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
          book.fullText?.url.endsWith(".txt"),
      ),
    ).toBe(true);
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
                formats: { "text/plain; charset=utf-8": "https://example.test/public.txt" },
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
  });
});
