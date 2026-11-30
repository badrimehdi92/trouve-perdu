// client axios qui pointe vers notre api
const api = axios.create({ baseURL: 'http://localhost:3000/api' });

// id de l'annonce en cours de modification (null = on cree une annonce)
let editingId = null;

const form = document.getElementById('item-form');
const formTitle = document.getElementById('form-title');
const submitBtn = document.getElementById('submit-btn');
const cancelBtn = document.getElementById('cancel-btn');
const messageEl = document.getElementById('message');
const itemsEl = document.getElementById('items');

const searchInput = document.getElementById('search');
const filterType = document.getElementById('filter-type');
const filterCategory = document.getElementById('filter-category');
const filterStatus = document.getElementById('filter-status');

// affiche un message (erreur en rouge, succes en vert)
function showMessage(text, isError) {
  messageEl.textContent = text;
  messageEl.className = isError ? 'error' : 'success';
}

// message renvoye par l'api, sinon un message general
function showError(error) {
  if (error.response && error.response.data && error.response.data.message) {
    showMessage(error.response.data.message, true);
  } else {
    showMessage('Impossible de contacter le serveur', true);
  }
}

// lit les filtres choisis (on n'envoie que ceux qui sont remplis)
function getFilters() {
  const filters = {};
  if (searchInput.value.trim() !== '') filters.search = searchInput.value.trim();
  if (filterType.value !== '') filters.type = filterType.value;
  if (filterCategory.value !== '') filters.category = filterCategory.value;
  if (filterStatus.value !== '') filters.status = filterStatus.value;
  return filters;
}

// recupere les annonces et les affiche
async function loadItems() {
  try {
    const response = await api.get('/items', { params: getFilters() });
    showItems(response.data);
  } catch (error) {
    showError(error);
  }
}

// cree un element html avec un texte (textContent, jamais innerHTML)
function createElement(tag, text, className) {
  const el = document.createElement(tag);
  if (text !== undefined) el.textContent = text;
  if (className) el.className = className;
  return el;
}

function showItems(items) {
  itemsEl.textContent = '';

  if (items.length === 0) {
    itemsEl.appendChild(createElement('p', 'Aucune annonce.'));
    return;
  }

  for (const item of items) {
    const id = item._id ?? item.id;
    const card = createElement('div', undefined, 'card ' + item.status);

    const typeText = item.type === 'perdu' ? 'Perdu' : 'Trouvé';
    const statusText = item.status === 'actif' ? 'Actif' : 'Restitué';

    card.appendChild(createElement('h3', item.title));
    card.appendChild(createElement('p', typeText + ' - ' + item.category + ' - ' + statusText, 'infos'));
    card.appendChild(createElement('p', item.description));
    card.appendChild(createElement('p', 'Lieu : ' + item.location));
    card.appendChild(createElement('p', 'Date : ' + item.eventDate.slice(0, 10)));
    if (item.returnedAt) {
      card.appendChild(createElement('p', 'Restitué le : ' + item.returnedAt.slice(0, 10)));
    }

    // on n'affiche que les boutons possibles selon le statut
    if (item.status === 'actif') {
      const editBtn = createElement('button', 'Modifier');
      editBtn.addEventListener('click', () => startEdit(item));
      card.appendChild(editBtn);

      const returnBtn = createElement('button', 'Déclarer restitué');
      returnBtn.addEventListener('click', () => returnItem(id));
      card.appendChild(returnBtn);
    } else {
      const deleteBtn = createElement('button', 'Supprimer', 'danger');
      deleteBtn.addEventListener('click', () => deleteItem(id));
      card.appendChild(deleteBtn);
    }

    itemsEl.appendChild(card);
  }
}

// remplit le formulaire avec l'annonce a modifier
function startEdit(item) {
  editingId = item._id ?? item.id;
  document.getElementById('title').value = item.title;
  document.getElementById('description').value = item.description;
  document.getElementById('type').value = item.type;
  document.getElementById('category').value = item.category;
  document.getElementById('location').value = item.location;
  document.getElementById('eventDate').value = item.eventDate.slice(0, 10);

  // le type ne peut pas etre modifie
  document.getElementById('type').disabled = true;
  formTitle.textContent = "Modifier l'annonce";
  submitBtn.textContent = 'Enregistrer';
  cancelBtn.hidden = false;
  window.scrollTo(0, 0);
}

// remet le formulaire en mode creation
function resetForm() {
  editingId = null;
  form.reset();
  document.getElementById('type').disabled = false;
  formTitle.textContent = 'Publier une annonce';
  submitBtn.textContent = 'Publier';
  cancelBtn.hidden = true;
}

// envoi du formulaire : creation ou modification
form.addEventListener('submit', async (event) => {
  event.preventDefault();

  const data = {
    title: document.getElementById('title').value,
    description: document.getElementById('description').value,
    category: document.getElementById('category').value,
    location: document.getElementById('location').value,
    eventDate: document.getElementById('eventDate').value,
  };

  try {
    if (editingId === null) {
      data.type = document.getElementById('type').value;
      await api.post('/items', data);
      showMessage('Annonce publiée', false);
    } else {
      await api.patch('/items/' + editingId, data);
      showMessage('Annonce modifiée', false);
    }
    resetForm();
    loadItems();
  } catch (error) {
    showError(error);
  }
});

cancelBtn.addEventListener('click', () => {
  resetForm();
  messageEl.textContent = '';
});

async function returnItem(id) {
  try {
    await api.patch('/items/' + id + '/return');
    showMessage('Objet déclaré restitué', false);
    loadItems();
  } catch (error) {
    showError(error);
  }
}

async function deleteItem(id) {
  if (!confirm('Voulez-vous vraiment supprimer cette annonce ?')) return;
  try {
    await api.delete('/items/' + id);
    showMessage('Annonce supprimée', false);
    // si on etait en train de modifier cette annonce
    if (editingId === id) resetForm();
    loadItems();
  } catch (error) {
    showError(error);
  }
}

// la liste se met a jour quand on change la recherche ou un filtre
searchInput.addEventListener('input', loadItems);
filterType.addEventListener('change', loadItems);
filterCategory.addEventListener('change', loadItems);
filterStatus.addEventListener('change', loadItems);

// au chargement de la page
loadItems();
