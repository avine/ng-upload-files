import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NgDeco } from './ng-deco';

describe('NgDeco', () => {
  let component: NgDeco;
  let fixture: ComponentFixture<NgDeco>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [NgDeco],
    }).compileComponents();

    fixture = TestBed.createComponent(NgDeco);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
