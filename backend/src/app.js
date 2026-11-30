require('dotenv').config();
const express = require('express');
const cors = require('cors');
const prisma = require('./prisma');

const app = express();

// pour que le front puisse appeler l'api
app.use(cors());
// pour lire le json envoye dans les requetes
app.use(express.json());

// route pour verifier que le serveur marche
app.get('/api/health', (req, res) => {
  res.status(200).json({ message: 'API operationnelle' });
});

const PORT = process.env.PORT || 3000;

// on se connecte a la base puis on lance le serveur
prisma.$connect()
  .then(() => {
    console.log('Connecte a la base MySQL');
    app.listen(PORT, () => {
      console.log('Serveur lance sur le port ' + PORT);
    });
  })
  .catch((err) => {
    console.log('Erreur de connexion a la base :', err.message);
  });
