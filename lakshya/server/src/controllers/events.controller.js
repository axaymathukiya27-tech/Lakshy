import { success, error } from '../utils/response.js';
import {
  getAllEvents as getAllEventsConfig,
  getEventBySlug as getEventBySlugConfig,
  getEventExtraFields,
  getEnrichedEvent,
} from '../services/eventConfig.service.js';
import Registration from '../models/Registration.js';

export const getAllEvents = async (req, res, next) => {
  try {
    const events = getAllEventsConfig().map(e => getEnrichedEvent(e));
    return success(res, { events }, 'Events fetched');
  } catch (err) {
    next(err);
  }
};

export const getEventBySlug = async (req, res, next) => {
  try {
    const event = getEventBySlugConfig(req.params.slug);
    if (!event) return error(res, 'Event not found', 404);
    return success(res, { event: getEnrichedEvent(event) }, 'Event fetched');
  } catch (err) {
    next(err);
  }
};

export const getEventFields = async (req, res, next) => {
  try {
    const event = getEventBySlugConfig(req.params.slug);
    if (!event) return error(res, 'Event not found', 404);
    const fields = getEventExtraFields(event._id);
    return success(res, { fields }, 'Event fields fetched');
  } catch (err) {
    next(err);
  }
};

export const getEventSpots = async (req, res, next) => {
  try {
    const event = getEventBySlugConfig(req.params.slug);
    if (!event) return error(res, 'Event not found', 404);

    const capacity = event.capacity || null;
    if (!capacity) {
      return success(res, { capacity: null, registeredCount: 0, spotsLeft: null }, 'No capacity limit');
    }

    const registeredCount = await Registration.countDocuments({
      eventId: event._id,
      status: { $ne: 'cancelled' },
    });

    return success(res, {
      capacity,
      registeredCount,
      spotsLeft: Math.max(0, capacity - registeredCount),
    }, 'Spots fetched');
  } catch (err) {
    next(err);
  }
};
