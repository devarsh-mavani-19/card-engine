import { RuleEngine, GameState, Move } from "../core/RuleEngine";
import { Player } from "../models/Player";
import { Card } from "../models/Card";

/**
 * Game state specific to Do Teen Panch (2-3-5)
 * A popular Indian card game where each player tries to form the best hand
 */
export interface DoTeenPanchState extends GameState {
  roundNumber: number;
  lastPlayedCard?: Card;
  currentSuit?: string;
  tricks: { playerId: string; card: Card }[];
  playerScores: Map<string, number>;
}

/**
 * Rule engine implementation for Do Teen Panch (2-3-5) card game
 *
 * Basic rules:
 * - 2 players get 2 cards
 * - 3 players get 3 cards
 * - 5 players get 5 cards
 * - Players must follow suit if possible
 * - Highest card of the leading suit wins the trick
 * - Aces are high
 */
export class DoTeenPanchRules extends RuleEngine<DoTeenPanchState> {
  private readonly cardValues: Map<string, number>;

  constructor() {
    super();
    // Initialize card ranking (Ace high)
    this.cardValues = new Map([
      ["2", 2],
      ["3", 3],
      ["4", 4],
      ["5", 5],
      ["6", 6],
      ["7", 7],
      ["8", 8],
      ["9", 9],
      ["10", 10],
      ["J", 11],
      ["Q", 12],
      ["K", 13],
      ["A", 14],
    ]);
  }

  getInitialCardCount(): number {
    // In a real implementation, this would be based on player count
    // For now, default to 5 cards
    return 5;
  }

  onGameStart(gameState: DoTeenPanchState): void {
    gameState.roundNumber = 1;
    gameState.tricks = [];
    gameState.playerScores = new Map();
  }

  canPlayCard(player: Player, card: Card, gameState: DoTeenPanchState): boolean {
    // Must have the card in hand
    if (!player.hasCard(card)) {
      return false;
    }

    // First card of the trick can be anything
    if (!gameState.currentSuit) {
      return true;
    }

    // Must follow suit if possible
    const hasSuit = player.getHand().some((c) => c.suit === gameState.currentSuit);
    if (hasSuit) {
      return card.suit === gameState.currentSuit;
    }

    // Can play any card if don't have the suit
    return true;
  }

  isWinningHand(player: Player, gameState: DoTeenPanchState): boolean {
    const score = gameState.playerScores.get(player.id) ?? 0;

    // Find max score
    let maxScore = 0;
    for (const s of gameState.playerScores.values()) {
      maxScore = Math.max(maxScore, s);
    }

    return score === maxScore && score > 0;
  }

  onCardPlayed(player: Player, card: Card, gameState: DoTeenPanchState): void {
    // Record the card played
    gameState.tricks.push({ playerId: player.id, card });

    // Set current suit if this is the first card
    gameState.currentSuit ??= card.suit;
  }

  validateMove(move: Move<DoTeenPanchState>, gameState: DoTeenPanchState): boolean {
    if (!move.card) {
      return false;
    }

    return this.canPlayCard(move.player, move.card, gameState);
  }

  onTurnEnd(player: Player, gameState: DoTeenPanchState): void {
    // Check if all players have played (end of trick)
    // This is a simplified version - in a real game you'd check player count
    if (gameState.tricks.length > 0) {
      // Determine winner of the trick
      this.evaluateTrick(gameState);
    }
  }

  private evaluateTrick(state: DoTeenPanchState): void {
    if (state.tricks.length === 0) return;

    const leadingSuit = state.currentSuit;
    let winningCard = state.tricks[0];

    // Find the highest card of the leading suit
    for (const trick of state.tricks) {
      if (trick.card.suit === leadingSuit) {
        const currentValue = this.cardValues.get(trick.card.rank) ?? 0;
        const winningValue = this.cardValues.get(winningCard.card.rank) ?? 0;

        if (currentValue > winningValue) {
          winningCard = trick;
        }
      }
    }

    // Award point to winner
    const currentScore = state.playerScores.get(winningCard.playerId) ?? 0;
    state.playerScores.set(winningCard.playerId, currentScore + 1);

    // Reset trick state
    state.tricks = [];
    state.currentSuit = undefined;
  }

  getWinners(gameState: DoTeenPanchState): string[] {
    const winners: string[] = [];
    let maxScore = 0;

    // Find maximum score
    for (const score of gameState.playerScores.values()) {
      maxScore = Math.max(maxScore, score);
    }

    // Find all players with max score
    for (const [playerId, score] of gameState.playerScores.entries()) {
      if (score === maxScore) {
        winners.push(playerId);
      }
    }

    return winners;
  }

  isGameOver(gameState: DoTeenPanchState): boolean {
    // Game is over when all players have no cards left
    // This should be checked by the Game class based on player hands
    // For now, return false and let the game manager handle it
    return false;
  }
}
