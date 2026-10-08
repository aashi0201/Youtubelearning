const path = require("path");
const fs = require("fs");

const puppeteer = require(path.resolve(__dirname, "../frontend/node_modules/puppeteer-core"));

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const OUTPUT_DIR = path.resolve(__dirname, "../linkedin_showcase");

if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

const AUTH_USER = {
  id: "6aa6c9c1ce3f64c14d89ce38",
  _id: "6aa6c9c1ce3f64c14d89ce38",
  name: "Aashish Kumar",
  email: "buisness.aashish@gmail.com",
  username: "aashish",
  leetcode: "Sandeep_Mahur",
  codeforces: "tourist",
  codechef: "chef",
  github: "aashi0201",
  location: "San Francisco, CA",
  schoolCompany: "StudyForge Engineering",
  website: "https://github.com/aashi0201",
  bio: "Full-Stack & Systems Engineer. Algorithmic problem solver & open-source contributor.",
  skills: ["JavaScript", "React", "Node.js", "Python", "C++", "Data Structures", "System Design"],
  verifiedPlatforms: {
    leetcode: true,
    codeforces: true,
    codechef: true,
    github: true,
  },
  verificationToken: "ls-verify-ce3f64",
};

const AUTH_TOKEN = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjZhYTZjOWMxY2UzZjY0YzE0ZDg5Y2UzOCIsIl9pZCI6IjZhYTZjOWMxY2UzZjY0YzE0ZDg5Y2UzOCIsImVtYWlsIjoiYnVpc25lc3MuYWFzaGlzaEBnbWFpbC5jb20iLCJuYW1lIjoiQWFzaGlzaCBLdW1hciIsImlhdCI6MTc5MDM1NTg1NiwiZXhwIjoxNzkwOTYwNjU2fQ._vDk89puQ88AY9BY7hFp1HOeeCg3UlyBJeO8Ht4qfis";

async function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function run() {
  console.log("Launching Chrome browser...");
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: "new",
    args: [
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--disable-dev-shm-usage",
      "--window-size=1440,900",
      "--hide-scrollbars",
    ],
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 2 });

  // 1. Landing Page Showcase
  console.log("1. Capturing Landing Page...");
  await page.goto("http://localhost:3000/", { waitUntil: "networkidle2" });
  await sleep(2500);
  await page.screenshot({
    path: path.join(OUTPUT_DIR, "01_Landing_Hero_Page.png"),
    fullPage: false,
  });

  // Inject authentication into localStorage
  await page.evaluate((u, t) => {
    localStorage.setItem("user", JSON.stringify(u));
    localStorage.setItem("token", t);
    localStorage.setItem("theme", "light");
  }, AUTH_USER, AUTH_TOKEN);

  // 2. Learning Dashboard
  console.log("2. Capturing Learning Dashboard...");
  await page.goto("http://localhost:3000/dashboard", { waitUntil: "networkidle2" });
  await sleep(2500);
  await page.screenshot({
    path: path.join(OUTPUT_DIR, "02_Learning_Dashboard.png"),
    fullPage: false,
  });

  // 3. Coding Dashboard (Sandboxed IDE)
  console.log("3. Capturing Sandboxed Compiler...");
  await page.goto("http://localhost:3000/coding", { waitUntil: "networkidle2" });
  try {
    await page.waitForFunction(
      () => !document.body.innerText.includes("Loading Coding Hub..."),
      { timeout: 8000 }
    );
  } catch (e) {
    console.log("Waited for coding hub...");
  }
  await sleep(2000);
  await page.screenshot({
    path: path.join(OUTPUT_DIR, "03_Sandboxed_Online_Compiler.png"),
    fullPage: false,
  });

  // 4. Platform Connections & Real Stats
  console.log("4. Capturing Platform Connections...");
  await page.evaluate(() => window.scrollBy(0, 520));
  await sleep(1500);
  await page.screenshot({
    path: path.join(OUTPUT_DIR, "04_Coding_Platform_Connections.png"),
    fullPage: false,
  });

  // 5. Dedicated Connected Platforms & Anti-Spoofing Verification
  console.log("5. Capturing Platform Verification Center...");
  await page.goto("http://localhost:3000/settings?tab=platforms", { waitUntil: "networkidle2" });
  await sleep(2500);
  await page.screenshot({
    path: path.join(OUTPUT_DIR, "05_Platform_Verification_Center.png"),
    fullPage: false,
  });

  // 6. Profile Overview, SFR Rating & Topic Mastery
  console.log("6. Capturing Profile Overview...");
  await page.goto("http://localhost:3000/settings?tab=overview", { waitUntil: "networkidle2" });
  await sleep(2500);
  await page.screenshot({
    path: path.join(OUTPUT_DIR, "06_StudyForge_Rating_and_Topic_Mastery.png"),
    fullPage: false,
  });

  // 7. Honors & Badges Showcase
  console.log("7. Capturing Honors & Badges...");
  await page.goto("http://localhost:3000/settings?tab=badges", { waitUntil: "networkidle2" });
  await sleep(2000);
  await page.screenshot({
    path: path.join(OUTPUT_DIR, "07_Honors_and_Badges_Showcase.png"),
    fullPage: false,
  });

  // 8. Multi-Platform Activity & Streak Heatmap
  console.log("8. Capturing Multi-Platform Heatmap...");
  await page.goto("http://localhost:3000/settings?tab=heatmap", { waitUntil: "networkidle2" });
  await sleep(2000);
  await page.screenshot({
    path: path.join(OUTPUT_DIR, "08_Multi_Platform_Activity_Heatmap.png"),
    fullPage: false,
  });

  // 9. Personal Profile & Account Security (Separated)
  console.log("9. Capturing Personal Profile Settings...");
  await page.goto("http://localhost:3000/settings?tab=settings", { waitUntil: "networkidle2" });
  await sleep(2000);
  await page.screenshot({
    path: path.join(OUTPUT_DIR, "09_Personal_Profile_and_Account_Security.png"),
    fullPage: false,
  });

  // 10. Community Networking & Real-Time Chat
  console.log("10. Capturing Community & Chat...");
  await page.goto("http://localhost:3000/community", { waitUntil: "networkidle2" });
  await sleep(2500);
  await page.screenshot({
    path: path.join(OUTPUT_DIR, "10_Community_Networking_and_Realtime_Chat.png"),
    fullPage: false,
  });

  // 11. Playlists & Courses
  console.log("11. Capturing Playlists & Courses...");
  await page.goto("http://localhost:3000/playlists", { waitUntil: "networkidle2" });
  await sleep(2000);
  await page.screenshot({
    path: path.join(OUTPUT_DIR, "11_Video_Learning_Curriculum.png"),
    fullPage: false,
  });

  await browser.close();
  console.log("All screenshots captured and saved to:", OUTPUT_DIR);
}

run().catch((err) => {
  console.error("Execution failed:", err);
  process.exit(1);
});
