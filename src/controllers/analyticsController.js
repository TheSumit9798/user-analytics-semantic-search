const Event = require('../models/Event');

// GET /analytics?event=click&from=2026-01-01&to=2026-01-02
// Returns total events, events per user, and the most active users.
// Supports optional filtering by event type and date range.
const getAnalytics = async (req, res, next) => {
  try {
    const { event, from, to } = req.query;

    // Build a single MongoDB filter object reused by every aggregation
    // below, so all three numbers (total/per-user/most-active) reflect
    // the exact same filtered slice of data.
    const filter = {};
    if (event) filter.event = event;
    if (from || to) {
      filter.timestamp = {};
      if (from) filter.timestamp.$gte = new Date(from);
      if (to) filter.timestamp.$lte = new Date(to);
    }

    const totalEvents = await Event.countDocuments(filter);

    // $group by userId counts events per user directly in the database,
    // which scales far better than pulling all documents into Node and
    // counting them in JavaScript.
    const eventsPerUserRaw = await Event.aggregate([
      { $match: filter },
      { $group: { _id: '$userId', eventCount: { $sum: 1 } } },
      { $sort: { eventCount: -1 } },
    ]);

    const eventsPerUser = eventsPerUserRaw.map((u) => ({
      userId: u._id,
      eventCount: u.eventCount,
    }));

    const mostActiveUsers = eventsPerUser.slice(0, 5);

    return res.status(200).json({
      success: true,
      data: {
        totalEvents,
        eventsPerUser,
        mostActiveUsers,
        filtersApplied: {
          event: event || null,
          from: from || null,
          to: to || null,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getAnalytics };
