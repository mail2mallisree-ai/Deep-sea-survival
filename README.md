# 🌊 Deep Sea Survival

### 2D HTML5 Canvas Game | JavaScript | Easy Difficulty

## 📌 Project Description

Deep Sea Survival is a 2D underwater survival game developed using HTML5 Canvas, CSS3, and JavaScript.

The player controls a submarine in a deep-sea environment and must maintain safe pressure and oxygen levels while repairing damaged submarine components.

Players must complete survival and repair objectives, avoid underwater obstacles, and survive challenging environmental conditions across two playable levels.

## 🎯 Game Objectives

- Maintain submarine pressure levels.
- Monitor and manage oxygen supply.
- Repair damaged submarine components.
- Avoid underwater obstacles and hazards.
- Complete both survival levels.
- Achieve the highest possible score within the given time.

## 🎮 Game Information

| Category | Details |
|---|---|
| Game Name | Deep Sea Survival |
| Genre | Survival |
| Core Mechanic | Deep Sea Survival (G0173) |
| Difficulty | Easy |
| Game Type | 2D |
| Technology | HTML5, CSS3, JavaScript |
| Rendering | HTML5 Canvas |
| Levels | 2 |
| Development Scope | 12 Hours |

## 🌊 Gameplay Features

- Underwater submarine environment.
- Pressure monitoring system.
- Oxygen management system.
- Interactive submarine repair mechanism.
- Static and dynamic underwater obstacles.
- Sprite-based collision detection.
- Real-time HUD display.
- Live oxygen, pressure, repair progress, score, and countdown HUD.
- 120-second countdown for each level; running out of time ends the run.
- Score awards for survival, oxygen caches, and completed repairs, with penalties for collisions and a time-remaining completion bonus.
- A mission briefing start state, Level 1 to Level 2 progression, a final victory state, and survival defeat states.
- Restarting returns to Level 1 and resets score, timer, oxygen, pressure, supplies, repairs, and player position.

## 🕹️ Level Details

### Level 1 – Guided Survival

Level 1 introduces the basic survival mechanics through a clear two-step gameplay layout.

**Step 1: Pressure and Oxygen Management**
- Monitor submarine pressure.
- Maintain sufficient oxygen.
- Understand the basic survival mechanics.

**Step 2: Submarine Repair**
- Identify damaged submarine components.
- Repair the submarine.
- Avoid static underwater obstacles.

### Level 2 – Advanced Survival

Level 2 introduces additional challenges that require greater precision.

Features:
- Two simultaneous survival targets.
- Pressure and oxygen management.
- Dynamic underwater hazards.
- Moving obstacle interactions.
- Precision-based submarine repair.
- Advanced survival challenges.

## 🛠️ Technologies Used

- **HTML5:** Game structure and Canvas implementation.
- **CSS3:** Game interface and visual styling.
- **JavaScript:** Gameplay logic, collision detection, and game state management.
- **HTML5 Canvas:** Rendering the underwater environment and game objects.
- **Git:** Version control.
- **GitHub:** Source code management and collaboration.

## 📂 Project Structure

```text
Deep-Sea-Survival/
│
├── index.html
├── style.css
├── game.js
│
├── assets/
│   ├── submarine.png
│   ├── underwater-bg.png
│   ├── obstacles.png
│   └── hazards.png
│
└── README.md
```

## ▶️ How to Run the Game

1. Clone or download the repository.
2. Open the project folder in Visual Studio Code.
3. Open the `index.html` file.
4. Run the game using the Live Server extension or open the HTML file in a browser.
5. Start playing and complete the survival objectives.

## 📊 HUD and Game State

The game includes a real-time Heads-Up Display (HUD) to monitor:

- Oxygen level.
- Submarine pressure.
- Repair progress.
- Player score.
- Remaining time in the 120-second level countdown.

The score increases by 2 points per second survived, 100 points per oxygen cache, and 250 points per completed repair. Static impacts deduct 25 points, moving-hazard impacts deduct 100 points, and completing a level awards 10 points for each second left. Score carries into Level 2; replaying a level resets it.

The game starts at a mission briefing. Completing Level 1 unlocks Level 2; completing Level 2 displays the final victory state. Oxygen depletion, pressure exceeding 21 ATM, or a zero countdown causes a defeat state.

## 🏆 Winning Conditions

- Complete the required survival objectives.
- Successfully repair the submarine.
- Maintain safe pressure and oxygen levels.
- Complete both playable levels.

## ❌ Losing Conditions

- Oxygen reaches a critical failure level.
- Submarine pressure exceeds safe limits.
- Pressure exceeds the 21 ATM safe operating limit.
- The player fails to complete objectives within the available time.

## 🔄 Restart Functionality

The restart option returns to Level 1 and resets score, timer, pressure, oxygen, supplies, repair progress, and player position. Replaying Level 1 also starts a fresh run; moving from Level 1 to Level 2 preserves the score but starts a fresh level timer and survival state.

## 🚀 Future Enhancements

- Additional underwater levels.
- Improved submarine animations.
- More underwater creatures and environmental hazards.
- Sound effects and background music.
- Additional repair missions.
- Enhanced graphics and visual effects.
- High-score leaderboard.

## 🎓 Learning Outcomes

This project demonstrates practical implementation of:

- 2D game development.
- HTML5 Canvas rendering.
- JavaScript programming.
- Sprite collision detection.
- Game state management.
- Real-time HUD updates.
- Survival mechanics.
- Git and GitHub version control.

## 👩‍💻 Project Status

**Development Scope:** 12 Hours  
**Game Levels:** 2  
**Difficulty:** Easy  
**Status:** Under Development / Completed (update according to actual progress)

---

### 🌊 Deep Sea Survival

*Survive the deep. Maintain pressure. Manage oxygen. Repair the submarine. Complete your mission!*
