import { LiveAnnouncer } from '@angular/cdk/a11y';
import { provideHttpClient } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideIcons } from '../../shared/icons';
import { OfflineBanner } from './offline-banner';

describe('OfflineBanner', () => {
  let fixture: ComponentFixture<OfflineBanner>;
  let onLine: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    onLine = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true);
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideIcons()] });
  });

  afterEach(() => vi.restoreAllMocks());

  async function create(): Promise<void> {
    fixture = TestBed.createComponent(OfflineBanner);
    await fixture.whenStable();
  }

  function text(): string {
    return (fixture.nativeElement as HTMLElement).textContent?.replace(/\s+/g, ' ').trim() ?? '';
  }

  function retryButton(): HTMLButtonElement | null {
    return (fixture.nativeElement as HTMLElement).querySelector('button');
  }

  it('is empty while online, and a polite live region', async () => {
    await create();
    expect(text()).toBe('');
    expect((fixture.nativeElement as HTMLElement).getAttribute('aria-live')).toBe('polite');
  });

  it('says there is no internet while offline, and goes away when the network is back', async () => {
    onLine.mockReturnValue(false);
    await create();
    expect(text()).toContain("Немає з'єднання з інтернетом");
    expect(retryButton()?.textContent).toContain('Спробувати ще');

    onLine.mockReturnValue(true);
    window.dispatchEvent(new Event('online'));
    await fixture.whenStable();
    expect(text()).toBe('');
  });

  it('follows the offline event', async () => {
    await create();
    onLine.mockReturnValue(false);
    window.dispatchEvent(new Event('offline'));
    await fixture.whenStable();
    expect(text()).toContain("Немає з'єднання з інтернетом");
  });

  it('"Спробувати ще" checks again: hides the banner or says it is still offline', async () => {
    onLine.mockReturnValue(false);
    await create();
    const announce = vi.spyOn(TestBed.inject(LiveAnnouncer), 'announce');

    retryButton()?.click();
    await fixture.whenStable();
    expect(announce).toHaveBeenCalledWith("Досі немає з'єднання з інтернетом");
    expect(text()).toContain("Немає з'єднання з інтернетом");

    onLine.mockReturnValue(true);
    retryButton()?.click();
    await fixture.whenStable();
    expect(text()).toBe('');
  });

  it('stays hidden on a page that explains being offline itself', async () => {
    onLine.mockReturnValue(false);
    await create();
    fixture.componentRef.setInput('suppressed', true);
    await fixture.whenStable();
    expect(text()).toBe('');
  });
});
