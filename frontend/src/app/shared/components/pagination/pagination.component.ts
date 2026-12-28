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

  // Inputs are stored in signals so `totalPages` recalculates when the parent's numbers change.
  private _totalItems = signal(0);
  private _pageSize = signal(10);
  @Input() set totalItems(v: number) { this._totalItems.set(v || 0); }
  get totalItems(): number { return this._totalItems(); }
  @Input() set pageSize(v: number) { this._pageSize.set(v || 10); }
  get pageSize(): number { return this._pageSize(); }
  @Output() pageChange = new EventEmitter<number>();

  readonly totalPages = computed(() => Math.max(1, Math.ceil(this._totalItems() / this._pageSize())));

  goTo(p: number): void {
    const clamped = Math.min(Math.max(1, p), this.totalPages());
    this._page.set(clamped);
    this.pageChange.emit(clamped);
  }
}
