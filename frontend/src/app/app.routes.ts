import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';

import { AuthLayoutComponent } from '../../../frontend/src/app/layouts/auth-layout/auth-layout.component';
import { MemberLayoutComponent } from './layouts/member-layout/member-layout.component';
import { AgentLayoutComponent } from '../../../frontend/src/app/layouts/agent-layout/agent-layout.component';
import { AdminLayoutComponent } from '../../../frontend/src/app/layouts/admin-layout/admin-layout.component';

import { LoginComponent } from './pages/auth/login/login.component';
import { RegisterComponent } from './pages/auth/register/register.component';
import { ForgotPasswordComponent } from './pages/auth/forgot-password/forgot-password.component';
import { ResetPasswordComponent } from './pages/auth/reset-password/reset-password.component';

import { MemberDashboardComponent } from './pages/member/dashboard/dashboard.component';
import { MemberProfileComponent } from '../../../frontend/src/app/pages/member/profile/profile.component';
import { PlanSelectionComponent } from './pages/member/plan-selection/plan-selection.component';
import { FamilyMembersComponent } from './pages/member/family-members/family-members.component';
import { FamilyMemberFormComponent } from './pages/member/family-member-form/family-member-form.component';
import { ContributionsComponent } from './pages/member/contributions/contributions.component';
import { MakePaymentComponent } from './pages/member/make-payment/make-payment.component';
import { ClaimsComponent } from './pages/member/claims/claims.component';
import { ClaimFormComponent } from '../../../frontend/src/app/pages/member/claim-form/claim-form.component';
import { ClaimDetailComponent } from '../../../frontend/src/app/pages/member/claim-detail/claim-detail.component';
import { DocumentsComponent } from '../../../frontend/src/app/pages/member/documents/documents.component';
import { NotificationsComponent } from './pages/member/notifications/notifications.component';

import { AgentDashboardComponent } from './pages/agent/dashboard/dashboard.component';
import { RegisterMemberComponent } from './pages/agent/register-member/register-member.component';
import { AssignedMembersComponent } from './pages/agent/assigned-members/assigned-members.component';
import { AgentMemberDetailComponent } from './pages/agent/member-detail/member-detail.component';
import { PaymentTrackingComponent } from './pages/agent/payment-tracking/payment-tracking.component';
import { FollowUpsComponent } from '../../../frontend/src/app/pages/agent/follow-ups/follow-ups.component';
import { ClaimsSubmissionComponent } from './pages/agent/claims-submission/claims-submission.component';
import { PerformanceComponent } from './pages/agent/performance/performance.component';

import { AdminDashboardComponent } from './pages/admin/dashboard/dashboard.component';
import { MembersManagementComponent } from './pages/admin/members-management/members-management.component';
import { AdminMemberDetailComponent } from './pages/admin/member-detail/member-detail.component';
import { AgentsManagementComponent } from './pages/admin/agents-management/agents-management.component';
import { AgentDetailComponent } from './pages/admin/agent-detail/agent-detail.component';
import { PlansManagementComponent } from './pages/admin/plans-management/plans-management.component';
import { PlanFormComponent } from './pages/admin/plan-form/plan-form.component';
import { PaymentsManagementComponent } from './pages/admin/payments-management/payments-management.component';
import { ClaimsManagementComponent } from './pages/admin/claims-management/claims-management.component';
import { ClaimReviewComponent } from './pages/admin/claim-review/claim-review.component';
import { ReportsComponent } from '../../../frontend/src/app/pages/admin/reports/reports.component';
import { DocumentsManagementComponent } from './pages/admin/documents-management/documents-management.component';
import { SystemSettingsComponent } from './pages/admin/system-settings/system-settings.component';
import { AuditLogComponent } from './pages/admin/audit-log/audit-log.component';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'auth/login' },

  {
    path: 'auth',
    component: AuthLayoutComponent,
    children: [
      { path: 'login', component: LoginComponent },
      { path: 'register', component: RegisterComponent },
      { path: 'forgot-password', component: ForgotPasswordComponent },
      { path: 'reset-password', component: ResetPasswordComponent },
      { path: '', pathMatch: 'full', redirectTo: 'login' },
    ]
  },

  {
    path: 'member',
    component: MemberLayoutComponent,
    canActivate: [authGuard, roleGuard(['member'])],
    children: [
      { path: 'dashboard', component: MemberDashboardComponent },
      { path: 'profile', component: MemberProfileComponent },
      { path: 'plan', component: PlanSelectionComponent },
      { path: 'family', component: FamilyMembersComponent },
      { path: 'family/new', component: FamilyMemberFormComponent },
      { path: 'family/:id/edit', component: FamilyMemberFormComponent },
      { path: 'contributions', component: ContributionsComponent },
      { path: 'make-payment', component: MakePaymentComponent },
      { path: 'claims', component: ClaimsComponent },
      { path: 'claims/new', component: ClaimFormComponent },
      { path: 'claims/:id', component: ClaimDetailComponent },
      { path: 'documents', component: DocumentsComponent },
      { path: 'notifications', component: NotificationsComponent },
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
    ]
  },

  {
    path: 'agent',
    component: AgentLayoutComponent,
    canActivate: [authGuard, roleGuard(['agent'])],
    children: [
      { path: 'dashboard', component: AgentDashboardComponent },
      { path: 'register-member', component: RegisterMemberComponent },
      { path: 'assigned-members', component: AssignedMembersComponent },
      { path: 'assigned-members/:id', component: AgentMemberDetailComponent },
      { path: 'payment-tracking', component: PaymentTrackingComponent },
      { path: 'follow-ups', component: FollowUpsComponent },
      { path: 'claims-submission', component: ClaimsSubmissionComponent },
      { path: 'performance', component: PerformanceComponent },
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
    ]
  },

  {
    path: 'admin',
    component: AdminLayoutComponent,
    canActivate: [authGuard, roleGuard(['admin'])],
    children: [
      { path: 'dashboard', component: AdminDashboardComponent },
      { path: 'members', component: MembersManagementComponent },
      { path: 'members/:id', component: AdminMemberDetailComponent },
      { path: 'agents', component: AgentsManagementComponent },
      { path: 'agents/:id', component: AgentDetailComponent },
      { path: 'plans', component: PlansManagementComponent },
      { path: 'plans/new', component: PlanFormComponent },
      { path: 'plans/:id/edit', component: PlanFormComponent },
      { path: 'payments', component: PaymentsManagementComponent },
      { path: 'claims', component: ClaimsManagementComponent },
      { path: 'claims/:id', component: ClaimReviewComponent },
      { path: 'reports', component: ReportsComponent },
      { path: 'documents', component: DocumentsManagementComponent },
      { path: 'settings', component: SystemSettingsComponent },
      { path: 'audit-log', component: AuditLogComponent },
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
    ]
  },

  { path: '**', redirectTo: 'auth/login' },
];
