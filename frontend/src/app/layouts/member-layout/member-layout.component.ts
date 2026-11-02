import { Component } from '@angular/core';
import { RouterModule } from '@angular/router';
import { SidebarComponent, SidebarLink } from '../../shared/components/sidebar/sidebar.component';
import { TopbarComponent } from '../../shared/components/topbar/topbar.component';
import { FooterComponent } from '../../shared/components/footer/footer.component';
import { ToastNotificationComponent } from '../../shared/components/toast-notification/toast-notification.component';

@Component({
  selector: 'app-member-layout',
  standalone: true,
  imports: [RouterModule, SidebarComponent, TopbarComponent, FooterComponent, ToastNotificationComponent],
  templateUrl: './member-layout.component.html',
  styleUrl: './member-layout.component.css'
})
export class MemberLayoutComponent {
  readonly links: SidebarLink[] = [
    { label: 'Dashboard', path: '/member/dashboard', icon: '▣' },
    { label: 'My Profile', path: '/member/profile', icon: '◉' },
    { label: 'Plan & Membership', path: '/member/plan', icon: '◈' },
    { label: 'Family Members', path: '/member/family', icon: '◍' },
    { label: 'Contributions', path: '/member/contributions', icon: '◐' },
    { label: 'Make a Payment', path: '/member/make-payment', icon: '◇' },
    { label: 'Claims', path: '/member/claims', icon: '◆' },
    { label: 'Documents', path: '/member/documents', icon: '▤' },
    { label: 'Notifications', path: '/member/notifications', icon: '◔' },
  ];
}
