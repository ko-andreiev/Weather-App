import { Service, inject } from '@angular/core';
import { EMPTY, catchError, concatMap, finalize, from, tap } from 'rxjs';
import { Connectivity } from './connectivity';
import { Favorites } from './favorites';
import { GeocodingClient } from './geocoding-client';

/**
 * Fills in the feature code of favorites stored before it was saved, so that the district shows
 * for an ordinary settlement and stays hidden for a city such as Львів (`cityDistrict`).
 *
 * One Open-Meteo `/v1/get` per such favorite, one at a time, only while online. A favorite that
 * Open-Meteo answered for is not asked about again in this visit, even if it had no code (an
 * unknown id). A failed request is left for the next `fill()`: the favorite keeps no code and
 * shows no district, and nothing is reported to the user.
 */
@Service()
export class FavoriteFeatureCodes {
  private readonly favorites = inject(Favorites);
  private readonly geocoding = inject(GeocodingClient);
  private readonly connectivity = inject(Connectivity);
  private readonly answered = new Set<number>();
  private running = false;

  /** Asks Open-Meteo about favorites without a feature code. Does nothing if already running. */
  fill(): void {
    if (this.running || !this.connectivity.online()) {
      return;
    }
    const ids = this.favorites
      .list()
      .filter((city) => !city.featureCode && !this.answered.has(city.id))
      .map((city) => city.id);
    if (!ids.length) {
      return;
    }
    this.running = true;
    from(ids)
      .pipe(
        concatMap((id) =>
          this.geocoding.getById(id).pipe(
            tap((city) => {
              this.answered.add(id);
              if (city) {
                this.favorites.fillFeatureCode(city);
              }
            }),
            catchError(() => EMPTY),
          ),
        ),
        finalize(() => (this.running = false)),
      )
      .subscribe();
  }
}
