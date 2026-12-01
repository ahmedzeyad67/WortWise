import { Types } from "mongoose";
import vocabularyModel from "../models/vocabulary.model.js";
import AppError from "../utils/app-error.js";
import type {
  IBookmarkedWord,
  IWord,
  IWordInput,
  IWordUpdateInput,
  IWordWithVocabularyFile,
} from "../types/vocabulary.types.js";
import getWordFromVocabularyFile from "../utils/get-word-from-vocabulary-file.js";
import getUniqueTranslations from "../utils/get-unique-translations.js";
import normalizeTextForComparison from "../utils/normalize-for-comparison.js";
import bookmarkOrderService from "./bookmark-order.service.js";

const addWordToVocabularyFile = async (
  fileId: string,
  wordInput: IWordInput,
): Promise<IWord> => {
  const vocabularyFile = await vocabularyModel.findById(fileId);

  if (!vocabularyFile) {
    throw new AppError("Vocabulary file not found", 404);
  }

  const normalizedGermanWord = normalizeTextForComparison(wordInput.germanWord);
  let existingWord = vocabularyFile.words.find(
    (word) =>
      normalizeTextForComparison(word.germanWord) === normalizedGermanWord,
  );

  if (existingWord) {
    existingWord.translations = getUniqueTranslations(
      existingWord.translations,
      wordInput.translations,
    );
  } else {
    existingWord = {
      _id: new Types.ObjectId(),
      germanWord: wordInput.germanWord.trim(),
      isBookmarked: false,
      translations: getUniqueTranslations([], wordInput.translations),
    };
    vocabularyFile.words.push(existingWord);
  }

  await vocabularyFile.save();

  return existingWord;
};

const updateWordInVocabularyFile = async (
  fileId: string,
  wordId: string,
  updates: IWordUpdateInput,
): Promise<IWord> => {
  if (updates.germanWord === undefined && updates.isBookmarked === undefined) {
    throw new AppError("At least one word field must be provided", 400);
  }

  const { vocabularyFile, word } = await getWordFromVocabularyFile(
    fileId,
    wordId,
  );

  if (updates.germanWord !== undefined) {
    const germanWord = updates.germanWord.trim();
    const normalizedGermanWord = normalizeTextForComparison(germanWord);

    if (!normalizedGermanWord) {
      throw new AppError("German word cannot be empty", 400);
    }

    const duplicateWord = vocabularyFile.words.find(
      (existingWord) =>
        existingWord._id.toString() !== wordId &&
        normalizeTextForComparison(existingWord.germanWord) ===
          normalizedGermanWord,
    );

    if (duplicateWord) {
      throw new AppError(
        "German word already exists in the vocabulary file",
        409,
      );
    }

    word.germanWord = germanWord;
  }

  if (updates.isBookmarked !== undefined) {
    word.isBookmarked = updates.isBookmarked;
  }

  await vocabularyFile.save();

  return word;
};

const removeWordFromVocabularyFile = async (
  fileId: string,
  wordId: string,
): Promise<void> => {
  const { vocabularyFile, word } = await getWordFromVocabularyFile(
    fileId,
    wordId,
  );

  const wordIndex = vocabularyFile.words.findIndex(
    (existingWord) => existingWord._id.toString() === word._id.toString(),
  );

  vocabularyFile.words.splice(wordIndex, 1);
  await vocabularyFile.save();
};

const reorderWordsInVocabularyFile = async (
  fileId: string,
  wordIds: string[],
): Promise<IWord[] | IBookmarkedWord[]> => {
  if (fileId === "bookmarked") {
    return bookmarkOrderService.reorderBookmarkedWords(wordIds);
  }

  const vocabularyFile = await vocabularyModel.findById(fileId);

  if (!vocabularyFile) {
    throw new AppError("Vocabulary file not found", 404);
  }

  const wordsById = new Map(
    vocabularyFile.words.map((word) => [word._id.toString(), word]),
  );
  const normalizedWordIds = wordIds.map((wordId) => wordId.toLowerCase());
  const uniqueWordIds = new Set(normalizedWordIds);

  if (
    normalizedWordIds.length !== vocabularyFile.words.length ||
    uniqueWordIds.size !== normalizedWordIds.length ||
    normalizedWordIds.some((wordId) => !wordsById.has(wordId))
  ) {
    throw new AppError(
      "wordIds must contain every word in the file exactly once",
      400,
    );
  }

  const reorderedWords = normalizedWordIds.map(
    (wordId) => wordsById.get(wordId)!,
  );
  vocabularyFile.words.splice(
    0,
    vocabularyFile.words.length,
    ...reorderedWords,
  );
  await vocabularyFile.save();

  return vocabularyFile.words;
};

const searchWordsInVocabularyFiles = async (
  query: string,
): Promise<IWordWithVocabularyFile[]> => {
  const normalizedQuery = normalizeTextForComparison(query);

  if (!normalizedQuery) {
    throw new AppError("Search query cannot be empty", 400);
  }

  const escapedQuery = normalizedQuery.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");

  const vocabularyFiles = await vocabularyModel.find({
    "words.germanWord": { $regex: escapedQuery, $options: "i" },
  });

  const matchingWords: IWordWithVocabularyFile[] = [];

  vocabularyFiles.forEach((vocabularyFile) => {
    vocabularyFile.words.forEach((word) => {
      if (
        normalizeTextForComparison(word.germanWord).includes(normalizedQuery)
      ) {
        matchingWords.push({
          _id: word._id,
          germanWord: word.germanWord,
          isBookmarked: word.isBookmarked,
          translations: word.translations,
          vocabularyFileId: vocabularyFile._id,
          vocabularyFileName: vocabularyFile.name,
        });
      }
    });
  });

  return matchingWords;
};

export default {
  addWordToVocabularyFile,
  updateWordInVocabularyFile,
  removeWordFromVocabularyFile,
  reorderWordsInVocabularyFile,
  searchWordsInVocabularyFiles,
};
