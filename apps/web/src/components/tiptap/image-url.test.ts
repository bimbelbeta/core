import { describe, expect, test } from "bun:test";
import { normalizeImageUrl } from "./image-url";

describe("normalizeImageUrl", () => {
	test("accepts direct https and http image URLs and preserves signed query parameters", () => {
		expect(normalizeImageUrl("https://cdn.example.com/soal/1.jpg?ex=abc&token=xyz")).toEqual({
			ok: true,
			url: "https://cdn.example.com/soal/1.jpg?ex=abc&token=xyz",
		});
		expect(normalizeImageUrl("http://localhost:4567/hotlink-protected.jpg")).toEqual({
			ok: true,
			url: "http://localhost:4567/hotlink-protected.jpg",
		});
	});

	test("trims surrounding whitespace, quotes, and angle brackets", () => {
		expect(normalizeImageUrl('  "https://cdn.example.com/a.jpg"  ')).toEqual({
			ok: true,
			url: "https://cdn.example.com/a.jpg",
		});
		expect(normalizeImageUrl("<https://cdn.example.com/b.png>")).toEqual({
			ok: true,
			url: "https://cdn.example.com/b.png",
		});
	});

	test("rejects empty values, malformed URLs, and disallowed schemes", () => {
		expect(normalizeImageUrl("   ").ok).toBe(false);
		expect(normalizeImageUrl("cdn.example.com/a.jpg").ok).toBe(false);
		expect(normalizeImageUrl("javascript:alert(1)").ok).toBe(false);
		expect(normalizeImageUrl("data:image/png;base64,abc").ok).toBe(false);
	});

	test("decodes percent-encoded URLs and extracts Google Images imgurl parameter", () => {
		expect(normalizeImageUrl("https%3A%2F%2Fcdn.example.com%2Fgrafik.jpg")).toEqual({
			ok: true,
			url: "https://cdn.example.com/grafik.jpg",
		});
		expect(normalizeImageUrl("imgurl=https%3A%2F%2Fcdn.example.com%2Fgrafik.jpg")).toEqual({
			ok: true,
			url: "https://cdn.example.com/grafik.jpg",
		});
		expect(
			normalizeImageUrl(
				"https://www.google.com/imgres?imgurl=https%3A%2F%2Fcdn.example.com%2Fchart.jpg&imgrefurl=https%3A%2F%2Fexample.com",
			),
		).toEqual({
			ok: true,
			url: "https://cdn.example.com/chart.jpg",
		});
	});

	test("converts Google Drive share links into direct thumbnail URLs", () => {
		expect(normalizeImageUrl("https://drive.google.com/file/d/1AbCdEfGhIj/view?usp=sharing")).toEqual({
			ok: true,
			url: "https://drive.google.com/thumbnail?id=1AbCdEfGhIj&sz=w2000",
		});
		expect(normalizeImageUrl("https://drive.google.com/open?id=1AbCdEfGhIj")).toEqual({
			ok: true,
			url: "https://drive.google.com/thumbnail?id=1AbCdEfGhIj&sz=w2000",
		});
		expect(normalizeImageUrl("https://drive.google.com/uc?export=view&id=1AbCdEfGhIj")).toEqual({
			ok: true,
			url: "https://drive.google.com/thumbnail?id=1AbCdEfGhIj&sz=w2000",
		});
	});
});
