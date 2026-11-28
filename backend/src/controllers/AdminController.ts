import { Request, Response } from "express";
import * as bcrypt from "bcrypt";
import { AppDataSource } from "../data-source";
import { User, UserRole } from "../entities/User";
import { isDatabaseReady, sendDatabaseUnavailable } from "../database";

export class AdminController {
    static async listUsers(req: Request, res: Response) {
        if (!isDatabaseReady()) {
            return sendDatabaseUnavailable(res);
        }

        try {
            const userRepo = AppDataSource.getRepository(User);
            const users = await userRepo.find({
                order: { createdAt: "DESC" }
            });
            return res.json(users);
        } catch (error) {
            console.error("Error fetching users:", error);
            return res.status(500).json({ message: "Error fetching users" });
        }
    }

    static async listDrivers(req: Request, res: Response) {
        if (!isDatabaseReady()) {
            return sendDatabaseUnavailable(res);
        }

        try {
            const userRepo = AppDataSource.getRepository(User);
            const drivers = await userRepo.find({
                where: { role: UserRole.DRIVER },
                order: { createdAt: "DESC" }
            });
            return res.json(drivers);
        } catch (error) {
            console.error("Error fetching drivers:", error);
            return res.status(500).json({ message: "Error fetching drivers" });
        }
    }

    static async deleteUser(req: Request, res: Response) {
        if (!isDatabaseReady()) {
            return sendDatabaseUnavailable(res);
        }

        const { id } = req.params;

        try {
            const userRepo = AppDataSource.getRepository(User);
            const result = await userRepo.delete(id);
            if (result.affected === 0) {
                return res.status(404).json({ message: "User not found" });
            }
            return res.json({ message: "User deleted" });
        } catch (error) {
            console.error("Error deleting user:", error);
            return res.status(500).json({ message: "Error deleting user" });
        }
    }

    static async createDriver(req: Request, res: Response) {
        if (!isDatabaseReady()) {
            return sendDatabaseUnavailable(res);
        }

        const { email, password, name, licenseNumber, busPlate } = req.body ?? {};

        if (!email || !name) {
            return res.status(400).json({ message: "Email and name are required" });
        }

        try {
            const userRepo = AppDataSource.getRepository(User);
            const existing = await userRepo.findOne({ where: { email } });
            if (existing) return res.status(400).json({ message: "User exists" });

            const driver = new User();
            driver.email = email;
            driver.name = name;
            driver.driverLicense = licenseNumber;
            driver.busPlate = busPlate;
            driver.role = UserRole.DRIVER;
            driver.onboarded = true;

            // Passwords must be hashed here, otherwise bcrypt.compare() in
            // AuthController.login() can never validate this driver.
            const salt = await bcrypt.genSalt(10);
            driver.password = await bcrypt.hash(password || "driver123", salt);

            await userRepo.save(driver);
            return res.status(201).json({ message: "Driver created", user: driver });

        } catch (error) {
            console.error("Error creating driver:", error);
            return res.status(500).json({ message: "Error creating driver" });
        }
    }

    static async makeAdmin(req: Request, res: Response) {
        if (!isDatabaseReady()) {
            return sendDatabaseUnavailable(res);
        }

        const { email } = req.body ?? {};

        if (!email) {
            return res.status(400).json({ message: "Email is required" });
        }

        try {
            const userRepo = AppDataSource.getRepository(User);
            const user = await userRepo.findOne({ where: { email } });
            if (!user) {
                return res.status(404).json({ message: "User not found" });
            }
            user.role = UserRole.ADMIN;
            await userRepo.save(user);
            return res.json({ message: `User ${email} is now an admin` });
        } catch (error) {
            console.error("Error updating permissions:", error);
            return res.status(500).json({ message: "Error updating permissions" });
        }
    }
}
