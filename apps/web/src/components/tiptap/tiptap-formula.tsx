import katex from "katex";
import katexCss from "katex/dist/katex.min.css?url";

/** Loads KaTeX with it, so readers import this file lazily. */
export default function TiptapFormula({ latex, isBlock }: { latex: string; isBlock: boolean }) {
	const html = katex.renderToString(latex, { displayMode: isBlock, throwOnError: false });

	return (
		<>
			<link rel="stylesheet" href={katexCss} precedence="default" />
			{/* KaTeX escapes the LaTeX source, and `trust` stays off, so no link or HTML command gets through. */}
			<span className="[text-wrap:inherit]" dangerouslySetInnerHTML={{ __html: html }} />
		</>
	);
}
