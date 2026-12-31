# matitask.demo
import random

def create_board():
    """Creates a shuffled, solvable 3x3 sliding puzzle board."""
    board = list(range(1, 9)) + [0]  # 0 represents the empty space
    # Shuffle by making valid random moves so the puzzle is always solvable
    for _ in range(100):
        empty_idx = board.index(0)
        row, col = divmod(empty_idx, 3)
        possible_moves = []
        if row > 0: possible_moves.append(empty_idx - 3)  # Up
        if row < 2: possible_moves.append(empty_idx + 3)  # Down
        if col > 0: possible_moves.append(empty_idx - 1)  # Left
        if col < 2: possible_moves.append(empty_idx + 1)  # Right
        swap_idx = random.choice(possible_moves)
        board[empty_idx], board[swap_idx] = board[swap_idx], board[empty_idx]
    return board

def print_board(board):
    """Displays the 3x3 grid."""
    print("\n+---+---+---+")
    for i in range(0, 9, 3):
        row_str = ""
        for val in board[i:i+3]:
            row_str += f"| {val if val != 0 else ' '} "
        print(row_str + "|")
        print("+---+---+---+")

def is_solved(board):
    return board == list(range(1, 9)) + [0]

def move_tile(board, tile):
    """Moves the chosen tile into the empty space if adjacent."""
    if tile not in range(1, 9):
        print("Please enter a tile number between 1 and 8.")
        return False

    tile_idx = board.index(tile)
    empty_idx = board.index(0)
    t_row, t_col = divmod(tile_idx, 3)
    e_row, e_col = divmod(empty_idx, 3)

    # Check if the tile is directly adjacent (up, down, left, or right)
    if abs(t_row - e_row) + abs(t_col - e_col) == 1:
        board[empty_idx], board[tile_idx] = board[tile_idx], board[empty_idx]
        return True
    else:
        print("That tile cannot move! Pick a tile next to the blank space.")
        return False

def play_game():
    board = create_board()
    moves = 0
    print("=== 3x3 SLIDING PUZZLE ===")
    print("Arrange the numbers 1 to 8 in order. Enter 'q' to quit.")

    while not is_solved(board):
        print_board(board)
        choice = input("Enter the number of the tile to slide: ").strip().lower()
        if choice == 'q':
            print("Thanks for playing!")
            return
        if not choice.isdigit():
            print("Invalid input. Enter a number (1-8) or 'q'.")
            continue

        if move_tile(board, int(choice)):
            moves += 1

    print_board(board)
    print(f"Congratulations! You solved the puzzle in {moves} moves.")

if __name__ == "__main__":
    play_game()
