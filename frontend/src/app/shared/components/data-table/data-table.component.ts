import { Component, Input, Output, EventEmitter, TemplateRef, ContentChild } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface TableColumn {
  key: string;
  label: string;
  width?: string;
}

@Component({
  selector: 'app-data-table',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './data-table.component.html',
  styleUrl: './data-table.component.css'
})
export class DataTableComponent<T extends Record<string, any>> {
  @Input() columns: TableColumn[] = [];
  @Input() rows: T[] = [];
  @Input() trackByKey = 'id';
  @Output() rowClick = new EventEmitter<T>();

  @ContentChild('cellTemplate') cellTemplate?: TemplateRef<any>;

  trackByFn = (_: number, row: T) => row[this.trackByKey];

  cellValue(row: T, key: string): any {
    return key.split('.').reduce((obj, part) => obj?.[part], row as any);
  }
}
