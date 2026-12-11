const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const {
  listTickets,
  getTicketStats,
  getTicketById,
  createTicket,
  updateTicket,
  addTicketNote,
  deleteTicket,
} = require('../controllers/ticketController');

const router = express.Router();

router.get('/stats', asyncHandler(getTicketStats));
router.get('/', asyncHandler(listTickets));
router.post('/', asyncHandler(createTicket));
router.get('/:id', asyncHandler(getTicketById));
router.patch('/:id', asyncHandler(updateTicket));
router.post('/:id/notes', asyncHandler(addTicketNote));
router.delete('/:id', asyncHandler(deleteTicket));

module.exports = router;
