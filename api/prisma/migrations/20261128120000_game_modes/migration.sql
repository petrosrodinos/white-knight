-- Story / Unlimited game modes (client feedback 2026-11-28).
CREATE TYPE "GameMode" AS ENUM ('story', 'unlimited');

ALTER TABLE "game_runs" ADD COLUMN "mode" "GameMode" NOT NULL DEFAULT 'story';
ALTER TABLE "score_entries" ADD COLUMN "mode" "GameMode" NOT NULL DEFAULT 'story';

CREATE INDEX "score_entries_mode_mission_id_created_at_idx" ON "score_entries"("mode", "mission_id", "created_at");
