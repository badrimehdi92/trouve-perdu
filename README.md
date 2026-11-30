# Trouvé / Perdu

Projet de 2ème année : une application pour publier des annonces d'objets perdus ou trouvés sur le campus.

## Technologies

- Node.js et Express (backend)
- HTML, CSS, JavaScript et Axios (frontend)

## Installation

```
cd backend
npm install
```

## Base de données (MySQL + Prisma)

1. Copier `backend/.env.example` en `backend/.env` et mettre son utilisateur et son mot de passe MySQL dans `DATABASE_URL`.
2. Créer la base et la table :

```
cd backend
npx prisma db push
```

## Lancer le projet

```
cd backend
npm start
```
