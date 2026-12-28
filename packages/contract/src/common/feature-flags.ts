export type FeatureFlags = {
	readonly payments: boolean;
	readonly premiumContentGate: boolean;
	readonly directImageUpload: boolean;
};

export const FEATURE_FLAGS: FeatureFlags = {
	payments: false,
	premiumContentGate: false,
	directImageUpload: true,
};

export const BYPASS_ROLES = ["admin", "superadmin"] as const;

export function isFirstSubject(subjectOrder: number) {
	return subjectOrder === 1;
}

export function isFirstContent(contentOrder: number) {
	return contentOrder === 1;
}

export function canAccessContent(
	userIsPremium: boolean,
	userRole: string | undefined,
	subjectOrder: number,
	contentOrder: number,
	flags: Pick<FeatureFlags, "premiumContentGate"> = FEATURE_FLAGS,
) {
	if (!flags.premiumContentGate) return true;
	if (userIsPremium) return true;
	if (userRole && BYPASS_ROLES.some((role) => role === userRole)) return true;
	return isFirstSubject(subjectOrder) && isFirstContent(contentOrder);
}

export function isSubjectPremium(
	subtestOrder: number,
	userRole?: string,
	userIsPremium?: boolean,
	flags: Pick<FeatureFlags, "premiumContentGate"> = FEATURE_FLAGS,
) {
	if (!flags.premiumContentGate) return false;
	if (userIsPremium) return false;
	if (userRole && BYPASS_ROLES.some((role) => role === userRole)) return false;
	return !isFirstSubject(subtestOrder);
}
