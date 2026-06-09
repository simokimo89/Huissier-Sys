import 'dotenv/config';

export default {
  development: {
    client: 'sqlite3',
    connection: {
      filename: './data/huissier.db',
    },
    useNullAsDefault: true,
    migrations: {
      directory: './src/db/migrations',
      extension: 'js',
    },
    seeds: {
      directory: './src/db/seeds',
      extension: 'js',
    },
  },
  production: {
    client: 'pg',
    connection: {
      host: process.env.DB_HOST,
      port: parseInt(process.env.DB_PORT || '5432'),
      database: process.env.DB_NAME,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      ssl: { rejectUnauthorized: false },
    },
    migrations: {
      directory: './src/db/migrations',
      extension: 'js',
    },
    seeds: {
      directory: './src/db/seeds',
      extension: 'js',
    },
    pool: {
      min: 2,
      max: 20,
    },
  },
};
