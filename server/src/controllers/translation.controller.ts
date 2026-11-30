import translationService from "../services/translation.service.js";
import asyncWrapper from "../middlewares/async-wrapper.js";

const addTranslation = asyncWrapper(async (req, res) => {
  const data = await translationService.addTranslationToWord(
    req.params.fileId as string,
    req.params.wordId as string,
    req.body.translation as string,
  );

  res.status(200).json({ status: "success", data });
});

const editTranslation = asyncWrapper(async (req, res) => {
  const data = await translationService.editTranslationInWord(
    req.params.fileId as string,
    req.params.wordId as string,
    Number(req.params.translationIndex),
    req.body.translation as string,
  );

  res.status(200).json({ status: "success", data });
});

const removeTranslation = asyncWrapper(async (req, res) => {
  const data = await translationService.removeTranslationFromWord(
    req.params.fileId as string,
    req.params.wordId as string,
    Number(req.params.translationIndex),
  );

  res.status(200).json({ status: "success", data });
});

export default {
  addTranslation,
  editTranslation,
  removeTranslation,
};
