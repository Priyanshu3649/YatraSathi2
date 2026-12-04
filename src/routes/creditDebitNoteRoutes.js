const express = require('express');
const router = express.Router();
const authenticateToken = require('../middleware/authMiddleware');
const ctrl = require('../controllers/creditDebitNoteController');

router.use(authenticateToken);

router.get('/credit-notes', ctrl.getCreditNotes);
router.post('/credit-notes', ctrl.createCreditNote);
router.delete('/credit-notes/:id', ctrl.deleteCreditNote);

router.get('/debit-notes', ctrl.getDebitNotes);
router.post('/debit-notes', ctrl.createDebitNote);
router.delete('/debit-notes/:id', ctrl.deleteDebitNote);

module.exports = router;
