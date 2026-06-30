const Event = require('../models/Event');
const { generateEmbedding } = require('../services/embeddingService');
const { cosineSimilarity } = require('../utils/cosineSimilarity');

// GET /search?query=...&limit=10
// Converts the query text into an embedding, then ranks every stored
// event by cosine similarity against that embedding (semantic search).
const searchEvents = async (req, res, next) => {
  try {
    const { query, limit } = req.query;

    if (!query) {
      return res.status(400).json({
        success: false,
        message: 'query parameter is required, e.g. /search?query=pricing',
      });
    }

    const queryEmbedding = generateEmbedding(query);

    // Safety cap: in a real production system with millions of events,
    // brute-force scoring every document in Node would be too slow —
    // this is exactly the scalability trade-off documented in the README.
    // For this assignment's scale, scanning is simple, correct, and fast.
    const events = await Event.find({}).limit(2000);

    const ranked = events
      .map((e) => ({
        id: e._id,
        userId: e.userId,
        event: e.event,
        metadata: e.metadata,
        timestamp: e.timestamp,
        score: Number(cosineSimilarity(queryEmbedding, e.embedding).toFixed(4)),
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, Number(limit) || 10);

    return res.status(200).json({
      success: true,
      data: {
        query,
        resultCount: ranked.length,
        results: ranked,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { searchEvents };
