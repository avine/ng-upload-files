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

  it('shows the include button only when allowed and emits on click', async () => {
    const host: HTMLElement = fixture.nativeElement;
    const include = () => host.querySelector<HTMLButtonElement>('.dc-file-upload-item__action');
    expect(include()).toBeNull();

    let emitted = 0;
    component.include.subscribe(() => emitted++);
    fixture.componentRef.setInput('canInclude', true);
    await fixture.whenStable();
    include()!.click();
    expect(emitted).toBe(1);
  });

  it('gives precedence to the error over the success state', async () => {
    const host: HTMLElement = fixture.nativeElement;
    fixture.componentRef.setInput('status', { done: true });
    await fixture.whenStable();
    expect(host.classList).toContain('dc-status--success');

    fixture.componentRef.setInput('status', { done: true, error: 'Server error' });
    await fixture.whenStable();
    expect(host.classList).toContain('dc-status--danger');
    expect(host.classList).not.toContain('dc-status--success');
  });
});
