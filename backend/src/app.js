require('dotenv').config();
const express = require('express');
const cors = require('cors');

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

app.listen(PORT, () => {
  console.log('Serveur lance sur le port ' + PORT);
});
