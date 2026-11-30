import express from "express";
import vocabularyController from "../controllers/vocabulary.controller.js";
import wordController from "../controllers/word.controller.js";
import validate from "../middlewares/validate.js";
import uploadFile from "../middlewares/upload.js";
import {
  createVocabularyFileValidators,
  updateVocabularyFileValidators,
} from "../validators/vocabulary.validator.js";
import { wordSearchValidators } from "../validators/word.validator.js";
import { vocabularyImportValidators } from "../validators/vocabulary-import.validator.js";
import wordRouter from "./word.router.js";

const router = express.Router();

router
  .route("/")
  .get(vocabularyController.getAllVocabularyFiles)
  .post(
    createVocabularyFileValidators,
    validate,
    vocabularyController.createVocabularyFile,
  );

router.get("/bookmarked", vocabularyController.getBookmarkedFile);

router
  .route("/:fileId")
  .get(vocabularyController.getVocabularyFileById)
  .patch(
    updateVocabularyFileValidators,
    validate,
    vocabularyController.updateVocabularyFile,
  )
  .delete(vocabularyController.deleteVocabularyFile);

router.post(
  "/import/preview",
  uploadFile,
  vocabularyController.previewVocabularyImport,
);

router.post(
  "/import",
  vocabularyImportValidators,
  validate,
  vocabularyController.importReviewedWords,
);

router.get(
  "/words/search",
  wordSearchValidators,
  validate,
  wordController.searchWords,
);

router.use("/:fileId/words", wordRouter);

export default router;
