import { Player, SerializedPlayer } from "../models/Player";
import { Deck, SerializedDeck } from "../models/Deck";
import { Card } from "../models/Card";
import { RuleEngine, GameState, Move } from "./RuleEngine";
import { EventEmitter, EventMap } from "./EventEmitter";

export interface SerializedGame<TState extends GameState = GameState> {
  players: SerializedPlayer[];
  deck: SerializedDeck;
  currentTurnIndex: number;
  state: TState;
  isStarted: boolean;
  isFinished: boolean;
}

/**
 * Event map for Game events with type-safe parameters
 *
 * @template TState - The game state type
 */
export interface GameEvents<TState extends GameState = GameState> extends EventMap {
  playerAdded: Player;
  playerRemoved: Player;
  gameStarted: { players: Player[]; state: TState };
  cardsDealt: number;
  turnStarted: Player;
  turnEnded: Player;
  stateUpdated: TState;
  cardPlayed: { player: Player; card: Card };
  moveExecuted: Move<TState>;
  gameEnded: { winners: string[]; state: TState };
}

/**
 * Generic game controller that manages players, deck, turns, and game state
 * Works with a pluggable RuleEngine to support different card games
 *
 * @template TState - The game state type, must extend GameState
 */
export class Game<TState extends GameState = GameState> extends EventEmitter<GameEvents<TState>> {
  private players: Player[];
  private deck: Deck;
  private currentTurnIndex: number;
  private state: TState;
  private ruleEngine: RuleEngine<TState>;
  private isStarted: boolean;
  private isFinished: boolean;

  constructor(ruleEngine: RuleEngine<TState>, deck?: Deck) {
    super();
    this.players = [];
    this.deck = deck ?? Deck.createStandardDeck();
    this.currentTurnIndex = 0;
    this.state = {} as TState;
    this.ruleEngine = ruleEngine;
    this.isStarted = false;
    this.isFinished = false;
  }

  /**
   * Adds a player to the game
   * @throws Error if game has already started
   */
  addPlayer(player: Player): void {
    if (this.isStarted) {
      throw new Error("Cannot add players after game has started");
    }
    this.players.push(player);
    this.emit("playerAdded", player);
  }

  /**
   * Removes a player from the game
   * @throws Error if game has already started
   */
  removePlayer(playerId: string): void {
    if (this.isStarted) {
      throw new Error("Cannot remove players after game has started");
    }
    const index = this.players.findIndex((p) => p.id === playerId);
    if (index !== -1) {
      const player = this.players.splice(index, 1)[0];
      this.emit("playerRemoved", player);
    }
  }

  /**
   * Starts the game
   * @throws Error if less than 2 players
   */
  start(): void {
    if (this.players.length < 2) {
      throw new Error("Need at least 2 players to start the game");
    }
    if (this.isStarted) {
      throw new Error("Game has already started");
    }

    this.isStarted = true;
    this.deck.shuffle();

    // Call rule engine hook
    if (this.ruleEngine.onGameStart) {
      this.ruleEngine.onGameStart(this.state);
    }

    // Deal initial cards
    const initialCardCount = this.ruleEngine.getInitialCardCount();
    this.dealCards(initialCardCount);

    this.emit("gameStarted", {
      players: this.players,
      state: this.state,
    });

    // Start first turn
    if (this.ruleEngine.onTurnStart) {
      this.ruleEngine.onTurnStart(this.getCurrentPlayer(), this.state);
    }
    this.emit("turnStarted", this.getCurrentPlayer());
  }

  /**
   * Deals a specified number of cards to each player
   */
  dealCards(count: number): void {
    for (const player of this.players) {
      const cards = this.deck.draw(count);
      player.receiveCards(cards);
    }
    this.emit("cardsDealt", count);
  }

  /**
   * Advances to the next player's turn
   */
  nextTurn(): void {
    if (!this.isStarted || this.isFinished) {
      throw new Error("Cannot advance turn: game not in progress");
    }

    const currentPlayer = this.getCurrentPlayer();

    // Call turn end hook
    if (this.ruleEngine.onTurnEnd) {
      this.ruleEngine.onTurnEnd(currentPlayer, this.state);
    }
    this.emit("turnEnded", currentPlayer);

    // Check if game is over
    if (this.isGameOver()) {
      this.endGame();
      return;
    }

    // Move to next player
    this.currentTurnIndex = (this.currentTurnIndex + 1) % this.players.length;

    const nextPlayer = this.getCurrentPlayer();

    // Call turn start hook
    if (this.ruleEngine.onTurnStart) {
      this.ruleEngine.onTurnStart(nextPlayer, this.state);
    }
    this.emit("turnStarted", nextPlayer);
  }

  /**
   * Gets the current player whose turn it is
   */
  getCurrentPlayer(): Player {
    return this.players[this.currentTurnIndex];
  }

  /**
   * Gets a player by ID
   */
  getPlayer(playerId: string): Player | undefined {
    return this.players.find((p) => p.id === playerId);
  }

  /**
   * Gets all players
   */
  getPlayers(): Player[] {
    return [...this.players];
  }

  /**
   * Gets the current game state
   */
  getState(): TState {
    return { ...this.state };
  }

  /**
   * Updates the game state
   */
  updateState(updates: Partial<TState>): void {
    this.state = { ...this.state, ...updates };
    this.emit("stateUpdated", this.state);
  }

  /**
   * Gets the deck
   */
  getDeck(): Deck {
    return this.deck;
  }

  /**
   * Checks if the game is over according to the rule engine
   */
  isGameOver(): boolean {
    return this.ruleEngine.isGameOver(this.state);
  }

  /**
   * Validates and executes a move
   * @throws Error if move is invalid
   */
  executeMove(move: Move<TState>): void {
    if (!this.isStarted || this.isFinished) {
      throw new Error("Cannot execute move: game not in progress");
    }

    if (move.player.id !== this.getCurrentPlayer().id) {
      throw new Error("Not this player's turn");
    }

    if (!this.ruleEngine.validateMove(move, this.state)) {
      throw new Error("Invalid move");
    }

    // Execute the move
    if (move.card) {
      const card = move.player.playCard(move.card);
      this.ruleEngine.onCardPlayed(move.player, card, this.state);
      this.emit("cardPlayed", { player: move.player, card });
    }

    this.emit("moveExecuted", move);
  }

  /**
   * Plays a card for the current player
   * @throws Error if it's not a valid play
   */
  playCard(card: Card): void {
    const currentPlayer = this.getCurrentPlayer();

    if (!this.ruleEngine.canPlayCard(currentPlayer, card, this.state)) {
      throw new Error("Cannot play this card");
    }

    const move: Move<TState> = {
      player: currentPlayer,
      card,
    };

    this.executeMove(move);
  }

  /**
   * Ends the game
   */
  private endGame(): void {
    this.isFinished = true;

    if (this.ruleEngine.onGameEnd) {
      this.ruleEngine.onGameEnd(this.state);
    }

    const winners = this.ruleEngine.getWinners(this.state);
    this.emit("gameEnded", {
      winners,
      state: this.state,
    });
  }

  /**
   * Gets the winners of the game
   * @throws Error if game is not finished
   */
  getWinners(): Player[] {
    if (!this.isFinished) {
      throw new Error("Game is not finished yet");
    }
    const winnerIds = this.ruleEngine.getWinners(this.state);
    return this.players.filter((p) => winnerIds.includes(p.id));
  }

  /**
   * Checks if the game has started
   */
  hasStarted(): boolean {
    return this.isStarted;
  }

  /**
   * Checks if the game has finished
   */
  hasFinished(): boolean {
    return this.isFinished;
  }

  /**
   * Serializes the game to a plain JSON object
   */
  serialize(): SerializedGame<TState> {
    return {
      players: this.players.map((p) => p.serialize()),
      deck: this.deck.serialize(),
      currentTurnIndex: this.currentTurnIndex,
      state: this.state,
      isStarted: this.isStarted,
      isFinished: this.isFinished,
    };
  }

  /**
   * Deserializes a plain JSON object to a Game instance
   * Note: You need to provide the RuleEngine instance as it can't be serialized
   */
  static deserialize<TState extends GameState>(
    data: SerializedGame<TState>,
    ruleEngine: RuleEngine<TState>,
  ): Game<TState> {
    const deck = Deck.deserialize(data.deck);
    const game = new Game(ruleEngine, deck);

    game.players = data.players.map((p) => Player.deserialize(p));
    game.currentTurnIndex = data.currentTurnIndex;
    game.state = data.state;
    game.isStarted = data.isStarted;
    game.isFinished = data.isFinished;

    return game;
  }
}
