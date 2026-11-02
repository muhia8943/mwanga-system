import { Component, Input, Output, EventEmitter, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-pagination',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './pagination.component.html',
  styleUrl: './pagination.component.css'
})
export class PaginationComponent {
  private _page = signal(1);
  @Input() set page(value: number) { this._page.set(value || 1); }
  get page(): number { return this._page(); }

  @Input() totalItems = 0;
  @Input() pageSize = 10;
  @Output() pageChange = new EventEmitter<number>();

  readonly totalPages = computed(() => Math.max(1, Math.ceil(this.totalItems / this.pageSize)));

  goTo(p: number): void {
    const clamped = Math.min(Math.max(1, p), this.totalPages());
    this._page.set(clamped);
    this.pageChange.emit(clamped);
  }
}
