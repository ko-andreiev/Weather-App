# WeatherApp

## Known limitations

- City search uses the public Photon server (`photon.komoot.io`) to find alternative names (Kiev, Tokio, Lemberg). It states no numeric rate limit, only that "extensive usage will be throttled", with no availability guarantee ([photon.komoot.io](https://photon.komoot.io/), [komoot/photon](https://github.com/komoot/photon)). The app sends one Photon request per search, after a 300 ms pause in typing. When Photon is throttled, down or slower than 3 s, the search shows Open-Meteo results only, without an error: alternative names are then not found (for «Kiev» the capital Київ is missing). Heavy traffic would need a self-hosted Photon instance.

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 22.3.0.

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Vitest](https://vitest.dev/) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.
