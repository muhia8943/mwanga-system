import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-search-bar',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './search-bar.component.html',
  styleUrl: './search-bar.component.css'
})
export class SearchBarComponent {
  @Input() placeholder = 'Search…';
  @Input() value = '';
  @Output() valueChange = new EventEmitter<string>();

  private timer: ReturnType<typeof setTimeout> | undefined;

  /** Waits for a short pause in typing so server-side searches are not fired on every key. */
  onInput(val: string): void {
    this.value = val;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.valueChange.emit(val), 300);
  }
}
