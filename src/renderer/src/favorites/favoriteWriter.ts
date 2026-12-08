export type FavoriteWrite = (id: string, favorite: boolean) => Promise<void>
export type FavoritePersisted = (id: string, favorite: boolean) => void

// Sépare l'intention du renderer de l'écriture disque. Une seule écriture est
// en vol par œuvre ; les bascules suivantes remplacent la valeur en attente au
// lieu d'empiler des écritures contradictoires. Un échec n'est propagé que
// s'il porte sur la dernière intention : une valeur déjà remplacée n'a pas à
// faire revenir le cœur en arrière.
export class FavoriteWriter {
  private latest = new Map<string, boolean>()
  private drains = new Map<string, Promise<void>>()

  constructor(
    private readonly write: FavoriteWrite,
    private readonly onPersisted: FavoritePersisted = () => {}
  ) {}

  set(id: string, favorite: boolean): Promise<void> {
    this.latest.set(id, favorite)

    let drain = this.drains.get(id)
    if (!drain) {
      drain = this.drain(id)
      this.drains.set(id, drain)
    }
    return drain
  }

  private async drain(id: string): Promise<void> {
    try {
      while (this.latest.has(id)) {
        const favorite = this.latest.get(id)!
        this.latest.delete(id)
        try {
          await this.write(id, favorite)
          // Chaque écriture réussie compte, même si une bascule suivante
          // échoue : l'état du fichier doit rester celui du dernier succès.
          this.onPersisted(id, favorite)
        } catch (error) {
          if (!this.latest.has(id)) {
            throw error
          }
        }
      }
    } finally {
      this.drains.delete(id)
    }
  }
}
