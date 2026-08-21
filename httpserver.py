# Written by Sanil Maheshwari and Kyra Zhou

import flask
import json
import os
import pickledb
from functools import wraps
import online
from flask_socketio import SocketIO, join_room, leave_room, send, emit
from random import randint

app = flask.Flask(__name__, static_url_path='', static_folder='public')
app.secret_key = "PokemonTCGP"
app.config["SESSION_PERMANENT"] = False
app.config["SESSION_COOKIE_SAMESITE"] = "Lax"

socket = SocketIO(app)

login_info_db = pickledb.load('login_info.db', auto_dump=True)
stats_db = pickledb.load('stats.db', auto_dump=True)

def login_required(f):
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if "username" not in flask.session:
            return flask.redirect("/login.html")
        return f(*args, **kwargs)
    return decorated_function

@app.get("/shutdown")
def shutdown():
    flask.session.pop("username")
    print("Shutting down the server")
    os._exit(0)

@app.get("/")
def serve_index():
    flask.session.pop('username', None)
    return flask.send_from_directory(app.static_folder, 'login.html')

@app.get('/signup.html')
def serve_signup():
    flask.session.pop('username', None)
    return flask.send_from_directory(app.static_folder, 'signup.html')

@app.get('/login.html')
def serve_login():
    flask.session.pop('username', None)
    return flask.send_from_directory(app.static_folder, 'login.html')

@app.get('/home.html')
@login_required
def serve_home():
    return flask.send_from_directory(app.static_folder, 'home.html')

@app.get('/game.html')
@login_required
def serve_game():
    return flask.send_from_directory(app.static_folder, 'game.html')

@app.get('/onlineGame.html')
@login_required
def serve_online_game():
    if("gameCode" in flask.session.keys()):
        return flask.send_from_directory(app.static_folder, 'onlineGame.html')
    return flask.redirect('home.html')

def get_game_object(id):
    for gameObject in online.gameObjects:
        if(gameObject.gameState["id"] == id):
            return gameObject
    return False

@app.post("/api/createOnlineGame")
@login_required
def create_online_game():
    code = str(flask.request.json.get("gameCode"))
    flask.session["gameCode"] = code
    gameObject = online.GameObject(code, flask.session["username"])
    online.gameObjects.append(gameObject)
    return flask.redirect('../onlineGame.html')

@app.get("/api/showGames")
def show_online_games():
    for gameObject in online.gameObjects:
        print(gameObject)
    return flask.send_from_directory(app.static_folder, "login.html")

@app.get("/api/joinOnlineGame")
@login_required
def join_online_game():
    code = flask.session["gameCode"]
    print("code:" + code)
    for gameObject in online.gameObjects:
        if(gameObject.gameState["id"] == code):
            
            gameObject.gameState["player_2"] = flask.session["username"]
            break
    return flask.redirect('../onlineGame.html')

@app.post("/api/roomExists")
@login_required
def check_game_exists():
    code = str(flask.request.json.get("gameCode"))
    print("code requested: " + code)
    for gameObject in online.gameObjects:
        print("code of game: " + gameObject.gameState["id"])
        if(gameObject.gameState["id"] == code):
            if(not gameObject.gameState["player_2"] != ""): # make sure the room isn't full
                flask.session['gameCode'] = code
                return json.dumps({"exists": True, "message": "Room exists."})
            else:
                return json.dumps({"exists": False, "message": "Room is full!"})
    return json.dumps({"success": False, "message": "Room does not exist."})

@socket.on("connect")
def handle_connected():
    emit("after connect", {"data": "connected!!"})

@socket.on("message")
def received_message(message):
    print("Received Message: " + message)
    return "bounce message", message # callback

@socket.on("json")
def received_json(JSON):
    print("Received JSON: " + str(JSON))
    emit("bounce json", JSON)

@socket.on('join')
def on_join():
    username = flask.session.get("username")
    room = flask.session.get("gameCode")
    join_room(room)
    print(username + " joined room: " + room)

@socket.on('leave')
def on_leave():
    username = flask.session.get("username")
    room = flask.session.get("gameCode")
    # remove GameObject from gameObjects
    online.gameObjects.remove(get_game_object(flask.session.pop("gameCode", None)))
    leave_room(room)
    print(username + " left room: " + room)

@socket.on("playCard")
def handle_play_card(card_type):
    print(flask.session.get("username") + " played card: " + card_type)
    gameState = get_game_object(flask.session.get("gameCode")).gameState
    if(flask.session.get("username") == gameState["player_1"]):
        gameState["player_1_card_type"] = card_type
        gameState["player_1_moved"] = True
    else:
        gameState["player_2_card_type"] = card_type
        gameState["player_2_moved"] = True
    
    if(gameState["player_1_moved"] and gameState["player_2_moved"]):
        emit("opponent moved", gameState, to=gameState["id"])
        gameState["player_1_moved"] = False
        gameState["player_2_moved"] = False
        return "both players moved"
    return "handled playCard"

@app.get('/stats.html')
@login_required
def serve_stats():
    return flask.send_from_directory(app.static_folder, 'stats.html')

@app.get('/leaderboard.html')
@login_required
def serve_leaderboard():
    return flask.send_from_directory(app.static_folder, 'leaderboard.html')

@app.post('/api/signup')
def add_signup():
    data = flask.request.json
    username = data.get('username')
    password = data.get('password')

    if login_info_db.exists(username):
        return json.dumps({"success": False, "message": "Username already exists."}), 409

    login_info_db.set(username, password)
    stats_db.set(username, {
        "Games Played": 0,
        "Wins": 0,
        "Points Won": 0,
        "Rocks Used": 0,
        "Papers Used": 0,
        "Scissors Used": 0
    })

    return json.dumps({"success": True}), 201

@app.post('/api/login')
def do_login():
    data = flask.request.json
    username = data.get('username')
    password = data.get('password')

    if login_info_db.exists(username):
        if login_info_db.get(username) == password:
            flask.session['username'] = username
            return json.dumps({"success": True, "message": "Successful Login"}), 200
        else:
            return json.dumps({"success": False, "message": "Incorrect Password"}), 401

    return json.dumps({"success": False, "message": "Username does not exist"}), 404

@app.post('/api/logout')
def do_logout():
    flask.session.pop('username', None)
    return json.dumps({"success": True}), 200

@app.post('/api/stats')
def update_stats():
    data = flask.request.json
    Win = data.get('Win')
    Score = data.get('Score')
    RocksPlayed = data.get('Rocks Played')
    PapersPlayed = data.get('Papers Played')
    ScissorsPlayed = data.get('Scissors Played')
    user_stats = ""
    username = flask.session['username']

    if(stats_db.exists(username)):
        user_stats = stats_db.get(username)
    else:
        return json.dumps({"success": False, "message": "Username does not exist"}), 404

    if(Win):
        W = user_stats['Wins'] + 1
    else:
        W = user_stats['Wins']
    
    stats_db.set(username, {
        "Games Played": user_stats['Games Played'] + 1,
        "Wins": W,
        "Points Won": user_stats['Points Won'] + int(Score),
        "Rocks Used": user_stats['Rocks Used'] + RocksPlayed,
        "Papers Used": user_stats['Papers Used'] + PapersPlayed,
        "Scissors Used": user_stats['Scissors Used'] + ScissorsPlayed
    })

    return json.dumps({"success": True}), 201

@app.get('/api/stats')
@login_required
def get_stats():
    stats_db.dump()
    username = flask.session.get("username")
    user_stats = ""
    if(stats_db.exists(username)):
        user_stats = stats_db.get(username)
    else:
        return json.dumps({"message": "Username does not exist"}), 404
    return json.dumps(user_stats), 200

@app.get('/api/leaderboard')
def get_leaderboard():
    stats_db.dump()
    stat = flask.request.args.get("stat", "Wins")
    
    all_stats = []
    for username in stats_db.getall():
        user_stats = stats_db.get(username)
        all_stats.append({"username": username, stat: user_stats.get(stat, 0)})

    sorted_stats = sorted(all_stats, key=lambda x: x.get(stat, 0), reverse=True)

    top_10 = sorted_stats[:10]
    return json.dumps(top_10), 200

@app.errorhandler(404)
def page_not_found(e):
    return flask.send_from_directory(app.static_folder, 'login.html')

@app.get('/changePassword.html')
def serve_change():
    return flask.send_from_directory(app.static_folder, 'changePassword.html')

@app.post('/api/changePass')
def do_changePass():
    data = flask.request.json
    username = data.get('username')
    currpassword = data.get('currpassword')
    newpassword = data.get('newpassword')

    if login_info_db.exists(username):
        if login_info_db.get(username) == currpassword:
            login_info_db.set(username, newpassword)
            return json.dumps({"success": True, "message": "Successful Change"}), 200
        else:
            return json.dumps({"success": False, "message": "Incorrect Old Password"}), 401

    return json.dumps({"success": False, "message": "Username does not exist"}), 404

socket.run(app, host='0.0.0.0', port=22060, debug=False)
