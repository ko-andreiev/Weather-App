import { Component } from '@angular/core';
import { MatCardModule } from '@angular/material/card';

/** Home page (`/`): city search and the favorites list. */
@Component({
  selector: 'app-home-page',
  imports: [MatCardModule],
  templateUrl: './home-page.html',
  styleUrl: './home-page.scss',
})
export class HomePage {}
