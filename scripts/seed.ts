/**
 * Database Seed Script
 * 
 * This script populates the database with sample activities for testing and demonstration.
 * It creates activities for the past 7 days across various categories.
 * 
 * Usage:
 *   npx tsx scripts/seed.ts
 *   or
 *   bun run scripts/seed.ts
 */

import { format, subDays } from "date-fns";

const API_BASE = "http://localhost:5173/api";

// You'll need to replace this with an actual session token from your browser
// after logging in. Check your browser's cookies for 'mocha_session_token'
const SESSION_TOKEN = "your_session_token_here";

const SAMPLE_ACTIVITIES = [
  { name: "Morning standup", category: "Work", duration: 30 },
  { name: "Code review", category: "Work", duration: 60 },
  { name: "Feature development", category: "Work", duration: 180 },
  { name: "Team lunch", category: "Meals", duration: 60 },
  { name: "Gym workout", category: "Exercise", duration: 90 },
  { name: "Reading technical book", category: "Learning", duration: 45 },
  { name: "Coffee with colleague", category: "Social", duration: 30 },
  { name: "Netflix", category: "Entertainment", duration: 120 },
  { name: "Sleep", category: "Sleep", duration: 480 },
  { name: "Breakfast", category: "Meals", duration: 30 },
  { name: "Commute to office", category: "Commute", duration: 45 },
  { name: "Grocery shopping", category: "Household", duration: 60 },
  { name: "Online course", category: "Learning", duration: 90 },
  { name: "Yoga session", category: "Exercise", duration: 60 },
  { name: "Family dinner", category: "Social", duration: 90 },
];

async function seedDatabase() {
  console.log("🌱 Starting database seed...\n");

  if (SESSION_TOKEN === "your_session_token_here") {
    console.error("❌ Error: Please set a valid SESSION_TOKEN in the script");
    console.log("\nTo get your session token:");
    console.log("1. Log in to the app at http://localhost:5173");
    console.log("2. Open browser DevTools (F12)");
    console.log("3. Go to Application > Cookies");
    console.log("4. Find 'mocha_session_token' and copy its value");
    console.log("5. Replace SESSION_TOKEN in scripts/seed.ts\n");
    process.exit(1);
  }

  let totalActivities = 0;

  // Create activities for the past 7 days
  for (let i = 0; i < 7; i++) {
    const date = format(subDays(new Date(), i), "yyyy-MM-dd");
    console.log(`📅 Seeding activities for ${date}...`);

    // Randomly select 3-6 activities per day
    const numActivities = Math.floor(Math.random() * 4) + 3;
    const shuffled = [...SAMPLE_ACTIVITIES].sort(() => Math.random() - 0.5);
    const dayActivities = shuffled.slice(0, numActivities);

    for (const activity of dayActivities) {
      try {
        const response = await fetch(`${API_BASE}/activities`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Cookie": `mocha_session_token=${SESSION_TOKEN}`,
          },
          body: JSON.stringify({
            activity_name: activity.name,
            duration_minutes: activity.duration,
            category: activity.category,
            date: date,
            notes: `Sample activity for ${date}`,
          }),
        });

        if (response.ok) {
          console.log(`  ✓ Added: ${activity.name} (${activity.duration}m)`);
          totalActivities++;
        } else {
          const error = await response.text();
          console.log(`  ✗ Failed: ${activity.name} - ${error}`);
        }
      } catch (error) {
        console.error(`  ✗ Error adding ${activity.name}:`, error);
      }
    }

    console.log();
  }

  console.log(`\n✅ Seed complete! Added ${totalActivities} activities across 7 days.\n`);
}

// Run the seed function
seedDatabase().catch(console.error);
