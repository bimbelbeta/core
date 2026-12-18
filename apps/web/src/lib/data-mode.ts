// Dev-only worst-case data switch. Rewrites oRPC responses at the client boundary so any screen
// can be checked against realistic worst-case values without touching component code.

export const DATA_MODES = ["demo", "worst", "empty", "one", "huge"] as const;
export type DataMode = (typeof DATA_MODES)[number];

const STORAGE_KEY = "bb-data-mode";
const SEARCH_PARAM = "data";

function isDataMode(value: string | null): value is DataMode {
	return DATA_MODES.some((mode) => mode === value);
}

export function readDataMode(): DataMode {
	if (typeof window === "undefined") return "demo";
	const fromUrl = new URL(window.location.href).searchParams.get(SEARCH_PARAM);
	if (isDataMode(fromUrl)) {
		window.localStorage.setItem(STORAGE_KEY, fromUrl);
		return fromUrl;
	}
	const stored = window.localStorage.getItem(STORAGE_KEY);
	return isDataMode(stored) ? stored : "demo";
}

const listeners = new Set<() => void>();

export function subscribeDataMode(listener: () => void) {
	listeners.add(listener);
	return () => listeners.delete(listener);
}

export function writeDataMode(mode: DataMode) {
	window.localStorage.setItem(STORAGE_KEY, mode);
	for (const listener of listeners) listener();
	const url = new URL(window.location.href);
	if (mode === "demo") url.searchParams.delete(SEARCH_PARAM);
	else url.searchParams.set(SEARCH_PARAM, mode);
	window.history.replaceState(window.history.state, "", url);
}

const PERSON_NAMES = [
	"Muhammad Rizky Ramadhan Putra Wijayakusuma",
	"Jo",
	"I Gusti Ngurah Bagus Putu Wirawan Adnyana",
	"Sukarno",
	"Aleksandra Wiśniewska-Kowalczyk",
	"Đặng Thị Ngọc Hân",
	"🦊 Fox",
	"  Siti   Nurhaliza ",
];

const LABELS = [
	"Universitas Islam Negeri Sunan Gunung Djati Bandung — Pendidikan Guru Madrasah Ibtidaiyah",
	"TPS",
	"Pendidikan Guru Pendidikan Anak Usia Dini (PG-PAUD) Kelas Internasional",
	"Penalaran Matematika & Literasi Bahasa Inggris: <Paket> Intensif",
	"Kesejahteraanmasyarakatberkelanjutan",
	"Try Out UTBK SNBT 2027 Gelombang Kedua — Paket Super Intensif (Revisi v12)",
	"X",
	"Teknik Perencanaan Wilayah dan Kota",
];

const EMAILS = [
	"muhammad.rizky.ramadhan.putra.wijayakusuma@mahasiswa.universitas-indonesia.example.com",
	"a@b.test",
	"siswa+tryout-gelombang-2@example.com",
	"ops@sub.department.region.example.test",
];

const LONG_TEXT = [
	"Sebuah kereta berangkat dari Stasiun Gambir pukul 06.15 dengan kecepatan rata-rata 72 km/jam, sementara kereta kedua berangkat dari Stasiun Tugu Yogyakarta pukul 07.40 dengan kecepatan 90 km/jam menuju arah yang berlawanan. Jika jarak kedua stasiun adalah 512 km, pada pukul berapakah kedua kereta berpapasan, dan berapa jarak yang telah ditempuh kereta pertama saat itu? &amp; **bukan tebal**",
	"",
	"Baris satu\nBaris dua",
	"Pertanggungjawabannya_tidak_dapat_dipisahkan_dari_keberlangsungan_ekosistem_pendidikan_nasional",
];

const CODES = ["BIMBELBETA2027SNBTGELOMBANGDUA", "A1", "PROMO-RAMADHAN-50", "x"];

const SCORES = [999.99, 0, 1, 412.3333333, 1000];
const COUNTS = [12_847, 0, 1, 1_000_000, 7];
const MONEY = [1_234_567_890, 0, 1, 99_999_999];
const TRENDS = [1250, -100, 0, -3.5];
const PERCENTS = [100, 0, 99.99, 0.01];

const PERSON_PATH = /^admin\/users|ranking/;

const STRING_FIELDS: Record<string, (index: number, personPath: boolean) => string> = {
	name: (index, personPath) => pick(personPath ? PERSON_NAMES : LABELS, index),
	userName: (index) => pick(PERSON_NAMES, index),
	title: (index) => pick(LABELS, index),
	contentTitle: (index) => pick(LABELS, index),
	subjectName: (index) => pick(LABELS, index),
	shortName: (index) => pick(LABELS, index),
	subjectShortName: (index) => pick(LABELS, index),
	studyProgram: (index) => pick(LABELS, index),
	targetUniversityName: (index) => pick(LABELS, index),
	targetStudyProgramName: (index) => pick(LABELS, index + 2),
	activeSubtestName: (index) => pick(LABELS, index),
	location: (index) => pick(LABELS, index),
	email: (index) => pick(EMAILS, index),
	userEmail: (index) => pick(EMAILS, index),
	description: (index) => pick(LONG_TEXT, index),
	questionPreview: (index) => pick(LONG_TEXT, index),
	message: (index) => pick(LONG_TEXT, index),
	code: (index) => pick(CODES, index),
	price: (index) => String(pick(MONEY, index)),
	amount: (index) => String(pick(MONEY, index)),
};

const NUMBER_FIELDS: Record<string, readonly number[]> = {
	score: SCORES,
	totalScore: SCORES,
	maxScore: SCORES,
	passingGrade: SCORES,
	scoreMin: SCORES,
	scoreMax: SCORES,
	questionCount: COUNTS,
	attemptCount: COUNTS,
	totalUsers: COUNTS,
	totalParticipants: COUNTS,
	totalContent: COUNTS,
	premiumUsers: COUNTS,
	programCount: COUNTS,
	subtestCount: COUNTS,
	totalQuestions: COUNTS,
	correctCount: COUNTS,
	essayQuestions: COUNTS,
	rank: COUNTS,
	maxUses: COUNTS,
	balance: COUNTS,
	premiumDays: COUNTS,
	materialsCompleted: COUNTS,
	monthlyRevenue: MONEY,
	amount: MONEY,
	usersTrend: TRENDS,
	revenueTrend: TRENDS,
	percentile: PERCENTS,
};

const IMAGE_FIELDS = new Set(["image", "logo", "submittedImageUrl"]);
const COUNT_FIELDS = new Set(
	Object.entries(NUMBER_FIELDS).flatMap(([key, values]) => (values === COUNTS ? [key] : [])),
);

function pick<T>(values: readonly T[], index: number) {
	return values[index % values.length] ?? values[0];
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value) && !(value instanceof Date);
}

// oxlint-disable-next-line quality/no-unknown-returns -- rewrites any decoded oRPC response, which the interceptor types as unknown
function worst(value: unknown, index: number, personPath: boolean): unknown {
	if (Array.isArray(value)) return value.map((item, itemIndex) => worst(item, itemIndex, personPath));
	if (!isRecord(value)) return value;
	return Object.fromEntries(
		Object.entries(value).map(([key, field]) => {
			const stringField = STRING_FIELDS[key];
			if (typeof field === "string" && stringField) return [key, stringField(index, personPath)];
			const numbers = NUMBER_FIELDS[key];
			if (typeof field === "number" && numbers) return [key, pick(numbers, index)];
			if (IMAGE_FIELDS.has(key) && index % 2 === 0) return [key, "https://example.com/missing-avatar-404.png"];
			if (IMAGE_FIELDS.has(key)) return [key, null];
			return [key, worst(field, index, personPath)];
		}),
	);
}

// oxlint-disable-next-line quality/no-unknown-returns -- rewrites any decoded oRPC response, which the interceptor types as unknown
function shapeCollections(value: unknown, mode: "empty" | "one" | "huge"): unknown {
	if (Array.isArray(value)) {
		const items = value.map((item) => shapeCollections(item, mode));
		if (mode === "empty") return [];
		if (mode === "one") return items.slice(0, 1);
		if (items.length === 0) return items;
		return Array.from({ length: 1000 }, (_, index) => withUniqueId(items[index % items.length], index));
	}
	if (!isRecord(value)) return value;
	return Object.fromEntries(
		Object.entries(value).map(([key, field]) => {
			if (typeof field === "number" && COUNT_FIELDS.has(key)) {
				if (mode === "empty") return [key, 0];
				if (mode === "one") return [key, 1];
				return [key, 1000];
			}
			return [key, shapeCollections(field, mode)];
		}),
	);
}

function withUniqueId(item: unknown, index: number) {
	if (!isRecord(item) || index === 0) return item;
	const { id } = item;
	if (typeof id === "number") return { ...item, id: id + index * 1_000_000 };
	if (typeof id === "string") return { ...item, id: `${id}-${index}` };
	return item;
}

export function applyDataMode(output: unknown, path: readonly string[]) {
	const mode = readDataMode();
	if (mode === "demo") return output;
	if (mode === "worst") return worst(output, 0, PERSON_PATH.test(path.join("/")));
	return shapeCollections(output, mode);
}
