import { describe, it, expect } from 'vitest'
import {
  folderSuggestion,
  yearSuggestion
} from '../src/renderer/src/library/folderSuggestions'

describe('folderSuggestion', () => {
  it('propose le dernier segment du lieu, sans remonter les ancêtres', () => {
    expect(folderSuggestion('Impressionnisme/Monet')).toBe('Monet')
    expect(folderSuggestion('Impressionnisme/Monet/Etudes')).toBe('Etudes')
  })

  it('accepte le dossier du filtre comme lieu de suggestion', () => {
    expect(folderSuggestion('Impressionnisme')).toBe('Impressionnisme')
  })

  it('ne propose rien à la racine du coffre', () => {
    expect(folderSuggestion('')).toBeNull()
    expect(folderSuggestion('/')).toBeNull()
  })

  it('propose un dossier qui ne porte qu’une année, sans l’interpréter', () => {
    expect(folderSuggestion('Impressionnisme/Monet/1888')).toBe('1888')
    expect(folderSuggestion('1888')).toBe('1888')
  })
})

describe('yearSuggestion', () => {
  it('lit le millésime dans le lieu proposé', () => {
    expect(yearSuggestion('Impressionnisme/Monet/1888')).toBe('1888')
    expect(yearSuggestion('Impressionnisme/Monet 1872')).toBe('1872')
  })

  it('ne remonte pas les ancêtres pour trouver une année', () => {
    expect(yearSuggestion('1888/Monet/Etudes')).toBeNull()
  })

  it('ne confond pas un nombre plus long avec une année', () => {
    expect(yearSuggestion('Monet/18881')).toBeNull()
    expect(yearSuggestion('Monet/41888')).toBeNull()
  })

  it('ne propose rien sans année', () => {
    expect(yearSuggestion('Monet/Etudes')).toBeNull()
    expect(yearSuggestion('')).toBeNull()
  })
})
