import {parseYaml} from "obsidian";
import {splitMarkdownContent} from "./markdown";
import type {HedgeDocReference} from "./types";
import {HedgeDocReferenceError, isObject, resolveReferenceValue} from "./reference";

export {HedgeDocReferenceError, resolveReferenceValue};


export interface ResolveReferenceOptions {
	linkProperty: string;
	defaultServerUrl: string;
}

export function resolveHedgeDocReference(
	markdown: string,
	options: ResolveReferenceOptions,
): HedgeDocReference {
	const propertyName = options.linkProperty.trim();
	if (propertyName.length === 0) {
		throw new HedgeDocReferenceError("invalid-link-value", "Frontmatter link property is not configured.");
	}

	const parts = splitMarkdownContent(markdown);
	const frontmatter = parseFrontmatter(parts.frontmatterBlock);
	const value = frontmatter[propertyName];

	if (value === undefined || value === null || (typeof value === "string" && value.trim().length === 0)) {
		throw new HedgeDocReferenceError(
			"missing-link-property",
			`Frontmatter property "${propertyName}" is missing or empty.`,
		);
	}

	return resolveReferenceValue(value, options.defaultServerUrl);
}

function parseFrontmatter(frontmatterBlock: string | null): Record<string, unknown> {
	if (frontmatterBlock === null) {
		throw new HedgeDocReferenceError(
			"missing-frontmatter",
			"Note does not have frontmatter. Add a frontmatter block with a HedgeDoc link.",
		);
	}

	const frontmatterYaml = frontmatterBlock
		.replace(/^---[ \t]*\r?\n/, "")
		.replace(/(?:^|\r?\n)---[ \t]*(?:\r?\n)?$/, "");

	let parsedYaml: unknown;
	try {
		parsedYaml = parseYaml(frontmatterYaml);
	} catch (error) {
		const message = error instanceof Error ? error.message : String(error);
		throw new HedgeDocReferenceError(
			"invalid-link-value",
			`Could not parse YAML frontmatter: ${message}`,
		);
	}

	if (parsedYaml === null || parsedYaml === undefined) {
		return {};
	}

	if (!isObject(parsedYaml)) {
		throw new HedgeDocReferenceError(
			"invalid-link-value",
			"Frontmatter must be a YAML object.",
		);
	}

	return parsedYaml;
}
