import { Component, Injector } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { IconName } from '../../shared/icons';

export interface HelpStep {
  readonly icon: IconName;
  readonly title: string;
  readonly text: string;
}

/** The steps the dialog shows, in order. */
export const HELP_STEPS: readonly HelpStep[] = [
  {
    icon: 'search',
    title: 'Знайдіть місто',
    text: 'Пишіть назву українською або англійською: «Київ», «Kyiv», «Lviv». Пошук почнеться сам.',
  },
  {
    icon: 'format_list_bulleted',
    title: 'Оберіть своє',
    text: 'Якщо міст з такою назвою кілька, у списку видно район, область і країну. Натисніть потрібне.',
  },
  {
    icon: 'star',
    title: 'Збережіть в обрані',
    text: 'На сторінці міста натисніть зірочку біля назви. Обрані міста лишаються на головній і після закриття браузера.',
  },
  {
    icon: 'schedule',
    title: 'Погода по годинах',
    text: 'Натисніть день у прогнозі на 7 днів: побачите погоду щогодини, вітер, схід і захід сонця.',
  },
  {
    icon: 'wifi_off',
    title: 'Без інтернету',
    text: 'Покажемо останній збережений прогноз і час, на який він актуальний, наприклад «Показано дані на 14:30». Застосунок відкривається і без мережі.',
  },
  {
    icon: 'near_me',
    title: 'Ваше місто',
    text: 'Якщо дозволите доступ до розташування, запропонуємо погоду там, де ви є. Нічого не відкриється без вашого натискання.',
  },
];

/** What the app does and how to use it. Opened from «?» in the header and from the intro card. */
@Component({
  selector: 'app-help-dialog',
  imports: [MatDialogModule, MatButtonModule, MatIconModule],
  templateUrl: './help-dialog.html',
  styleUrl: './help-dialog.scss',
})
export class HelpDialog {
  protected readonly steps = HELP_STEPS;
}

/** Opens the dialog. Lives here so that loading this file loads Material's dialog too. */
export function openHelpDialog(injector: Injector): void {
  injector.get(MatDialog).open(HelpDialog, { maxWidth: '480px' });
}
