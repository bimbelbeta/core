import { adminImplementer } from "@/lib/router-definition";
import { questionService } from "./service";

const admin = adminImplementer;

const create = admin.admin.tryout.questions.create.handler(async ({ input }) => {
	const { id } = await questionService.createQuestion(input);
	return { message: "Soal berhasil dibuat", id };
});

const list = admin.admin.tryout.questions.list.handler(async ({ input }) => {
	return await questionService.getQuestions(input);
});

const listSimilar = admin.admin.tryout.questions.listSimilar.handler(async ({ input }) => {
	return { items: await questionService.getSimilarQuestions(input) };
});

const find = admin.admin.tryout.questions.find.handler(async ({ input }) => {
	return await questionService.getQuestion(input);
});

const update = admin.admin.tryout.questions.update.handler(async ({ input }) => {
	await questionService.updateQuestion(input);
	return { message: "Soal berhasil diperbarui" };
});

const remove = admin.admin.tryout.questions.remove.handler(async ({ input }) => {
	await questionService.removeQuestion(input);
	return { message: "Soal berhasil dihapus" };
});

const listImages = admin.admin.tryout.questions.listImages.handler(async ({ input }) => {
	return await questionService.getQuestionImages(input);
});

const createImageUpload = admin.admin.tryout.questions.createImageUpload.handler(({ input }) => {
	return questionService.createImageUpload(input);
});

const createChoice = admin.admin.tryout.questions.createChoice.handler(async ({ input }) => {
	const { id } = await questionService.createChoice(input);
	return { message: "Pilihan jawaban berhasil dibuat", id };
});

const updateChoice = admin.admin.tryout.questions.updateChoice.handler(async ({ input }) => {
	await questionService.updateChoice(input);
	return { message: "Pilihan jawaban berhasil diperbarui" };
});

const removeChoice = admin.admin.tryout.questions.removeChoice.handler(async ({ input }) => {
	await questionService.removeChoice(input);
	return { message: "Pilihan jawaban berhasil dihapus" };
});

export const questionAdminRouter = {
	create,
	list,
	listSimilar,
	find,
	update,
	remove,
	listImages,
	createImageUpload,
	createChoice,
	updateChoice,
	removeChoice,
};
