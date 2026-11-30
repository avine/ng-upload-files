import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { DC_FILE_UPLOAD_INTL, DC_INTL_CONFIG_EN } from '../../intl';
import { DcFileUploadItem } from './file-upload-item';

describe('DcFileUploadItem', () => {
  let component: DcFileUploadItem;
  let fixture: ComponentFixture<DcFileUploadItem>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DcFileUploadItem],
    }).compileComponents();

    fixture = TestBed.createComponent(DcFileUploadItem);
    fixture.componentRef.setInput('file', new File(['content'], 'test.txt'));
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('shows the action button only when an action is set and emits on click', async () => {
    const host: HTMLElement = fixture.nativeElement;
    const button = () => host.querySelector<HTMLButtonElement>('.dc-file-upload-item__action');
    expect(button()).toBeNull();

    let emitted = 0;
    component.actionClick.subscribe(() => emitted++);
    fixture.componentRef.setInput('action', 'remove');
    await fixture.whenStable();
    button()!.click();
    expect(emitted).toBe(1);

    fixture.componentRef.setInput('action', undefined);
    await fixture.whenStable();
    expect(button()).toBeNull();
  });

  it('labels the button according to the remove or dismiss action', async () => {
    TestBed.inject(DC_FILE_UPLOAD_INTL).set(DC_INTL_CONFIG_EN.fileUpload);
    const host: HTMLElement = fixture.nativeElement;
    const action = () => host.querySelector<HTMLButtonElement>('.dc-file-upload-item__action')!;
    fixture.componentRef.setInput('action', 'remove');
    await fixture.whenStable();
    expect(action().getAttribute('aria-label')).toBe('Remove test.txt');
    expect(action().textContent?.trim()).toBe('close');

    let emitted = 0;
    component.actionClick.subscribe(() => emitted++);
    fixture.componentRef.setInput('action', 'dismiss');
    await fixture.whenStable();
    expect(action().getAttribute('aria-label')).toBe('Dismiss test.txt');
    expect(action().textContent?.trim()).toBe('check');
    action().click();
    expect(emitted).toBe(1);
  });

  it('renders each status state', async () => {
    const host: HTMLElement = fixture.nativeElement;
    const meta = () => host.querySelector('.dc-file-upload-item__meta')?.textContent;

    fixture.componentRef.setInput('status', { state: 'uploading', progress: 40 });
    await fixture.whenStable();
    expect(host.querySelector('mat-progress-bar')?.getAttribute('mode')).toBe('determinate');
    expect(host.classList).not.toContain('dc-status--success');
    expect(host.classList).not.toContain('dc-status--danger');

    fixture.componentRef.setInput('status', { state: 'uploading' });
    await fixture.whenStable();
    expect(host.querySelector('mat-progress-bar')?.getAttribute('mode')).toBe('indeterminate');

    fixture.componentRef.setInput('status', { state: 'done' });
    await fixture.whenStable();
    expect(host.querySelector('mat-progress-bar')).toBeNull();
    expect(host.classList).toContain('dc-status--success');

    fixture.componentRef.setInput('status', { state: 'error', message: 'Server error' });
    await fixture.whenStable();
    expect(host.querySelector('mat-progress-bar')).toBeNull();
    expect(meta()).toContain('Server error');
    expect(host.classList).toContain('dc-status--danger');
    expect(host.classList).not.toContain('dc-status--success');
  });
});
