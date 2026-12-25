export function getApiUrl() {
	return (
		process.env.SERVER_URL ??
		import.meta.env.VITE_SERVER_URL ??
		(process.env.NODE_ENV === "production" ? "https://api.bimbelbeta.com" : "http://localhost:3001")
	);
}
