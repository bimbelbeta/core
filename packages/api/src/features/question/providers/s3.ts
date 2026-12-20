import type { ImageStorage } from "../domain";

const UPLOAD_URL_TTL_SECONDS = 300;

export function createS3ImageStorage(getClient: () => Bun.S3Client): ImageStorage {
	let cachedClient: Bun.S3Client | undefined;
	return {
		createUpload(key) {
			cachedClient ??= getClient();
			const uploadUrl = cachedClient.file(key).presign({ method: "PUT", expiresIn: UPLOAD_URL_TTL_SECONDS });
			const { origin, pathname } = new URL(uploadUrl);
			return { uploadUrl, url: `${origin}${pathname}` };
		},
	};
}

export function createS3ClientFromEnv() {
	const protocol = process.env.S3_SECURE === "true" ? "https" : "http";
	return new Bun.S3Client({
		endpoint: `${protocol}://${process.env.S3_ENDPOINT ?? ""}`,
		region: "us-east-1",
		accessKeyId: process.env.S3_ACCESS_KEY ?? "",
		secretAccessKey: process.env.S3_SECRET_KEY ?? "",
		bucket: process.env.S3_BUCKET || "temp",
		virtualHostedStyle: false,
	});
}
