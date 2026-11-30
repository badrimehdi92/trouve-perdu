const prisma = require('../prisma');

const TYPES = ['perdu', 'trouve'];
const CATEGORIES = ['electronique', 'document', 'vetement', 'cle', 'autre'];
const STATUSES = ['actif', 'restitue'];

// verifie qu'un texte est une chaine et que sa longueur (sans les espaces au debut et a la fin) est bonne
function isText(value, min, max) {
  if (typeof value !== 'string') return false;
  const text = value.trim();
  return text.length >= min && text.length <= max;
}

// date du jour du serveur au format AAAA-MM-JJ
function today() {
  const d = new Date();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return d.getFullYear() + '-' + month + '-' + day;
}

// verifie que la date existe vraiment et qu'elle n'est pas dans le futur
function isValidDate(value) {
  if (typeof value !== 'string') return false;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T00:00:00Z');
  if (isNaN(date.getTime())) return false;
  // 2026-02-31 devient 2026-03-03, donc ce n'est pas la meme chaine
  if (date.toISOString().slice(0, 10) !== value) return false;
  // les dates AAAA-MM-JJ se comparent bien comme du texte
  return value <= today();
}

// POST /api/items
async function createItem(req, res) {
  try {
    const body = req.body;
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return res.status(400).json({ message: 'Le corps de la requete doit etre un objet JSON' });
    }

    // seuls ces champs peuvent venir du client (RM03 : pas de status, createdAt, returnedAt, id)
    const allowed = ['title', 'description', 'type', 'category', 'location', 'eventDate'];
    const unknown = Object.keys(body).filter((key) => !allowed.includes(key));
    if (unknown.length > 0) {
      return res.status(400).json({ message: 'Champs interdits : ' + unknown.join(', ') });
    }

    const { title, description, type, category, location, eventDate } = body;

    if (!isText(title, 3, 100)) {
      return res.status(400).json({ message: 'Le titre doit faire entre 3 et 100 caracteres' });
    }
    if (!isText(description, 10, 500)) {
      return res.status(400).json({ message: 'La description doit faire entre 10 et 500 caracteres' });
    }
    if (!TYPES.includes(type)) {
      return res.status(400).json({ message: 'Le type doit etre perdu ou trouve' });
    }
    if (!CATEGORIES.includes(category)) {
      return res.status(400).json({ message: 'Categorie invalide' });
    }
    if (!isText(location, 3, 100)) {
      return res.status(400).json({ message: 'Le lieu doit faire entre 3 et 100 caracteres' });
    }
    if (!isValidDate(eventDate)) {
      return res.status(400).json({ message: 'La date doit etre au format AAAA-MM-JJ, exister et ne pas etre dans le futur' });
    }

    // le serveur decide seul du status, de createdAt et de returnedAt
    const item = await prisma.item.create({
      data: {
        title: title.trim(),
        description: description.trim(),
        type: type,
        category: category,
        location: location.trim(),
        eventDate: new Date(eventDate + 'T00:00:00Z'),
        status: 'actif',
        returnedAt: null,
      },
    });

    res.status(201).json(item);
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: 'Erreur du serveur' });
  }
}

// en mysql, % et _ sont des jokers : on les echappe pour chercher le vrai caractere
function escapeSearch(text) {
  return text.replace(/[\\%_]/g, '\\$&');
}

// GET /api/items
async function getItems(req, res) {
  try {
    // seuls ces filtres sont acceptes dans l'url
    const allowed = ['type', 'category', 'status', 'search'];
    const unknown = Object.keys(req.query).filter((key) => !allowed.includes(key));
    if (unknown.length > 0) {
      return res.status(400).json({ message: 'Filtres inconnus : ' + unknown.join(', ') });
    }

    const { type, category, status, search } = req.query;
    const where = {};

    // on ajoute chaque filtre un par un (ils s'additionnent : ET logique)
    if (type !== undefined) {
      if (!TYPES.includes(type)) {
        return res.status(400).json({ message: 'Filtre type invalide' });
      }
      where.type = type;
    }
    if (category !== undefined) {
      if (!CATEGORIES.includes(category)) {
        return res.status(400).json({ message: 'Filtre category invalide' });
      }
      where.category = category;
    }
    if (status !== undefined) {
      if (!STATUSES.includes(status)) {
        return res.status(400).json({ message: 'Filtre status invalide' });
      }
      where.status = status;
    }
    if (search !== undefined) {
      if (typeof search !== 'string') {
        return res.status(400).json({ message: 'Recherche invalide' });
      }
      // recherche dans le titre (la base mysql ignore deja la casse)
      if (search.trim() !== '') {
        where.title = { contains: escapeSearch(search.trim()) };
      }
    }

    // du plus recent au plus ancien
    const items = await prisma.item.findMany({
      where: where,
      orderBy: { createdAt: 'desc' },
    });

    res.status(200).json(items);
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: 'Erreur du serveur' });
  }
}

// transforme l'id de l'url en nombre, ou renvoie null s'il est mal forme
function parseId(text) {
  if (!/^[1-9][0-9]*$/.test(text)) return null;
  const id = Number(text);
  // un Int mysql ne depasse pas 2147483647
  if (id > 2147483647) return null;
  return id;
}

// PATCH /api/items/:id
async function updateItem(req, res) {
  try {
    // 1) l'identifiant
    const id = parseId(req.params.id);
    if (id === null) {
      return res.status(400).json({ message: 'Identifiant invalide' });
    }

    // 2) les champs recus
    const body = req.body;
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return res.status(400).json({ message: 'Le corps de la requete doit etre un objet JSON' });
    }
    const editable = ['title', 'description', 'category', 'location', 'eventDate'];
    const forbidden = Object.keys(body).filter((key) => !editable.includes(key));
    if (forbidden.length > 0) {
      return res.status(400).json({ message: 'Champs non modifiables : ' + forbidden.join(', ') });
    }
    if (Object.keys(body).length === 0) {
      return res.status(400).json({ message: 'Aucun champ a modifier' });
    }

    // 3) l'annonce existe ?
    const item = await prisma.item.findUnique({ where: { id: id } });
    if (!item) {
      return res.status(404).json({ message: 'Annonce introuvable' });
    }

    // 4) seule une annonce active peut etre modifiee (RM04)
    if (item.status !== 'actif') {
      return res.status(409).json({ message: 'Annonce deja restituee, elle ne peut plus etre modifiee' });
    }

    // 5) on valide seulement les champs envoyes
    const data = {};
    if (body.title !== undefined) {
      if (!isText(body.title, 3, 100)) {
        return res.status(400).json({ message: 'Le titre doit faire entre 3 et 100 caracteres' });
      }
      data.title = body.title.trim();
    }
    if (body.description !== undefined) {
      if (!isText(body.description, 10, 500)) {
        return res.status(400).json({ message: 'La description doit faire entre 10 et 500 caracteres' });
      }
      data.description = body.description.trim();
    }
    if (body.category !== undefined) {
      if (!CATEGORIES.includes(body.category)) {
        return res.status(400).json({ message: 'Categorie invalide' });
      }
      data.category = body.category;
    }
    if (body.location !== undefined) {
      if (!isText(body.location, 3, 100)) {
        return res.status(400).json({ message: 'Le lieu doit faire entre 3 et 100 caracteres' });
      }
      data.location = body.location.trim();
    }
    if (body.eventDate !== undefined) {
      if (!isValidDate(body.eventDate)) {
        return res.status(400).json({ message: 'La date doit etre au format AAAA-MM-JJ, exister et ne pas etre dans le futur' });
      }
      data.eventDate = new Date(body.eventDate + 'T00:00:00Z');
    }

    // 6) on enregistre seulement ce qui a ete envoye
    const updated = await prisma.item.update({
      where: { id: id },
      data: data,
    });

    res.status(200).json(updated);
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: 'Erreur du serveur' });
  }
}

// PATCH /api/items/:id/return
async function returnItem(req, res) {
  try {
    const id = parseId(req.params.id);
    if (id === null) {
      return res.status(400).json({ message: 'Identifiant invalide' });
    }

    // le client n'envoie rien : c'est le serveur qui met la date
    if (req.body && Object.keys(req.body).length > 0) {
      return res.status(400).json({ message: 'Aucun champ ne doit etre envoye pour une restitution' });
    }

    const item = await prisma.item.findUnique({ where: { id: id } });
    if (!item) {
      return res.status(404).json({ message: 'Annonce introuvable' });
    }

    // une restitution est irreversible (RM06)
    if (item.status === 'restitue') {
      return res.status(409).json({ message: 'Objet deja restitue' });
    }

    // on change le statut et la date ensemble (RM05)
    const updated = await prisma.item.update({
      where: { id: id },
      data: {
        status: 'restitue',
        returnedAt: new Date(),
      },
    });

    res.status(200).json(updated);
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: 'Erreur du serveur' });
  }
}

// DELETE /api/items/:id
async function deleteItem(req, res) {
  try {
    const id = parseId(req.params.id);
    if (id === null) {
      return res.status(400).json({ message: 'Identifiant invalide' });
    }

    const item = await prisma.item.findUnique({ where: { id: id } });
    if (!item) {
      return res.status(404).json({ message: 'Annonce introuvable' });
    }

    // seule une annonce restituee peut etre supprimee (RM07)
    if (item.status === 'actif') {
      return res.status(409).json({ message: "Restituez l'objet avant de supprimer l'annonce" });
    }

    await prisma.item.delete({ where: { id: id } });

    // 204 : suppression reussie, on ne renvoie rien
    res.status(204).send();
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: 'Erreur du serveur' });
  }
}

module.exports = { createItem, getItems, updateItem, returnItem, deleteItem };
