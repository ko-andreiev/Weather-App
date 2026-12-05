import { Component, input, numberAttribute } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { RouterLink } from '@angular/router';

/** City page (`/city/:id`): current weather and the 7-day forecast. */
@Component({
  selector: 'app-city-page',
  imports: [RouterLink, MatButtonModule, MatCardModule],
  templateUrl: './city-page.html',
  styleUrl: './city-page.scss',
})
export class CityPage {
  /** Open-Meteo geocoding id from the route; `NaN` when the URL segment is not a number. */
  readonly id = input.required({ transform: numberAttribute });
}
