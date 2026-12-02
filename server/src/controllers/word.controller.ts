import wordService from "../services/word.service.js";
import bookmarkService from "../services/bookmark.service.js";
import asyncWrapper from "../middlewares/async-wrapper.js";
import type {
  IWordInput,
  IWordUpdateInput,
} from "../types/vocabulary.types.js";

const addWord = asyncWrapper(async (req, res) => {
  const data = await wordService.addWordToVocabularyFile(
    req.params.fileId as string,
    req.body as IWordInput,
  );

  res.status(200).json({
    status: "success",
    data,
  });
});

const updateWord = asyncWrapper(async (req, res) => {
  const data = await wordService.updateWordInVocabularyFile(
    req.params.fileId as string,
    req.params.wordId as string,
    req.body as IWordUpdateInput,
  );

  res.status(200).json({
    status: "success",
    data,
  });
});

const removeWord = asyncWrapper(async (req, res) => {
  await wordService.removeWordFromVocabularyFile(
    req.params.fileId as string,
    req.params.wordId as string,
  );

  res.status(204).send();
});

const reorderWords = asyncWrapper(async (req, res) => {
  const data = await wordService.reorderWordsInVocabularyFile(
    req.params.fileId as string,
    req.body.wordIds as string[],
  );

  res.status(200).json({
    status: "success",
    data,
  });
});

const searchWords = asyncWrapper(async (req, res) => {
  const query = req.query.q as string;
  const scope = req.query.scope as string | undefined;
  const data =
    scope === "bookmarked"
      ? await bookmarkService.searchBookmarkedWords(query)
      : await wordService.searchWordsInVocabularyFiles(query);

  res.status(200).json({
    status: "success",
    data,
  });
});

export default {
  addWord,
  updateWord,
  removeWord,
  reorderWords,
  searchWords,
};
