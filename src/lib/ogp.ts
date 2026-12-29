import { cacheLife } from "next/cache";

export type OgpData = {
	title: string;
	description?: string;
	image?: string;
	siteName?: string;
};

const FETCH_TIMEOUT_MS = 5000;

function decodeHtml(value: string): string {
	return value
		.replace(/&nbsp;/g, " ")
		.replace(/&quot;/g, '"')
		.replace(/&#39;/g, "'")
		.replace(/&lt;/g, "<")
		.replace(/&gt;/g, ">")
		.replace(/&amp;/g, "&")
		.replace(/&#(\d+);/g, (_, code: string) =>
			String.fromCodePoint(Number(code)),
		)
		.replace(/&#x([0-9a-f]+);/gi, (_, code: string) =>
			String.fromCodePoint(Number.parseInt(code, 16)),
		);
}

function extractMeta(html: string): Record<string, string> {
	const meta: Record<string, string> = {};
	for (const match of html.matchAll(/<meta\b[^>]*>/gi)) {
		const tag = match[0];
		const key = tag.match(/\b(?:property|name)=["']([^"']+)["']/i)?.[1];
		const content = tag.match(/\bcontent=["']([^"']*)["']/i)?.[1];
		if (key && content && !(key.toLowerCase() in meta)) {
			meta[key.toLowerCase()] = content;
		}
	}
	return meta;
}

function resolveImage(
	image: string | undefined,
	baseUrl: string,
): string | undefined {
	if (!image) return undefined;
	try {
		const resolved = new URL(image, baseUrl);
		if (resolved.protocol !== "http:" && resolved.protocol !== "https:") {
			return undefined;
		}
		return resolved.toString();
	} catch {
		return undefined;
	}
}

export async function fetchOgp(url: string): Promise<OgpData | null> {
	"use cache";
	cacheLife("days");

	let target: URL;
	try {
		target = new URL(url);
	} catch {
		return null;
	}
	if (target.protocol !== "http:" && target.protocol !== "https:") return null;

	try {
		const res = await fetch(target, {
			headers: {
				Accept: "text/html,application/xhtml+xml",
				"User-Agent": "Mozilla/5.0 (compatible; medium-link-card/1.0)",
			},
			redirect: "follow",
			signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
		});
		if (!res.ok) return null;
		const contentType = res.headers.get("content-type") ?? "";
		if (!contentType.includes("text/html")) return null;

		const html = (await res.text()).slice(0, 500_000);
		const meta = extractMeta(html);
		const titleTag = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1];
		const title = meta["og:title"] ?? meta["twitter:title"] ?? titleTag?.trim();
		if (!title) return null;

		const description =
			meta["og:description"] ?? meta["twitter:description"] ?? meta.description;
		const image =
			meta["og:image"] ?? meta["twitter:image"] ?? meta["og:image:url"];
		const baseUrl = res.url || target.toString();

		return {
			title: decodeHtml(title),
			description: description ? decodeHtml(description) : undefined,
			image: resolveImage(image, baseUrl),
			siteName: meta["og:site_name"]
				? decodeHtml(meta["og:site_name"])
				: undefined,
		};
	} catch {
		return null;
	}
}
