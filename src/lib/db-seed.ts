import { db } from "@/db";
import {
  users,
  skills,
  lessons,
  userLessonProgress,
  reflections,
  assessmentHistory,
} from "@/db/schema";
import { SKILLS_SEED, LESSONS_SEED } from "@/lib/rooyesh-data";
import { eq, asc, sql } from "drizzle-orm";

export async function ensureSeeded() {
  await db.execute(sql`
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
  `);

  // 1. Check skills
  const existingSkills = await db.select().from(skills).orderBy(asc(skills.orderIndex));
  if (existingSkills.length === 0) {
    await db.insert(skills).values(SKILLS_SEED);
  }

  // 2. Check lessons
  const existingLessons = await db
    .select()
    .from(lessons)
    .orderBy(asc(lessons.skillSlug), asc(lessons.orderIndex));

  let allLessons = existingLessons;
  if (existingLessons.length === 0) {
    allLessons = await db.insert(lessons).values(LESSONS_SEED).returning();
  }

  // 3. Check default user
  const existingUsers = await db.select().from(users);
  let activeUser = existingUsers[0];

  if (!activeUser) {
    const [createdUser] = await db
      .insert(users)
      .values({
        phone: "09123456789",
        name: "سارا رادمنش",
        avatarId: "cypress",
        mainGoal:
          "بتونم در جلسات کاری نظرم رو با اعتمادبه‌نفس بیان کنم و تمرکزم رو از چک کردن مداوم گوشی پس بگیرم",
        weeklyTargetDays: 4,
        weeklyCompletedDays: 3,
        reminderEnabled: true,
        reminderTime: "20:30",
        streakCount: 3,
        longestStreak: 7,
        daysSinceLastPractice: 0,
        onboardingCompleted: true,
        assessmentCompleted: true,
        commScore: 68,
        timeScore: 56,
        eqScore: 76,
        initialCommScore: 55,
        initialTimeScore: 45,
        initialEqScore: 68,
        recommendedSkillSlug: "time-focus",
      })
      .returning();

    activeUser = createdUser;

    // Seed lesson progress for all 15 lessons
    const progressRows = allLessons.map((lesson) => {
      let status = "locked";
      let lastSelfRating: number | null = null;
      let completedAt: Date | null = null;

      if (lesson.skillSlug === "communication") {
        if (lesson.orderIndex === 1) {
          status = "completed";
          lastSelfRating = 4;
          completedAt = new Date(Date.now() - 3 * 86400000);
        } else if (lesson.orderIndex === 2) {
          status = "completed";
          lastSelfRating = 5;
          completedAt = new Date(Date.now() - 2 * 86400000);
        } else if (lesson.orderIndex === 3) {
          status = "in_progress";
        }
      } else if (lesson.skillSlug === "time-focus") {
        if (lesson.orderIndex === 1) {
          status = "completed";
          lastSelfRating = 4;
          completedAt = new Date(Date.now() - 1 * 86400000);
        } else if (lesson.orderIndex === 2) {
          status = "in_progress";
        }
      } else if (lesson.skillSlug === "emotional-intelligence") {
        if (lesson.orderIndex === 1) {
          status = "completed";
          lastSelfRating = 5;
          completedAt = new Date(Date.now() - 4 * 86400000);
        } else if (lesson.orderIndex === 2) {
          status = "in_progress";
        }
      }

      return {
        userId: activeUser.id,
        lessonId: lesson.id,
        skillSlug: lesson.skillSlug,
        status,
        lastSelfRating,
        completedAt,
      };
    });

    if (progressRows.length > 0) {
      await db.insert(userLessonProgress).values(progressRows);
    }

    // Seed sample reflections
    const commL1 = allLessons.find(
      (l) => l.skillSlug === "communication" && l.orderIndex === 1
    );
    const commL2 = allLessons.find(
      (l) => l.skillSlug === "communication" && l.orderIndex === 2
    );
    const timeL1 = allLessons.find(
      (l) => l.skillSlug === "time-focus" && l.orderIndex === 1
    );
    const eqL1 = allLessons.find(
      (l) => l.skillSlug === "emotional-intelligence" && l.orderIndex === 1
    );

    const sampleReflections = [];
    if (timeL1) {
      sampleReflections.push({
        userId: activeUser.id,
        lessonId: timeL1.id,
        skillSlug: "time-focus",
        lessonTitle: timeL1.title,
        actionText:
          "برای نوشتن مستندات طراحی محصول، گوشیم رو گذاشتم داخل کشوی اتاق دیگه و برگه پارکینگ ذهن گذاشتم کنار دستم. ۴ بار ناخودآگاه دستم رفت سمت جای خالی گوشی و هر بار روی کاغذ تیک زدم!",
        feelingText:
          "۱۰ دقیقه اول کمی بی‌قرار بودم و ذهنم دنبال بهانه می‌گشت، اما از دقیقه ۱۵ وارد تمرکز عمیق شدم و کاری که دو روز عقب افتاده بود رو کامل بستم. حس سبکی فوق‌العاده‌ای داشتم.",
        selfRating: 4,
        aiEncouragement:
          "عملکرد درخشانی داشتی! امتیاز ۴ نشون می‌ده تونستی در یک موقعیت واقعی بر عادت قبلی غلبه کنی و با تکنیک پارکینگ ذهن تمرکزت رو پس بگیری.",
        createdAt: new Date(Date.now() - 18 * 3600000),
      });
    }
    if (commL2) {
      sampleReflections.push({
        userId: activeUser.id,
        lessonId: commL2.id,
        skillSlug: "communication",
        lessonTitle: commL2.title,
        actionText:
          "وقتی همکارم ساعت ۴ عصر ازم خواست اسلایدهای ارائه‌ش رو بازطراحی کنم، به‌جای اینکه طبق عادت بگم «باشه شب انجام می‌دم»، گفتم: «خیلی دوست دارم ارائه‌ت عالی بشه، اما امروز باید تسک اسپرینت خودم رو تحویل بدم؛ فردا ساعت ۱۰ صبح می‌تونم نیم ساعت کامل رو اسلایدهات وقت بذارم.»",
        feelingText:
          "اولش ضربان قلبم کمی بالا رفت، ولی وقتی دیدم همکارم خیلی محترمانه قبول کرد و تشکر کرد، فهمیدم ترس از نه گفتن فقط ساخته ذهن خودم بوده!",
        selfRating: 5,
        aiEncouragement:
          "تسلط عالی! امتیاز ۵ نشون می‌ده فرمول مرزبندی محترمانه رو با آگاهی کامل در عمل پیاده کردی و بدون عذاب وجدان از زمانت محافظت کردی.",
        createdAt: new Date(Date.now() - 42 * 3600000),
      });
    }
    if (commL1) {
      sampleReflections.push({
        userId: activeUser.id,
        lessonId: commL1.id,
        skillSlug: "communication",
        lessonTitle: commL1.title,
        actionText:
          "در تماس تلفنی با دوستم که از محیط کارش گلایه می‌کرد، هیچ نصیحتی نکردم و وسط حرفش نپریدم. دو بار از جمله «پس اگر درست متوجه شده باشم، بیشتر از ابهام وظایف کلافه‌ای» استفاده کردم.",
        feelingText:
          "خیلی جالب بود که چقدر جلوی خودم رو گرفتم تا سریع راه‌حل ندم. در پایان مکالمه دوستم گفت بهترین هم‌صحبتی ای بود که این ماه داشته.",
        selfRating: 4,
        aiEncouragement:
          "گام بسیار ارزشمندی در مهارت ارتباط مؤثر برداشتی! گوش دادن فعال بدون قضاوت، اعتماد عمیقی در روابطت می‌سازه.",
        createdAt: new Date(Date.now() - 68 * 3600000),
      });
    }
    if (eqL1) {
      sampleReflections.push({
        userId: activeUser.id,
        lessonId: eqL1.id,
        skillSlug: "emotional-intelligence",
        lessonTitle: eqL1.title,
        actionText:
          "بعد از جلسه نقد طراحی که حس سنگینی داشتم، ۱ دقیقه مکث کردم. دیدم اسم حسم «عصبانیت» نیست، بلکه «ترس از نادیده گرفته شدن زحماتم» و «خستگی جسمی» است.",
        feelingText:
          "همین که فهمیدم ریشه حسم کجاست، انقباض شانه‌هام باز شد و تونستم بدون گارد گرفتن فیدبک‌های فنی رو دسته‌بندی کنم.",
        selfRating: 5,
        aiEncouragement:
          "نام‌گذاری دقیق هیجان نقطه شروع خودآگاهی حرفه‌ای است. عالی تونستی لایه زیرین هیجانت رو کشف کنی!",
        createdAt: new Date(Date.now() - 92 * 3600000),
      });
    }

    if (sampleReflections.length > 0) {
      await db.insert(reflections).values(sampleReflections);
    }

    // Seed initial assessment history
    await db.insert(assessmentHistory).values({
      userId: activeUser.id,
      commScore: 55,
      timeScore: 45,
      eqScore: 68,
      recommendedSkillSlug: "time-focus",
    });
  }

  return activeUser;
}

export async function getFullPlatformState(userId?: number) {
  const defaultUser = await ensureSeeded();
  let user = defaultUser;

  if (userId !== undefined) {
    if (!Number.isSafeInteger(userId) || userId < 1) throw new Error("Invalid user ID");
    const found = await db.select().from(users).where(eq(users.id, userId));
    if (!found[0]) throw new Error("User not found");
    user = found[0];
  }

  const allSkills = await db.select().from(skills).orderBy(asc(skills.orderIndex));
  const allLessons = await db
    .select()
    .from(lessons)
    .orderBy(asc(lessons.skillSlug), asc(lessons.orderIndex));

  let progress = await db
    .select()
    .from(userLessonProgress)
    .where(eq(userLessonProgress.userId, user.id));

  // If this user has no lesson progress rows yet, initialize lesson 1 of each skill as in_progress
  if (progress.length === 0) {
    const initRows = allLessons.map((lesson) => ({
      userId: user.id,
      lessonId: lesson.id,
      skillSlug: lesson.skillSlug,
      status: lesson.orderIndex === 1 ? "in_progress" : "locked",
      lastSelfRating: null,
      completedAt: null,
    }));
    progress = await db.insert(userLessonProgress).values(initRows).returning();
  }

  const userReflections = await db
    .select()
    .from(reflections)
    .where(eq(reflections.userId, user.id));

  // Sort reflections newest first
  userReflections.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  return {
    user,
    skills: allSkills,
    lessons: allLessons,
    progress,
    reflections: userReflections,
  };
}
