import { Entity, Column, PrimaryColumn, CreateDateColumn, BeforeInsert } from "typeorm";
import { randomUUID } from "crypto";

@Entity()
export class Playlist {
    // Portable across PostgreSQL and SQLite (see User.id).
    @PrimaryColumn({ type: "varchar", length: 36 })
    id!: string;

    @Column()
    busId!: string;

    @Column()
    spotifyUri!: string;

    @Column()
    trackName!: string;

    @Column()
    artistName!: string;

    @Column()
    requestedById!: string;

    @Column({ default: false })
    played!: boolean;

    @CreateDateColumn()
    addedAt!: Date;

    @BeforeInsert()
    setId() {
        if (!this.id) {
            this.id = randomUUID();
        }
    }
}
