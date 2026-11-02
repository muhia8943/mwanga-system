import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-stat-card',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './stat-card.component.html',
  styleUrl: './stat-card.component.css'
})
export class StatCardComponent {
  @Input() label = '';
  @Input() value: string | number = '';
  @Input() icon = '◆';
  @Input() trend: 'up' | 'down' | null = null;
  @Input() trendLabel = '';
  @Input() accent: 'burgundy' | 'gold' | 'success' | 'danger' = 'burgundy';
}
