import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { SustainableBuyComponent, QuestionNode, OutcomeNode } from './sustainable-buy.component';

describe('SustainableBuyComponent', () => {
  let component: SustainableBuyComponent;
  let fixture: ComponentFixture<SustainableBuyComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SustainableBuyComponent],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(SustainableBuyComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  function currentQuestion(): QuestionNode {
    const node = component.currentNode();
    expect(node.kind).toBe('question');
    return node as QuestionNode;
  }

  function currentOutcome(): OutcomeNode {
    const node = component.currentNode();
    expect(node.kind).toBe('outcome');
    return node as OutcomeNode;
  }

  it('should create and start at the "need" question', () => {
    expect(component).toBeTruthy();
    expect(component.currentNodeId()).toBe('need');
    expect(currentQuestion().title).toBe('Do you need it?');
  });

  it('should reach skip-not-needed when answering No at the start', () => {
    const noOption = currentQuestion().options[1];
    component.choose(noOption);

    expect(currentOutcome().id).toBe('skip-not-needed');
    expect(component.history().length).toBe(1);
  });

  it('should reach get-free when needed, free, and sustainable', () => {
    component.choose(currentQuestion().options[0]); // need -> yes -> free
    component.choose(currentQuestion().options[0]); // free -> yes -> free-sustainable
    component.choose(currentQuestion().options[0]); // free-sustainable -> yes -> get-free

    expect(currentOutcome().id).toBe('get-free');
  });

  it('should fall through from unsustainable free to cheap and reach get-cheap', () => {
    component.choose(currentQuestion().options[0]); // need -> yes -> free
    component.choose(currentQuestion().options[0]); // free -> yes -> free-sustainable
    component.choose(currentQuestion().options[1]); // free-sustainable -> no -> cheap

    expect(component.currentNodeId()).toBe('cheap');
    expect(component.lastNote()).toContain('Free option');

    component.choose(currentQuestion().options[0]); // cheap -> yes -> cheap-sustainable
    component.choose(currentQuestion().options[0]); // cheap-sustainable -> yes -> get-cheap
    expect(currentOutcome().id).toBe('get-cheap');
  });

  it('should reach buy-to-last or go-without at the final step', () => {
    component.choose(currentQuestion().options[0]); // need -> yes -> free
    component.choose(currentQuestion().options[1]); // free -> no -> cheap
    component.choose(currentQuestion().options[1]); // cheap -> no -> last
    component.choose(currentQuestion().options[0]); // last -> yes -> buy-to-last
    expect(currentOutcome().id).toBe('buy-to-last');

    component.goBack();
    component.choose(currentQuestion().options[1]); // last -> no -> go-without
    expect(currentOutcome().id).toBe('go-without');
  });

  it('should support jumping back in history and restarting', () => {
    component.choose(currentQuestion().options[0]); // free
    component.choose(currentQuestion().options[1]); // cheap
    component.jumpTo(0);

    expect(component.currentNodeId()).toBe('need');
    expect(component.history().length).toBe(0);

    component.choose(currentQuestion().options[0]);
    component.restart();
    expect(component.currentNodeId()).toBe('need');
    expect(component.history().length).toBe(0);
  });
});
