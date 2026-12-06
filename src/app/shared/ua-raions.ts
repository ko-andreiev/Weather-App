/**
 * Ukraine's 136 raions as of the 2020 reform, official Ukrainian names without the word "район"
 * (KATOTTH, the classifier of administrative-territorial units, with the renamings of 2021–2024).
 */
export const UA_RAIONS: readonly string[] = [
  // Автономна Республіка Крим
  'Бахчисарайський',
  'Білогірський',
  'Джанкойський',
  'Євпаторійський',
  'Керченський',
  'Курманський',
  'Перекопський',
  'Сімферопольський',
  'Феодосійський',
  'Ялтинський',
  // Вінницька
  'Вінницький',
  'Гайсинський',
  'Жмеринський',
  'Могилів-Подільський',
  'Тульчинський',
  'Хмільницький',
  // Волинська
  'Володимирський',
  'Камінь-Каширський',
  'Ковельський',
  'Луцький',
  // Дніпропетровська
  'Дніпровський',
  "Кам'янський",
  'Криворізький',
  'Нікопольський',
  'Павлоградський',
  'Самарівський',
  'Синельниківський',
  // Донецька
  'Бахмутський',
  'Волноваський',
  'Горлівський',
  'Донецький',
  'Кальміуський',
  'Краматорський',
  'Маріупольський',
  'Покровський',
  // Житомирська
  'Бердичівський',
  'Житомирський',
  'Звягельський',
  'Коростенський',
  // Закарпатська
  'Берегівський',
  'Мукачівський',
  'Рахівський',
  'Тячівський',
  'Ужгородський',
  'Хустський',
  // Запорізька
  'Бердянський',
  'Василівський',
  'Запорізький',
  'Мелітопольський',
  'Пологівський',
  // Івано-Франківська
  'Верховинський',
  'Івано-Франківський',
  'Калуський',
  'Коломийський',
  'Косівський',
  'Надвірнянський',
  // Київська
  'Білоцерківський',
  'Бориспільський',
  'Броварський',
  'Бучанський',
  'Вишгородський',
  'Обухівський',
  'Фастівський',
  // Кіровоградська
  'Голованівський',
  'Кропивницький',
  'Новоукраїнський',
  'Олександрійський',
  // Луганська
  'Алчевський',
  'Довжанський',
  'Луганський',
  'Ровеньківський',
  'Сватівський',
  'Сєвєродонецький',
  'Старобільський',
  'Щастинський',
  // Львівська
  'Дрогобицький',
  'Золочівський',
  'Львівський',
  'Самбірський',
  'Стрийський',
  'Шептицький',
  'Яворівський',
  // Миколаївська
  'Баштанський',
  'Вознесенський',
  'Миколаївський',
  'Первомайський',
  // Одеська
  'Березівський',
  'Білгород-Дністровський',
  'Болградський',
  'Ізмаїльський',
  'Одеський',
  'Подільський',
  'Роздільнянський',
  // Полтавська
  'Кременчуцький',
  'Лубенський',
  'Миргородський',
  'Полтавський',
  // Рівненська
  'Вараський',
  'Дубенський',
  'Рівненський',
  'Сарненський',
  // Сумська
  'Конотопський',
  'Охтирський',
  'Роменський',
  'Сумський',
  'Шосткинський',
  // Тернопільська
  'Кременецький',
  'Тернопільський',
  'Чортківський',
  // Харківська
  'Берестинський',
  'Богодухівський',
  'Ізюмський',
  "Куп'янський",
  'Лозівський',
  'Харківський',
  'Чугуївський',
  // Херсонська
  'Бериславський',
  'Генічеський',
  'Каховський',
  'Скадовський',
  'Херсонський',
  // Хмельницька
  "Кам'янець-Подільський",
  'Хмельницький',
  'Шепетівський',
  // Черкаська
  'Звенигородський',
  'Золотоніський',
  'Уманський',
  'Черкаський',
  // Чернівецька
  'Вижницький',
  'Дністровський',
  'Чернівецький',
  // Чернігівська
  'Корюківський',
  'Новгород-Сіверський',
  'Ніжинський',
  'Прилуцький',
  'Чернігівський',
];

/**
 * Names the raions had in 2020, which GeoNames (and so Open-Meteo) still uses in Latin, e.g.
 * "Chervonohradskyi Raion": former name → current name.
 */
export const UA_RAION_FORMER_NAMES: Readonly<Record<string, string>> = {
  'Володимир-Волинський': 'Володимирський',
  Новомосковський: 'Самарівський',
  'Новоград-Волинський': 'Звягельський',
  Червоноградський: 'Шептицький',
  Красноградський: 'Берестинський',
  Красногвардійський: 'Курманський',
  Красноперекопський: 'Перекопський',
};

/** Ukrainian letters in Latin (the official 2010 transliteration, letters `normalize` leaves). */
const UK_TO_LATIN: Readonly<Record<string, string>> = {
  а: 'a',
  б: 'b',
  в: 'v',
  г: 'h',
  ґ: 'g',
  д: 'd',
  е: 'e',
  є: 'ie',
  ж: 'zh',
  з: 'z',
  и: 'y',
  і: 'i',
  к: 'k',
  л: 'l',
  м: 'm',
  н: 'n',
  о: 'o',
  п: 'p',
  р: 'r',
  с: 's',
  т: 't',
  у: 'u',
  ф: 'f',
  х: 'kh',
  ц: 'ts',
  ч: 'ch',
  ш: 'sh',
  щ: 'shch',
  ь: '',
  ю: 'iu',
  я: 'ia',
};

/** "Raion", "Rayon" or "район" as a word of its own. */
const RAION_WORD = /(^|[\s-])(raion|rayon|район)(?=$|[\s,])/iu;

/**
 * A raion name in a form that the spellings GeoNames uses share: the generic word, case,
 * diacritics, apostrophes, hyphens and spaces dropped, Cyrillic transliterated, and every run of
 * `i`/`y` read as one `i`. "Yavorivskyi Raion", "Sarnens’kyy Rayon" and "Яворівський" give
 * `iavorivski`, `sarnenski` and `iavorivski`.
 */
export function raionKey(name: string): string {
  const latin = [
    ...name.replace(RAION_WORD, '$1').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase(),
  ]
    .map((char) => UK_TO_LATIN[char] ?? char)
    .join('');
  return latin.replace(/[^a-z]/g, '').replace(/[iy]+/g, 'i');
}

const RAION_BY_KEY: ReadonlyMap<string, string> = new Map([
  ...UA_RAIONS.map((name): [string, string] => [raionKey(name), name]),
  ...Object.entries(UA_RAION_FORMER_NAMES).map(([former, name]): [string, string] => [
    raionKey(former),
    name,
  ]),
]);

const CYRILLIC = /\p{Script=Cyrillic}/u;

/**
 * A district (Open-Meteo `admin2`) as a Ukrainian user reads it. A Ukrainian raion written in
 * Latin becomes its official Ukrainian name: "Drohobytskyi Raion" → "Дрогобицький район",
 * "Chervonohradskyi Raion" → "Шептицький район". Anything else stays as it is: a Cyrillic name,
 * a district in another country, a former city council ("Stryys’ka Mis’krada").
 */
export function ukrainianDistrict(admin2: string, countryCode?: string): string {
  if (countryCode !== 'UA' || CYRILLIC.test(admin2) || !RAION_WORD.test(admin2)) {
    return admin2;
  }
  const name = RAION_BY_KEY.get(raionKey(admin2));
  return name ? `${name} район` : admin2;
}
