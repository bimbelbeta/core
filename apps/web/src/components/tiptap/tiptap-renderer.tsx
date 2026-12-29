import { Fragment, lazy, Suspense } from "react";
import type { ReactNode } from "react";
import { getTiptapTextParts } from "@/lib/content-text";
import { cn } from "@/lib/utils";
import { TiptapImage } from "./tiptap-image";
import "./tiptap-styles.css";

/** Shows the LaTeX source when KaTeX cannot be downloaded, so a dropped connection never breaks an exam page. */
const TiptapFormula = lazy(() =>
	import("./tiptap-formula").catch(() => ({
		default: ({ latex }: { latex: string; isBlock: boolean }) => <>{latex}</>,
	})),
);

const SAFE_LINK_PROTOCOLS = new Set(["http:", "https:", "mailto:", "tel:"]);
const TEXT_ALIGNMENTS = ["left", "center", "right", "justify"] as const;
const HEADING_TAGS = ["h1", "h2", "h3", "h4", "h5", "h6"] as const;

type Json = Record<string, unknown>;

interface TiptapRendererProps {
	content: unknown;
	className?: string;
}

/** Shows saved Tiptap content as plain React elements, so readers never download the editor. */
export function TiptapRenderer({ content, className }: TiptapRendererProps) {
	return (
		<div className={className}>
			<div className="tiptap ProseMirror wrap-break-word whitespace-break-spaces">
				{typeof content === "string" ? <p>{content}</p> : <TiptapNode node={content} />}
			</div>
		</div>
	);
}

/** One run of text for headings and lists, with real formulas instead of their LaTeX source. */
export function TiptapTextPreview({ content, fallback }: { content: unknown; fallback: ReactNode }) {
	const parts = getTiptapTextParts(content);
	if (parts.every((part) => part.value.trim() === "")) return fallback;

	return parts.map(({ type, value }, index) => (
		// eslint-disable-next-line react/no-array-index-key -- parts have no id and never reorder
		<Fragment key={index}>
			{index > 0 && " "}
			{type === "text" ? (
				value
			) : (
				<Suspense fallback={value}>
					<TiptapFormula latex={value} isBlock={false} />
				</Suspense>
			)}
		</Fragment>
	));
}

function isJson(value: unknown): value is Json {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function getItems(value: unknown) {
	return Array.isArray(value) ? value.filter(isJson) : [];
}

function getAttrs({ attrs }: Json): Json {
	return isJson(attrs) ? attrs : {};
}

function TiptapChildren({ node }: { node: Json }) {
	// eslint-disable-next-line react/no-array-index-key -- saved nodes have no id and never reorder
	return getItems(node.content).map((child, index) => <TiptapNode key={index} node={child} />);
}

/** The browser collapses an empty line, or one that ends in a line break, unless a `<br>` follows. */
function TiptapLine({ node }: { node: Json }) {
	const lastChild = getItems(node.content).at(-1);
	return (
		<>
			<TiptapChildren node={node} />
			{(!lastChild || lastChild.type === "hardBreak") && <br />}
		</>
	);
}

function TiptapNode({ node }: { node: unknown }): ReactNode {
	if (!isJson(node)) return null;
	const attrs = getAttrs(node);

	switch (node.type) {
		case "text":
			return getItems(node.marks).reduceRight(renderMark, typeof node.text === "string" ? node.text : null);
		case "paragraph":
			return (
				<p style={getTextAlign(attrs)}>
					<TiptapLine node={node} />
				</p>
			);
		case "heading": {
			const Heading = HEADING_TAGS[Number(attrs.level) - 1] ?? "h1";
			return (
				<Heading style={getTextAlign(attrs)}>
					<TiptapLine node={node} />
				</Heading>
			);
		}
		case "bulletList":
			return (
				<ul>
					<TiptapChildren node={node} />
				</ul>
			);
		case "orderedList":
			return (
				<ol start={typeof attrs.start === "number" ? attrs.start : undefined}>
					<TiptapChildren node={node} />
				</ol>
			);
		case "listItem":
			return (
				<li>
					<TiptapChildren node={node} />
				</li>
			);
		case "taskList":
			return (
				<ul data-type="taskList">
					<TiptapChildren node={node} />
				</ul>
			);
		case "taskItem":
			return (
				<li>
					<input type="checkbox" checked={attrs.checked === true} readOnly disabled aria-label="Selesai" />
					<div>
						<TiptapChildren node={node} />
					</div>
				</li>
			);
		case "blockquote":
			return (
				<blockquote>
					<TiptapChildren node={node} />
				</blockquote>
			);
		case "codeBlock":
			return (
				<pre className="whitespace-pre-wrap">
					<code>
						<TiptapLine node={node} />
					</code>
				</pre>
			);
		case "horizontalRule":
			return <hr />;
		case "hardBreak":
			return <br />;
		case "image":
			return (
				<div className="my-4">
					<TiptapImage attrs={attrs} zoomable />
				</div>
			);
		case "inlineMath":
		case "blockMath": {
			const isBlock = node.type === "blockMath";
			return (
				<Suspense
					fallback={
						<span
							aria-hidden="true"
							className={cn(
								"animate-pulse rounded-md bg-neutral-200 motion-reduce:animate-none",
								isBlock ? "my-4 block h-12" : "inline-block h-4 w-12 align-middle",
							)}
						/>
					}
				>
					<TiptapFormula latex={typeof attrs.latex === "string" ? attrs.latex : ""} isBlock={isBlock} />
				</Suspense>
			);
		}
		default:
			return <TiptapChildren node={node} />;
	}
}

function renderMark(children: ReactNode, mark: Json): ReactNode {
	const attrs = getAttrs(mark);

	switch (mark.type) {
		case "bold":
			return <strong>{children}</strong>;
		case "italic":
			return <em>{children}</em>;
		case "strike":
			return <s>{children}</s>;
		case "underline":
			return <u>{children}</u>;
		case "code":
			return <code>{children}</code>;
		case "subscript":
			return <sub>{children}</sub>;
		case "superscript":
			return <sup>{children}</sup>;
		case "highlight":
			return (
				<mark style={typeof attrs.color === "string" ? { backgroundColor: attrs.color, color: "inherit" } : undefined}>
					{children}
				</mark>
			);
		case "link":
			return (
				<a
					href={getSafeHref(attrs.href)}
					target="_blank"
					rel="noopener noreferrer nofollow"
					className="text-primary-700 hover:text-primary-800 wrap-anywhere underline"
				>
					{children}
				</a>
			);
		default:
			return children;
	}
}

function getTextAlign({ textAlign }: Json) {
	const alignment = TEXT_ALIGNMENTS.find((value) => value === textAlign);
	return alignment ? { textAlign: alignment } : undefined;
}

function getSafeHref(href: unknown) {
	if (typeof href !== "string") return undefined;
	const protocol = URL.parse(href, "https://bimbelbeta.com")?.protocol;
	return protocol && SAFE_LINK_PROTOCOLS.has(protocol) ? href : undefined;
}
