export default ({ env }) => ({
  connection: {
    client: "postgres",
    connection: env("DATABASE_URL"),
    ssl: env.bool("DATABASE_SSL", true)
      ? { rejectUnauthorized: false }
      : false,
    pool: {
      min: env.int("DATABASE_POOL_MIN", 2),
      max: env.int("DATABASE_POOL_MAX", 10),
    },
    acquireConnectionTimeout: env.int("DATABASE_CONNECTION_TIMEOUT", 60000),
  },
});
