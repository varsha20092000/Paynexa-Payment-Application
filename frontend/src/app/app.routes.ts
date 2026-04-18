import { Routes } from '@angular/router';
import { authGuard }              from './auth.guard';
import { HomeComponent }          from './home/home';
import { LoginComponent }         from './login/login';
import { RegisterComponent }      from './register/register';
import { DashboardComponent }     from './dashboard/dashboard';
import { HistoryComponent }       from './history/history';
import { SendComponent }          from './send/send';
import { ProfileComponent }       from './profile/profile';
import { NotFoundComponent }      from './not-found/not-found';
import { ForgotPasswordComponent } from './forgot-password/forgot-password';

export const routes: Routes = [
  { path: '',                component: HomeComponent },
  { path: 'login',           component: LoginComponent },
  { path: 'register',        component: RegisterComponent },
  { path: 'forgot-password', component: ForgotPasswordComponent },
  { path: 'dashboard',       component: DashboardComponent,  canActivate: [authGuard] },
  { path: 'history',         component: HistoryComponent,    canActivate: [authGuard] },
  { path: 'send',            component: SendComponent,        canActivate: [authGuard] },
  { path: 'profile',         component: ProfileComponent,     canActivate: [authGuard] },
  { path: '**',              component: NotFoundComponent }
];