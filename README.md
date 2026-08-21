# RPS Card Game

A full-stack Rock Paper Scissors card game where players can log in, play against the CPU, host or join online multiplayer games, track their stats, and compare scores on leaderboards.

This project was originally built as a web application course project and is now organized as a personal portfolio repository to demonstrate frontend interaction, backend API design, real-time multiplayer communication, session management, and persistent game statistics.

## Features

- User registration and login
- Password change support
- Protected pages using session-based authentication
- Play against a CPU opponent
- Host and join online games using game codes
- Real-time multiplayer gameplay with Socket.IO
- Rock, Paper, Scissors card-based gameplay
- Score tracking during each match
- Persistent player statistics
- Leaderboards for wins, games played, points won, and card usage
- Responsive web pages built with HTML, CSS, JavaScript, and React via CDN

## Tech Stack

- Python
- Flask
- Flask-SocketIO
- JavaScript
- React
- HTML
- CSS
- PickleDB
- Socket.IO

## Project Structure

```text
.
├── httpserver.py              # Flask server, routes, APIs, sessions, stats, and Socket.IO events
├── online.py                  # Online game state model
├── login_info.db              # User login data
├── stats.db                   # Player statistics data
├── package.json               # Frontend/package scripts and dependencies
├── public/
│   ├── login.html             # Login page
│   ├── signup.html            # Registration page
│   ├── home.html              # Main menu
│   ├── game.html              # CPU game page
│   ├── onlineGame.html        # Online multiplayer game page
│   ├── stats.html             # User stats page
│   ├── leaderboard.html       # Leaderboard page
│   ├── changePassword.html    # Password change page
│   ├── images/
│   │   ├── rock.png
│   │   ├── paper.png
│   │   ├── scissors.png
│   │   └── cardBack.png
│   ├── scripts/
│   │   ├── game.js            # CPU game logic
│   │   └── onlineGame.js      # Online multiplayer game logic
│   └── styles/
│       ├── style.css          # General page styling
│       └── game.css           # Game board styling