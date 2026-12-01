import express from "express";
import wordController from "../controllers/word.controller.js";
import validate from "../middlewares/validate.js";
import {
  wordIdValidator,
  wordOrderValidators,
  wordUpdateValidators,
  wordValidators,
} from "../validators/word.validator.js";
import translationRouter from "./translation.router.js";

const router = express.Router({ mergeParams: true });

router.post("/", wordValidators(), validate, wordController.addWord);

router.patch(
  "/order",
  wordOrderValidators,
  validate,
  wordController.reorderWords,
);

router
  .route("/:wordId")
  .patch(
    wordIdValidator,
    wordUpdateValidators,
    validate,
    wordController.updateWord,
  )
  .delete(wordIdValidator, validate, wordController.removeWord);

router.use(
  "/:wordId/translations",
  wordIdValidator,
  validate,
  translationRouter,
);

export default router;
