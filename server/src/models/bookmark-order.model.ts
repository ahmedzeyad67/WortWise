import mongoose, { Schema } from "mongoose";
import type { IBookmarkOrder } from "../types/vocabulary.types.js";

const bookmarkOrderSchema = new Schema<IBookmarkOrder>({
  key: {
    type: String,
    enum: ["bookmarked"],
    required: true,
    unique: true,
  },
  wordIds: {
    type: [{ type: Schema.Types.ObjectId }],
    default: [],
  },
});

const BookmarkOrder = mongoose.model<IBookmarkOrder>(
  "BookmarkOrder",
  bookmarkOrderSchema,
);

export default BookmarkOrder;
