export type Suit = "hearts" | "diamonds" | "clubs" | "spades";
export type Rank = "A" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" | "10" | "J" | "Q" | "K";

export interface CardMetadata {
  [key: string]: unknown;
}

export interface SerializedCard {
  rank: Rank;
  suit: Suit;
  metadata?: CardMetadata;
}

export class Card {
  public readonly rank: Rank;
  public readonly suit: Suit;
  public readonly metadata: CardMetadata;

  constructor(rank: Rank, suit: Suit, metadata: CardMetadata = {}) {
    this.rank = rank;
    this.suit = suit;
    this.metadata = metadata;
  }

  /**
   * Returns a string representation of the card
   * @returns String in format "Rank of Suit" (e.g., "A of hearts")
   */
  toString(): string {
    return `${this.rank} of ${this.suit}`;
  }

  /**
   * Checks if two cards are equal based on rank and suit
   */
  equals(other: Card): boolean {
    return this.rank === other.rank && this.suit === other.suit;
  }

  /**
   * Serializes the card to a plain JSON object
   */
  serialize(): SerializedCard {
    return {
      rank: this.rank,
      suit: this.suit,
      metadata: this.metadata,
    };
  }

  /**
   * Deserializes a plain JSON object to a Card instance
   */
  static deserialize(data: SerializedCard): Card {
    return new Card(data.rank, data.suit, data.metadata);
  }
}
