import { Component } from '@angular/core';
import { RouterModule } from '@angular/router';
import { SidebarComponent, SidebarLink } from '../../shared/components/sidebar/sidebar.component';
import { TopbarComponent } from '../../shared/components/topbar/topbar.component';
import { FooterComponent } from '../../shared/components/footer/footer.component';
import { ToastNotificationComponent } from '../../shared/components/toast-notification/toast-notification.component';

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [RouterModule, SidebarComponent, TopbarComponent, FooterComponent, ToastNotificationComponent],
  templateUrl: './admin-layout.component.html',
  styleUrl: './admin-layout.component.css'
})
export class AdminLayoutComponent {
  readonly links: SidebarLink[] = [
    { label: 'Dashboard', path: '/admin/dashboard', icon: '▣' },
    { label: 'Members', path: '/admin/members', icon: '◉' },
    { label: 'Agents', path: '/admin/agents', icon: '◍' },
    { label: 'Plans', path: '/admin/plans', icon: '◈' },
    { label: 'Payments', path: '/admin/payments', icon: '◐' },
    { label: 'Claims', path: '/admin/claims', icon: '◆' },
    { label: 'Reports', path: '/admin/reports', icon: '▲' },
    { label: 'Documents', path: '/admin/documents', icon: '▤' },
    { label: 'System Settings', path: '/admin/settings', icon: '⚙' },
    { label: 'Audit Log', path: '/admin/audit-log', icon: '▦' },
  ];
}
