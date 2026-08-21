import "https://cdnjs.cloudflare.com/ajax/libs/socket.io/4.8.0/socket.io.js";
"use strict";
class Card {
    constructor(type) {
        this.type = type;
        this.element = document.createElement("img");
        this.element.src = "images/" + type + ".png";
        this.element.classList.add("card");
        this.element.classList.add(type);
    }
    addHandClickFunctionality() {
        this.element.addEventListener("click", handleHandCardClicked);
        this.element.classList.add("hoverable");
    }
    addPlacedClickFunctionality() {
        this.element.removeEventListener("click", handleHandCardClicked);
        this.element.addEventListener("click", handlePlacedCardClicked);
        this.element.classList.add("hoverable");
    }
    removeClickFunctionality() {
        this.element.removeEventListener("click", handleHandCardClicked);
        this.element.removeEventListener("click", handlePlacedCardClicked);
        this.element.classList.remove("hoverable");
    }
    set value(value) {
        this.element.value = value;
    }
}
let hand = [];
let tempCards = ["rock", "rock", "rock", "rock", "paper", "paper", "paper", "paper", "scissors", "scissors", "scissors", "scissors"];
let deck = ["rock", "paper", "scissors"];
let opponentCardElement = document.getElementById("opponentCardSlot");
let playerCardElement = document.getElementById("cardSlot");
let placedCard = "";

const DELAYBETWEENROUNDS = 3000;

let endTurnButton = document.getElementById("endTurnButton");
let messageElement = document.getElementById("roundOverAlert");
let gameWinElement = document.getElementById("gameWinAlert");
let gameLoseElement = document.getElementById("gameLoseAlert");

let playerScoreElement = document.getElementById("playerScore");
let opponentScoreElement = document.getElementById("opponentScore");

let playerRocksPlayed = 0;
let playerPapersPlayed = 0;
let playerScissorsPlayed = 0;

function shuffleDeck() {
    while(tempCards.length > 0) {
        let index = Math.random() * tempCards.length;
        deck.push(tempCards.splice(index, 1)[0]);
    }
}

let socket = "";

function loadedHandler() {
    console.log(sessionStorage);
    socket = io("http://csse280.csse.rose-hulman.edu:22060/");
    console.log("Protocol: " + io.protocol);
    socket.on("connect", () => {
        console.log(socket.id);
    });
    socket.on("after connect", (data) => {
        console.log("after connect:", data);
    });
    socket.on("bounce json", (data) => {
        console.log(data);
    }); // .on("message", function) adds a listener
    socket.on("opponent moved", (gameObject) => {
        console.log("Game object received: " + gameObject);
        handleOpponentCard(gameObject);
    });

    socket.emit("join"); // join the room 
    endTurnButton.addEventListener("click", handleEndTurnClicked);
    shuffleDeck();
    updateScores();
    drawCard(hand, deck);
    drawCard(hand, deck);
    drawCard(hand, deck);
    alert("The code for this room is: " + sessionStorage["gameCode"]);
}

function updateScores() {
    playerScoreElement.innerText = sessionStorage["playerScore"];
    opponentScoreElement.innerText = sessionStorage["opponentScore"];
}

function drawCard(hand, deck) {
    if(deck.length == 0) {return;}
    let type = deck.splice(0, 1)[0];
    let card = new Card(type);
    card.addHandClickFunctionality();
    hand.push(card);
    card.value = hand.length - 1;
    tempCards.push(card.type);
    displayCards(hand);
}

function displayCards(hand) {
    let handElement = document.getElementById("hand");
    handElement.innerHTML = "";
    for(let card of hand) {
        handElement.appendChild(card.element);
    }
}

function playCard(hand, cardElement, c) {
    console.log("Card index: " + c + " clicked");
    let card = "";
    for(let i=0; i<hand.length; i++) {
        if(hand[i].element === c) {
            card = hand.splice(i, 1)[0];
            break;
        }
    }
    card.addPlacedClickFunctionality();
    cardElement.innerHTML = "";
    cardElement.appendChild(card.element);
    placedCard = card;
}

function removeHandClickFunctionality(hand) {
    for(let card of hand) {
        card.removeClickFunctionality();
    }
}

function addHandClickFunctionality(hand) {
    for(let card of hand) {
        card.addHandClickFunctionality();
    }
}

function handleHandCardClicked() {
    playCard(hand, playerCardElement, this);
    removeHandClickFunctionality(hand);
}

function returnCard(hand) {
    placedCard.removeClickFunctionality();
    placedCard.addHandClickFunctionality();
    hand.push(placedCard);
    placedCard = "";
    console.log("click");
    playerCardElement.innerHTML = "";
    addHandClickFunctionality(hand);
    displayCards(hand);
}

function handlePlacedCardClicked() {
    returnCard(hand);
}


function handleEndTurnClicked() {
    if(placedCard == "") {
        socket.emit("json", {"a": "b", "data": "??"});
        socket.emit("message", "hi :D", (messageName, response) => {
            // this only works with callbacks
            console.log(messageName + ": " + response);
        });
        return;
    }
    if(placedCard.type == "rock") {
        playerRocksPlayed++;
    }
    else if(placedCard.type == "paper") {
        playerPapersPlayed++;
    }
    else if(placedCard.type == "scissors") {
        playerScissorsPlayed++;
    }
    placedCard.removeClickFunctionality();
    playerCardElement.appendChild(placedCard.element);
    socket.emit("playCard", placedCard.type, (response) => {
        console.log(response);
    }); // tell the server which card you placed
    endTurnButton.removeEventListener("click", handleEndTurnClicked);
    endTurnButton.classList.remove("hoverable");
}

function startNewRound() {
    if(sessionStorage["playerScore"] >= 5 && sessionStorage["playerScore"] - sessionStorage["opponentScore"] > 1) {
        // player wins
        gameWinElement.classList.remove("hidden");
        handleGameOver(true);
    }
    else if(sessionStorage["opponentScore"] >= 5 && sessionStorage["opponentScore"] - sessionStorage["playerScore"] > 1) {
        // opponent wins
        gameLoseElement.classList.remove("hidden");
        handleGameOver(false);
    }
    if(hand.length == 0 && deck.length == 0) {
        shuffleDeck();
        drawCard(hand, deck);
        drawCard(hand, deck);
        drawCard(hand, deck);
    }
    else {
        drawCard(hand, deck);
    }
    addHandClickFunctionality(hand);
    endTurnButton.addEventListener("click", handleEndTurnClicked);
    endTurnButton.classList.add("hoverable");
    messageElement.classList.add("hidden");
    placedCard = "";
    playerCardElement.innerHTML = "";
    opponentCardElement.innerHTML = "";
    displayCards(hand);
}

function handleGameOver(playerWon) {
    removeHandClickFunctionality(hand);
    endTurnButton.removeEventListener("click", handleEndTurnClicked);
    endTurnButton.classList.remove("hoverable");
    let request = {
        "Win": playerWon,
        'Score': sessionStorage["playerScore"],
        'Rocks Played': playerRocksPlayed,
        'Papers Played': playerPapersPlayed,
        'Scissors Played': playerScissorsPlayed,
    };
    fetch("/api/stats", {
        method: "POST", 
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(request),
    })
    .then(response => response.json())
    .then(data => console.log(data.success));
    socket.emit("leave");
    sessionStorage.removeItem("gameCode");
}

function compareCards(card1Type, card2Type) {
    if(card1Type == card2Type) {
        // draw
        return 0;
    }
    else if(card1Type == "rock" && card2Type == "paper" 
        || card1Type == "paper" && card2Type == "scissors"
        || card1Type == "scissors" && card2Type == "rock"
    ) {
        // card 1 loses
        return -1;
    }
    else {
        // card 1 wins
        return 1;
    }
}

function handleOpponentCard(gameObject) {
    let opponentCardType = "";
    if(gameObject["player_1"] == sessionStorage["username"]) {
        opponentCardType = gameObject["player_2_card_type"];
    }
    else {
        opponentCardType = gameObject["player_1_card_type"];
    }
    let card = new Card(opponentCardType);
    opponentCardElement.innerHTML = "";
    opponentCardElement.appendChild(card.element);
    let result = compareCards(placedCard.type, opponentCardType);
    switch(result) {
        case -1:
            sessionStorage["opponentScore"]++;
            messageElement.innerHTML = "<p class='message'>You lost this round!</p>";
            messageElement.classList.remove("hidden");
            break;
        case 0:
            messageElement.innerHTML = "<p class='message'>This round was a draw!</p>";
            messageElement.classList.remove("hidden");
            break;
        case 1:
            sessionStorage["playerScore"]++;
            messageElement.innerHTML = "<p class='message'>You won this round!</p>";
            messageElement.classList.remove("hidden");
            break;
    }
    updateScores();
    setTimeout(startNewRound, DELAYBETWEENROUNDS);
}

document.addEventListener("DOMContentLoaded", loadedHandler);