import {Component, computed, input, signal} from '@angular/core';
import {MatProgressSpinner} from '@angular/material/progress-spinner';

const VIDEO_EXTENSION_REGEX = /\.(mp4|webm|mov|ogg|m4v|quicktime)(?:$|[?#])/i;

@Component({
  selector: 'app-firebase-image',
  templateUrl: './firebase-image.component.html',
  standalone: true,
  imports: [MatProgressSpinner],
  styleUrl: './firebase-image.component.css'
})
export class FirebaseImageComponent {
  url = input<string | null | undefined>();
  alt = input<string>('Attachment');

  private readonly erroredUrl = signal<string | null>(null);
  private readonly loadedUrl = signal<string | null>(null);

  hasError = computed(() => {
    const currentUrl = this.url();
    return Boolean(currentUrl && this.erroredUrl() === currentUrl);
  });

  isLoading = computed(() => {
    const currentUrl = this.url();
    return Boolean(currentUrl && this.loadedUrl() !== currentUrl && this.erroredUrl() !== currentUrl);
  });

  isVideo = computed(() => {
    const rawUrl = this.url();
    if (!rawUrl) {
      return false;
    }
    try {
      const decoded = decodeURIComponent(rawUrl);
      return VIDEO_EXTENSION_REGEX.test(decoded);
    } catch {
      return VIDEO_EXTENSION_REGEX.test(rawUrl);
    }
  });

  onLoad() {
    this.loadedUrl.set(this.url() ?? null);
  }

  onError() {
    this.erroredUrl.set(this.url() ?? null);
  }
}
