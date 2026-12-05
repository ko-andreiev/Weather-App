import { Component } from '@angular/core';
import { FavoriteList } from '../favorites/favorite-list';
import { CitySearch } from '../search/city-search';

/** Home page (`/`): city search and the favorites list. */
@Component({
  selector: 'app-home-page',
  imports: [CitySearch, FavoriteList],
  templateUrl: './home-page.html',
  styleUrl: './home-page.scss',
})
export class HomePage {}
