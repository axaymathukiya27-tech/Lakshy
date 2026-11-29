const Registration = require('../models/Registration');
const Team = require('../models/Team');
const TeamMember = require('../models/TeamMember');
const Event = require('../models/Event');
const Ticket = require('../models/Ticket');
const Payment = require('../models/Payment');
const AppError = require('../middleware/AppError');
const { v4: uuidv4 } = require('uuid');
const QRCode = require('qrcode');

const { normalizeReferralCode } = require('../utils/referralCode');

const getRegistrations = async (query = {}, viewer = null) => {
  const { page = 1, limit = 20, eventId, status, search, referralCode, editionId } = query;
  const filter = {};
  if (editionId) filter.editionId = editionId;

  // Role-based scoping
  if (viewer && viewer.role === 'coordinator') {
    const assignedEvents = (viewer.assignedEvents || []).map(id => id.toString());
    if (eventId) {
      if (!assignedEvents.includes(eventId.toString())) {
        // Requested an event they don't coordinate — limit to assigned only
        filter.eventId = { $in: assignedEvents };
      } else {
        filter.eventId = eventId;
      }
    } else {
      filter.eventId = { $in: assignedEvents };
    }
  } else if (eventId) {
    filter.eventId = eventId;
  }
  if (status) filter.status = status;
  if (referralCode) {
    const n = normalizeReferralCode(referralCode);
    if (n) filter.referralCodeUsed = n;
  }

  // Search by participant name or email
  if (search) {
    const User = require('../models/User');
    const matchingUsers = await User.find({
      $or: [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
      ],
    }).select('_id');
    const matchedUserIds = matchingUsers.map((u) => u._id);

    const groupTeamsReq = query.groupTeams === 'true' || query.groupTeams === true;

    if (groupTeamsReq) {
      // Find teams matching by teamName within authorized event scope
      const matchingTeamsByName = await Team.find({
        eventId: filter.eventId,
        teamName: { $regex: search, $options: 'i' }
      }).select('_id leaderId');
      
      const teamIdsBySearch = matchingTeamsByName.map(t => t._id);
      const leaderIdsByTeamSearch = matchingTeamsByName.map(t => t.leaderId);

      // Find team IDs where at least one member matches the user search
      const matchedRegs = await Registration.find({
        eventId: filter.eventId,
        userId: { $in: matchedUserIds }
      }).select('teamId userId');

      const involvedTeamIdsFromMembers = matchedRegs.filter(r => r.teamId).map(r => r.teamId);
      const soloMatchedUserIds = matchedRegs.filter(r => !r.teamId).map(r => r.userId);

      // Find the leaders of teams matched by member search
      const teamsByMemberSearch = await Team.find({ _id: { $in: involvedTeamIdsFromMembers } }).select('leaderId');
      const leaderUserIdsFromMembers = teamsByMemberSearch.map(t => t.leaderId);

      // Final filter: matching solo users OR leaders of teams matched by member OR leaders of teams matched by name
      filter.userId = { $in: [...soloMatchedUserIds, ...leaderUserIdsFromMembers, ...leaderIdsByTeamSearch] };
    } else {
      filter.userId = { $in: matchedUserIds };
    }
  }

  console.log(`[getRegistrations] Filter evaluating:`, JSON.stringify(filter));
  const skip = (Number(page) - 1) * Number(limit);
  const [registrations, total] = await Promise.all([
    Registration.find(filter)
      .skip(skip)
      .limit(Number(limit))
      .sort({ createdAt: -1 })
      .populate('userId', 'name email phone college branch year')
      .populate('eventId', 'title slug eventType registrationFee isPaid')
      .populate({
        path: 'teamId',
        populate: { path: 'leaderId', select: 'name email' },
      }),
    Registration.countDocuments(filter),
  ]);

  // Batch-fetch team members for registrations that have a team
  const teamIds = registrations
    .filter((r) => r.teamId)
    .map((r) => r.teamId._id);

  let teamMembersMap = {};
  if (teamIds.length > 0) {
    const members = await TeamMember.find({ teamId: { $in: teamIds } })
      .populate('userId', 'name email')
      .lean();
    for (const m of members) {
      const tid = m.teamId.toString();
      if (!teamMembersMap[tid]) teamMembersMap[tid] = [];
      teamMembersMap[tid].push(m);
    }
  }

  // Attach team members to each registration (convert to plain objects)
  const enriched = registrations.map((r) => {
    const plain = r.toObject();
    if (plain.teamId) {
      plain.teamMembers = teamMembersMap[plain.teamId._id.toString()] || [];
    }
    return plain;
  });

  // If grouping teams, we might need the actual participant counts for the dashboard
  let stats = null;
  const isGrouping = query.groupTeams === 'true' || query.groupTeams === true;
  if (isGrouping && eventId) {
    const [allRegs, checkedIn] = await Promise.all([
      Registration.countDocuments({ eventId, status: { $ne: 'cancelled' } }),
      Registration.countDocuments({ eventId, status: { $ne: 'cancelled' }, checkedIn: true })
    ]);
    stats = { totalParticipants: allRegs, totalCheckedIn: checkedIn };
  }

  console.log(`[getRegistrations] returning ${enriched.length} records. Stats:`, stats);
  return { registrations: enriched, total, page: Number(page), pages: Math.ceil(total / Number(limit)), stats };
};

const getRegistrationById = async (id) => {
  const reg = await Registration.findById(id)
    .populate('userId', 'name email phone college branch year')
    .populate('eventId', 'title slug eventType isPaid registrationFee')
    .populate({
      path: 'teamId',
      populate: { path: 'leaderId', select: 'name email' },
    });
  if (!reg) throw new AppError('Registration not found', 404, 'REGISTRATION_NOT_FOUND');
  return reg;
};

const register = async ({ userId, eventId, teamName, registrationData, editionId = null }) => {
  const event = await Event.findById(eventId);
  if (!event) throw new AppError('Event not found', 404, 'EVENT_NOT_FOUND');

  // Authoritative edition ownership contract
  if (editionId) {
    if (!event.editionId || String(event.editionId) !== String(editionId)) {
      throw new AppError('Event does not belong to the selected festival edition.', 400, 'EDITION_MISMATCH');
    }
  }
  const resolvedEditionId = editionId || event.editionId || null;

  if (!event.isRegistrationOpen) throw new AppError('Registration is closed for this event', 400, 'REGISTRATION_CLOSED');

  const existing = await Registration.findOne({ userId, eventId });
  if (existing) throw new AppError('You are already registered for this event', 409, 'ALREADY_REGISTERED');

  // Check capacity
  const count = await Registration.countDocuments({ eventId, status: { $ne: 'cancelled' } });
  if (count >= event.capacity) throw new AppError('This event is at full capacity. No more registrations can be accepted.', 400, 'EVENT_FULL');

  let teamId = null;
  if (event.eventType === 'team') {
    const team = await Team.create({
      eventId,
      leaderId: userId,
      teamName: teamName || `Team-${userId}`,
      editionId: resolvedEditionId,
    });
    await TeamMember.create({ teamId: team._id, userId, status: 'accepted' });
    teamId = team._id;
  }

  const registration = await Registration.create({
    userId,
    eventId,
    teamId,
    registrationData,
    status: event.isPaid ? 'pending' : 'confirmed',
    editionId: resolvedEditionId,
  });

  // Generate ticket if event is free / immediately confirmed
  if (!event.isPaid) {
    const ticketId = uuidv4();
    const qrData = await QRCode.toDataURL(ticketId);
    await Ticket.create({
      ticketId,
      userId,
      eventId,
      registrationId: registration._id,
      teamId,
      qrData,
      editionId: resolvedEditionId,
    });
    if (event.isPaid === false) {
      await Payment.create({
        userId,
        eventId,
        amount: 0,
        status: 'completed',
        editionId: resolvedEditionId,
      });
    }
  }

  return registration;
};

const { writeAuditLog } = require('../middleware/auditLog');

const cancelRegistration = async (regId, adminId, reqMeta = {}, { editionId = null } = {}) => {
  const editionScope = editionId ? { editionId } : {};
  const before = await Registration.findOneAndUpdate(
    { _id: regId, ...editionScope, status: { $ne: 'cancelled' } },
    { $set: { status: 'cancelled' } },
    { new: false }
  ).lean();

  if (!before) {
    const exists = await Registration.findOne({ _id: regId, ...editionScope }).select('status').lean();
    if (!exists) throw new AppError('Registration not found', 404, 'REGISTRATION_NOT_FOUND');
    throw new AppError('Registration already cancelled', 400, 'ALREADY_CANCELLED');
  }

  // Cancel linked ticket
  await Ticket.updateMany(
    { userId: before.userId, eventId: before.eventId, status: 'valid', ...editionScope },
    { status: 'cancelled' }
  );

  const reg = await Registration.findById(regId);
  await writeAuditLog({
    adminId,
    action: 'CANCEL_REGISTRATION',
    entityType: 'Registration',
    entityId: before._id,
    before,
    after: reg ? reg.toObject() : null,
    ip: reqMeta.ip,
    userAgent: reqMeta.userAgent,
  });

  return reg;
};

const deleteRegistration = async (regId, adminId, reqMeta = {}, { editionId = null } = {}) => {
  const editionScope = editionId ? { editionId } : {};
  const snap = await Registration.findOneAndDelete({ _id: regId, ...editionScope }).lean();
  if (!snap) throw new AppError('Registration not found', 404, 'REGISTRATION_NOT_FOUND');

  // 1. Delete associated Ticket
  await Ticket.deleteMany({ userId: snap.userId, eventId: snap.eventId, ...editionScope });

  // 2. Handle Team-related records
  if (snap.teamId) {
    const team = await Team.findOne({ _id: snap.teamId, ...editionScope });
    // If this user is the leader, delete the whole team
    if (team && team.leaderId.toString() === snap.userId.toString()) {
      await TeamMember.deleteMany({ teamId: team._id });
      await Team.findOneAndDelete({ _id: team._id, ...editionScope });
    } else {
      // Otherwise just remove this user from the team
      await TeamMember.deleteOne({ teamId: snap.teamId, userId: snap.userId });
    }
  }

  // 3. Handle HackathonTeam records if any
  const HackathonTeam = require('../models/HackathonTeam');
  await HackathonTeam.deleteMany({ registrationId: snap._id });

  await writeAuditLog({
    adminId,
    action: 'DELETE_REGISTRATION',
    entityType: 'Registration',
    entityId: regId,
    before: snap,
    after: null,
    ip: reqMeta.ip,
    userAgent: reqMeta.userAgent,
  });

  return { success: true };
};

const resendTicketEmail = async (regId, adminId, reqMeta = {}, { editionId = null } = {}) => {
  const editionScope = editionId ? { editionId } : {};
  const reg = await Registration.findOne({ _id: regId, ...editionScope })
    .populate('userId', 'name email')
    .populate('eventId', 'title');
  if (!reg) throw new AppError('Registration not found', 404, 'REGISTRATION_NOT_FOUND');
  if (reg.status !== 'confirmed') throw new AppError('Can only resend for confirmed registrations', 400, 'NOT_CONFIRMED');

  const ticket = await Ticket.findOne({ userId: reg.userId._id, eventId: reg.eventId._id, ...editionScope });
  if (!ticket) throw new AppError('No ticket found for this registration', 404, 'TICKET_NOT_FOUND');

  // Log the resend action (actual email sending depends on your mail service integration)
  await writeAuditLog({
    adminId,
    action: 'RESEND_TICKET_EMAIL',
    entityType: 'Registration',
    entityId: reg._id,
    before: null,
    after: { ticketId: ticket.ticketId, email: reg.userId.email },
    ip: reqMeta.ip,
    userAgent: reqMeta.userAgent,
  });

  return { message: 'Ticket email resend triggered', ticketId: ticket.ticketId, email: reg.userId.email };
};

const markAttendance = async (regId, adminId, reqMeta = {}, { editionId = null } = {}) => {
  const editionScope = editionId ? { editionId } : {};
  const now = new Date();
  const before = await Registration.findOneAndUpdate(
    { _id: regId, ...editionScope },
    { $set: { checkedIn: true, checkedInAt: now, checkedInBy: adminId } },
    { new: false }
  ).lean();
  if (!before) throw new AppError('Registration not found', 404, 'REGISTRATION_NOT_FOUND');

  // Also mark linked ticket as used
  await Ticket.findOneAndUpdate(
    { userId: before.userId, eventId: before.eventId, status: 'valid', ...editionScope },
    { $set: { status: 'used', scannedAt: now, scannedBy: adminId } }
  );

  const reg = await Registration.findById(regId);
  await writeAuditLog({
    adminId,
    action: 'MARK_ATTENDANCE',
    entityType: 'Registration',
    entityId: before._id,
    before,
    after: reg ? reg.toObject() : null,
    ip: reqMeta.ip,
    userAgent: reqMeta.userAgent,
  });

  return reg;
};

module.exports = { getRegistrations, getRegistrationById, register, cancelRegistration, deleteRegistration, resendTicketEmail, markAttendance };
