import mongoose from 'mongoose';

const URL_REGEX = /^https?:\/\/(?:[\w-]+\.)+[\w-]+(?::\d{1,5})?(?:\/[^\s]*)?$/i;

const applicationSchema = new mongoose.Schema(
  {
    company: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
      minLength: [1, 'Company name must be at least 1 character'],
    },
    role: {
      type: String,
      required: [true, 'Role title is required'],
      trim: true,
      minLength: [1, 'Role title must be at least 1 character'],
    },
    type: {
      type: String,
      enum: {
        values: ['Internship', 'Full-Time'],
        message: 'Type must be either Internship or Full-Time',
      },
      default: 'Internship',
    },
    status: {
      type: String,
      enum: {
        values: ['Applied', 'Assessment', 'Interview', 'Offer', 'Rejected'],
        message: 'Status must be Applied, Assessment, Interview, Offer, or Rejected',
      },
      default: 'Applied',
    },
    jobUrl: {
      type: String,
      trim: true,
      default: '',
      validate: {
        validator(value) {
          if (!value) return true;
          return URL_REGEX.test(value);
        },
        message: 'Job URL must be a valid http:// or https:// URL',
      },
    },
    appliedDate: {
      type: Date,
      default: Date.now,
    },
    nextDeadline: {
      type: Date,
      default: null,
    },
    notes: {
      type: String,
      trim: true,
      maxLength: [1000, 'Notes cannot exceed 1000 characters'],
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

const Application = mongoose.models.Application || mongoose.model('Application', applicationSchema);

export default Application;
