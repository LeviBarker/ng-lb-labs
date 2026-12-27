import {Component, inject} from '@angular/core';
import {HighlightsService} from '../../api/highlights.service';
import {MatCard} from '@angular/material/card';
import {MatProgressBar} from '@angular/material/progress-bar';
import {AsyncPipe, JsonPipe} from '@angular/common';
import {HttpClient} from '@angular/common/http';
import {HighlightComponent} from '../../ui/highlight/highlight.component';

@Component({
  selector: 'app-personal-dashboard',
  templateUrl: './personal-dashboard.component.html',
  standalone: true,
  imports: [
    AsyncPipe,
    JsonPipe,
    HighlightComponent,
    MatProgressBar
  ],
  styleUrl: './personal-dashboard.component.css'
})
export class PersonalDashboardComponent {
  highlightsService = inject(HighlightsService)
}
