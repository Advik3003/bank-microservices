# Angular Beginner's Guide -- AVS Bank Frontend

This document explains Angular from scratch using our AVS Bank project as a real example.
If you are new to Angular, read this top to bottom -- every concept is explained with
the actual code from our project.

---

## Table of Contents

1. [What is Angular?](#1-what-is-angular)
2. [Prerequisites -- What You Need Installed](#2-prerequisites--what-you-need-installed)
3. [Project Folder Structure Explained](#3-project-folder-structure-explained)
4. [Root-Level Configuration Files](#4-root-level-configuration-files)
5. [The src Folder -- Where Your Code Lives](#5-the-src-folder--where-your-code-lives)
6. [How Angular Starts (Boot Process)](#6-how-angular-starts-boot-process)
7. [Components -- The Building Blocks](#7-components--the-building-blocks)
8. [Templates (HTML) -- What the User Sees](#8-templates-html--what-the-user-sees)
9. [Styles (SCSS) -- How It Looks](#9-styles-scss--how-it-looks)
10. [Services -- Business Logic and API Calls](#10-services--business-logic-and-api-calls)
11. [Models -- TypeScript Interfaces](#11-models--typescript-interfaces)
12. [Routing -- Page Navigation](#12-routing--page-navigation)
13. [Forms -- User Input](#13-forms--user-input)
14. [Angular Material -- Pre-Built UI Components](#14-angular-material--pre-built-ui-components)
15. [Proxy Configuration -- Connecting to Backend](#15-proxy-configuration--connecting-to-backend)
16. [How to Run the Project](#16-how-to-run-the-project)
17. [Useful Angular CLI Commands](#17-useful-angular-cli-commands)
18. [How to Make Changes](#18-how-to-make-changes)
19. [Common Errors and Fixes](#19-common-errors-and-fixes)
20. [Key Angular Concepts Glossary](#20-key-angular-concepts-glossary)

---

## 1. What is Angular?

Angular is a **frontend framework** by Google for building web applications. Think of it like this:

| Concept | Analogy |
|---------|---------|
| **Angular** | The framework (like Spring Boot is for Java backend) |
| **TypeScript** | The language (like Java). TypeScript = JavaScript + types. |
| **Components** | Building blocks of the UI (like a Controller + JSP combined) |
| **Services** | Business logic layer (like a `@Service` in Spring Boot) |
| **Routing** | URL-to-page mapping (like `@RequestMapping` in Spring) |
| **Angular Material** | Pre-built UI library (like Bootstrap but for Angular) |

**Our project uses Angular 19** (the latest version) with standalone components.

---

## 2. Prerequisites -- What You Need Installed

| Tool | Version | Purpose | Install Command |
|------|---------|---------|----------------|
| **Node.js** | 18+ (we use 22) | JavaScript runtime that runs Angular CLI and builds the project | Download from https://nodejs.org |
| **npm** | Comes with Node.js | Package manager (like Maven for Java) | Comes with Node.js |
| **Angular CLI** | 19 | Command-line tool to create, build, serve Angular projects | `npm install -g @angular/cli` |

### Verify installation:

```bash
node --version      # Should show v18+ (e.g., v22.11.0)
npm --version       # Should show 10+ (e.g., 10.9.0)
ng version          # Should show Angular CLI 19.x
```

### What is npm?

npm (Node Package Manager) is like Maven for the JavaScript world:

| Maven (Java) | npm (JavaScript) |
|--------------|------------------|
| `pom.xml` | `package.json` |
| `mvn clean install` | `npm install` |
| `mvn spring-boot:run` | `npm start` |
| `.m2/repository/` | `node_modules/` |
| Dependencies in `<dependencies>` | Dependencies in `"dependencies"` |

---

## 3. Project Folder Structure Explained

Here is every file and folder in our `bank-frontend/` project and what it does:

```
bank-frontend/
│
├── node_modules/            👈 Downloaded dependencies (DO NOT edit, DO NOT commit)
│
├── public/                  👈 Static files (favicon, images) served as-is
│   └── favicon.ico
│
├── src/                     👈 YOUR SOURCE CODE lives here
│   ├── index.html           👈 The single HTML page (Angular is a Single Page App)
│   ├── main.ts              👈 Entry point -- boots up Angular
│   ├── styles.scss          👈 Global styles (applied to entire app)
│   │
│   └── app/                 👈 All Angular code
│       ├── app.component.ts      👈 Root component (TypeScript logic)
│       ├── app.component.html    👈 Root component (HTML template)
│       ├── app.component.scss    👈 Root component (styles)
│       ├── app.config.ts         👈 App-wide configuration (providers)
│       ├── app.routes.ts         👈 URL-to-component mapping
│       │
│       ├── models/               👈 TypeScript interfaces (data shapes)
│       │   ├── account.model.ts
│       │   └── transaction.model.ts
│       │
│       ├── services/             👈 API call logic (like Spring @Service)
│       │   ├── account.service.ts
│       │   ├── transaction.service.ts
│       │   └── notification.service.ts
│       │
│       └── components/           👈 UI pages and sections
│           ├── dashboard/
│           │   ├── dashboard.component.ts
│           │   ├── dashboard.component.html
│           │   └── dashboard.component.scss
│           ├── accounts/
│           │   ├── account-list/
│           │   ├── account-create/
│           │   └── account-detail/
│           └── transactions/
│               ├── transaction-form/
│               └── transaction-history/
│
├── angular.json             👈 Angular project configuration (build, serve, test)
├── package.json             👈 Dependencies and npm scripts
├── package-lock.json        👈 Locked dependency versions
├── tsconfig.json            👈 TypeScript compiler configuration
├── tsconfig.app.json        👈 TypeScript config for the app (extends tsconfig.json)
├── proxy.conf.json          👈 Dev proxy (forwards /api calls to backend)
├── nginx.conf               👈 Nginx config (for Docker production)
├── Dockerfile               👈 Docker build instructions
└── .dockerignore            👈 Files to exclude from Docker build
```

---

## 4. Root-Level Configuration Files

### 4.1 `package.json` -- Dependencies and Scripts

This is the most important config file. It lists what libraries your project needs.

```json
{
  "name": "bank-frontend",
  "scripts": {
    "start": "ng serve",           // Run: npm start → starts dev server
    "build": "ng build",           // Run: npm run build → creates production build
    "test": "ng test"              // Run: npm test → runs unit tests
  },
  "dependencies": {                // Libraries your app NEEDS to run
    "@angular/core": "^19.2.0",       // Angular framework
    "@angular/material": "^19.2.19",  // Material Design UI components
    "@angular/router": "^19.2.0",     // Page navigation
    "@angular/forms": "^19.2.0",      // Form handling
    "rxjs": "~7.8.0",                 // Reactive programming (for API calls)
    "zone.js": "~0.15.0"              // Change detection engine
  },
  "devDependencies": {             // Libraries needed only during DEVELOPMENT
    "@angular/cli": "^19.2.23",       // Angular CLI tool
    "typescript": "~5.7.2"            // TypeScript compiler
  }
}
```

**Key commands:**

| Command | What it does |
|---------|-------------|
| `npm install` | Downloads all dependencies into `node_modules/` (run after cloning) |
| `npm start` | Starts the dev server at http://localhost:4200 |
| `npm run build` | Creates a production build in `dist/` folder |

---

### 4.2 `angular.json` -- Project Build Configuration

This file tells Angular CLI how to build and serve the project. The important parts:

| Setting | Value | Meaning |
|---------|-------|---------|
| `sourceRoot` | `"src"` | Where source code lives |
| `index` | `"src/index.html"` | The single HTML page |
| `browser` | `"src/main.ts"` | Entry point for the app |
| `styles` | `["src/styles.scss"]` | Global stylesheet |
| `proxyConfig` | `"proxy.conf.json"` | Proxy config for dev server |
| `outputPath` | `"dist/bank-frontend"` | Where production build goes |

**Build configurations:**
- `development` -- no optimization, source maps enabled (for debugging)
- `production` -- optimized, minified, hashed filenames (for deployment)

---

### 4.3 `tsconfig.json` -- TypeScript Configuration

TypeScript is a superset of JavaScript that adds **types**. This file configures the TypeScript compiler.

| Setting | Value | Meaning |
|---------|-------|---------|
| `strict: true` | Enables strict type checking (catches more bugs) |
| `target: "ES2022"` | Compiles to modern JavaScript |
| `experimentalDecorators: true` | Enables `@Component`, `@Injectable`, etc. |
| `strictTemplates: true` | Type-checks your HTML templates |

**Why TypeScript?** Just like Java has types (`String name`, `int age`), TypeScript adds types to JavaScript:

```typescript
// JavaScript (no types -- errors at runtime)
let balance = "hello";     // oops, should be a number

// TypeScript (types -- errors at compile time)
let balance: number = 10000;  // compiler enforces this is a number
```

---

## 5. The src Folder -- Where Your Code Lives

### 5.1 `src/index.html` -- The Single HTML Page

Angular is a **Single Page Application (SPA)**. There is only ONE HTML file:

```html
<!doctype html>
<html lang="en">
<head>
  <title>AVS Bank - Banking Application</title>
  <base href="/">
  <link href="https://fonts.googleapis.com/icon?family=Material+Icons" rel="stylesheet">
</head>
<body>
  <app-root></app-root>   <!-- Angular injects the entire app here -->
</body>
</html>
```

- `<base href="/">` tells the router that all URLs start from `/`
- `<app-root>` is a **custom HTML tag** that Angular replaces with your app
- The Material Icons font is loaded for icon support

When a user navigates to different pages, Angular does NOT load new HTML files. Instead, it **swaps the content inside** `<app-root>` dynamically using JavaScript.

---

### 5.2 `src/main.ts` -- The Entry Point

This is the very first TypeScript file that runs when the app starts:

```typescript
import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { AppComponent } from './app/app.component';

bootstrapApplication(AppComponent, appConfig)
  .catch((err) => console.error(err));
```

It does one thing: **boots up Angular** by mounting `AppComponent` into the browser with the given configuration.

---

### 5.3 `src/app/app.config.ts` -- Application Configuration

This file registers app-wide services (called **providers**):

```typescript
export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),   // Change detection
    provideRouter(routes),          // Enable page routing
    provideHttpClient(),            // Enable HTTP calls (for API)
    provideAnimationsAsync(),       // Enable Material animations
  ],
};
```

| Provider | What it enables |
|----------|----------------|
| `provideRouter(routes)` | Page navigation (URL → Component mapping) |
| `provideHttpClient()` | `HttpClient` service for making REST API calls |
| `provideAnimationsAsync()` | Animations for Angular Material components |

If you remove `provideHttpClient()`, all API calls will fail. If you remove `provideRouter(routes)`, navigation won't work.

---

### 5.4 `src/styles.scss` -- Global Styles

This file contains styles that apply to the **entire application**:

- **Angular Material theme** configuration (color palette, typography)
- **CSS custom properties** (variables like `--primary`, `--accent`, `--bg`)
- **Reusable utility classes** (`.page-container`, `.card-grid`, `.status-badge`, `.empty-state`)
- **Overrides** for Material component styles (card radius, button radius)
- **Snackbar** (toast notification) styles
- **Responsive breakpoints** (`@media` queries)

Each component also has its own `.scss` file for styles specific to that component.

---

## 6. How Angular Starts (Boot Process)

Here is the complete flow from browser to rendered page:

```
Browser loads index.html
    │
    ▼
index.html has <app-root></app-root>
    │
    ▼
main.ts runs → calls bootstrapApplication(AppComponent, appConfig)
    │
    ▼
Angular reads appConfig → registers Router, HttpClient, Animations
    │
    ▼
Angular creates AppComponent → replaces <app-root> with app.component.html
    │
    ▼
app.component.html contains <router-outlet />
    │
    ▼
Router reads app.routes.ts → URL is "/" → redirects to "/dashboard"
    │
    ▼
Router lazy-loads DashboardComponent → renders it inside <router-outlet>
    │
    ▼
DashboardComponent.ngOnInit() → calls AccountService.getAllAccounts()
    │
    ▼
AccountService uses HttpClient → GET /api/accounts
    │
    ▼
proxy.conf.json forwards /api/accounts → http://localhost:8080/api/accounts
    │
    ▼
API Gateway → account-service → PostgreSQL → response JSON
    │
    ▼
DashboardComponent receives data → updates the template → user sees the dashboard
```

---

## 7. Components -- The Building Blocks

A **component** is a reusable piece of UI. Every component has 3 files:

| File | Purpose | Analogy |
|------|---------|---------|
| `*.component.ts` | Logic (TypeScript) | Java Controller class |
| `*.component.html` | Template (HTML) | JSP / Thymeleaf template |
| `*.component.scss` | Styles (CSS) | CSS for that page only |

### Example: `AccountCreateComponent`

**TypeScript file** (`account-create.component.ts`):

```typescript
@Component({                                    // Decorator → tells Angular "this is a component"
  selector: 'app-account-create',               // HTML tag name: <app-account-create>
  standalone: true,                             // Self-contained (no NgModule needed)
  imports: [                                    // Other modules this component uses
    CommonModule,                               //   @if, @for, pipes (currency, date)
    ReactiveFormsModule,                        //   Form handling
    MatCardModule,                              //   Material card component
    MatFormFieldModule,                         //   Material form fields
    MatInputModule,                             //   Material text inputs
    ...
  ],
  templateUrl: './account-create.component.html',  // Points to the HTML file
  styleUrl: './account-create.component.scss',     // Points to the CSS file
})
export class AccountCreateComponent {
  form: FormGroup;                               // The form data
  submitting = false;                            // Loading state

  constructor(
    private fb: FormBuilder,                     // Builds reactive forms
    private accountService: AccountService,      // Injected service (like @Autowired)
    private notification: NotificationService,   // Toast notifications
    private router: Router                       // Navigation
  ) {
    // Define the form with validations
    this.form = this.fb.group({
      accountHolderName: ['', [Validators.required, Validators.minLength(2)]],
      accountType: ['SAVINGS', Validators.required],
      initialDeposit: [0, [Validators.min(0)]],
    });
  }

  onSubmit(): void {
    this.accountService.createAccount(this.form.value).subscribe({
      next: (account) => {                       // Success callback
        this.notification.success(`Account created!`);
        this.router.navigate(['/accounts', account.accountNumber]);
      },
      error: (err) => {                          // Error callback
        this.notification.error('Failed to create account');
      },
    });
  }
}
```

### Key things to understand:

| Angular Concept | Spring Boot Equivalent |
|----------------|----------------------|
| `@Component` decorator | `@Controller` annotation |
| `constructor(private service: MyService)` | `@Autowired MyService service` |
| `imports: [...]` in `@Component` | Adding dependencies in `pom.xml` |
| `standalone: true` | The component is self-contained (modern Angular 19 approach) |

---

## 8. Templates (HTML) -- What the User Sees

Angular templates are HTML with special syntax:

### Data binding:

```html
<!-- Display a variable from the .ts file -->
<span>{{ account.balance }}</span>

<!-- Pipe: format the value (like currency) -->
<span>{{ account.balance | currency:'INR':'symbol':'1.2-2' }}</span>
<!-- Output: ₹10,000.00 -->

<!-- Date pipe -->
<span>{{ account.createdAt | date:'medium' }}</span>
<!-- Output: Apr 1, 2026, 2:14:03 PM -->
```

### Conditionals and Loops (Angular 19 syntax):

```html
<!-- If/else (new @if syntax in Angular 17+) -->
@if (loading) {
  <p>Loading...</p>
} @else if (accounts.length === 0) {
  <p>No accounts found</p>
} @else {
  <p>Found {{ accounts.length }} accounts</p>
}

<!-- For loop (new @for syntax in Angular 17+) -->
@for (account of accounts; track account.id) {
  <div>{{ account.accountHolderName }}</div>
}
```

### Event binding:

```html
<!-- Call a method when button is clicked -->
<button (click)="onSubmit()">Submit</button>

<!-- Toggle a variable -->
<button (click)="sidenavOpened = !sidenavOpened">Menu</button>
```

### Property binding:

```html
<!-- Bind a TypeScript value to an HTML attribute -->
<a [routerLink]="['/accounts', account.accountNumber]">View</a>

<!-- Conditional CSS class -->
<span [class]="account.status.toLowerCase()">{{ account.status }}</span>

<!-- Inline style binding -->
<div [style.color]="getTransactionColor(txn.type)">{{ txn.type }}</div>
```

---

## 9. Styles (SCSS) -- How It Looks

We use **SCSS** (Sass), which is CSS with extra features:

```scss
// Variables (defined in styles.scss, available everywhere via var())
:root {
  --primary: #1a237e;
  --radius: 12px;
}

// Nesting (cleaner than plain CSS)
.account-card {
  border-radius: var(--radius);

  .holder-name {          // This is .account-card .holder-name
    font-weight: 500;
  }

  &:hover {               // This is .account-card:hover
    transform: translateY(-3px);
  }
}

// Responsive design
@media (max-width: 768px) {
  .card-grid { grid-template-columns: 1fr; }
}
```

**Style scoping:** Each component's `.scss` file only applies to that component. Styles in `dashboard.component.scss` will NOT affect `account-list.component.html`. Only `styles.scss` (the global file) affects everything.

---

## 10. Services -- Business Logic and API Calls

Services contain logic that is **shared across components**. In our project, services make HTTP API calls.

### Example: `AccountService`

```typescript
@Injectable({ providedIn: 'root' })       // Available everywhere (singleton)
export class AccountService {
  private readonly apiUrl = '/api/accounts';  // Relative URL (proxy handles it)

  constructor(private http: HttpClient) {}    // HttpClient is injected

  // Returns an Observable (like a Future/Promise in Java)
  getAllAccounts(): Observable<AccountResponse[]> {
    return this.http.get<AccountResponse[]>(this.apiUrl);
  }

  createAccount(request: AccountRequest): Observable<AccountResponse> {
    return this.http.post<AccountResponse>(this.apiUrl, request);
  }
}
```

### How a component USES a service:

```typescript
export class DashboardComponent implements OnInit {
  accounts: AccountResponse[] = [];

  // Service is injected through the constructor
  constructor(private accountService: AccountService) {}

  // ngOnInit runs when the component loads (like @PostConstruct in Spring)
  ngOnInit(): void {
    this.accountService.getAllAccounts().subscribe({
      next: (data) => this.accounts = data,   // Success: store the data
      error: (err) => console.error(err),     // Error: handle it
    });
  }
}
```

### What is an Observable?

An `Observable` is like a **promise that can emit multiple values over time**:

| Java/Spring | Angular |
|-------------|---------|
| `CompletableFuture<T>` | `Observable<T>` |
| `.get()` (blocking) | `.subscribe()` (non-blocking) |
| Runs once | Can emit many values |

You MUST call `.subscribe()` on an Observable, otherwise the HTTP request is never sent. It is like calling `.execute()` on a prepared statement.

---

## 11. Models -- TypeScript Interfaces

Models define the **shape of data** (like DTOs in Java):

```typescript
// This matches the Java AccountResponse DTO from account-service
export interface AccountResponse {
  id: number;
  accountNumber: string;
  accountHolderName: string;
  accountType: AccountType;
  balance: number;
  status: AccountStatus;
  createdAt: string;
  updatedAt: string;
}

// Union type (like an enum)
export type AccountType = 'SAVINGS' | 'CURRENT' | 'FIXED_DEPOSIT';
```

These give you **autocomplete and type safety** -- if you try to access `account.balnce` (typo), TypeScript catches it at compile time.

---

## 12. Routing -- Page Navigation

Routing maps URLs to components. Our routes are in `app.routes.ts`:

```typescript
export const routes: Routes = [
  // "/" redirects to "/dashboard"
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },

  // "/dashboard" loads DashboardComponent (lazy-loaded)
  {
    path: 'dashboard',
    loadComponent: () =>
      import('./components/dashboard/dashboard.component')
        .then(m => m.DashboardComponent),
  },

  // "/accounts/new" loads the create form
  { path: 'accounts/new', loadComponent: () => import(...) },

  // "/accounts/AVS5B8E30AB66" loads account detail
  // :accountNumber is a dynamic parameter (like @PathVariable in Spring)
  { path: 'accounts/:accountNumber', loadComponent: () => import(...) },
];
```

### Key concepts:

| Concept | Example | Meaning |
|---------|---------|---------|
| `path` | `'accounts'` | The URL segment |
| `loadComponent` | `import(...)` | **Lazy loading** -- component is only downloaded when the user visits this URL |
| `:accountNumber` | `accounts/:accountNumber` | **Route parameter** -- dynamic part of the URL |
| `redirectTo` | `'dashboard'` | Redirect from one URL to another |

### In templates, you navigate with `routerLink`:

```html
<!-- Static link -->
<a routerLink="/accounts">All Accounts</a>

<!-- Dynamic link with variable -->
<a [routerLink]="['/accounts', account.accountNumber]">View</a>

<!-- With query parameters -->
<button [routerLink]="['/transactions']"
        [queryParams]="{ account: account.accountNumber, type: 'DEPOSIT' }">
  Deposit
</button>
<!-- Produces: /transactions?account=AVS5B8E30AB66&type=DEPOSIT -->
```

### Reading route parameters in a component:

```typescript
constructor(private route: ActivatedRoute) {}

ngOnInit(): void {
  const accountNumber = this.route.snapshot.paramMap.get('accountNumber');
  // accountNumber = "AVS5B8E30AB66" (from the URL)
}
```

---

## 13. Forms -- User Input

Angular has two types of forms. We use **Reactive Forms** (more powerful):

### Building the form in TypeScript:

```typescript
this.form = this.fb.group({
  accountHolderName: ['', [Validators.required, Validators.minLength(2)]],
  //                  ^^   ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
  //            default    validators (like @NotBlank, @Size in Java)
  accountType: ['SAVINGS', Validators.required],
  initialDeposit: [0, [Validators.min(0)]],
});
```

### Using the form in HTML:

```html
<form [formGroup]="form" (ngSubmit)="onSubmit()">

  <input matInput formControlName="accountHolderName">

  @if (form.get('accountHolderName')?.hasError('required')) {
    <mat-error>Name is required</mat-error>
  }

  <button [disabled]="form.invalid" type="submit">Submit</button>

</form>
```

### Reading form values:

```typescript
onSubmit(): void {
  const values = this.form.value;
  // values = { accountHolderName: "Lal Kumar", accountType: "SAVINGS", initialDeposit: 10000 }
}
```

---

## 14. Angular Material -- Pre-Built UI Components

Angular Material provides ready-to-use UI components. Here are the ones we use:

| Component | Import | What it provides |
|-----------|--------|-----------------|
| `MatToolbarModule` | `@angular/material/toolbar` | Top navigation bar |
| `MatSidenavModule` | `@angular/material/sidenav` | Side navigation panel |
| `MatCardModule` | `@angular/material/card` | Content cards |
| `MatButtonModule` | `@angular/material/button` | Styled buttons |
| `MatIconModule` | `@angular/material/icon` | Material icons (1000+) |
| `MatFormFieldModule` | `@angular/material/form-field` | Form field wrapper (label, error) |
| `MatInputModule` | `@angular/material/input` | Text inputs |
| `MatSelectModule` | `@angular/material/select` | Dropdown selects |
| `MatTableModule` | `@angular/material/table` | Data tables |
| `MatSnackBarModule` | `@angular/material/snack-bar` | Toast notifications |
| `MatProgressSpinnerModule` | `@angular/material/progress-spinner` | Loading spinners |
| `MatDividerModule` | `@angular/material/divider` | Horizontal line dividers |
| `MatListModule` | `@angular/material/list` | List items (sidebar nav) |
| `MatChipsModule` | `@angular/material/chips` | Chip/tag elements |

To use a Material component, you **import its module** in your component's `imports` array:

```typescript
@Component({
  imports: [MatCardModule, MatButtonModule, MatIconModule],
  // Now you can use <mat-card>, <button mat-raised-button>, <mat-icon> in HTML
})
```

### Icons:

Material Icons are used throughout. You write them as:

```html
<mat-icon>dashboard</mat-icon>      <!-- dashboard icon -->
<mat-icon>account_balance</mat-icon> <!-- bank icon -->
<mat-icon>swap_horiz</mat-icon>      <!-- transfer icon -->
```

Browse all available icons at: https://fonts.google.com/icons

---

## 15. Proxy Configuration -- Connecting to Backend

During development, the Angular dev server runs on port `4200` and the backend API Gateway runs on port `8080`. These are different origins, which causes **CORS** (Cross-Origin Resource Sharing) issues.

The `proxy.conf.json` solves this by forwarding API calls to the backend:

```json
{
  "/api/accounts": {
    "target": "http://localhost:8080",    // Forward to API Gateway
    "secure": false,
    "changeOrigin": true
  },
  "/api/transactions": {
    "target": "http://localhost:8080",
    "secure": false,
    "changeOrigin": true
  }
}
```

**How it works:**

```
Browser → http://localhost:4200/api/accounts
                    │
                    ▼  (proxy intercepts /api/*)
         http://localhost:8080/api/accounts  (API Gateway)
                    │
                    ▼
              account-service → PostgreSQL → JSON response
```

The frontend code only uses **relative URLs** (`/api/accounts`, not `http://localhost:8080/api/accounts`), so the proxy handles it transparently.

In **production** (Docker), the Nginx config does the same thing:

```nginx
location /api/ {
    proxy_pass http://api-gateway:8080;
}
```

---

## 16. How to Run the Project

### Step 1: Install dependencies (first time only)

```bash
cd bank-frontend
npm install
```

This downloads all packages listed in `package.json` into the `node_modules/` folder. Takes 1-2 minutes. You only need to run this once (or when `package.json` changes).

### Step 2: Start the backend

Make sure all 6 backend microservices are running:

```bash
cd ..
docker-compose up -d --build
```

Wait 60-90 seconds for all services to start.

### Step 3: Start the Angular dev server

```bash
cd bank-frontend
npm start
```

This runs `ng serve`, which:
1. Compiles all TypeScript to JavaScript
2. Bundles all files together
3. Starts a local web server at **http://localhost:4200**
4. Activates the proxy (`proxy.conf.json`)
5. Watches for file changes and **auto-reloads** the browser

### Step 4: Open the app

Open **http://localhost:4200** in your browser. You should see the AVS Bank dashboard.

### Production build (for Docker):

```bash
npm run build
```

Creates optimized files in `dist/bank-frontend/`. These static files are served by Nginx in the Docker container.

---

## 17. Useful Angular CLI Commands

| Command | What it does |
|---------|-------------|
| `ng serve` | Start dev server (http://localhost:4200) |
| `ng build` | Create production build |
| `ng generate component components/my-new-page` | Create a new component |
| `ng generate service services/my-new-service` | Create a new service |
| `ng generate interface models/my-model` | Create a new interface |
| `ng add @angular/material` | Add Angular Material library |
| `ng version` | Show Angular version |

### Generate a new component:

```bash
ng generate component components/accounts/account-settings
```

This creates 3 files:
- `account-settings.component.ts`
- `account-settings.component.html`
- `account-settings.component.scss`

---

## 18. How to Make Changes

### Adding a new page (component):

1. **Generate the component:**
   ```bash
   ng generate component components/my-page
   ```

2. **Add a route** in `app.routes.ts`:
   ```typescript
   {
     path: 'my-page',
     loadComponent: () =>
       import('./components/my-page/my-page.component').then(m => m.MyPageComponent),
   },
   ```

3. **Add a sidebar link** in `app.component.ts`:
   ```typescript
   navItems = [
     ...existing items,
     { path: '/my-page', icon: 'star', label: 'My Page' },
   ];
   ```

### Adding a new API call:

1. **Add the method** in the appropriate service (e.g., `account.service.ts`):
   ```typescript
   deleteAccount(id: number): Observable<void> {
     return this.http.delete<void>(`${this.apiUrl}/${id}`);
   }
   ```

2. **Call it** from a component:
   ```typescript
   this.accountService.deleteAccount(1).subscribe({
     next: () => this.notification.success('Account deleted'),
     error: (err) => this.notification.error('Failed to delete'),
   });
   ```

### Modifying existing styles:

- **Global change** → edit `src/styles.scss`
- **Component-specific** → edit that component's `.scss` file

---

## 19. Common Errors and Fixes

### "node_modules not found" or "Cannot find module"

```bash
npm install     # Reinstall all dependencies
```

### "Port 4200 already in use"

```bash
ng serve --port 4300     # Use a different port
```

### "NullInjectorError: No provider for HttpClient"

Make sure `provideHttpClient()` is in `app.config.ts`:

```typescript
providers: [
  provideHttpClient(),    // <-- This must be present
]
```

### "API returns error / CORS error"

1. Make sure the backend is running (`docker-compose up -d`)
2. Make sure `proxy.conf.json` is configured in `angular.json`
3. Check that the backend API Gateway is on port 8080

### "Template parse error" or "is not a known element"

You forgot to import the Material module. Add it to the component's `imports`:

```typescript
@Component({
  imports: [MatCardModule],  // <-- Add the missing module
})
```

### Changes not appearing in browser

The dev server should auto-reload, but if not:
1. Hard refresh: `Ctrl + Shift + R`
2. Restart the dev server: Stop (`Ctrl+C`) and run `npm start` again

---

## 20. Key Angular Concepts Glossary

| Term | Definition |
|------|-----------|
| **Component** | A reusable piece of UI with its own logic, template, and styles |
| **Template** | The HTML file of a component |
| **Service** | A class with shared logic (API calls, notifications). Injected into components. |
| **Module** | A group of related components/services (in Angular 19, standalone components replace most modules) |
| **Standalone Component** | A component that declares its own dependencies (no NgModule needed) |
| **Decorator** | `@Component`, `@Injectable` -- metadata attached to a class (like Java annotations) |
| **Dependency Injection** | Angular automatically creates and passes service instances to constructors |
| **Observable** | A stream of data from an async operation (like API calls). Must call `.subscribe()` to execute. |
| **Pipe** | A template function that transforms displayed data (`{{ value \| currency }}`, `{{ date \| date:'medium' }}`) |
| **Router** | Maps URLs to components. Uses `<router-outlet>` to display the active page. |
| **Lazy Loading** | Components are only downloaded when the user visits their route (better performance) |
| **Reactive Forms** | Form handling where form structure is defined in TypeScript (more testable, more control) |
| **Two-way Binding** | `[(ngModel)]` -- syncs a form input with a TypeScript variable in real-time |
| **Lifecycle Hook** | Methods like `ngOnInit()` that run at specific points in a component's life |
| **Zone.js** | Angular's change detection engine -- automatically updates the UI when data changes |
| **SCSS/Sass** | A CSS preprocessor with variables, nesting, and mixins |
| **Angular Material** | Google's Material Design component library for Angular |
| **Angular CLI** | Command-line tool for creating, building, and serving Angular projects |
| **Proxy** | During development, forwards API calls from port 4200 to port 8080 to avoid CORS |
