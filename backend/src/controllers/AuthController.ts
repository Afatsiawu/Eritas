import { Request, Response } from "express";
import { randomUUID } from "crypto";
import { AppDataSource } from "../data-source";
import { User, UserRole } from "../entities/User";
import * as bcrypt from "bcrypt";
import * as jwt from "jsonwebtoken";
import { isDatabaseReady, sendDatabaseUnavailable } from "../database";

const JWT_SECRET = process.env.JWT_SECRET || "super_secret_eritas_key_2024";

export class AuthController {
    static async signup(req: Request, res: Response) {
        if (!isDatabaseReady()) {
            return sendDatabaseUnavailable(res);
        }

        const { email, password, role, name, driverLicense, ghanaCardNumber, busName, busPlate } = req.body ?? {};

        if (!email || typeof email !== "string" || !password || typeof password !== "string") {
            return res.status(400).json({ message: "Email and password are required" });
        }

        try {
            const userRepository = AppDataSource.getRepository(User);

            const existing = await userRepository.findOne({ where: { email } });
            if (existing) {
                return res.status(400).json({ message: "User already exists" });
            }

            const user = new User();
            user.email = email;

            // Hash password before saving
            const salt = await bcrypt.genSalt(10);
            user.password = await bcrypt.hash(password, salt);

            user.role = role || UserRole.PASSENGER;
            user.name = name;
            user.driverLicense = driverLicense;
            user.ghanaCardNumber = ghanaCardNumber;
            user.busName = busName;
            user.busPlate = busPlate;
            user.onboarded = false;

            await userRepository.save(user);

            return res.status(201).json({ message: "User created", userId: user.id.toString(), onboarded: user.onboarded });
        } catch (error) {
            console.error("Signup error:", error);
            const detail = error instanceof Error ? error.message : "Unknown error";
            return res.status(500).json({ message: `Error signing up: ${detail}` });
        }
    }

    static async login(req: Request, res: Response) {
        if (!isDatabaseReady()) {
            return sendDatabaseUnavailable(res);
        }

        const { email, password } = req.body ?? {};

        if (!email || typeof email !== "string" || !password || typeof password !== "string") {
            return res.status(400).json({ message: "Email and password are required" });
        }

        try {
            const userRepository = AppDataSource.getRepository(User);

            const user = await userRepository.findOne({ where: { email } });
            if (!user) {
                return res.status(401).json({ message: "Invalid username or password" });
            }

            const valid = await bcrypt.compare(password, user.password);

            if (!valid) {
                return res.status(401).json({ message: "Invalid username or password" });
            }

            const token = jwt.sign(
                { id: user.id.toString(), role: user.role },
                JWT_SECRET,
                { expiresIn: "7d" }
            );

            return res.json({
                message: "Login successful",
                token,
                user: {
                    id: user.id.toString(),
                    email: user.email,
                    role: user.role,
                    name: user.name,
                    driverLicense: user.driverLicense,
                    ghanaCardNumber: user.ghanaCardNumber,
                    busName: user.busName,
                    busPlate: user.busPlate,
                    onboarded: user.onboarded
                }
            });

        } catch (error) {
            console.error("Login error:", error);
            const detail = error instanceof Error ? error.message : "Unknown error";
            return res.status(500).json({ message: `Error logging in: ${detail}` });
        }
    }

    static async googleLogin(req: Request, res: Response) {
        if (!isDatabaseReady()) {
            return sendDatabaseUnavailable(res);
        }

        const { email, name, picture, sub: googleId } = req.body ?? {};

        if (!email) {
            return res.status(400).json({ message: "Invalid Google data" });
        }

        try {
            const userRepository = AppDataSource.getRepository(User);

            let user = await userRepository.findOne({ where: { email } });
            let isNewUser = false;

            if (!user) {
                // Create new user if they don't exist
                user = new User();
                user.email = email;
                user.name = name || email.split('@')[0];
                // Random, hashed placeholder: Google users never log in with a password.
                user.password = await bcrypt.hash(`google:${googleId ?? email}:${randomUUID()}`, 10);
                user.role = UserRole.PASSENGER;
                user.onboarded = false;
                await userRepository.save(user);
                isNewUser = true;
            }

            return res.json({
                message: "Google login successful",
                isNewUser,
                user: {
                    id: user.id.toString(),
                    email: user.email,
                    role: user.role,
                    name: user.name,
                    photoURL: picture,
                    onboarded: user.onboarded
                }
            });

        } catch (error) {
            console.error("Google sync error:", error);
            const message = error instanceof Error ? error.message : "Unknown error";
            return res.status(500).json({ message: `Error syncing Google user: ${message}` });
        }
    }

    static async updateOnboarding(req: Request, res: Response) {
        if (!isDatabaseReady()) {
            return sendDatabaseUnavailable(res);
        }

        const { userId } = req.body ?? {};

        if (!userId) {
            return res.status(400).json({ message: "userId is required" });
        }

        try {
            const userRepository = AppDataSource.getRepository(User);

            const user = await userRepository.findOne({ where: { id: userId } as any });
            if (!user) {
                return res.status(404).json({ message: "User not found" });
            }

            user.onboarded = true;
            await userRepository.save(user);

            return res.json({ message: "Onboarding completed" });
        } catch (error) {
            console.error("Onboarding error:", error);
            const detail = error instanceof Error ? error.message : "Unknown error";
            return res.status(500).json({ message: `Error updating onboarding status: ${detail}` });
        }
    }
}
