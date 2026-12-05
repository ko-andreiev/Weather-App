import { Component } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { CitySearch } from '../search/city-search';

/** Home page (`/`): city search and the favorites list. */
@Component({
  selector: 'app-home-page',
  imports: [MatCardModule, CitySearch],
  templateUrl: './home-page.html',
  styleUrl: './home-page.scss',
})
export class HomePage {}
