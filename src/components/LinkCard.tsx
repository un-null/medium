import { fetchOgp } from "@/lib/ogp";

const LINK_CLASS =
	"underline underline-offset-4 text-blue-500 hover:text-blue-600 dark:text-blue-400 dark:hover:text-blue-500 transition-colors";

export async function LinkCard({ url }: { url: string }) {
	const ogp = await fetchOgp(url);

	if (!ogp) {
		return (
			<a
				href={url}
				target="_blank"
				rel="noopener noreferrer"
				className={LINK_CLASS}
			>
				{url}
			</a>
		);
	}

	let host = url;
	try {
		host = new URL(url).hostname;
	} catch {
		// Keep the original URL as the fallback label.
	}

	return (
		<a
			href={url}
			target="_blank"
			rel="noopener noreferrer"
			className="my-6 flex overflow-hidden rounded-lg border border-zinc-200 bg-zinc-50 no-underline transition-colors hover:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-900/50 dark:hover:border-zinc-600"
		>
			{ogp.image && (
				<span className="hidden w-40 shrink-0 overflow-hidden bg-zinc-100 dark:bg-zinc-900 sm:block sm:w-48">
					<img
						src={ogp.image}
						alt=""
						loading="lazy"
						referrerPolicy="no-referrer"
						className="h-full w-full object-cover"
					/>
				</span>
			)}
			<span className="flex min-w-0 flex-1 flex-col justify-center gap-1 px-4 py-3">
				<span className="line-clamp-2 text-sm font-semibold text-foreground">
					{ogp.title}
				</span>
				{ogp.description && (
					<span className="line-clamp-2 text-xs text-zinc-500 dark:text-zinc-400">
						{ogp.description}
					</span>
				)}
				<span className="mt-1 truncate text-xs text-zinc-400 dark:text-zinc-500">
					{ogp.siteName ?? host}
				</span>
			</span>
		</a>
	);
}
