import { Component } from '@angular/core';
import { RouterModule } from '@angular/router';
import { SidebarComponent, SidebarLink } from '../../shared/components/sidebar/sidebar.component';
import { TopbarComponent } from '../../shared/components/topbar/topbar.component';
import { FooterComponent } from '../../shared/components/footer/footer.component';
import { ToastNotificationComponent } from '../../shared/components/toast-notification/toast-notification.component';

@Component({
  selector: 'app-agent-layout',
  standalone: true,
  imports: [RouterModule, SidebarComponent, TopbarComponent, FooterComponent, ToastNotificationComponent],
  templateUrl: './agent-layout.component.html',
  styleUrl: './agent-layout.component.css'
})
export class AgentLayoutComponent {
  readonly links: SidebarLink[] = [
    { label: 'Dashboard', path: '/agent/dashboard', icon: '▣' },
    { label: 'Register Member', path: '/agent/register-member', icon: '◍' },
    { label: 'Assigned Members', path: '/agent/assigned-members', icon: '◉' },
    { label: 'Payment Tracking', path: '/agent/payment-tracking', icon: '◐' },
    { label: 'Follow-ups', path: '/agent/follow-ups', icon: '◔' },
    { label: 'Submit Claims', path: '/agent/claims-submission', icon: '◆' },
    { label: 'My Performance', path: '/agent/performance', icon: '▲' },
  ];
}
