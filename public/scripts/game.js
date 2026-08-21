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

let playerScore = 0;
let opponentScore = 0;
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

function loadedHandler() {
    endTurnButton.addEventListener("click", handleEndTurnClicked);
    shuffleDeck();
    updateScores();
    drawCard(hand, deck);
    drawCard(hand, deck);
    drawCard(hand, deck);
}

function updateScores() {
    playerScoreElement.innerText = playerScore;
    opponentScoreElement.innerText = opponentScore;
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
    if(placedCard == "") {return;}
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
    let opponentCardType = handleOpponentCard();
    let result = compareCards(placedCard.type, opponentCardType);
    switch(result) {
        case -1:
            opponentScore++;
            messageElement.innerHTML = "<p class='message'>You lost this round!</p>";
            messageElement.classList.remove("hidden");
            break;
        case 0:
            messageElement.innerHTML = "<p class='message'>This round was a draw!</p>";
            messageElement.classList.remove("hidden");
            break;
        case 1:
            playerScore++;
            messageElement.innerHTML = "<p class='message'>You won this round!</p>";
            messageElement.classList.remove("hidden");
            break;
    }
    endTurnButton.removeEventListener("click", handleEndTurnClicked);
    endTurnButton.classList.remove("hoverable");
    updateScores();
    setTimeout(startNewRound, DELAYBETWEENROUNDS);
}

function startNewRound() {
    if(playerScore >= 5 && playerScore - opponentScore > 1) {
        // player wins
        gameWinElement.classList.remove("hidden");
        handleGameOver(true);
    }
    else if(opponentScore >= 5 && opponentScore - playerScore > 1) {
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
        'Score': playerScore,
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

function handleOpponentCard() {
    let cards = ["rock", "paper", "scissors"];
    let cardPlayedType = cards[Math.trunc(Math.random() * 3)];
    let card = new Card(cardPlayedType);
    opponentCardElement.innerHTML = "";
    opponentCardElement.appendChild(card.element);
    return cardPlayedType;
}

document.addEventListener("DOMContentLoaded", loadedHandler);