import { Types } from "mongoose";
import bookmarkOrderModel from "../models/bookmark-order.model.js";
import vocabularyModel from "../models/vocabulary.model.js";
import AppError from "../utils/app-error.js";
import type { IBookmarkedWord } from "../types/vocabulary.types.js";
import normalizeTextForComparison from "../utils/normalize-for-comparison.js";

const getCurrentBookmarkedWords = async (): Promise<IBookmarkedWord[]> => {
  const vocabularyFiles = await vocabularyModel.find({
    "words.isBookmarked": true,
  });

  return vocabularyFiles.flatMap((vocabularyFile) =>
    vocabularyFile.words
      .filter((word) => word.isBookmarked)
      .map((word) => ({
        _id: word._id,
        germanWord: word.germanWord,
        isBookmarked: word.isBookmarked,
        translations: word.translations,
        vocabularyFileId: vocabularyFile._id,
        vocabularyFileName: vocabularyFile.name,
      })),
  );
};

const getOrderedBookmarkedWords = async (): Promise<IBookmarkedWord[]> => {
  const words = await getCurrentBookmarkedWords();
  const wordsById = new Map(
    words.map((word) => [word._id.toString(), word]),
  );
  const order = await bookmarkOrderModel.findOne({ key: "bookmarked" });
  const currentIds = new Set(wordsById.keys());
  const orderedWordIds = (order?.wordIds ?? []).filter((wordId) =>
    currentIds.has(wordId.toString()),
  );
  const orderedIds = new Set(orderedWordIds.map((wordId) => wordId.toString()));

  words.forEach((word) => {
    if (!orderedIds.has(word._id.toString())) {
      orderedWordIds.push(word._id);
    }
  });

  return orderedWordIds.map((wordId) => wordsById.get(wordId.toString())!);
};

const reorderBookmarkedWords = async (
  wordIds: string[],
): Promise<IBookmarkedWord[]> => {
  const words = await getCurrentBookmarkedWords();
  const wordsById = new Map(
    words.map((word) => [word._id.toString(), word]),
  );
  const normalizedWordIds = wordIds.map((wordId) => wordId.toLowerCase());
  const currentWordIds = words.map((word) => word._id);
  const currentIds = new Set(currentWordIds.map((wordId) => wordId.toString()));
  const uniqueRequestedIds = new Set(normalizedWordIds);

  if (
    normalizedWordIds.length !== currentIds.size ||
    uniqueRequestedIds.size !== normalizedWordIds.length ||
    normalizedWordIds.some((wordId) => !currentIds.has(wordId))
  ) {
    throw new AppError(
      "wordIds must contain every bookmarked word exactly once",
      400,
    );
  }

  const orderedIds = normalizedWordIds.map((wordId) => new Types.ObjectId(wordId));
  await bookmarkOrderModel.findOneAndUpdate(
    { key: "bookmarked" },
    { $set: { wordIds: orderedIds } },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
  );

  return normalizedWordIds.map((wordId) => wordsById.get(wordId)!);
};

const searchBookmarkedWords = async (
  query: string,
): Promise<IBookmarkedWord[]> => {
  const normalizedQuery = normalizeTextForComparison(query);

  if (!normalizedQuery) {
    throw new AppError("Search query cannot be empty", 400);
  }

  const bookmarkedWords = await getOrderedBookmarkedWords();

  return bookmarkedWords.filter((word) =>
    normalizeTextForComparison(word.germanWord).includes(normalizedQuery),
  );
};

export default {
  getOrderedBookmarkedWords,
  reorderBookmarkedWords,
  searchBookmarkedWords,
};
