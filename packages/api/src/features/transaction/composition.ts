import { db } from "@bimbelbeta/db";
import { createCreditRepository } from "@/features/credit/repository";
import { createProductRepository } from "@/features/product/repository";
import { createUserRepository } from "@/features/user/repository";
import { createNotificationService } from "./notification.service";
import { processSuccessfulTransaction } from "./processor";
import { midtransProvider } from "./providers/midtrans";
import { createTransactionRepository } from "./repository";
import { createTransactionService } from "./service";
import { createSubscriptionService } from "./subscription.service";

export const transactionRepository = createTransactionRepository(db);

export const subscriptionService = createSubscriptionService({
	productRepository: createProductRepository(db),
	transactionRepository,
	providerName: midtransProvider.name,
	createCheckout: (input) =>
		midtransProvider.createCheckout({
			...input,
			returnUrl: `${process.env.CORS_ORIGIN || "http://localhost:3000"}/premium`,
		}),
});

export const notificationService = createNotificationService({
	fetchStatus: midtransProvider.fetchStatus,
	getTransactionWithProductByOrderId: transactionRepository.getTransactionWithProductByOrderId,
	updateTransactionStatus: transactionRepository.updateTransactionStatus,
	process: (options) =>
		db.transaction((tx) =>
			processSuccessfulTransaction({
				...options,
				transactionRepository: createTransactionRepository(tx),
				userRepository: createUserRepository(tx),
				creditRepository: createCreditRepository(tx),
			}),
		),
});

export const transactionService = createTransactionService({
	transactionRepository,
	subscriptionService,
	notificationService,
	verifyNotification: midtransProvider.verifyNotification,
});
