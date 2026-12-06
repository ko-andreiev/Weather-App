import { UA_RAIONS, UA_RAION_FORMER_NAMES, raionKey, ukrainianDistrict } from './ua-raions';

describe('UA_RAIONS', () => {
  it('lists the 136 raions once each', () => {
    expect(UA_RAIONS).toHaveLength(136);
    expect(new Set(UA_RAIONS).size).toBe(136);
  });

  it('gives every raion and former name its own key', () => {
    const names = [...UA_RAIONS, ...Object.keys(UA_RAION_FORMER_NAMES)];
    expect(new Set(names.map(raionKey)).size).toBe(names.length);
  });

  it('maps former names to current raions only', () => {
    for (const name of Object.values(UA_RAION_FORMER_NAMES)) {
      expect(UA_RAIONS).toContain(name);
    }
  });
});

describe('raionKey', () => {
  it('gives the same key to the spellings GeoNames uses and to the Ukrainian name', () => {
    expect(raionKey('Yavorivskyi Raion')).toBe(raionKey('Яворівський'));
    expect(raionKey('Sarnens’kyy Rayon')).toBe(raionKey('Сарненський'));
    expect(raionKey('Izyums’kyi Rayon')).toBe(raionKey('Ізюмський'));
    expect(raionKey('Ivano-Frankivskyi Raion')).toBe(raionKey('Івано-Франківський'));
    expect(raionKey('Kamianskyi Raion')).toBe(raionKey("Кам'янський"));
  });
});

describe('ukrainianDistrict', () => {
  it('writes a Ukrainian raion given in Latin by its official Ukrainian name', () => {
    // Real Open-Meteo `admin2` values (2026-12-06).
    const cases: [string, string][] = [
      ['Drohobytskyi Raion', 'Дрогобицький район'],
      ['Yavorivskyi Raion', 'Яворівський район'],
      ['Lvivskyi Raion', 'Львівський район'],
      ['Sievierodonetskyi Raion', 'Сєвєродонецький район'],
      ['Yevpatoriiskyi Raion', 'Євпаторійський район'],
      ['Feodosiiskyi Raion', 'Феодосійський район'],
      ['Kalmiuskyi Raion', 'Кальміуський район'],
      ['Shchastynskyi Raion', 'Щастинський район'],
      ['Koriukivskyi Raion', 'Корюківський район'],
      ['Luts’kyi rayon', 'Луцький район'],
      ['Dubens’kyi Rayon', 'Дубенський район'],
      ['Pryluts’kyy Rayon', 'Прилуцький район'],
      ['Izyums’kyi Rayon', 'Ізюмський район'],
    ];
    for (const [latin, ukrainian] of cases) {
      expect(ukrainianDistrict(latin, 'UA')).toBe(ukrainian);
    }
  });

  it('gives a renamed raion its current name', () => {
    expect(ukrainianDistrict('Chervonohradskyi Raion', 'UA')).toBe('Шептицький район');
    expect(ukrainianDistrict('Krasnohradskyi Raion', 'UA')).toBe('Берестинський район');
    expect(ukrainianDistrict('Novomoskovskyi Raion', 'UA')).toBe('Самарівський район');
  });

  it('keeps a Cyrillic name as it is', () => {
    expect(ukrainianDistrict('Обухівський район', 'UA')).toBe('Обухівський район');
    expect(ukrainianDistrict('Красногвардійський район', 'UA')).toBe('Красногвардійський район');
  });

  it('keeps an unknown or non-raion Latin name, and districts outside Ukraine', () => {
    expect(ukrainianDistrict('Stryys’ka Mis’krada', 'UA')).toBe('Stryys’ka Mis’krada');
    expect(ukrainianDistrict('Shevchenkivs’kyy Rayon', 'UA')).toBe('Shevchenkivs’kyy Rayon');
    expect(ukrainianDistrict('Lvivskyi Raion', undefined)).toBe('Lvivskyi Raion');
    expect(ukrainianDistrict('Lvivskyi Raion', 'PL')).toBe('Lvivskyi Raion');
  });
});
