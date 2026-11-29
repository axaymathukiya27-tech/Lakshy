import User from '../models/User.js';
import Registration from '../models/Registration.js';
import Ticket from '../models/Ticket.js';
import Team from '../models/Team.js';
import { success, error } from '../utils/response.js';
import { populateEventRefMany } from '../services/eventConfig.service.js';

export const getProfile = async (req, res) => {
  return success(res, { user: req.user.toPublicJSON() }, 'Profile fetched');
};

import bcrypt from 'bcryptjs';

export const updateProfile = async (req, res, next) => {
  try {
    const allowedFields = ['name', 'phone', 'college', 'branch', 'year', 'gender'];
    const updates = {};
    
    for (const f of allowedFields) {
      if (req.body[f] !== undefined && req.body[f] !== '') {
        updates[f] = req.body[f];
      }
    }

    if (Object.keys(updates).length === 0) {
      return error(res, 'No valid fields provided for update', 400);
    }

    const user = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true,
    });

    return success(res, { user: user.toPublicJSON() }, 'Profile updated');
  } catch (err) {
    next(err);
  }
};

export const changePassword = async (req, res, next) => {
  try {
    const { oldPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id).select('+passwordHash');

    // 1. Verify old password
    const isMatch = await user.comparePassword(oldPassword);
    if (!isMatch) {
      return error(res, 'Current password is incorrect', 401);
    }

    // 2. Hash and update password
    const passwordHash = await bcrypt.hash(newPassword, 12);
    await User.findByIdAndUpdate(user._id, { passwordHash });

    return success(res, null, 'Password changed successfully');
  } catch (err) {
    next(err);
  }
};

export const getMyEvents = async (req, res, next) => {
  try {
    const registrations = await Registration.find({
      userId: req.user._id,
      status: { $ne: 'cancelled' },
    })
      .populate('teamId', 'teamName leaderId')
      .sort({ createdAt: -1 })
      .lean();

    const regsWithEvent = populateEventRefMany(registrations, {
      refKey: 'eventId',
      select: 'title slug category isFlagship date venue tagline iconKey registrationFee pricingConfig',
    });

    const events = await Promise.all(regsWithEvent.map(async (r) => {
      let leaderStatus = r.status;
      if (r.teamId && r.teamId.leaderId) {
        if (String(r.teamId.leaderId) !== String(r.userId)) {
          const leaderReg = await Registration.findOne({
            userId: r.teamId.leaderId,
            eventId: r.eventId._id,
            status: { $ne: 'cancelled' }
          }).lean();
          if (leaderReg) {
            leaderStatus = leaderReg.status;
          }
        }
      }

      return {
        registrationId: r._id,
        status: r.status,
        team: r.teamId ? r.teamId.teamName : null,
        teamId: r.teamId || null, // Pass full team object (with leaderId)
        referralCodeUsed: r.referralCodeUsed || null,
        registeredAt: r.createdAt,
        event: r.eventId,
        leaderStatus,
      };
    }));

    return success(res, { events }, 'Registered events fetched');
  } catch (err) {
    next(err);
  }
};

export const getMyTickets = async (req, res, next) => {
  try {
    // Find all teams the user belongs to (as leader or member) via their registrations
    const myRegistrations = await Registration.find({
      userId: req.user._id,
      teamId: { $ne: null },
      status: { $ne: 'cancelled' }
    }).select('teamId').lean();

    const myTeamIds = [...new Set(myRegistrations.map((r) => r.teamId).filter(Boolean))];

    const tickets = await Ticket.find({
      $or: [
        { userId: req.user._id },
        { teamId: { $in: myTeamIds } }
      ],
      status: { $ne: 'cancelled' }
    })
      .populate('teamId', 'teamName leaderId')
      .populate('userId', 'name email')
      .populate({
        path: 'registrationId',
        select: 'status'
      })
      .sort({ issuedAt: -1 })
      .lean();

    // Keep tickets unless registration is explicitly invalid for entry.
    // Members imported from Unstop / pre-payment flows often stay `pending` while a valid ticket
    // already exists; excluding non-(confirmed|selected) hid teammates' passes while the leader was confirmed.
    const confirmedTickets = tickets.filter((t) => {
      if (!t.registrationId) return true;
      const st = t.registrationId.status;
      return !['cancelled', 'waitlisted'].includes(st);
    });

    const ticketsWithEvent = populateEventRefMany(confirmedTickets, {
      refKey: 'eventId',
      select: 'title slug category isFlagship date venue',
    });

    return success(res, { tickets: ticketsWithEvent }, 'Tickets fetched');
  } catch (err) {
    next(err);
  }
};
