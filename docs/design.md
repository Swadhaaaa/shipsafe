# ShipSafe design

**Purpose:** help developers catch deployment mistakes before production. Most checklists trust you; ShipSafe asks for proof.

## Approaches considered
1. Plain weighted checklist: simplest, but anyone can tick every box.
2. **Checklist with proof (chosen):** some checks are tested by the server, the rest need a written note.
3. Full CI/cloud integration: strongest proof, but too large for 72 hours and needs user credentials.

## Rules
- Answers: done, not done, or not applicable (only where that makes sense).
- Score = completed weight / applicable weight x 100, calculated on the server only.
- Verified = share of the completed weight that ShipSafe tested itself.
- Blockers: tests, environment variables, backup, rollback. In Development they are warnings.
- Status: any blocker -> Blocked; 80+ Ready for review; 50-79 Needs attention; below 50 High risk.
- A backup older than 7 days does not count.
- If an automatic check cannot run, it does not count as completed.

## Non-goals
Logins, AI, real-time features, cloud credentials, or any guarantee of production safety.

## Interface idea
Each check is a watertight compartment in a ship. Missing checks flood, and a lower score makes the ship sit deeper.
