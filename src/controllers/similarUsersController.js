const Event = require('../models/Event');
const { cosineSimilarity } = require('../utils/cosineSimilarity');

// A user's "behavior profile" is approximated as the average (centroid)
// of all the embeddings of events they triggered. Users who do similar
// things end up with profile vectors that point in a similar direction.
const buildUserProfileVector = (userEvents) => {
  if (!userEvents.length) return null;
  const dim = userEvents[0].embedding.length;
  const sum = new Array(dim).fill(0);

  userEvents.forEach((e) => {
    e.embedding.forEach((value, i) => {
      sum[i] += value;
    });
  });

  return sum.map((v) => v / userEvents.length);
};

// GET /similar-users?userId=123&limit=5
const getSimilarUsers = async (req, res, next) => {
  try {
    const { userId, limit } = req.query;

    if (!userId) {
      return res.status(400).json({
        success: false,
        message: 'userId query parameter is required',
      });
    }

    const allEvents = await Event.find({});
    const targetEvents = allEvents.filter((e) => e.userId === userId);

    if (!targetEvents.length) {
      return res.status(404).json({
        success: false,
        message: `No events found for userId: ${userId}`,
      });
    }

    const targetVector = buildUserProfileVector(targetEvents);

    const otherUserIds = [...new Set(allEvents.map((e) => e.userId))].filter(
      (id) => id !== userId
    );

    const similarities = otherUserIds.map((otherId) => {
      const otherEvents = allEvents.filter((e) => e.userId === otherId);
      const otherVector = buildUserProfileVector(otherEvents);
      return {
        userId: otherId,
        similarityScore: Number(
          cosineSimilarity(targetVector, otherVector).toFixed(4)
        ),
        eventCount: otherEvents.length,
      };
    });

    similarities.sort((a, b) => b.similarityScore - a.similarityScore);

    return res.status(200).json({
      success: true,
      data: {
        userId,
        similarUsers: similarities.slice(0, Number(limit) || 5),
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getSimilarUsers };
