import type { CoachMessage, CoachTurn } from "@/lib/domain/coach";
import type { Scenario } from "@/lib/domain/practice";
import {
  pgTable,
  serial,
  varchar,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export interface VideoChapter {
  time: string;
  title: string;
  summary: string;
}

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  phone: varchar("phone", { length: 20 }).notNull().unique(),
  name: varchar("name", { length: 120 }).notNull().default("کاربر رویش"),
  avatarId: varchar("avatar_id", { length: 50 }).notNull().default("cypress"),
  mainGoal: text("main_goal")
    .notNull()
    .default("بتونم در جلسات کاری نظرم رو با اعتمادبه‌نفس و بدون استرس بیان کنم"),
  growthGoalId: varchar("growth_goal_id", {length: 32}).notNull().default("balanced"),
  weeklyTargetDays: integer("weekly_target_days").notNull().default(4),
  weeklyCompletedDays: integer("weekly_completed_days").notNull().default(3),
  reminderEnabled: boolean("reminder_enabled").notNull().default(true),
  reminderTime: varchar("reminder_time", { length: 20 }).notNull().default("20:30"),
  streakCount: integer("streak_count").notNull().default(3),
  longestStreak: integer("longest_streak").notNull().default(7),
  daysSinceLastPractice: integer("days_since_last_practice").notNull().default(0),
  onboardingCompleted: boolean("onboarding_completed").notNull().default(true),
  assessmentCompleted: boolean("assessment_completed").notNull().default(true),
  commScore: integer("comm_score").notNull().default(64),
  timeScore: integer("time_score").notNull().default(52),
  eqScore: integer("eq_score").notNull().default(74),
  initialCommScore: integer("initial_comm_score").notNull().default(55),
  initialTimeScore: integer("initial_time_score").notNull().default(45),
  initialEqScore: integer("initial_eq_score").notNull().default(68),
  recommendedSkillSlug: varchar("recommended_skill_slug", { length: 64 })
    .notNull()
    .default("time-focus"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const skills = pgTable("skills", {
  id: serial("id").primaryKey(),
  slug: varchar("slug", { length: 64 }).notNull().unique(),
  title: varchar("title", { length: 120 }).notNull(),
  subtitle: varchar("subtitle", { length: 240 }).notNull(),
  description: text("description").notNull(),
  color: varchar("color", { length: 32 }).notNull(),
  badgeBg: varchar("badge_bg", { length: 32 }).notNull(),
  iconName: varchar("icon_name", { length: 64 }).notNull(),
  orderIndex: integer("order_index").notNull().default(1),
});

export const lessons = pgTable("lessons", {
  id: serial("id").primaryKey(),
  skillSlug: varchar("skill_slug", { length: 64 }).notNull(),
  orderIndex: integer("order_index").notNull(),
  title: varchar("title", { length: 200 }).notNull(),
  subtitle: varchar("subtitle", { length: 300 }).notNull(),
  durationMinutes: integer("duration_minutes").notNull().default(8),
  videoSummary: text("video_summary").notNull(),
  videoChapters: jsonb("video_chapters").$type<VideoChapter[]>().notNull(),
  keyTakeaways: jsonb("key_takeaways").$type<string[]>().notNull(),
  exerciseTitle: varchar("exercise_title", { length: 200 }).notNull(),
  exerciseScenario: text("exercise_scenario").notNull(),
  exerciseSteps: jsonb("exercise_steps").$type<string[]>().notNull(),
  reflectionPromptWhat: text("reflection_prompt_what").notNull(),
  reflectionPromptFeel: text("reflection_prompt_feel").notNull(),
});

export const userLessonProgress = pgTable("user_lesson_progress", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  lessonId: integer("lesson_id").notNull(),
  skillSlug: varchar("skill_slug", { length: 64 }).notNull(),
  status: varchar("status", { length: 32 }).notNull().default("locked"), // 'completed' | 'in_progress' | 'locked'
  lastSelfRating: integer("last_self_rating"),
  completedAt: timestamp("completed_at"),
});

export const reflections = pgTable("reflections", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  lessonId: integer("lesson_id").notNull(),
  skillSlug: varchar("skill_slug", { length: 64 }).notNull(),
  lessonTitle: varchar("lesson_title", { length: 200 }).notNull(),
  actionText: text("action_text").notNull(),
  feelingText: text("feeling_text").notNull(),
  selfRating: integer("self_rating").notNull(),
  aiEncouragement: text("ai_encouragement").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const assessmentHistory = pgTable("assessment_history", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  commScore: integer("comm_score").notNull(),
  timeScore: integer("time_score").notNull(),
  eqScore: integer("eq_score").notNull(),
  recommendedSkillSlug: varchar("recommended_skill_slug", { length: 64 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Local demo sessions; raw tokens are never persisted.
export const demoSessions = pgTable("demo_sessions", {
  tokenHash: varchar("token_hash", { length: 64 }).primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});

export const practiceAttempts = pgTable("practice_attempts",{
  id:serial("id").primaryKey(),
  userId:integer("user_id").notNull().references(()=>users.id,{onDelete:"cascade"}),
  scenarioId:varchar("scenario_id",{length:64}).notNull(),
  optionId:varchar("option_id",{length:32}).notNull(),
  scenarioVersion:integer("scenario_version").notNull().default(1),
  feedback:text("feedback").notNull(),
  recommended:boolean("recommended").notNull(),
  createdAt:timestamp("created_at",{withTimezone:true}).defaultNow().notNull(),
});

export const scenarioVersions=pgTable("scenario_versions",{
 id:serial("id").primaryKey(),
 scenarioId:varchar("scenario_id",{length:64}).notNull(),
 version:integer("version").notNull(),
 status:varchar("status",{length:16}).notNull(),
 content:jsonb("content").$type<Scenario>().notNull(),
 changedBy:integer("changed_by").references(()=>users.id,{onDelete:"set null"}),
 updatedAt:timestamp("updated_at",{withTimezone:true}).defaultNow().notNull(),
},t=>[uniqueIndex("scenario_versions_identity").on(t.scenarioId,t.version)]);

export const coachSessions=pgTable("coach_sessions",{
 id:serial("id").primaryKey(),userId:integer("user_id").notNull().references(()=>users.id,{onDelete:"cascade"}),
 scenarioId:varchar("scenario_id",{length:64}).notNull(),messages:jsonb("messages").$type<CoachMessage[]>().notNull(),
 feedback:jsonb("feedback").$type<CoachTurn>().notNull(),source:varchar("source",{length:16}).notNull(),
 createdAt:timestamp("created_at",{withTimezone:true}).defaultNow().notNull(),updatedAt:timestamp("updated_at",{withTimezone:true}).defaultNow().notNull()
});

export const challengeEntries=pgTable("challenge_entries",{
 id:serial("id").primaryKey(),userId:integer("user_id").notNull().references(()=>users.id,{onDelete:"cascade"}),
 challengeId:varchar("challenge_id",{length:64}).notNull(),status:varchar("status",{length:16}).notNull(),
 evidence:text("evidence"),startedAt:timestamp("started_at",{withTimezone:true}).defaultNow().notNull(),
 completedAt:timestamp("completed_at",{withTimezone:true}),
},t=>[uniqueIndex("challenge_entries_user_challenge").on(t.userId,t.challengeId)]);
