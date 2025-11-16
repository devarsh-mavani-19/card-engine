import { Card, SerializedCard } from "./Card";

export interface PlayerMetadata {
  [key: string]: unknown;
}

export interface SerializedPlayer {
  id: string;
  name: string;
  hand: SerializedCard[];
  metadata: PlayerMetadata;
}

export class Player {
  public readonly id: string;
  public name: string;
  public hand: Card[];
  public metadata: PlayerMetadata;

  constructor(id: string, name = "", metadata: PlayerMetadata = {}) {
    this.id = id;
    this.name = name || id;
    this.hand = [];
    this.metadata = metadata;
  }

  /**
   * Adds a card to the player's hand
   */
  receiveCard(card: Card): void {
    this.hand.push(card);
  }

  /**
   * Adds multiple cards to the player's hand
   */
  receiveCards(cards: Card[]): void {
    this.hand.push(...cards);
  }

  /**
   * Removes and returns a card from the player's hand
   * @param card The card to play
   * @returns The played card
   * @throws Error if card is not in hand
   */
  playCard(card: Card): Card {
    const index = this.hand.findIndex((c) => c.equals(card));
    if (index === -1) {
      throw new Error(`Card ${card.toString()} not found in player's hand`);
    }
    return this.hand.splice(index, 1)[0];
  }

  /**
   * Removes and returns a card from the player's hand by index
   */
  playCardByIndex(index: number): Card {
    if (index < 0 || index >= this.hand.length) {
      throw new Error(`Invalid card index: ${index}`);
    }
    return this.hand.splice(index, 1)[0];
  }

  /**
   * Checks if the player has a specific card in their hand
   */
  hasCard(card: Card): boolean {
    return this.hand.some((c) => c.equals(card));
  }

  /**
   * Returns the number of cards in the player's hand
   */
  getHandSize(): number {
    return this.hand.length;
  }

  /**
   * Clears all cards from the player's hand
   */
  clearHand(): void {
    this.hand = [];
  }

  /**
   * Gets a copy of the player's hand
   */
  getHand(): Card[] {
    return [...this.hand];
  }

  /**
   * Serializes the player to a plain JSON object
   */
  serialize(): SerializedPlayer {
    return {
      id: this.id,
      name: this.name,
      hand: this.hand.map((card) => card.serialize()),
      metadata: this.metadata,
    };
  }

  /**
   * Deserializes a plain JSON object to a Player instance
   */
  static deserialize(data: SerializedPlayer): Player {
    const player = new Player(data.id, data.name, data.metadata);
    player.hand = data.hand.map((cardData) => Card.deserialize(cardData));
    return player;
  }
}
