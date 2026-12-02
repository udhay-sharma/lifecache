# LifeCache Decisions

## 2026-12-02

- Use the Reanimated and Worklets packages already supplied by the Expo SDK 58 template. Record the choice before the first development build.
- Use `com.udhay.lifecache` as the Android package ID. The earlier spike keeps its separate package ID.
- Use npm and `package-lock.json` as planned for this app.
- Keep rule-based inference as the Phase 3.4 baseline. The official AD-05 brief asks teams to distinguish direct evidence from AI-generated inference and does not specify whether rules alone qualify. Treat rules alone as insufficient for the release plan and require Phase 3.5 unless the organizers confirm otherwise. [Official AD-05 track page](https://snh.hiringspectov.com/tracks/app-dev/)
- Expo account usage on 2 Dec showed 15 of 15 Android builds available for the current cycle. Reserve capacity for development, preview, and final builds.
- Use Expo Router's native sheet for Item Details. The project owner confirmed the sheet on a physical Android phone on 2 Dec 2026. No native dependency was added for Item Details.
