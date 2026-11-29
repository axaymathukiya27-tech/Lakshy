import Ticket from '../models/Ticket.js';
import Team from '../models/Team.js';
import { success, error } from '../utils/response.js';
import { populateEventRefMany } from '../services/eventConfig.service.js';

export const getMyTickets = async (req, res, next) => {
  try {
    const ledTeams = await Team.find({ leaderId: req.user._id }).select('_id').lean();
    const ledTeamIds = ledTeams.map((t) => t._id);

    const tickets = await Ticket.find({
      $or: [
        { userId: req.user._id },
        { teamId: { $in: ledTeamIds } },
      ],
      status: { $ne: 'cancelled' },
    })
      .populate('teamId', 'teamName')
      .populate('userId', 'name email')
      .sort({ issuedAt: -1 })
      .lean();

    const ticketsWithEvent = populateEventRefMany(tickets, {
      refKey: 'eventId',
      select: 'title slug category isFlagship date venue organizer',
    });

    return success(res, { tickets: ticketsWithEvent }, 'Tickets fetched');
  } catch (err) {
    next(err);
  }
};

export const getTicketById = async (req, res, next) => {
  try {
    const ticket = await Ticket.findOne({
      ticketId: req.params.ticketId,
      userId: req.user._id,
    })
      .populate('teamId', 'teamName')
      .lean();

    if (!ticket) return error(res, 'Ticket not found', 404);

    const ticketWithEvent = populateEventRefMany([ticket], {
      refKey: 'eventId',
      select: 'title slug category isFlagship date venue organizer tagline',
    })[0];

    return success(res, { ticket: ticketWithEvent }, 'Ticket fetched');
  } catch (err) {
    next(err);
  }
};
