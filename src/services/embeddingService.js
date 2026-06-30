// EMBEDDING SERVICE
// ------------------
// This module uses the "feature hashing" technique: each word in the text
// is hashed into a fixed-size vector, so events that share vocabulary end up
// with similar vectors — which is exactly the property cosine similarity
// search depends on. No API key, no network call, fully deterministic
// (same text always produces the same vector, which also makes this easy
// to demo/debug for an interviewer).
//
// This function can later be swapped for a real call to an embedding API
// (e.g. OpenAI's text-embedding-3-small) without changing any other file —
// every other module only depends on "generateEmbedding(text) -> number[]".

const EMBEDDING_DIM = 64;

function hashString(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0; // force 32-bit integer
  }
  return hash;
}

function generateEmbedding(text) {
  const vector = new Array(EMBEDDING_DIM).fill(0);
  const words = String(text)
    .toLowerCase()
    .split(/\W+/)
    .filter(Boolean);

  words.forEach((word) => {
    const hash = hashString(word);
    const index = Math.abs(hash) % EMBEDDING_DIM;
    vector[index] += 1;

    // spread influence to a second bucket so single-word collisions
    // don't dominate the vector
    const index2 = Math.abs(hash * 31) % EMBEDDING_DIM;
    vector[index2] += 0.5;
  });

  // normalize to a unit vector so cosine similarity comparisons are fair
  // regardless of how long/short the original text was
  const magnitude = Math.sqrt(vector.reduce((sum, v) => sum + v * v, 0)) || 1;
  return vector.map((v) => v / magnitude);
}

module.exports = { generateEmbedding, EMBEDDING_DIM };
