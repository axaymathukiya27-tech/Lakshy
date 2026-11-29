import express from 'express';
const router = express.Router();
import { getMyTickets, getTicketById } from '../controllers/tickets.controller.js';
import authenticate from '../middlewares/auth.js';

router.use(authenticate);

router.get('/', getMyTickets);
router.get('/:ticketId', getTicketById);

export default router;
