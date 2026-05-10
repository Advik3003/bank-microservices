import { AppComponent } from './app.component';

describe('AppComponent', () => {
  let component: AppComponent;

  beforeEach(() => {
    component = new AppComponent();
  });

  it('starts with the side navigation open', () => {
    expect(component.sidenavOpened).toBeTrue();
  });

  it('defines the primary navigation entries', () => {
    expect(component.navItems).toEqual([
      { path: '/dashboard', icon: 'dashboard', label: 'Dashboard' },
      { path: '/accounts', icon: 'account_balance', label: 'Accounts' },
      { path: '/accounts/new', icon: 'person_add', label: 'Open Account' },
      { path: '/transactions', icon: 'swap_horiz', label: 'New Transaction' },
      { path: '/transactions/history', icon: 'history', label: 'History' },
    ]);
  });
});
