# Trouvé / Perdu

Projet de 2ème année : une application pour publier des annonces d'objets perdus ou trouvés sur le campus.
On peut publier une annonce, la rechercher, la filtrer, la modifier tant qu'elle est active,
déclarer que l'objet a été rendu, puis supprimer l'annonce.

## Technologies

- Backend : Node.js, Express, Prisma, MySQL
- Frontend : HTML, CSS, JavaScript et Axios

## Prérequis

- Node.js (version 18 ou plus) et npm
- MySQL 8 installé et lancé

## Installation

```
cd backend
npm install
```

## Variables d'environnement

Copier le fichier `backend/.env.example` en `backend/.env` puis le remplir :

| Variable | Rôle | Exemple |
|---|---|---|
| `PORT` | port du serveur | `3000` |
| `DATABASE_URL` | connexion à MySQL (utilisateur, mot de passe, base) | `mysql://root:MOT_DE_PASSE@localhost:3306/trouve_perdu` |

Le fichier `.env` n'est pas envoyé sur GitHub (il est dans le `.gitignore`).

## Préparation de la base

Cette commande crée la base `trouve_perdu` et la table `Item` à partir de `backend/prisma/schema.prisma` :

```
cd backend
npx prisma db push
```

## Lancer le projet

1. Lancer le serveur :

```
cd backend
npm start
```

Le terminal doit afficher `Connecte a la base MySQL` puis `Serveur lance sur le port 3000`.

2. Ouvrir le fichier `frontend/index.html` dans un navigateur (Chrome par exemple).

## Routes de l'API

| Route | Rôle | Succès |
|---|---|---|
| `GET /api/health` | vérifier que le serveur répond | 200 |
| `POST /api/items` | publier une annonce | 201 |
| `GET /api/items` | lister (filtres `type`, `category`, `status` et recherche `search`) | 200 |
| `PATCH /api/items/:id` | modifier une annonce active | 200 |
| `PATCH /api/items/:id/return` | déclarer la restitution | 200 |
| `DELETE /api/items/:id` | supprimer une annonce restituée | 204 |

## Tests

Les 15 scénarios de la recette ont été rejoués le 30/11/2026.

| N° | Test | Résultat attendu | Résultat obtenu |
|---|---|---|---|
| 1 | Créer une annonce valide | 201, statut actif | 201, statut actif |
| 2 | Créer une annonce dont le titre n'est fait que d'espaces | 400 | 400 « Le titre doit faire entre 3 et 100 caracteres » |
| 3 | Créer une annonce avec une date invalide (2026-02-31) ou future | 400 | 400 et 400 |
| 4 | Imposer un statut à la création | 400 | 400 « Champs interdits : status » |
| 5 | Combiner recherche et filtres (`?type=trouve&category=cle&status=actif&search=BLEU`) | chaque résultat respecte tous les critères | 200, tous les résultats respectent les critères |
| 6 | Modifier le lieu d'une annonce active | 200, valeur enregistrée | 200, lieu = Cafeteria |
| 7 | Modifier le type d'une annonce | 400 | 400 « Champs non modifiables : type » |
| 8 | Supprimer une annonce active | 409 | 409 « Restituez l'objet avant de supprimer l'annonce » |
| 9 | Déclarer une restitution | 200, date enregistrée | 200, statut restitue, returnedAt rempli |
| 10 | Déclarer une deuxième restitution | 409 | 409 « Objet deja restitue » |
| 11 | Modifier une annonce restituée | 409 | 409 « Annonce deja restituee, elle ne peut plus etre modifiee » |
| 12 | Supprimer une annonce restituée | 204 | 204, réponse vide |
| 13 | Interroger un identifiant valide mais inexistant (999999) | 404 | 404 « Annonce introuvable » |
| 14 | Interroger un identifiant mal formé (abc) | 400 | 400 « Identifiant invalide » |
| 15 | Redémarrer le backend | les données sont conservées | l'annonce est toujours là après redémarrage |

L'interface a aussi été testée dans le navigateur : création, message d'erreur, recherche, filtres,
modification, restitution et suppression (avec confirmation).

### Tester rapidement avec PowerShell

```
Invoke-RestMethod http://localhost:3000/api/health

Invoke-RestMethod -Method Post -Uri http://localhost:3000/api/items -ContentType "application/json" -Body '{"title":"Cle bleue","description":"Trouvee pres de la bibliotheque","type":"trouve","category":"cle","location":"Bibliotheque","eventDate":"2026-11-20"}'

Invoke-RestMethod -Method Patch -Uri http://localhost:3000/api/items/ID_ICI/return

Invoke-RestMethod -Method Delete -Uri http://localhost:3000/api/items/ID_ICI
```
