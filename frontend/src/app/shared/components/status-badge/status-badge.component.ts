import { Component, Input, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './status-badge.component.html',
  styleUrl: './status-badge.component.css'
})
export class StatusBadgeComponent {
  private _status = signal('');
  @Input() set status(value: string) { this._status.set(value ?? ''); }
  get status(): string { return this._status(); }

  readonly variant = computed(() => {
    const s = this._status().toLowerCase();
    if (['active', 'paid', 'approved', 'confirmed'].includes(s)) return 'success';
    if (['pending', 'under_review', 'due'].includes(s)) return 'warning';
    if (['suspended', 'rejected', 'overdue', 'failed', 'lapsed'].includes(s)) return 'danger';
    return 'info';
  });

  readonly label = computed(() =>
    this._status().replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
  );
}
