import { Response } from "express";
import { AppDataSource } from "./data-source";

/**
 * Holds the last database initialisation error so every route can report the
 * same, actionable reason when the database is unavailable.
 */
let initError: Error | null = null;

export function setDatabaseError(error: unknown): void {
    if (!error) {
        initError = null;
        return;
    }

    initError = error instanceof Error ? error : new Error(String(error));
}

export function getDatabaseError(): Error | null {
    return initError;
}

export function isDatabaseReady(): boolean {
    return AppDataSource.isInitialized;
}

export function getDatabaseErrorDetail(): string {
    return getDatabaseError()?.message ?? "Database is not connected";
}

/**
 * Sends a consistent 503 response for endpoints that need the database.
 * The detail is included so the client can surface an actionable message
 * instead of a generic "something went wrong".
 */
export function sendDatabaseUnavailable(res: Response) {
    return res.status(503).json({
        code: "DATABASE_UNAVAILABLE",
        message: `Database not connected: ${getDatabaseErrorDetail()}`,
    });
}
