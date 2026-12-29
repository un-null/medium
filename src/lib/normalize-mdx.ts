const AUTOLINK_RE =
	/<((?:https?:\/\/|mailto:)[^\s<>]+|[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+)>/g;

const FENCE_RE = /^\s*(`{3,}|~{3,})/;

function escapeDestination(url: string): string {
	return url.replace(/[()"]/g, "\\$&");
}

function normalizeInline(line: string): string {
	return line.replace(AUTOLINK_RE, (_match, inner: string) => {
		const href =
			inner.includes("@") && !/^(?:https?:\/\/|mailto:)/.test(inner)
				? `mailto:${inner}`
				: inner;
		return `[${inner}](${escapeDestination(href)})`;
	});
}

/**
 * MDX parses `<https://...>` as JSX and fails to compile. Convert Markdown
 * angle autolinks to regular links while leaving code blocks untouched.
 */
export function normalizeMdxAutolinks(source: string): string {
	const lines = source.split("\n");
	const result: string[] = [];
	let fenceChar = "";
	let fenceLength = 0;

	for (const line of lines) {
		const fence = line.match(FENCE_RE);
		if (fence) {
			const marker = fence[1];
			if (!fenceChar) {
				fenceChar = marker[0];
				fenceLength = marker.length;
				result.push(line);
				continue;
			}
			if (marker[0] === fenceChar && marker.length >= fenceLength) {
				fenceChar = "";
				fenceLength = 0;
				result.push(line);
				continue;
			}
		}

		if (fenceChar) {
			result.push(line);
			continue;
		}

		// Skip inline code spans so backtick-quoted examples stay intact.
		const parts = line.split(/(`+[^`]*`+)/g);
		result.push(
			parts
				.map((part, index) => (index % 2 === 0 ? normalizeInline(part) : part))
				.join(""),
		);
	}

	return result.join("\n");
}
