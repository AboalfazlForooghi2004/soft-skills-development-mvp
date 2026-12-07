import { activityStats } from "@/lib/domain/activity";
import { db } from "@/db";
import { scenarios } from "@/lib/domain/practice";
import { users, skills, lessons, userLessonProgress, reflections, scenarioVersions } from "@/db/schema";
import { SKILLS_SEED, LESSONS_SEED } from "@/lib/rooyesh-data";
import { eq, asc, sql } from "drizzle-orm";
import { isDemoEnabled } from "@/lib/demo-policy";

let initialization: Promise<void> | undefined;
export function ensureSeeded(): Promise<void> {
  if (!isDemoEnabled()) return Promise.reject(new Error("Demo disabled"));
  if (!initialization) {
    initialization = db.transaction(async (tx) => {
      await tx.execute(sql`SELECT pg_advisory_xact_lock(21839101)`);
  await tx.execute(sql`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      phone VARCHAR(20) NOT NULL UNIQUE,
      name VARCHAR(120) NOT NULL DEFAULT 'کاربر رویش',
      avatar_id VARCHAR(50) NOT NULL DEFAULT 'cypress',
      main_goal TEXT NOT NULL DEFAULT 'بتونم در جلسات کاری نظرم رو با اعتمادبه‌نفس و بدون استرس بیان کنم',
      weekly_target_days INTEGER NOT NULL DEFAULT 4,
      weekly_completed_days INTEGER NOT NULL DEFAULT 3,
      reminder_enabled BOOLEAN NOT NULL DEFAULT true,
      reminder_time VARCHAR(20) NOT NULL DEFAULT '20:30',
      streak_count INTEGER NOT NULL DEFAULT 3,
      longest_streak INTEGER NOT NULL DEFAULT 7,
      days_since_last_practice INTEGER NOT NULL DEFAULT 0,
      onboarding_completed BOOLEAN NOT NULL DEFAULT true,
      assessment_completed BOOLEAN NOT NULL DEFAULT true,
      comm_score INTEGER NOT NULL DEFAULT 64,
      time_score INTEGER NOT NULL DEFAULT 52,
      eq_score INTEGER NOT NULL DEFAULT 74,
      initial_comm_score INTEGER NOT NULL DEFAULT 55,
      initial_time_score INTEGER NOT NULL DEFAULT 45,
      initial_eq_score INTEGER NOT NULL DEFAULT 68,
      recommended_skill_slug VARCHAR(64) NOT NULL DEFAULT 'time-focus',
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    );

    ALTER TABLE users ADD COLUMN IF NOT EXISTS growth_goal_id VARCHAR(32) NOT NULL DEFAULT 'balanced';
    CREATE TABLE IF NOT EXISTS skills (
      id SERIAL PRIMARY KEY,
      slug VARCHAR(64) NOT NULL UNIQUE,
      title VARCHAR(120) NOT NULL,
      subtitle VARCHAR(240) NOT NULL,
      description TEXT NOT NULL,
      color VARCHAR(32) NOT NULL,
      badge_bg VARCHAR(32) NOT NULL,
      icon_name VARCHAR(64) NOT NULL,
      order_index INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS lessons (
      id SERIAL PRIMARY KEY,
      skill_slug VARCHAR(64) NOT NULL,
      order_index INTEGER NOT NULL,
      title VARCHAR(200) NOT NULL,
      subtitle VARCHAR(300) NOT NULL,
      duration_minutes INTEGER NOT NULL DEFAULT 8,
      video_summary TEXT NOT NULL,
      video_chapters JSONB NOT NULL,
      key_takeaways JSONB NOT NULL,
      exercise_title VARCHAR(200) NOT NULL,
      exercise_scenario TEXT NOT NULL,
      exercise_steps JSONB NOT NULL,
      reflection_prompt_what TEXT NOT NULL,
      reflection_prompt_feel TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS user_lesson_progress (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL,
      lesson_id INTEGER NOT NULL,
      skill_slug VARCHAR(64) NOT NULL,
      status VARCHAR(32) NOT NULL DEFAULT 'locked',
      last_self_rating INTEGER,
      completed_at TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS reflections (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL,
      lesson_id INTEGER NOT NULL,
      skill_slug VARCHAR(64) NOT NULL,
      lesson_title VARCHAR(200) NOT NULL,
      action_text TEXT NOT NULL,
      feeling_text TEXT NOT NULL,
      self_rating INTEGER NOT NULL,
      ai_encouragement TEXT NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS assessment_history (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL,
      comm_score INTEGER NOT NULL,
      time_score INTEGER NOT NULL,
      eq_score INTEGER NOT NULL,
      recommended_skill_slug VARCHAR(64) NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS practice_attempts (
      id SERIAL PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      scenario_id VARCHAR(64) NOT NULL, option_id VARCHAR(32) NOT NULL,
      feedback TEXT NOT NULL, recommended BOOLEAN NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    ALTER TABLE practice_attempts ADD COLUMN IF NOT EXISTS scenario_version INTEGER NOT NULL DEFAULT 1;
    CREATE TABLE IF NOT EXISTS scenario_versions (
      id SERIAL PRIMARY KEY, scenario_id VARCHAR(64) NOT NULL, version INTEGER NOT NULL CHECK(version>0),
      status VARCHAR(16) NOT NULL CHECK(status IN ('draft','review','published','archived')),
      content JSONB NOT NULL, changed_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE UNIQUE INDEX IF NOT EXISTS scenario_versions_identity ON scenario_versions(scenario_id,version);
    CREATE UNIQUE INDEX IF NOT EXISTS scenario_one_published ON scenario_versions(scenario_id) WHERE status='published';
    CREATE INDEX IF NOT EXISTS practice_attempts_user_idx ON practice_attempts(user_id, created_at);
    CREATE TABLE IF NOT EXISTS challenge_entries (
      id SERIAL PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      challenge_id VARCHAR(64) NOT NULL, status VARCHAR(16) NOT NULL CHECK(status IN ('started','completed')),
      evidence TEXT, started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), completed_at TIMESTAMPTZ,
      CONSTRAINT challenge_entries_completion CHECK((status='started' AND evidence IS NULL AND completed_at IS NULL) OR (status='completed' AND evidence IS NOT NULL AND completed_at IS NOT NULL))
    );
    CREATE UNIQUE INDEX IF NOT EXISTS challenge_entries_user_challenge ON challenge_entries(user_id,challenge_id);
    CREATE TABLE IF NOT EXISTS coach_sessions (
      id SERIAL PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      scenario_id VARCHAR(64) NOT NULL, messages JSONB NOT NULL, feedback JSONB NOT NULL,
      source VARCHAR(16) NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS coach_sessions_user_idx ON coach_sessions(user_id,updated_at);
    CREATE TABLE IF NOT EXISTS demo_sessions (
      token_hash VARCHAR(64) PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at TIMESTAMPTZ NOT NULL
    );
  `);


      await tx.insert(scenarioVersions).values(scenarios.map(s=>({scenarioId:s.id,version:1,status:"published",content:s}))).onConflictDoNothing({target:[scenarioVersions.scenarioId,scenarioVersions.version]});
      const existingSkills = await tx.select().from(skills);
      if (!existingSkills.length) await tx.insert(skills).values(SKILLS_SEED);
      const existingLessons = await tx.select().from(lessons);
      if (!existingLessons.length) await tx.insert(lessons).values(LESSONS_SEED);
    }).catch((error) => { initialization = undefined; throw error; });
  }
  return initialization;
}

export async function getFullPlatformState(userId: number) {
  if (!Number.isSafeInteger(userId) || userId < 1) throw new Error("Invalid user ID");
  await ensureSeeded();
  return db.transaction(async (tx) => {
    await tx.execute(sql`SELECT pg_advisory_xact_lock(21839102, ${userId})`);
    const [user] = await tx.select().from(users).where(eq(users.id, userId));
    if (!user) throw new Error("User not found");
    const allSkills = await tx.select().from(skills).orderBy(asc(skills.orderIndex));
    const allLessons = await tx.select().from(lessons).orderBy(asc(lessons.skillSlug), asc(lessons.orderIndex));
    let progress = await tx.select().from(userLessonProgress).where(eq(userLessonProgress.userId, userId));
    if (!progress.length && allLessons.length) {
      progress = await tx.insert(userLessonProgress).values(allLessons.map(lesson => ({
        userId, lessonId: lesson.id, skillSlug: lesson.skillSlug,
        status: lesson.orderIndex === 1 ? "in_progress" : "locked",
      }))).returning();
    }
    const userReflections = await tx.select().from(reflections).where(eq(reflections.userId, userId));
    userReflections.sort((a,b) => b.createdAt.getTime() - a.createdAt.getTime());
    const stats = activityStats(userReflections.map(r=>r.createdAt),new Date());
    return { user: {...user,...stats}, skills: allSkills, lessons: allLessons, progress, reflections: userReflections };
  });
}
