import { TestBed, type ComponentFixture } from '@angular/core/testing';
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

  it('shows the remove button only when allowed and emits on click', async () => {
    const host: HTMLElement = fixture.nativeElement;
    const remove = () => host.querySelector<HTMLButtonElement>('.dc-file-upload-item__action');
    expect(remove()).toBeNull();

    let emitted = 0;
    component.remove.subscribe(() => emitted++);
    fixture.componentRef.setInput('canRemove', true);
    await fixture.whenStable();
    remove()!.click();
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
