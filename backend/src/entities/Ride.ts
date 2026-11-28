import { Entity, Column, PrimaryColumn, CreateDateColumn, BeforeInsert } from "typeorm";
import { randomUUID } from "crypto";

@Entity()
export class Ride {
    // Portable across PostgreSQL and SQLite (see User.id).
    @PrimaryColumn({ type: "varchar", length: 36 })
    id!: string;

    @Column()
    driverId!: string;

    @Column()
    origin!: string;

    @Column()
    destination!: string;

    @Column()
    status!: string;

    @CreateDateColumn()
    startTime!: Date;

    @Column({ nullable: true })
    endTime!: Date;

    @BeforeInsert()
    setId() {
        if (!this.id) {
            this.id = randomUUID();
        }
    }
}
