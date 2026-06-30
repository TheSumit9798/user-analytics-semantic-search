const Event = require('../models/Event');
const { generateEmbedding } = require('../services/embeddingService');

// POST /track
// Stores an event, generates its embedding, and saves both together.
const trackEvent = async (req, res, next) => {
  try {
    const { userId, event, metadata, timestamp } = req.body;

    if (!userId || !event) {
      return res.status(400).json({
        success: false,
        message: 'userId and event are required fields',
      });
    }

    // Generate the embedding from the event text itself, since that's
    // the semantic content we want to be able to search against later.
    const embedding = generateEmbedding(event);

    const newEvent = await Event.create({
      userId,
      event,
      metadata: metadata || {},
      embedding,
      timestamp: timestamp ? new Date(timestamp) : new Date(),
    });

    // We deliberately don't echo the raw embedding array back in the
    // response — it's an internal implementation detail (64 floats),
    // not something an API consumer needs to see.
    return res.status(201).json({
      success: true,
      message: 'Event tracked successfully',
      data: {
        id: newEvent._id,
        userId: newEvent.userId,
        event: newEvent.event,
        metadata: newEvent.metadata,
        timestamp: newEvent.timestamp,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { trackEvent };
