require('dotenv').config();
const express = require('express');
const cors = require('cors');
const prisma = require('./prisma');
const itemRoutes = require('./routes/itemRoutes');

const app = express();

// pour que le front puisse appeler l'api
app.use(cors());
// pour lire le json envoye dans les requetes
app.use(express.json());

// route pour verifier que le serveur marche
app.get('/api/health', (req, res) => {
  res.status(200).json({ message: 'API operationnelle' });
});

// routes des annonces
app.use('/api/items', itemRoutes);

// si le json envoye est mal ecrit
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'JSON invalide' });
  }
  console.log(err);
  res.status(500).json({ message: 'Erreur du serveur' });
});

const PORT = process.env.PORT || 3000;

// on se connecte a la base puis on lance le serveur
prisma.$connect()
  .then(() => {
    console.log('Connecte a la base MySQL');
    app.listen(PORT, (err) => {
      // par exemple si un autre serveur utilise deja ce port
      if (err) {
        console.log('Impossible de lancer le serveur : ' + err.message);
        process.exit(1);
      }
      console.log('Serveur lance sur le port ' + PORT);
    });
  })
  .catch((err) => {
    console.log('Erreur de connexion a la base :', err.message);
  });
