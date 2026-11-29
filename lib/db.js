// One MongoDB connection, reused between requests. The blog, its images and the site
// analytics live here. Without MONGODB_URI the site still runs; those features are off.
import { MongoClient } from 'mongodb';

let ready;

export const dbConfigured = () => Boolean(process.env.MONGODB_URI);

export function db() {
  if (!process.env.MONGODB_URI) return Promise.reject(new Error('MONGODB_URI is not set'));
  let uri = process.env.MONGODB_URI;
  const options = { maxPoolSize: 5, serverSelectionTimeoutMS: 8000 };
  // The user and password can be inside MONGODB_URI, or set separately. When they are set
  // separately, any login in the URI (like Atlas's "<db_username>:<db_password>@") is ignored.
  if (process.env.MONGODB_USER) {
    uri = uri.replace(/^(mongodb(?:\+srv)?:\/\/)[^@/]*@/, '$1');
    options.auth = { username: process.env.MONGODB_USER, password: process.env.MONGODB_PASS || '' };
  }
  ready ??= MongoClient.connect(uri, options)
    .then(async (client) => {
      const database = client.db(process.env.MONGODB_DB || 'nexta');
      const posts = database.collection('posts');
      await posts.createIndex({ slug: 1 }, { unique: true });
      await posts.createIndex({ status: 1, publishedAt: -1 });
      return database;
    })
    .catch((err) => {
      ready = undefined; // try again on the next request
      throw err;
    });
  return ready;
}

// Never print the connection string: it can contain the password.
export const safeDbError = (err) => String(err?.message || err).replace(/mongodb(\+srv)?:\/\/\S+/g, '<MONGODB_URI>');
