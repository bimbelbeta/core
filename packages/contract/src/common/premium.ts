export function hasActivePremium(premiumExpiresAt: Date | null | undefined, now = new Date()) {
	return !!premiumExpiresAt && new Date(premiumExpiresAt).getTime() > now.getTime();
}
