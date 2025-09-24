TENGO QUE SI O SI AGREGAR EL CAMPO 'ACTIVE' PARA APARECER O DESAPARECER COMPLEJOS, SI O SI


rules de firebase para que todo funcione bien 
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    function isSignedIn() {
      return request.auth != null;
    }

    // ---------- USERS ----------
    match /users/{uid} {
      allow create: if isSignedIn()
        && request.auth.uid == uid
        && (request.resource.data.isAdmin == false || !('isAdmin' in request.resource.data));
      allow read: if isSignedIn() && request.auth.uid == uid;
      allow update: if isSignedIn()
        && request.auth.uid == uid
        && request.resource.data.isAdmin == resource.data.isAdmin;
      allow delete: if isSignedIn() && request.auth.uid == uid;
    }

    // ---------- COMPLEJOS ----------
    match /complejos/{complexId} {
      // Lectura de complejos: requiere login
      allow read: if isSignedIn();
      // Sin escrituras directas a complejos
      allow create, update, delete: if false;

      // ----- SUBCOLECCIÓN: RESERVAS -----
      match /reservas/{reservaId} {
        // Leer reservas para contar disponibilidad
        allow read: if isSignedIn();

        // Crear reservas (pre o confirmadas)
        allow create: if isSignedIn()
          && request.resource.data.keys().hasAll(['key','fecha','tipo','hora','userId','estado'])
          && request.resource.data.key is string
          && request.resource.data.fecha is string
          && request.resource.data.hora is string
          && request.resource.data.tipo is int
          && request.resource.data.tipo in [5, 6, 7, 11]
          && request.resource.data.userId == request.auth.uid
          && request.resource.data.estado in ['pending','confirmada'];

        // Bloqueamos updates/deletes desde cliente por ahora
        allow update, delete: if false;
      }
    }
  }
}






# Welcome to your Expo app 👋

Bueno, bienvenidos a mi app
## Get started

1. Install dependencies

   ```bash
   npm install
   ```

2. Start the app

   ```bash
   npx expo start
   ```

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

You can start developing by editing the files inside the **app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

## Get a fresh project

When you're ready, run:

```bash
npm run reset-project
```

This command will move the starter code to the **app-example** directory and create a blank **app** directory where you can start developing.

## Learn more

To learn more about developing your project with Expo, look at the following resources:

- [Expo documentation](https://docs.expo.dev/): Learn fundamentals, or go into advanced topics with our [guides](https://docs.expo.dev/guides).
- [Learn Expo tutorial](https://docs.expo.dev/tutorial/introduction/): Follow a step-by-step tutorial where you'll create a project that runs on Android, iOS, and the web.

## Join the community

Join our community of developers creating universal apps.

- [Expo on GitHub](https://github.com/expo/expo): View our open source platform and contribute.
- [Discord community](https://chat.expo.dev): Chat with Expo users and ask questions.
# futbol-booking





