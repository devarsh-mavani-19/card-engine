import { Player } from '../models/Player';
import { Card } from '../models/Card';

/**
 * Base interface for game state with string keys
 * Extend this interface to create type-safe game states
 */
export interface GameState {
  [key: string]: unknown;
}

/**
 * Interface for a move in the game
 */
export interface Move<TState extends GameState = GameState> {
  player: Player;
  card?: Card;
  cards?: Card[];
  action?: string;
  metadata?: Record<string, unknown>;
}

/**
 * Abstract class that defines the rule engine interface
 * Each specific card game should extend this class and implement its own rules
 *
 * @template TState - The game state type, must extend GameState
 */
export abstract class RuleEngine<TState extends GameState = GameState> {
  /**
   * Checks if a player can play a specific card given the current game state
   */
  abstract canPlayCard(player: Player, card: Card, gameState: TState): boolean;

  /**
   * Checks if a player's hand is a winning hand
   */
  abstract isWinningHand(player: Player, gameState: TState): boolean;

  /**
   * Hook called when a card is played
   * Can be used to update game state, trigger effects, etc.
   */
  abstract onCardPlayed(player: Player, card: Card, gameState: TState): void;

  /**
   * Validates if a move is legal
   */
  abstract validateMove(move: Move<TState>, gameState: TState): boolean;

  /**
   * Determines the initial number of cards to deal to each player
   */
  abstract getInitialCardCount(): number;

  /**
   * Hook called when the game starts
   * Can be used to initialize game-specific state
   */
  onGameStart?(gameState: TState): void;

  /**
   * Hook called when the game ends
   */
  onGameEnd?(gameState: TState): void;

  /**
   * Hook called at the start of each turn
   */
  onTurnStart?(player: Player, gameState: TState): void;

  /**
   * Hook called at the end of each turn
   */
  onTurnEnd?(player: Player, gameState: TState): void;

  /**
   * Determines the winner(s) of the game
   * Returns an array of player IDs who won
   */
  abstract getWinners(gameState: TState): string[];

  /**
   * Checks if the game is over
   */
  abstract isGameOver(gameState: TState): boolean;
}
