import { Card, Rank, Suit, SerializedCard } from "./Card";

export interface SerializedDeck {
  cards: SerializedCard[];
  originalCards: SerializedCard[];
}

export class Deck {
  private cards: Card[];
  private originalCards: Card[];

  constructor(cards: Card[] = []) {
    this.cards = [...cards];
    this.originalCards = [...cards];
  }

  /**
   * Creates a standard 52-card deck
   */
  static createStandardDeck(): Deck {
    const suits: Suit[] = ["hearts", "diamonds", "clubs", "spades"];
    const ranks: Rank[] = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
    const cards: Card[] = [];

    for (const suit of suits) {
      for (const rank of ranks) {
        cards.push(new Card(rank, suit));
      }
    }

    return new Deck(cards);
  }

  /**
   * Creates multiple decks combined
   */
  static createMultipleDecks(count: number): Deck {
    const cards: Card[] = [];
    for (let i = 0; i < count; i++) {
      const deck = Deck.createStandardDeck();
      cards.push(...deck.getCards());
    }
    return new Deck(cards);
  }

  /**
   * Shuffles the deck using Fisher-Yates algorithm
   */
  shuffle(): void {
    for (let i = this.cards.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [this.cards[i], this.cards[j]] = [this.cards[j], this.cards[i]];
    }
  }

  /**
   * Draws one or more cards from the top of the deck
   */
  draw(count = 1): Card[] {
    if (count > this.cards.length) {
      throw new Error(`Cannot draw ${count} cards. Only ${this.cards.length} remaining.`);
    }
    return this.cards.splice(0, count);
  }

  /**
   * Adds a card to the bottom of the deck
   */
  addCard(card: Card): void {
    this.cards.push(card);
  }

  /**
   * Adds multiple cards to the bottom of the deck
   */
  addCards(cards: Card[]): void {
    this.cards.push(...cards);
  }

  /**
   * Resets the deck to its original state
   */
  reset(): void {
    this.cards = [...this.originalCards];
  }

  /**
   * Returns the number of remaining cards
   */
  remaining(): number {
    return this.cards.length;
  }

  /**
   * Returns a copy of the current cards
   */
  getCards(): Card[] {
    return [...this.cards];
  }

  /**
   * Checks if the deck is empty
   */
  isEmpty(): boolean {
    return this.cards.length === 0;
  }

  /**
   * Serializes the deck to a plain JSON object
   */
  serialize(): SerializedDeck {
    return {
      cards: this.cards.map((card) => card.serialize()),
      originalCards: this.originalCards.map((card) => card.serialize()),
    };
  }

  /**
   * Deserializes a plain JSON object to a Deck instance
   */
  static deserialize(data: SerializedDeck): Deck {
    const cards = data.cards.map((cardData) => Card.deserialize(cardData));
    const deck = new Deck(cards);
    deck.originalCards = data.originalCards.map((cardData) => Card.deserialize(cardData));
    return deck;
  }
}
