class GameObject:
    def __init__(self, id, player_1):
        self.gameState = {
            "id": id,
            "player_1": player_1,
            "player_2": "",
            "player_1_score": 0,
            "player_2_score": 0,
            "player_1_card_type": "",
            "player_2_card_type": "",
            "player_1_moved": False,
            "player_2_moved": False,
        }
    
    def __str__(self):
        return_str = ""
        for key, value in self.gameState.items():
            return_str += str(key) + ": " + str(value) + "\n"
        return return_str
    


gameObjects = []
