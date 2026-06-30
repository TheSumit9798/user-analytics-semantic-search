# User Analytics + Semantic Search System

A backend system that tracks user events, provides analytics, and enables
semantic search over events using embeddings.

## Tech Stack

- **Backend:** Node.js + Express.js
- **Database:** MongoDB (Mongoose ODM)
- **Embeddings:** Locally simulated (feature-hashing technique) — no external API key required. See *Design Decisions* below.
- **Vector similarity:** Cosine similarity, computed in-application (the embedding is stored directly on each MongoDB document, acting as the "vector database or similar structure" the assignment permits).

## Folder Structure

```
src/
├── config/
│   └── db.js                  # MongoDB connection
├── models/
│   └── Event.js                # Mongoose schema for events
├── services/
│   └── embeddingService.js     # Generates embedding vectors
├── utils/
│   └── cosineSimilarity.js     # Vector similarity math
├── controllers/
│   ├── trackController.js
│   ├── analyticsController.js
│   ├── searchController.js
│   └── similarUsersController.js
├── routes/
│   └── index.js                 # All route definitions
├── middlewares/
│   └── errorHandler.js
├── app.js                        # Express app setup
└── server.js                     # Entry point
```

## Setup Instructions

1. Clone the repository and install dependencies:
   ```bash
   npm install
   ```

2. Create a `.env` file in the project root (copy `.env.example`):
   ```
   MONGO_URI=your_mongodb_connection_string
   PORT=5000
   ```

3. Start the server:
   ```bash
   npm run dev    # auto-restarts on file changes
   # or
   npm start
   ```

4. The API will be available at `http://localhost:5000`.

## API Documentation

### 1. Track an Event

`POST /track`

**Request body:**
```json
{
  "userId": "123",
  "event": "user viewed pricing page",
  "metadata": { "page": "/pricing" }
}
```

**Response (201):**
```json
{
  "success": true,
  "message": "Event tracked successfully",
  "data": {
    "id": "665f1c2e8a1b2c3d4e5f6789",
    "userId": "123",
    "event": "user viewed pricing page",
    "metadata": { "page": "/pricing" },
    "timestamp": "2026-03-01T10:00:00.000Z"
  }
}
```

### 2. Analytics

`GET /analytics`
`GET /analytics?event=user viewed pricing page&from=2026-01-01&to=2026-12-31`

**Response (200):**
```json
{
  "success": true,
  "data": {
    "totalEvents": 42,
    "eventsPerUser": [
      { "userId": "123", "eventCount": 10 },
      { "userId": "456", "eventCount": 7 }
    ],
    "mostActiveUsers": [
      { "userId": "123", "eventCount": 10 }
    ],
    "filtersApplied": { "event": null, "from": null, "to": null }
  }
}
```

### 3. Semantic Search

`GET /search?query=pricing&limit=5`

**Response (200):**
```json
{
  "success": true,
  "data": {
    "query": "pricing",
    "resultCount": 2,
    "results": [
      {
        "id": "665f1c2e8a1b2c3d4e5f6789",
        "userId": "123",
        "event": "user viewed pricing page",
        "metadata": { "page": "/pricing" },
        "timestamp": "2026-03-01T10:00:00.000Z",
        "score": 0.91
      }
    ]
  }
}
```

### 4. Similar Users (Optional)

`GET /similar-users?userId=123&limit=5`

**Response (200):**
```json
{
  "success": true,
  "data": {
    "userId": "123",
    "similarUsers": [
      { "userId": "456", "similarityScore": 0.83, "eventCount": 7 }
    ]
  }
}
```

## Database Schema Design

The `Event` collection stores one document per tracked event:

| Field      | Type     | Notes                                                   |
|------------|----------|----------------------------------------------------------|
| userId     | String   | Indexed — used in nearly every query                    |
| event      | String   | Indexed — used for analytics filtering                  |
| metadata   | Mixed    | Flexible schema-less object for arbitrary event context  |
| embedding  | [Number] | The semantic vector, generated at write time             |
| timestamp  | Date     | Indexed — used for date-range filters and sorting        |

A compound index on `{ userId: 1, timestamp: -1 }` was added because the
most common access pattern is "this user's events, most recent first" —
serving both analytics and similar-users lookups from a single index scan.

## Design Decisions

**Why simulate embeddings instead of calling a real AI API?**
The assignment explicitly allows this ("generate an embedding... or
simulate if needed"). Using a deterministic, dependency-free feature-hashing
approach means the project runs anywhere with zero external API keys or
costs, while still producing embeddings where semantically similar text
(shared vocabulary) yields higher cosine similarity — the property that
actually matters for search to work. The `embeddingService.js` module
exposes a single `generateEmbedding(text)` function, so swapping in a real
embedding API (e.g. OpenAI) later is a one-file change with zero impact on
any other part of the system.

**Why store the embedding on the Event document instead of a separate
vector database?**
For this scale, co-locating the embedding with its event avoids a second
system to keep in sync, simplifies the schema, and still satisfies the
requirement ("vector database **or similar structure**"). The trade-off is
discussed below.

**Why compute similarity in application code instead of in the database?**
MongoDB Atlas's native `$vectorSearch` would push this work into the
database and scale far better, but it requires an Atlas-hosted cluster with
a vector search index configured — an unnecessary setup burden for an
assignment of this scope. Doing it in-application keeps the project
runnable against any MongoDB instance.

## Scalability Discussion

- **Current approach:** `/search` and `/similar-users` load events into
  memory and score them in JavaScript — O(n) per request, fine for
  thousands of events, but won't scale to millions.
- **Next step at scale:** Move to MongoDB Atlas Vector Search
  (`$vectorSearch` aggregation stage), which uses an Approximate Nearest
  Neighbor index (HNSW) to find similar vectors in sub-linear time without
  pulling all documents out of the database.
- **Analytics:** Already pushed into MongoDB's aggregation pipeline
  (`$group`, `$match`) rather than JavaScript, so it scales with the
  database, not with available Node.js memory.
- **Indexes:** `userId`, `event`, and `timestamp` are all indexed since
  they're the primary filter/sort fields across every endpoint.

## Edge Cases Handled

- Missing required fields on `/track` → `400` with a clear message.
- `/search` with no `query` param → `400`.
- `/similar-users` for a `userId` with no events → `404`.
- Empty `metadata` defaults to `{}` rather than `undefined`.
- Date filters accept partial ranges (`from` only, `to` only, or both).

## Future Improvements

- Swap the local embedding simulation for a real embedding API.
- Move similarity search to MongoDB Atlas `$vectorSearch` for production scale.
- Add pagination to `/analytics` and `/search` for very large result sets.
- Add authentication so events can only be tracked/read by authorized clients.
