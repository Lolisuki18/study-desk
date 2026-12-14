import { refreshDataCollections } from '../data'
import { saveCustomCollections } from '../services/storage/customCollections'
import { fixtureDecks } from './fixtures'

/** Puts the fixture decks where uploaded decks live (localStorage) and reloads the data layer. jsdom tests only. */
export function seedFixtureDecks() {
  saveCustomCollections(fixtureDecks())
  refreshDataCollections()
}
