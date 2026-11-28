// Load .env before the DataSource reads process.env (imports are evaluated
// before the body of index.ts runs, so dotenv.config() there is too late).
import "dotenv/config";
import "reflect-metadata";
import { DataSource, DataSourceOptions } from "typeorm";
import { User, Ride, Playlist } from "./entities";

const entities = [User, Ride, Playlist];

/**
 * Opt-in SQLite mode.
 *
 * Set DATABASE_FALLBACK=sqlite to run the API against a local SQLite file
 * instead of PostgreSQL. This is useful for local development, or as an
 * emergency fallback when the PostgreSQL/Supabase instance is unavailable.
 *
 * Note: SQLite is a single local file, so data is not shared between
 * instances and is lost if the host's filesystem is ephemeral (e.g. Render).
 */
export const isUsingSqlite = process.env.DATABASE_FALLBACK === "sqlite";
export const sqlitePath = process.env.SQLITE_PATH || "eritas.sqlite";

const postgresOptions: DataSourceOptions = {
    type: "postgres",
    url: process.env.DATABASE_URL,
    ssl: process.env.DATABASE_SSL === "false"
        ? false
        : process.env.DATABASE_URL && !process.env.DATABASE_URL.includes("localhost")
          ? { rejectUnauthorized: false }
          : process.env.DATABASE_SSL === "true",
    extra: {
        // Prefer IPv4 (Supabase/Render sometimes resolve to unreachable IPv6).
        family: 4,
        // Fail fast instead of hanging forever when the host is unreachable.
        connectionTimeoutMillis: 15000,
    },
    synchronize: true,
    logging: true,
    entities,
    migrations: [],
    subscribers: [],
};

const sqliteOptions: DataSourceOptions = {
    type: "sqlite",
    database: sqlitePath,
    synchronize: true,
    logging: true,
    entities,
    migrations: [],
    subscribers: [],
};

export const AppDataSource = new DataSource(
    isUsingSqlite ? sqliteOptions : postgresOptions
);
