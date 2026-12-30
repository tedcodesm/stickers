import mongoose, { Schema, Document, Model } from "mongoose";

export interface ISession extends Document {
  token_hash: string;
  user_id: mongoose.Types.ObjectId;
  expires_at: Date;
  createdAt: Date;
  updatedAt: Date;
}

const SessionSchema = new Schema<ISession>(
  {
    token_hash: { type: String, required: true, unique: true },
    user_id: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    expires_at: { type: Date, required: true },
  },
  { timestamps: true }
);

SessionSchema.index({ expires_at: 1 }, { expireAfterSeconds: 0 });

const Session: Model<ISession> =
  mongoose.models.Session || mongoose.model<ISession>("Session", SessionSchema);

export default Session;
