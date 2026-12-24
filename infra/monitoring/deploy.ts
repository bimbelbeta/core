/**
 * Pushes this folder to the monitoring service on Coolify and restarts it.
 *
 * Coolify stores one compose file, so every config is inlined into it. Compose substitutes `$` inside inlined
 * configs, so each `$` is doubled to survive.
 */
const { COOLIFY_URL, COOLIFY_TOKEN, MONITORING_SERVICE_UUID } = process.env;

if (!COOLIFY_URL || !COOLIFY_TOKEN || !MONITORING_SERVICE_UUID) {
	throw new Error("Set COOLIFY_URL, COOLIFY_TOKEN, and MONITORING_SERVICE_UUID");
}

let compose = await Bun.file(`${import.meta.dir}/compose.yml`).text();
for (const [line, path] of compose.matchAll(/^ {4}file: (.+)$/gm)) {
	const config = await Bun.file(`${import.meta.dir}/${path}`).text();
	const indented = config
		.trimEnd()
		.replaceAll("$", "$$$$")
		.replaceAll(/^(?=.)/gm, "      ");
	compose = compose.replace(line, () => `    content: |\n${indented}`);
}

async function callCoolify(method: string, path: string, body?: object) {
	const response = await fetch(`${COOLIFY_URL}/api/v1/services/${MONITORING_SERVICE_UUID}${path}`, {
		method,
		headers: { Authorization: `Bearer ${COOLIFY_TOKEN}`, "Content-Type": "application/json" },
		body: body && JSON.stringify(body),
	});
	if (!response.ok) throw new Error(`Coolify answered ${response.status}: ${await response.text()}`);
}

await callCoolify("PATCH", "", { docker_compose_raw: Buffer.from(compose).toString("base64") });
await callCoolify("POST", "/restart");

export {};
