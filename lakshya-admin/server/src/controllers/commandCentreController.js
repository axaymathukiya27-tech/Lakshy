const commandCentreService = require('../services/commandCentreService');

exports.getCommandCentre = async (req, res, next) => {
  try {
    const { range, from, to, eventId } = req.query;
    const data = await commandCentreService.getCommandCentreSummary(
      { range, from, to, eventId },
      req.user,
      req.editionContext
    );
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
};

