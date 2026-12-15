import mongoose from 'mongoose';
import Application from '../models/Application.js';

const VALID_STATUSES = ['Applied', 'Assessment', 'Interview', 'Offer', 'Rejected'];
const VALID_TYPES = ['Internship', 'Full-Time'];

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const pickApplicationFields = (body = {}) => {
  const payload = {};

  if (typeof body.company === 'string') payload.company = body.company.trim();
  if (typeof body.role === 'string') payload.role = body.role.trim();
  if (typeof body.type === 'string') payload.type = body.type;
  if (typeof body.status === 'string') payload.status = body.status;
  if (typeof body.jobUrl === 'string') payload.jobUrl = body.jobUrl.trim();
  if (typeof body.notes === 'string') payload.notes = body.notes.trim();

  if (body.appliedDate !== undefined && body.appliedDate !== '') {
    payload.appliedDate = body.appliedDate;
  }

  if (body.nextDeadline === null || body.nextDeadline === '') {
    payload.nextDeadline = null;
  } else if (body.nextDeadline !== undefined) {
    payload.nextDeadline = body.nextDeadline;
  }

  return payload;
};

export const getHealth = (req, res) => {
  res.status(200).json({
    status: 'ok',
    timestamp: new Date().toISOString(),
  });
};

export const getApplications = async (req, res, next) => {
  try {
    const { status, type, search } = req.query;
    const filter = {};

    if (typeof status === 'string' && status.trim() && status !== 'All') {
      if (!VALID_STATUSES.includes(status)) {
        return res.status(400).json({
          success: false,
          message: `Invalid status filter. Must be one of: ${VALID_STATUSES.join(', ')}`,
        });
      }
      filter.status = status;
    }

    if (typeof type === 'string' && type.trim() && type !== 'All') {
      if (!VALID_TYPES.includes(type)) {
        return res.status(400).json({
          success: false,
          message: `Invalid type filter. Must be one of: ${VALID_TYPES.join(', ')}`,
        });
      }
      filter.type = type;
    }

    if (typeof search === 'string' && search.trim()) {
      const safeRegex = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [{ company: safeRegex }, { role: safeRegex }];
    }

    const applications = await Application.aggregate([
      { $match: filter },
      {
        $addFields: {
          hasNullDeadline: {
            $cond: [{ $eq: [{ $ifNull: ['$nextDeadline', null] }, null] }, 1, 0],
          },
        },
      },
      { $sort: { hasNullDeadline: 1, nextDeadline: 1, createdAt: -1 } },
      { $project: { hasNullDeadline: 0 } },
    ]);

    return res.status(200).json({
      success: true,
      count: applications.length,
      data: applications,
    });
  } catch (error) {
    return next(error);
  }
};

export const getApplicationStats = async (req, res, next) => {
  try {
    const now = new Date();
    const fortyEightHoursLater = new Date(now.getTime() + 48 * 60 * 60 * 1000);

    const [statusAggregation, urgentApplications] = await Promise.all([
      Application.aggregate([
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
          },
        },
      ]),
      Application.find({
        status: { $nin: ['Offer', 'Rejected'] },
        nextDeadline: {
          $gte: now,
          $lte: fortyEightHoursLater,
        },
      })
        .sort({ nextDeadline: 1 })
        .lean(),
    ]);

    const byStatus = {
      Applied: 0,
      Assessment: 0,
      Interview: 0,
      Offer: 0,
      Rejected: 0,
    };

    for (const item of statusAggregation) {
      if (item._id && Object.prototype.hasOwnProperty.call(byStatus, item._id)) {
        byStatus[item._id] = item.count;
      }
    }

    const total = Object.values(byStatus).reduce((sum, count) => sum + count, 0);
    const positiveStages = byStatus.Assessment + byStatus.Interview + byStatus.Offer;
    const responseRate = total > 0 ? Math.round((positiveStages / total) * 1000) / 10 : 0;

    return res.status(200).json({
      success: true,
      data: {
        total,
        byStatus,
        responseRate,
        urgentApplications,
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const createApplication = async (req, res, next) => {
  try {
    const payload = pickApplicationFields(req.body);

    if (!payload.company || !payload.role) {
      return res.status(400).json({
        success: false,
        message: 'Company and role are required fields',
      });
    }

    const application = await Application.create(payload);

    return res.status(201).json({
      success: true,
      data: application,
    });
  } catch (error) {
    return next(error);
  }
};

export const updateApplication = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid application ID format',
      });
    }

    const updates = pickApplicationFields(req.body);

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No valid update fields provided',
      });
    }

    const updated = await Application.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    });

    if (!updated) {
      return res.status(404).json({
        success: false,
        message: 'Application not found',
      });
    }

    return res.status(200).json({
      success: true,
      data: updated,
    });
  } catch (error) {
    return next(error);
  }
};

export const deleteApplication = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid application ID format',
      });
    }

    const deleted = await Application.findByIdAndDelete(id);

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: 'Application not found',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Application deleted successfully',
      data: { id: deleted._id },
    });
  } catch (error) {
    return next(error);
  }
};
