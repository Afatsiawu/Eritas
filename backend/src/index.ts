import "dotenv/config";
import "reflect-metadata";
import express, { Request, Response } from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import cors from "cors";
import { AppDataSource, isUsingSqlite, sqlitePath } from "./data-source";
import { getDatabaseError, isDatabaseReady, setDatabaseError } from "./database";

import authRoutes from "./routes/auth";
import spotifyRoutes from "./routes/spotify";
import adminRoutes from "./routes/admin";
import rideRoutes from "./routes/ride";
import lastfmRoutes from "./routes/lastfm";

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
    cors: {
        origin: "*", // Allow all for dev
        methods: ["GET", "POST"]
    }
});

app.use(cors());
app.use(express.json());

// Request logging
app.use((req, res, next) => {
    console.log(`${req.method} ${req.url}`);
    next();
});

// Routes
app.use("/auth", authRoutes);
app.use("/spotify", spotifyRoutes);
app.use("/admin", adminRoutes);
app.use("/rides", rideRoutes);
app.use("/lastfm", lastfmRoutes);

// Health check: useful to confirm whether the API can reach its database.
app.get("/health", (_req: Request, res: Response) => {
    const ready = isDatabaseReady();
    const error = getDatabaseError();

    res.status(ready ? 200 : 503).json({
        status: ready ? "ok" : "degraded",
        database: ready ? "connected" : "disconnected",
        driver: isUsingSqlite ? "sqlite" : "postgres",
        error: ready ? null : error?.message ?? "Database is not connected",
        uptime: Math.round(process.uptime()),
        timestamp: new Date().toISOString(),
    });
});

app.get("/", (req: Request, res: Response) => {
    res.send("SenatorBronxx Backend is running");
});

// JSON error handler
app.use((err: any, req: Request, res: Response, next: any) => {
    if (err instanceof SyntaxError && 'body' in err) {
        console.error("JSON Syntax Error:", err);
        return res.status(400).send({ message: "Invalid JSON" });
    }
    next();
});

// Socket.io connection
io.on("connection", (socket) => {
    console.log("New client connected:", socket.id);

    // Join a bus room
    socket.on("joinBus", (busId) => {
        socket.join(busId);
        console.log(`Socket ${socket.id} joined bus ${busId}`);
    });

    // Driver updates location
    socket.on("locationUpdate", (data) => {
        // data: { busId, lat, lng }
        io.to(data.busId).emit("busLocation", data);
    });

    socket.on("disconnect", () => {
        console.log("Client disconnected:", socket.id);
    });
});

const PORT = process.env.PORT || 3000;

const startServer = () => {
    httpServer.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
        console.log(`Health check: http://localhost:${PORT}/health`);
    });
};

/**
 * Logs where we are trying to connect without leaking the password.
 */
function describeDatabaseTarget(url?: string): string {
    if (!url) {
        return "not configured";
    }

    try {
        const parsed = new URL(url);
        const port = parsed.port || "5432";
        const database = parsed.pathname.replace(/^\//, "") || "(default)";
        return `${parsed.hostname}:${port}/${database} (user: ${parsed.username || "unknown"})`;
    } catch {
        return "invalid DATABASE_URL";
    }
}

const startDatabaseAndServer = async () => {
    if (!isUsingSqlite && !process.env.DATABASE_URL) {
        console.warn("DATABASE_URL is not set; skipping database initialization");
        setDatabaseError(
            new Error("DATABASE_URL is not set (or set DATABASE_FALLBACK=sqlite to use a local SQLite file)")
        );
        startServer();
        return;
    }

    if (isUsingSqlite) {
        console.log(`Using SQLite fallback database at ${sqlitePath}`);
    } else {
        console.log(`Connecting to database: ${describeDatabaseTarget(process.env.DATABASE_URL)}`);
    }

    try {
        await AppDataSource.initialize();
        setDatabaseError(null);
        console.log("Database connected");
    } catch (error) {
        console.error("Database connection failed:", error);
        setDatabaseError(error);
    } finally {
        startServer();
    }
};

startDatabaseAndServer();
