import { query } from 'express-validator';
import { asyncHandler } from '../utils/asyncHandler.js';
import { User } from '../models/User.js';

export const searchUsersValidation = [
  query('q').optional().isString().withMessage('q must be string')
];

export const searchUsers = asyncHandler(async (req, res) => {
  const q = (req.query.q || '').trim();

  const filter = q
    ? {
        $or: [
          { name: { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' } },
          { email: { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' } }
        ]
      }
    : {};

  const users = await User.find(filter).select('name email avatarUrl').limit(20).sort({ name: 1 });

  res.json({ users });
});
